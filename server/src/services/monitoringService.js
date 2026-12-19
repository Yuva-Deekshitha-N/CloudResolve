const dns = require("dns").promises;
const axios = require("axios");
const pLimit = require("p-limit");
const ipaddr = require("ipaddr.js");

const Service = require("../models/Service");
const Incident = require("../models/Incident");
const HealthLog = require("../models/HealthLog");

const validateServiceUrl = require("../utils/validateServiceUrl");

const {
  createIncident,
  updateIncident,
  UNRESOLVED_STATUSES,
} = require("../services/incidentService");

// Maximum 10 simultaneous scheduled HTTP probes
const probeLimit = pLimit(10);

// Prevent overlapping checks for the same service
const activeProbes = new Set();

// ============================================
// PRIVATE IP VALIDATION
// ============================================

const isPublicIp = (ip) => {
  try {
    let addr = ipaddr.parse(ip);
    if (addr.kind() === "ipv6" && addr.isIPv4MappedAddress()) {
      addr = addr.toIPv4Address();
    }
    return addr.range() === "unicast";
  } catch {
    return false;
  }
};

// ============================================
// DNS RESOLUTION AND IP PINNING
// ============================================

async function resolveAndPinUrl(url) {
  const parsed = new URL(url);

  if (ipaddr.isValid(parsed.hostname)) {
    if (!isPublicIp(parsed.hostname)) {
      throw new Error(
        "URL resolves to a private or reserved IP address"
      );
    }

    return url;
  }

  let addresses = [];

  try {
    const v4 = await dns
      .resolve4(parsed.hostname)
      .catch(() => []);

    const v6 = await dns
      .resolve6(parsed.hostname)
      .catch(() => []);

    addresses = [...v4, ...v6];
  } catch {
    throw new Error("Unable to resolve hostname");
  }

  const publicAddrs = addresses.filter(isPublicIp);

  if (publicAddrs.length === 0) {
    throw new Error(
      "URL resolves only to private or reserved IP addresses"
    );
  }

  const pinned = new URL(url);

  pinned.hostname = publicAddrs[0];

  return pinned.toString();
}

// ============================================
// HEALTH STATUS CLASSIFICATION
// ============================================

/**
 * HTTP 2xx and response <= 1000ms: operational
 * HTTP 2xx and response > 1000ms: degraded
 * Non-2xx, network error or timeout: down
 */

function classifyResult(statusCode, responseTimeMs) {
  if (
    statusCode === null ||
    statusCode === undefined
  ) {
    return "down";
  }

  if (statusCode >= 200 && statusCode < 300) {
    if (
      responseTimeMs !== null &&
      responseTimeMs > 1000
    ) {
      return "degraded";
    }

    return "operational";
  }

  return "down";
}

// ============================================
// CREATE HEALTH LOG
// ============================================

async function createHealthLog(
  serviceId,
  status,
  statusCode,
  responseTime,
  errorMessage
) {
  const log = new HealthLog({
    serviceId,

    status,

    statusCode:
      statusCode !== undefined
        ? statusCode
        : null,

    responseTime:
      responseTime !== undefined
        ? responseTime
        : null,

    errorMessage: errorMessage || null,

    checkedAt: new Date(),
  });

  await log.save();

  return log;
}

// ============================================
// UPDATE SERVICE STATUS AND COUNTERS
// ============================================

async function updateServiceCounters(
  serviceId,
  isSuccess,
  checkIntervalMinutes,
  responseTime,
  status
) {
  const now = new Date();

  const nextCheckAt = new Date(
    now.getTime() +
      checkIntervalMinutes * 60 * 1000
  );

  const update = {
    $set: {
      // FIX: Persist the calculated service status
      status,

      lastCheckedAt: now,

      nextCheckAt,

      responseTime:
        responseTime !== undefined
          ? responseTime
          : null,
    },
  };

  if (isSuccess) {
    update.$inc = {
      consecutiveSuccesses: 1,
    };

    update.$set.consecutiveFailures = 0;
  } else {
    update.$inc = {
      consecutiveFailures: 1,
    };

    update.$set.consecutiveSuccesses = 0;
  }

  await Service.findByIdAndUpdate(
    serviceId,
    update,
    {
      runValidators: true,
    }
  );
}

// ============================================
// FIND EXISTING AUTOMATIC INCIDENT
// ============================================

async function findUnresolvedAutoIncident(
  serviceId
) {
  return Incident.findOne({
    serviceId,

    source: "automatic",

    status: {
      $in: UNRESOLVED_STATUSES,
    },
  });
}

// ============================================
// AUTOMATIC INCIDENT CREATION
// ============================================

/**
 * Create an incident after three consecutive failures.
 * Duplicate prevention relies on the incident service
 * and the unique index in the Incident model.
 */

async function maybeCreateAutoIncident(
  service,
  userId
) {
  if (
    !service ||
    service.consecutiveFailures < 3
  ) {
    return;
  }

  const title = `Service "${service.name}" is down`;

  const description =
    `${service.name} (${service.url}) has failed ` +
    `${service.consecutiveFailures} consecutive checks.`;

  try {
    await createIncident({
      userId,

      serviceId: service._id,

      title,

      description,

      severity: "high",

      source: "automatic",

      performedBy: "system",
    });
  } catch (err) {
    // Ignore expected duplicate incident conflict
    if (err.statusCode !== 409) {
      console.error(
        "Failed to create automatic incident:",
        err.message
      );
    }
  }
}

// ============================================
// AUTOMATIC INCIDENT RESOLUTION
// ============================================

/**
 * Resolve automatic incidents after two
 * consecutive successful checks.
 * Manual incidents are not automatically resolved.
 */

async function maybeResolveAutoIncident(
  service,
  userId
) {
  if (
    !service ||
    service.consecutiveSuccesses < 2
  ) {
    return;
  }

  const incident =
    await findUnresolvedAutoIncident(service._id);

  if (!incident) {
    return;
  }

  try {
    await updateIncident(
      incident,
      {
        status: "resolved",

        resolutionNotes:
          "Automatically resolved after two consecutive successful checks.",
      },
      "system"
    );
  } catch (err) {
    console.error(
      "Failed to resolve automatic incident:",
      err.message
    );
  }
}

// ============================================
// PERFORM INDIVIDUAL HEALTH CHECK
// ============================================

async function performHealthCheck(service) {
  const serviceId = service._id;

  const userId = service.userId;

  const {
    url,
    checkIntervalMinutes,
  } = service;

  const probeKey = serviceId.toString();

  // Prevent overlapping scheduled and manual checks
  if (activeProbes.has(probeKey)) {
    return {
      skipped: true,
      reason: "Check already in progress",
    };
  }

  activeProbes.add(probeKey);

  try {
    // ----------------------------------------
    // STEP 1: Validate URL and resolve DNS
    // ----------------------------------------

    let pinnedUrl;

    try {
      await validateServiceUrl(url);

      pinnedUrl = await resolveAndPinUrl(url);
    } catch (err) {
      const errorMessage =
        err.message || "Invalid URL";

      // Store failed health check
      await createHealthLog(
        serviceId,
        "down",
        null,
        null,
        errorMessage
      );

      // FIX: Update service status to down
      await updateServiceCounters(
        serviceId,
        false,
        checkIntervalMinutes,
        null,
        "down"
      );

      // FIX: Handle incidents for validation failures
      const freshService =
        await Service.findById(serviceId);

      if (freshService) {
        await maybeCreateAutoIncident(
          freshService,
          userId
        );
      }

      return {
        status: "down",
        responseTime: null,
        errorMessage,
      };
    }

    // ----------------------------------------
    // STEP 2: Execute HTTP request
    // ----------------------------------------

    let statusCode = null;

    let responseTimeMs = null;

    let errorMessage = null;

    const start = Date.now();

    try {
      const response = await axios({
        url: pinnedUrl,

        method: "GET",

        timeout: 5000,

        maxRedirects: 0,

        maxContentLength: 1024 * 1024,

        headers: {
          Host: new URL(service.url).hostname,
        },
      });

      statusCode = response.status;

      responseTimeMs = Date.now() - start;
    } catch (err) {
      if (
        err.code === "ECONNABORTED" ||
        err.code === "ETIMEDOUT" ||
        err.code === "ESOCKETTIMEDOUT" ||
        /timeout/i.test(err.message)
      ) {
        errorMessage =
          "Request timed out (5 seconds)";
      } else if (err.response) {
        // HTTP 4xx or 5xx response
        statusCode = err.response.status;

        responseTimeMs = Date.now() - start;

        errorMessage = `HTTP ${statusCode}`;
      } else {
        // Network or connection error
        errorMessage =
          err.message || "Network error";
      }
    }

    // ----------------------------------------
    // STEP 3: Classify health check result
    // ----------------------------------------

    const status = classifyResult(
      statusCode,
      responseTimeMs
    );

    // ----------------------------------------
    // STEP 4: Store health check history
    // ----------------------------------------

    await createHealthLog(
      serviceId,
      status,
      statusCode,
      responseTimeMs,
      errorMessage
    );

    // ----------------------------------------
    // STEP 5: Update service status and counters
    // ----------------------------------------

    const isSuccess =
      status === "operational" ||
      status === "degraded";

    // FIX: Pass actual success, response time
    // and calculated status
    await updateServiceCounters(
      serviceId,
      isSuccess,
      checkIntervalMinutes,
      responseTimeMs,
      status
    );

    // ----------------------------------------
    // STEP 6: Fetch updated service
    // ----------------------------------------

    const freshService =
      await Service.findById(serviceId);

    if (!freshService) {
      // Service was deleted during the check
      return {
        status,
        responseTime: responseTimeMs,
        errorMessage,
      };
    }

    // ----------------------------------------
    // STEP 7: Automatic incident management
    // ----------------------------------------

    if (!isSuccess) {
      await maybeCreateAutoIncident(
        freshService,
        userId
      );
    } else {
      await maybeResolveAutoIncident(
        freshService,
        userId
      );
    }

    // ----------------------------------------
    // STEP 8: Return monitoring result
    // ----------------------------------------

    return {
      status,
      responseTime: responseTimeMs,
      errorMessage,
    };
  } finally {
    // Always release the probe lock
    activeProbes.delete(probeKey);
  }
}

// ============================================
// RUN MONITORING CYCLE
// ============================================

async function runMonitoringCycle() {
  const now = new Date();

  const services = await Service.find({
    isActive: true,

    nextCheckAt: {
      $lte: now,
    },
  })
    .select(
      "userId name url checkIntervalMinutes"
    )
    .lean();

  if (services.length === 0) {
    return {
      checked: 0,
    };
  }

  // Execute scheduled checks with bounded concurrency
  const results = await Promise.all(
    services.map((svc) =>
      probeLimit(() => performHealthCheck(svc))
    )
  );

  return {
    checked: results.length,
  };
}

// ============================================
// CRON SCHEDULER
// ============================================

let cronJob = null;

function startScheduler() {
  // Disable scheduler during automated testing
  if (process.env.NODE_ENV === "test") {
    console.log(
      "[Monitor] Scheduler disabled in test environment"
    );

    return;
  }

  // Prevent multiple scheduler instances
  if (cronJob) {
    console.log(
      "[Monitor] Scheduler already running"
    );

    return;
  }

  const cron = require("node-cron");

  // Run every minute
  cronJob = cron.schedule(
    "* * * * *",
    async () => {
      try {
        const result =
          await runMonitoringCycle();

        if (result.checked > 0) {
          console.log(
            `[Monitor] Checked ${result.checked} service(s)`
          );
        }
      } catch (err) {
        console.error(
          "[Monitor] Error in monitoring cycle:",
          err.message
        );
      }
    }
  );

  console.log(
    "[Monitor] Scheduler started (every minute)"
  );
}

// ============================================
// STOP SCHEDULER
// ============================================

function stopScheduler() {
  if (cronJob) {
    cronJob.stop();

    cronJob = null;

    console.log(
      "[Monitor] Scheduler stopped"
    );
  }
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  performHealthCheck,

  runMonitoringCycle,

  startScheduler,

  stopScheduler,

  activeProbes,

  isProbeInProgress: (serviceId) =>
    activeProbes.has(serviceId.toString()),
};