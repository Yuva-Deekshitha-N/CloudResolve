/**
 * Services API — end-to-end tests
 * Covers: CRUD, ownership enforcement, validation, pagination, search
 */

const request = require("supertest");
const app = require("../src/app");
const Service = require("../src/models/Service");
const { connectTestDB, disconnectTestDB, clearCollections, seedUser, seedService } = require("./setup");

beforeAll(async () => { await connectTestDB(); }, 60000);
afterAll(async () => { await disconnectTestDB(); }, 60000);
beforeEach(async () => { await clearCollections(); });

// ─── POST /api/services ───────────────────────────────────────────────────────

describe("POST /api/services", () => {
  it("creates a service and returns 201", async () => {
    const { token } = await seedUser();

    const res = await request(app)
      .post("/api/services")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "My API", url: "https://example.com", checkIntervalMinutes: 5 });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.service.name).toBe("My API");
    expect(res.body.data.service.url).toBe("https://example.com");
    expect(res.body.data.service.status).toBe("unknown");
  });

  it("returns 401 without a token", async () => {
    const res = await request(app)
      .post("/api/services")
      .send({ name: "My API", url: "https://example.com" });
    expect(res.status).toBe(401);
  });

  it("returns 400 when name is missing", async () => {
    const { token } = await seedUser();
    const res = await request(app)
      .post("/api/services")
      .set("Authorization", `Bearer ${token}`)
      .send({ url: "https://example.com" });
    expect(res.status).toBe(400);
  });

  it("returns 400 when url is missing", async () => {
    const { token } = await seedUser();
    const res = await request(app)
      .post("/api/services")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "My API" });
    expect(res.status).toBe(400);
  });

  it("returns 400 when checkIntervalMinutes is out of range", async () => {
    const { token } = await seedUser();
    const res = await request(app)
      .post("/api/services")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "My API", url: "https://example.com", checkIntervalMinutes: 0 });
    expect(res.status).toBe(400);
  });

  it("returns 400 when name exceeds 100 characters", async () => {
    const { token } = await seedUser();
    const res = await request(app)
      .post("/api/services")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "A".repeat(101), url: "https://example.com" });
    expect(res.status).toBe(400);
  });

  it("returns 400 when description exceeds 300 characters", async () => {
    const { token } = await seedUser();
    const res = await request(app)
      .post("/api/services")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "My API", url: "https://example.com", description: "D".repeat(301) });
    expect(res.status).toBe(400);
  });

  it("enforces max 20 services per user", async () => {
    const { user, token } = await seedUser();

    await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        Service.create({
          userId: user._id,
          name: `Service ${i}`,
          url: "https://example.com",
          checkIntervalMinutes: 5,
        })
      )
    );

    const res = await request(app)
      .post("/api/services")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "One Too Many", url: "https://example.com" });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/maximum/i);
  });
});

// ─── GET /api/services ────────────────────────────────────────────────────────

describe("GET /api/services", () => {
  it("returns only the authenticated user's services", async () => {
    const { user: u1, token: t1 } = await seedUser();
    const { user: u2 } = await seedUser();

    await seedService(u1._id, { name: "User1 Service" });
    await seedService(u2._id, { name: "User2 Service" });

    const res = await request(app)
      .get("/api/services")
      .set("Authorization", `Bearer ${t1}`);

    expect(res.status).toBe(200);
    expect(res.body.data.services).toHaveLength(1);
    expect(res.body.data.services[0].name).toBe("User1 Service");
  });

  it("returns 401 without a token", async () => {
    const res = await request(app).get("/api/services");
    expect(res.status).toBe(401);
  });

  it("returns empty array when user has no services", async () => {
    const { token } = await seedUser();
    const res = await request(app)
      .get("/api/services")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.services).toHaveLength(0);
    expect(res.body.data.pagination.total).toBe(0);
  });

  it("filters by status query param", async () => {
    const { user, token } = await seedUser();
    await seedService(user._id, { name: "Up", status: "operational" });
    await seedService(user._id, { name: "Down", status: "down" });

    const res = await request(app)
      .get("/api/services?status=operational")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.services).toHaveLength(1);
    expect(res.body.data.services[0].name).toBe("Up");
  });

  it("filters by search query param (name match)", async () => {
    const { user, token } = await seedUser();
    await seedService(user._id, { name: "Alpha Service" });
    await seedService(user._id, { name: "Beta Service" });

    const res = await request(app)
      .get("/api/services?search=Alpha")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.services).toHaveLength(1);
    expect(res.body.data.services[0].name).toBe("Alpha Service");
  });

  it("paginates results correctly", async () => {
    const { user, token } = await seedUser();
    await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        seedService(user._id, { name: `Service ${i}` })
      )
    );

    const res = await request(app)
      .get("/api/services?page=1&limit=2")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.services).toHaveLength(2);
    expect(res.body.data.pagination.pages).toBe(3);
    expect(res.body.data.pagination.total).toBe(5);
  });
});

// ─── GET /api/services/:id ────────────────────────────────────────────────────

describe("GET /api/services/:id", () => {
  it("returns the service for its owner", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id, { name: "My Service" });

    const res = await request(app)
      .get(`/api/services/${service._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.service.name).toBe("My Service");
  });

  it("returns 403 for a different user", async () => {
    const { user } = await seedUser();
    const { token: otherToken } = await seedUser();
    const service = await seedService(user._id);

    const res = await request(app)
      .get(`/api/services/${service._id}`)
      .set("Authorization", `Bearer ${otherToken}`);

    expect(res.status).toBe(403);
  });

  it("returns 404 for a non-existent service", async () => {
    const { token } = await seedUser();
    const res = await request(app)
      .get("/api/services/64a1b2c3d4e5f6a7b8c9d0e1")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(404);
  });

  it("returns 400 for an invalid ObjectId", async () => {
    const { token } = await seedUser();
    const res = await request(app)
      .get("/api/services/not-an-id")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(400);
  });

  it("returns 401 without a token", async () => {
    const { user } = await seedUser();
    const service = await seedService(user._id);
    const res = await request(app).get(`/api/services/${service._id}`);
    expect(res.status).toBe(401);
  });
});

// ─── PATCH /api/services/:id ──────────────────────────────────────────────────

describe("PATCH /api/services/:id", () => {
  it("updates allowed fields and returns 200", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id, { name: "Old Name" });

    const res = await request(app)
      .patch(`/api/services/${service._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "New Name", checkIntervalMinutes: 10 });

    expect(res.status).toBe(200);
    expect(res.body.data.service.name).toBe("New Name");
    expect(res.body.data.service.checkIntervalMinutes).toBe(10);
  });

  it("toggles isActive to false", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id, { isActive: true });

    const res = await request(app)
      .patch(`/api/services/${service._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ isActive: false });

    expect(res.status).toBe(200);
    expect(res.body.data.service.isActive).toBe(false);
  });

  it("returns 403 for a different user", async () => {
    const { user } = await seedUser();
    const { token: otherToken } = await seedUser();
    const service = await seedService(user._id);

    const res = await request(app)
      .patch(`/api/services/${service._id}`)
      .set("Authorization", `Bearer ${otherToken}`)
      .send({ name: "Hacked" });

    expect(res.status).toBe(403);
  });

  it("returns 404 for a non-existent service", async () => {
    const { token } = await seedUser();
    const res = await request(app)
      .patch("/api/services/64a1b2c3d4e5f6a7b8c9d0e1")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "X" });
    expect(res.status).toBe(404);
  });

  it("returns 400 for an invalid ObjectId", async () => {
    const { token } = await seedUser();
    const res = await request(app)
      .patch("/api/services/bad-id")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "X" });
    expect(res.status).toBe(400);
  });

  it("returns 400 when checkIntervalMinutes exceeds 60", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    const res = await request(app)
      .patch(`/api/services/${service._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ checkIntervalMinutes: 61 });

    expect(res.status).toBe(400);
  });
});

// ─── DELETE /api/services/:id ─────────────────────────────────────────────────

describe("DELETE /api/services/:id", () => {
  it("deletes the service and returns 200", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    const res = await request(app)
      .delete(`/api/services/${service._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const gone = await Service.findById(service._id);
    expect(gone).toBeNull();
  });

  it("returns 403 for a different user", async () => {
    const { user } = await seedUser();
    const { token: otherToken } = await seedUser();
    const service = await seedService(user._id);

    const res = await request(app)
      .delete(`/api/services/${service._id}`)
      .set("Authorization", `Bearer ${otherToken}`);

    expect(res.status).toBe(403);
  });

  it("returns 404 for a non-existent service", async () => {
    const { token } = await seedUser();
    const res = await request(app)
      .delete("/api/services/64a1b2c3d4e5f6a7b8c9d0e1")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(404);
  });

  it("returns 400 for an invalid ObjectId", async () => {
    const { token } = await seedUser();
    const res = await request(app)
      .delete("/api/services/bad-id")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(400);
  });

  it("returns 401 without a token", async () => {
    const { user } = await seedUser();
    const service = await seedService(user._id);
    const res = await request(app).delete(`/api/services/${service._id}`);
    expect(res.status).toBe(401);
  });
});
