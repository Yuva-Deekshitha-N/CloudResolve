/**
 * Dashboard API — end-to-end tests
 * Covers: summary, trends, auth guards, data isolation
 */

const request = require("supertest");
const app = require("../src/app");
const HealthLog = require("../src/models/HealthLog");
const Incident = require("../src/models/Incident");
const { connectTestDB, disconnectTestDB, clearCollections, seedUser, seedService } = require("./setup");

beforeAll(async () => { await connectTestDB(); }, 60000);
afterAll(async () => { await disconnectTestDB(); }, 60000);
beforeEach(async () => { await clearCollections(); });

// ─── GET /api/dashboard/summary ───────────────────────────────────────────────

describe("GET /api/dashboard/summary", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app).get("/api/dashboard/summary");
    expect(res.status).toBe(401);
  });

  it("returns zeroed summary for a new user with no data", async () => {
    const { token } = await seedUser();

    const res = await request(app)
      .get("/api/dashboard/summary")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.totalServices).toBe(0);
    expect(res.body.data.totalIncidents).toBe(0);
    expect(res.body.data.openIncidents).toBe(0);
    expect(res.body.data.uptimePercentage).toBeNull();
    expect(res.body.data.avgResponseTime).toBeNull();
    expect(res.body.data.mttrMinutes).toBeNull();
    expect(res.body.data.recentIncidents).toHaveLength(0);
  });

  it("counts services and incidents correctly", async () => {
    const { user, token } = await seedUser();
    const s1 = await seedService(user._id, { status: "operational" });
    const s2 = await seedService(user._id, { status: "down" });

    await Incident.create({
      userId: user._id, serviceId: s1._id,
      title: "Inc 1", severity: "high", source: "manual", status: "open", timeline: [],
    });
    await Incident.create({
      userId: user._id, serviceId: s2._id,
      title: "Inc 2", severity: "low", source: "manual", status: "resolved",
      resolvedAt: new Date(), timeline: [],
    });

    const res = await request(app)
      .get("/api/dashboard/summary")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.totalServices).toBe(2);
    expect(res.body.data.totalIncidents).toBe(2);
    expect(res.body.data.openIncidents).toBe(1);
  });

  it("calculates uptimePercentage from health logs", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    await HealthLog.create([
      { serviceId: service._id, status: "operational", checkedAt: new Date() },
      { serviceId: service._id, status: "operational", checkedAt: new Date() },
      { serviceId: service._id, status: "down", checkedAt: new Date() },
      { serviceId: service._id, status: "down", checkedAt: new Date() },
    ]);

    const res = await request(app)
      .get("/api/dashboard/summary")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.uptimePercentage).toBe(50);
  });

  it("counts degraded checks as available for uptime", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    // 1 degraded only → 100%
    await HealthLog.create([
      { serviceId: service._id, status: "degraded", checkedAt: new Date() },
    ]);

    const res = await request(app)
      .get("/api/dashboard/summary")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.uptimePercentage).toBe(100);
  });

  it("uptime: 3 operational + 2 degraded + 5 down = 50%", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    await HealthLog.create([
      { serviceId: service._id, status: "operational", checkedAt: new Date() },
      { serviceId: service._id, status: "operational", checkedAt: new Date() },
      { serviceId: service._id, status: "operational", checkedAt: new Date() },
      { serviceId: service._id, status: "degraded",   checkedAt: new Date() },
      { serviceId: service._id, status: "degraded",   checkedAt: new Date() },
      { serviceId: service._id, status: "down",       checkedAt: new Date() },
      { serviceId: service._id, status: "down",       checkedAt: new Date() },
      { serviceId: service._id, status: "down",       checkedAt: new Date() },
      { serviceId: service._id, status: "down",       checkedAt: new Date() },
      { serviceId: service._id, status: "down",       checkedAt: new Date() },
    ]);

    const res = await request(app)
      .get("/api/dashboard/summary")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.uptimePercentage).toBe(50);
  });

  it("uptime: 5 down only = 0%", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    await HealthLog.create([
      { serviceId: service._id, status: "down", checkedAt: new Date() },
      { serviceId: service._id, status: "down", checkedAt: new Date() },
      { serviceId: service._id, status: "down", checkedAt: new Date() },
      { serviceId: service._id, status: "down", checkedAt: new Date() },
      { serviceId: service._id, status: "down", checkedAt: new Date() },
    ]);

    const res = await request(app)
      .get("/api/dashboard/summary")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.uptimePercentage).toBe(0);
  });

  it("uptime: no health logs returns null", async () => {
    const { user, token } = await seedUser();
    await seedService(user._id);

    const res = await request(app)
      .get("/api/dashboard/summary")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.uptimePercentage).toBeNull();
  });

  it("calculates avgResponseTime from health logs", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    await HealthLog.create([
      { serviceId: service._id, status: "operational", responseTime: 100, checkedAt: new Date() },
      { serviceId: service._id, status: "operational", responseTime: 300, checkedAt: new Date() },
    ]);

    const res = await request(app)
      .get("/api/dashboard/summary")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.avgResponseTime).toBe(200);
  });

  it("returns recentIncidents limited to 5", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    await Promise.all(
      Array.from({ length: 7 }, (_, i) =>
        Incident.create({
          userId: user._id, serviceId: service._id,
          title: `Incident ${i}`, severity: "low",
          source: "manual", status: "open", timeline: [],
        })
      )
    );

    const res = await request(app)
      .get("/api/dashboard/summary")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.recentIncidents).toHaveLength(5);
  });

  it("does not include another user's data", async () => {
    const { user: u1, token: t1 } = await seedUser();
    const { user: u2 } = await seedUser();
    const s2 = await seedService(u2._id);

    await Incident.create({
      userId: u2._id, serviceId: s2._id,
      title: "Other user incident", severity: "critical",
      source: "manual", status: "open", timeline: [],
    });

    const res = await request(app)
      .get("/api/dashboard/summary")
      .set("Authorization", `Bearer ${t1}`);

    expect(res.status).toBe(200);
    expect(res.body.data.totalServices).toBe(0);
    expect(res.body.data.totalIncidents).toBe(0);
  });

  it("calculates serviceStatusDistribution correctly", async () => {
    const { user, token } = await seedUser();
    await seedService(user._id, { status: "operational" });
    await seedService(user._id, { status: "operational" });
    await seedService(user._id, { status: "down" });

    const res = await request(app)
      .get("/api/dashboard/summary")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.serviceStatusDistribution.operational).toBe(2);
    expect(res.body.data.serviceStatusDistribution.down).toBe(1);
  });

  it("calculates mttrMinutes for resolved incidents", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    const createdAt = new Date(Date.now() - 60 * 60 * 1000); // 1 hour ago
    const resolvedAt = new Date();

    await Incident.create({
      userId: user._id, serviceId: service._id,
      title: "Resolved", severity: "high",
      source: "manual", status: "resolved",
      createdAt, resolvedAt, timeline: [],
    });

    const res = await request(app)
      .get("/api/dashboard/summary")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    // MTTR should be approximately 60 minutes
    expect(res.body.data.mttrMinutes).toBeGreaterThan(55);
    expect(res.body.data.mttrMinutes).toBeLessThan(65);
  });
});

// ─── GET /api/dashboard/trends ────────────────────────────────────────────────

describe("GET /api/dashboard/trends", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app).get("/api/dashboard/trends");
    expect(res.status).toBe(401);
  });

  it("returns empty trends for a new user", async () => {
    const { token } = await seedUser();

    const res = await request(app)
      .get("/api/dashboard/trends")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.healthTrends).toHaveLength(0);
    expect(res.body.data.incidentTrends).toHaveLength(0);
    expect(res.body.data.period).toBe("7d");
  });

  it("returns 30d period when days=30 is passed", async () => {
    const { token } = await seedUser();

    const res = await request(app)
      .get("/api/dashboard/trends?days=30")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.period).toBe("30d");
  });

  it("defaults to 7d for unknown days param", async () => {
    const { token } = await seedUser();

    const res = await request(app)
      .get("/api/dashboard/trends?days=999")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.period).toBe("7d");
  });

  it("aggregates health logs by date", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    await HealthLog.create([
      { serviceId: service._id, status: "operational", responseTime: 100, checkedAt: new Date() },
      { serviceId: service._id, status: "down", responseTime: null, checkedAt: new Date() },
    ]);

    const res = await request(app)
      .get("/api/dashboard/trends")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.healthTrends.length).toBeGreaterThan(0);
    const today = res.body.data.healthTrends[0];
    expect(today.total).toBe(2);
    expect(today.available).toBe(1);
  });

  it("trends: degraded check counts as available", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    await HealthLog.create([
      { serviceId: service._id, status: "degraded", responseTime: 3250, checkedAt: new Date() },
    ]);

    const res = await request(app)
      .get("/api/dashboard/trends")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    const today = res.body.data.healthTrends[0];
    expect(today.total).toBe(1);
    expect(today.available).toBe(1);
    expect(today.uptimePercentage).toBe(100);
  });

  it("does not include another user's health logs in trends", async () => {
    const { token: t1 } = await seedUser();
    const { user: u2 } = await seedUser();
    const s2 = await seedService(u2._id);

    await HealthLog.create([
      { serviceId: s2._id, status: "operational", checkedAt: new Date() },
    ]);

    const res = await request(app)
      .get("/api/dashboard/trends")
      .set("Authorization", `Bearer ${t1}`);

    expect(res.status).toBe(200);
    expect(res.body.data.healthTrends).toHaveLength(0);
  });
});
