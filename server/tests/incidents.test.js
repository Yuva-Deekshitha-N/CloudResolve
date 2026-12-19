/**
 * Incidents API — end-to-end tests
 * Covers: CRUD, ownership, validation, timeline, status transitions, filters
 */

const request = require("supertest");
const app = require("../src/app");
const Incident = require("../src/models/Incident");
const { connectTestDB, disconnectTestDB, clearCollections, seedUser, seedService } = require("./setup");

beforeAll(async () => { await connectTestDB(); }, 60000);
afterAll(async () => { await disconnectTestDB(); }, 60000);
beforeEach(async () => { await clearCollections(); });

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function seedIncident(userId, serviceId, overrides = {}) {
  return Incident.create({
    userId,
    serviceId,
    title: "Test Incident",
    severity: "medium",
    source: "manual",
    status: "open",
    timeline: [],
    ...overrides,
  });
}

// ─── POST /api/incidents ──────────────────────────────────────────────────────

describe("POST /api/incidents", () => {
  it("creates an incident and returns 201", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    const res = await request(app)
      .post("/api/incidents")
      .set("Authorization", `Bearer ${token}`)
      .send({
        serviceId: service._id.toString(),
        title: "DB is down",
        severity: "critical",
        description: "Database not responding",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.incident.title).toBe("DB is down");
    expect(res.body.data.incident.severity).toBe("critical");
    expect(res.body.data.incident.status).toBe("open");
    expect(res.body.data.incident.source).toBe("manual");
    expect(res.body.data.incident.timeline).toHaveLength(1);
    expect(res.body.data.incident.timeline[0].action).toBe("Incident created");
  });

  it("returns 401 without a token", async () => {
    const { user } = await seedUser();
    const service = await seedService(user._id);

    const res = await request(app)
      .post("/api/incidents")
      .send({ serviceId: service._id.toString(), title: "X", severity: "low" });

    expect(res.status).toBe(401);
  });

  it("returns 400 when serviceId is missing", async () => {
    const { token } = await seedUser();
    const res = await request(app)
      .post("/api/incidents")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "X", severity: "low" });
    expect(res.status).toBe(400);
  });

  it("returns 400 when title is missing", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    const res = await request(app)
      .post("/api/incidents")
      .set("Authorization", `Bearer ${token}`)
      .send({ serviceId: service._id.toString(), severity: "low" });

    expect(res.status).toBe(400);
  });

  it("returns 400 when severity is invalid", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    const res = await request(app)
      .post("/api/incidents")
      .set("Authorization", `Bearer ${token}`)
      .send({ serviceId: service._id.toString(), title: "X", severity: "extreme" });

    expect(res.status).toBe(400);
  });

  it("returns 400 when source is set to automatic manually", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    const res = await request(app)
      .post("/api/incidents")
      .set("Authorization", `Bearer ${token}`)
      .send({
        serviceId: service._id.toString(),
        title: "X",
        severity: "low",
        source: "automatic",
      });

    expect(res.status).toBe(400);
  });

  it("returns 404 when serviceId belongs to another user", async () => {
    const { user: u1 } = await seedUser();
    const { token: t2 } = await seedUser();
    const service = await seedService(u1._id);

    const res = await request(app)
      .post("/api/incidents")
      .set("Authorization", `Bearer ${t2}`)
      .send({ serviceId: service._id.toString(), title: "X", severity: "low" });

    expect(res.status).toBe(404);
  });

  it("returns 400 when title exceeds 150 characters", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    const res = await request(app)
      .post("/api/incidents")
      .set("Authorization", `Bearer ${token}`)
      .send({
        serviceId: service._id.toString(),
        title: "T".repeat(151),
        severity: "low",
      });

    expect(res.status).toBe(400);
  });
});

// ─── GET /api/incidents ───────────────────────────────────────────────────────

describe("GET /api/incidents", () => {
  it("returns only the authenticated user's incidents", async () => {
    const { user: u1, token: t1 } = await seedUser();
    const { user: u2 } = await seedUser();
    const s1 = await seedService(u1._id);
    const s2 = await seedService(u2._id);

    await seedIncident(u1._id, s1._id, { title: "U1 Incident" });
    await seedIncident(u2._id, s2._id, { title: "U2 Incident" });

    const res = await request(app)
      .get("/api/incidents")
      .set("Authorization", `Bearer ${t1}`);

    expect(res.status).toBe(200);
    expect(res.body.data.incidents).toHaveLength(1);
    expect(res.body.data.incidents[0].title).toBe("U1 Incident");
  });

  it("returns 401 without a token", async () => {
    const res = await request(app).get("/api/incidents");
    expect(res.status).toBe(401);
  });

  it("filters by status", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    await seedIncident(user._id, service._id, { status: "open" });
    await seedIncident(user._id, service._id, { status: "resolved" });

    const res = await request(app)
      .get("/api/incidents?status=resolved")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.incidents).toHaveLength(1);
    expect(res.body.data.incidents[0].status).toBe("resolved");
  });

  it("filters by severity", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    await seedIncident(user._id, service._id, { severity: "critical" });
    await seedIncident(user._id, service._id, { severity: "low" });

    const res = await request(app)
      .get("/api/incidents?severity=critical")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.incidents).toHaveLength(1);
    expect(res.body.data.incidents[0].severity).toBe("critical");
  });

  it("filters by source", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    await seedIncident(user._id, service._id, { source: "manual" });
    await seedIncident(user._id, service._id, { source: "automatic" });

    const res = await request(app)
      .get("/api/incidents?source=automatic")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.incidents).toHaveLength(1);
    expect(res.body.data.incidents[0].source).toBe("automatic");
  });

  it("filters by serviceId", async () => {
    const { user, token } = await seedUser();
    const s1 = await seedService(user._id);
    const s2 = await seedService(user._id);

    await seedIncident(user._id, s1._id, { title: "S1 Incident" });
    await seedIncident(user._id, s2._id, { title: "S2 Incident" });

    const res = await request(app)
      .get(`/api/incidents?serviceId=${s1._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.incidents).toHaveLength(1);
    expect(res.body.data.incidents[0].title).toBe("S1 Incident");
  });

  it("searches by title", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    await seedIncident(user._id, service._id, { title: "Database failure" });
    await seedIncident(user._id, service._id, { title: "Network timeout" });

    const res = await request(app)
      .get("/api/incidents?search=Database")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.incidents).toHaveLength(1);
    expect(res.body.data.incidents[0].title).toBe("Database failure");
  });

  it("paginates results correctly", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        seedIncident(user._id, service._id, { title: `Incident ${i}` })
      )
    );

    const res = await request(app)
      .get("/api/incidents?page=1&limit=2")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.incidents).toHaveLength(2);
    expect(res.body.data.pagination.pages).toBe(3);
  });
});

// ─── GET /api/incidents/:id ───────────────────────────────────────────────────

describe("GET /api/incidents/:id", () => {
  it("returns the incident for its owner", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);
    const incident = await seedIncident(user._id, service._id, { title: "My Incident" });

    const res = await request(app)
      .get(`/api/incidents/${incident._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.incident.title).toBe("My Incident");
  });

  it("returns 403/404 for a different user", async () => {
    const { user } = await seedUser();
    const { token: otherToken } = await seedUser();
    const service = await seedService(user._id);
    const incident = await seedIncident(user._id, service._id);

    const res = await request(app)
      .get(`/api/incidents/${incident._id}`)
      .set("Authorization", `Bearer ${otherToken}`);

    expect([403, 404]).toContain(res.status);
  });

  it("returns 404 for a non-existent incident", async () => {
    const { token } = await seedUser();
    const res = await request(app)
      .get("/api/incidents/64a1b2c3d4e5f6a7b8c9d0e1")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(404);
  });

  it("returns 400 for an invalid ObjectId", async () => {
    const { token } = await seedUser();
    const res = await request(app)
      .get("/api/incidents/bad-id")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(400);
  });
});

// ─── PATCH /api/incidents/:id ─────────────────────────────────────────────────

describe("PATCH /api/incidents/:id", () => {
  it("updates status and appends a timeline entry", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);
    const incident = await seedIncident(user._id, service._id);

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "investigating" });

    expect(res.status).toBe(200);
    expect(res.body.data.incident.status).toBe("investigating");
    expect(res.body.data.incident.timeline.length).toBeGreaterThan(0);
  });

  it("sets resolvedAt when status is set to resolved", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);
    const incident = await seedIncident(user._id, service._id);

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "resolved", resolutionNotes: "Fixed the DB." });

    expect(res.status).toBe(200);
    expect(res.body.data.incident.resolvedAt).not.toBeNull();
    expect(res.body.data.incident.resolutionNotes).toBe("Fixed the DB.");
  });

  it("updates severity", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);
    const incident = await seedIncident(user._id, service._id, { severity: "low" });

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ severity: "critical" });

    expect(res.status).toBe(200);
    expect(res.body.data.incident.severity).toBe("critical");
  });

  it("returns 400 for an invalid status value", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);
    const incident = await seedIncident(user._id, service._id);

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "exploded" });

    expect(res.status).toBe(400);
  });

  it("returns 403/404 for a different user", async () => {
    const { user } = await seedUser();
    const { token: otherToken } = await seedUser();
    const service = await seedService(user._id);
    const incident = await seedIncident(user._id, service._id);

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}`)
      .set("Authorization", `Bearer ${otherToken}`)
      .send({ status: "resolved" });

    expect([403, 404]).toContain(res.status);
  });

  it("returns 400 when resolutionNotes exceeds 1000 characters", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);
    const incident = await seedIncident(user._id, service._id);

    const res = await request(app)
      .patch(`/api/incidents/${incident._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ resolutionNotes: "N".repeat(1001) });

    expect(res.status).toBe(400);
  });
});

// ─── DELETE /api/incidents/:id ────────────────────────────────────────────────

describe("DELETE /api/incidents/:id", () => {
  it("deletes the incident and returns 200", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);
    const incident = await seedIncident(user._id, service._id);

    const res = await request(app)
      .delete(`/api/incidents/${incident._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const gone = await Incident.findById(incident._id);
    expect(gone).toBeNull();
  });

  it("returns 403/404 for a different user", async () => {
    const { user } = await seedUser();
    const { token: otherToken } = await seedUser();
    const service = await seedService(user._id);
    const incident = await seedIncident(user._id, service._id);

    const res = await request(app)
      .delete(`/api/incidents/${incident._id}`)
      .set("Authorization", `Bearer ${otherToken}`);

    expect([403, 404]).toContain(res.status);
  });

  it("returns 404 for a non-existent incident", async () => {
    const { token } = await seedUser();
    const res = await request(app)
      .delete("/api/incidents/64a1b2c3d4e5f6a7b8c9d0e1")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(404);
  });

  it("returns 401 without a token", async () => {
    const { user } = await seedUser();
    const service = await seedService(user._id);
    const incident = await seedIncident(user._id, service._id);

    const res = await request(app).delete(`/api/incidents/${incident._id}`);
    expect(res.status).toBe(401);
  });
});
