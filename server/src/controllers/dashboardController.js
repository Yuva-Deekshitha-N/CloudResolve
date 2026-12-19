const Service = require("../models/Service");
const Incident = require("../models/Incident");
const HealthLog = require("../models/HealthLog");

const getPeriodStart = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
};

// GET /api/dashboard/summary
const getSummary = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [services, incidents, recentIncidents] = await Promise.all([
      Service.find({ userId }),
      Incident.find({ userId }),
      Incident.find({ userId })
        .sort({ createdAt: -1 })
        .limit(5)
        .select("title severity status source createdAt resolvedAt serviceId"),
    ]);

    const serviceIds = services.map((s) => s._id);

    // Uptime: operational + degraded checks count as available
    const [totalLogs, availableLogs] = await Promise.all([
      HealthLog.countDocuments({
        serviceId: { $in: serviceIds },
        status: { $in: ["operational", "degraded", "down"] },
      }),
      HealthLog.countDocuments({
        serviceId: { $in: serviceIds },
        status: { $in: ["operational", "degraded"] },
      }),
    ]);

    const uptimePercentage =
      totalLogs === 0 ? null : parseFloat(((availableLogs / totalLogs) * 100).toFixed(2));

    // Average response time across all services
    const rtAgg = await HealthLog.aggregate([
      {
        $match: {
          serviceId: { $in: serviceIds },
          responseTime: { $ne: null },
        },
      },
      { $group: { _id: null, avg: { $avg: "$responseTime" } } },
    ]);
    const avgResponseTime =
      rtAgg.length === 0 ? null : parseFloat(rtAgg[0].avg.toFixed(2));

    // Mean time to resolve (ms → minutes)
    const resolvedIncidents = incidents.filter(
      (i) => i.status === "resolved" && i.resolvedAt
    );
    const mttr =
      resolvedIncidents.length === 0
        ? null
        : parseFloat(
            (
              resolvedIncidents.reduce(
                (sum, i) => sum + (i.resolvedAt - i.createdAt),
                0
              ) /
              resolvedIncidents.length /
              60000
            ).toFixed(2)
          );

    // Service status distribution
    const statusCounts = { unknown: 0, operational: 0, degraded: 0, down: 0 };
    for (const s of services) statusCounts[s.status]++;

    // Incident severity distribution
    const severityCounts = { critical: 0, high: 0, medium: 0, low: 0 };
    for (const i of incidents) severityCounts[i.severity]++;

    res.status(200).json({
      success: true,
      message: "Dashboard summary retrieved successfully",
      data: {
        totalServices: services.length,
        totalIncidents: incidents.length,
        openIncidents: incidents.filter((i) => i.status !== "resolved").length,
        uptimePercentage,
        avgResponseTime,
        mttrMinutes: mttr,
        serviceStatusDistribution: statusCounts,
        incidentSeverityDistribution: severityCounts,
        recentIncidents,
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/dashboard/trends?days=7|30
const getTrends = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const days = req.query.days === "30" ? 30 : 7;
    const since = getPeriodStart(days);

    const services = await Service.find({ userId }).select("_id");
    const serviceIds = services.map((s) => s._id);

    const [healthTrends, incidentTrends] = await Promise.all([
      HealthLog.aggregate([
        {
          $match: {
            serviceId: { $in: serviceIds },
            checkedAt: { $gte: since },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$checkedAt" } },
            total: { $sum: 1 },
            available: {
              $sum: {
                $cond: [
                  { $in: ["$status", ["operational", "degraded"]] },
                  1,
                  0,
                ],
              },
            },
            avgResponseTime: { $avg: "$responseTime" },
          },
        },
        { $sort: { _id: 1 } },
        {
          $project: {
            date: "$_id",
            _id: 0,
            total: 1,
            available: 1,
            uptimePercentage: {
              $cond: [
                { $eq: ["$total", 0] },
                null,
                {
                  $round: [
                    { $multiply: [{ $divide: ["$available", "$total"] }, 100] },
                    2,
                  ],
                },
              ],
            },
            avgResponseTime: { $round: ["$avgResponseTime", 2] },
          },
        },
      ]),
      Incident.aggregate([
        {
          $match: {
            userId,
            createdAt: { $gte: since },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            total: { $sum: 1 },
            resolved: {
              $sum: { $cond: [{ $eq: ["$status", "resolved"] }, 1, 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
        { $project: { date: "$_id", _id: 0, total: 1, resolved: 1 } },
      ]),
    ]);

    res.status(200).json({
      success: true,
      message: "Dashboard trends retrieved successfully",
      data: {
        period: `${days}d`,
        since: since.toISOString(),
        healthTrends,
        incidentTrends,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getSummary, getTrends };
