const axios = require("axios");
const MockAdapter = require("axios-mock-adapter");
const Service = require("../src/models/Service");
const Incident = require("../src/models/Incident");
const HealthLog = require("../src/models/HealthLog");
const { performHealthCheck, runMonitoringCycle } = require("../src/services/monitoringService");
const validateServiceUrl = require("../src/utils/validateServiceUrl");
const { connectTestDB, disconnectTestDB, clearCollections, seedUser, seedService } = require("./setup");

const mock = new MockAdapter(axios);

beforeAll(async () => {
  await connectTestDB();
}, 60000);

afterAll(async () => {
  await disconnectTestDB();
}, 60000);

beforeEach(async () => {
  await clearCollections();
  mock.reset();
});

// ─── Helpers ────────────────────────────────────────────────────────────────

async function runChecks(service, n) {
  for (let i = 0; i < n; i++) {
    const fresh = await Service.findById(service._id);
    await performHealthCheck(fresh);
  }
}

// ─── Status classification ───────────────────────────────────────────────────

describe("Operational service", () => {
  it("saves a health log with status operational", async () => {
    const { user } = await seedUser();
    const service = await seedService(user._id);

    mock.onGet(/.*/).reply(200, "ok");

    await performHealthCheck(service);

    const log = await HealthLog.findOne({ serviceId: service._id });
    expect(log).not.toBeNull();
    expect(log.status).toBe("operational");
    expect(log.statusCode).toBe(200);
    expect(log.responseTime).toBeGreaterThanOrEqual(0);
  });
});

describe("Degraded service", () => {
  it("saves a health log with status degraded when response time > 1000ms", async () => {
    const { user } = await seedUser();
    const service = await seedService(user._id);

    mock.onGet(/.*/).reply(async () => {
      await new Promise((r) => setTimeout(r, 1100));
      return [200, "slow"];
    });

    await performHealthCheck(service);

    const log = await HealthLog.findOne({ serviceId: service._id });
    expect(log.status).toBe("degraded");
  });
});

describe("Failed service", () => {
  it("saves a health log with status down on 500", async () => {
    const { user } = await seedUser();
    const service = await seedService(user._id);

    mock.onGet(/.*/).reply(500);

    await performHealthCheck(service);

    const log = await HealthLog.findOne({ serviceId: service._id });
    expect(log.status).toBe("down");
    expect(log.statusCode).toBe(500);
  });
});

describe("Request timeout", () => {
  it("saves a health log with status down on timeout", async () => {
    const { user } = await seedUser();
    const service = await seedService(user._id);

    mock.onGet(/.*/).timeout();

    await performHealthCheck(service);

    const log = await HealthLog.findOne({ serviceId: service._id });
    expect(log.status).toBe("down");
    expect(log.errorMessage).toBeTruthy();
  });
});

// ─── Counters ────────────────────────────────────────────────────────────────

describe("Consecutive failure counters", () => {
  it("increments consecutiveFailures and resets consecutiveSuccesses", async () => {
    const { user } = await seedUser();
    const service = await seedService(user._id, { consecutiveSuccesses: 2 });

    mock.onGet(/.*/).reply(500);

    await performHealthCheck(service);

    const updated = await Service.findById(service._id);
    expect(updated.consecutiveFailures).toBe(1);
    expect(updated.consecutiveSuccesses).toBe(0);
  });
});

describe("Consecutive success counters", () => {
  it("increments consecutiveSuccesses and resets consecutiveFailures", async () => {
    const { user } = await seedUser();
    const service = await seedService(user._id, { consecutiveFailures: 2 });

    mock.onGet(/.*/).reply(200, "ok");

    await performHealthCheck(service);

    const updated = await Service.findById(service._id);
    expect(updated.consecutiveSuccesses).toBe(1);
    expect(updated.consecutiveFailures).toBe(0);
  });
});

// ─── Incidents ───────────────────────────────────────────────────────────────

describe("Automatic incident after three failures", () => {
  it("creates one incident after 3 consecutive failures", async () => {
    const { user } = await seedUser();
    const service = await seedService(user._id);

    mock.onGet(/.*/).reply(500);

    await runChecks(service, 3);

    const incidents = await Incident.find({ serviceId: service._id, source: "automatic" });
    expect(incidents).toHaveLength(1);
    expect(incidents[0].status).toBe("open");
  });
});

describe("Duplicate incident prevention", () => {
  it("does not create a second incident when one is already open", async () => {
    const { user } = await seedUser();
    const service = await seedService(user._id);

    mock.onGet(/.*/).reply(500);

    await runChecks(service, 5);

    const incidents = await Incident.find({ serviceId: service._id, source: "automatic" });
    expect(incidents).toHaveLength(1);
  });
});

describe("Automatic resolution after two successes", () => {
  it("resolves the automatic incident after 2 consecutive successes", async () => {
    const { user } = await seedUser();
    const service = await seedService(user._id);

    mock.onGet(/.*/).reply(500);
    await runChecks(service, 3);

    mock.onGet(/.*/).reply(200, "ok");
    await runChecks(service, 2);

    const incident = await Incident.findOne({ serviceId: service._id, source: "automatic" });
    expect(incident.status).toBe("resolved");
    expect(incident.resolvedAt).not.toBeNull();
  });
});

describe("Manual incidents remain unaffected", () => {
  it("does not resolve a manual incident after two successes", async () => {
    const { user } = await seedUser();
    const service = await seedService(user._id);

    await Incident.create({
      userId: user._id,
      serviceId: service._id,
      title: "Manual incident",
      severity: "high",
      source: "manual",
      status: "open",
      timeline: [],
    });

    mock.onGet(/.*/).reply(200, "ok");
    await runChecks(service, 2);

    const incident = await Incident.findOne({ serviceId: service._id, source: "manual" });
    expect(incident.status).toBe("open");
  });
});

// ─── Scheduler ───────────────────────────────────────────────────────────────

describe("Disabled monitoring", () => {
  it("skips services with isActive false in the monitoring cycle", async () => {
    const { user } = await seedUser();
    await seedService(user._id, { isActive: false, nextCheckAt: new Date(Date.now() - 1000) });

    mock.onGet(/.*/).reply(200, "ok");

    const result = await runMonitoringCycle();

    expect(result.checked).toBe(0);
    const logs = await HealthLog.find({});
    expect(logs).toHaveLength(0);
  });
});

// ─── SSRF protection ─────────────────────────────────────────────────────────

describe("Private IP and localhost blocking", () => {
  const blocked = [
    "http://localhost/",
    "http://127.0.0.1/",
    "http://192.168.1.1/",
    "http://10.0.0.1/",
    "http://172.16.0.1/",
    "http://169.254.169.254/",
  ];

  test.each(blocked)("blocks %s", async (url) => {
    await expect(validateServiceUrl(url)).rejects.toThrow();
  });
});

describe("IPv6 and DNS-based SSRF protection", () => {
  it("blocks IPv6 loopback [::1]", async () => {
    await expect(validateServiceUrl("http://[::1]/")).rejects.toThrow();
  });

  it("blocks link-local IPv6 [fe80::1]", async () => {
    await expect(validateServiceUrl("http://[fe80::1]/")).rejects.toThrow();
  });
});

describe("Redirect restrictions", () => {
  it("does not follow redirects (records down for 301)", async () => {
    const { user } = await seedUser();
    const service = await seedService(user._id);

    mock.onGet(/.*/).reply(301, null, { Location: "https://example.com/redirected" });

    await performHealthCheck(service);

    const log = await HealthLog.findOne({ serviceId: service._id });
    expect(log.status).toBe("down");
    expect(log.statusCode).toBe(301);
  });
});
