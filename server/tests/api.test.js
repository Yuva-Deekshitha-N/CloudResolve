const request = require("supertest");
const axios = require("axios");
const MockAdapter = require("axios-mock-adapter");
const app = require("../src/app");
const HealthLog = require("../src/models/HealthLog");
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

// ─── POST /api/services/:id/check ────────────────────────────────────────────

describe("Manual health-check API", () => {
  it("returns 200 with check result for the service owner", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    mock.onGet(/.*/).reply(200, "ok");

    const res = await request(app)
      .post(`/api/services/${service._id}/check`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("operational");
  });

  it("returns 403 when a different user tries to check the service", async () => {
    const { user } = await seedUser();
    const { token: otherToken } = await seedUser();
    const service = await seedService(user._id);

    const res = await request(app)
      .post(`/api/services/${service._id}/check`)
      .set("Authorization", `Bearer ${otherToken}`);

    expect(res.status).toBe(403);
  });

  it("returns 404 for a non-existent service", async () => {
    const { token } = await seedUser();
    const fakeId = "64a1b2c3d4e5f6a7b8c9d0e1";

    const res = await request(app)
      .post(`/api/services/${fakeId}/check`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(404);
  });

  it("returns 400 for an invalid service ID", async () => {
    const { token } = await seedUser();

    const res = await request(app)
      .post("/api/services/not-an-id/check")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(400);
  });

  it("returns 401 without a token", async () => {
    const { user } = await seedUser();
    const service = await seedService(user._id);

    const res = await request(app).post(`/api/services/${service._id}/check`);

    expect(res.status).toBe(401);
  });
});

// ─── GET /api/services/:id/logs ──────────────────────────────────────────────

describe("Health log API", () => {
  it("returns paginated logs for the service owner", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    await HealthLog.create([
      { serviceId: service._id, status: "operational", checkedAt: new Date() },
      { serviceId: service._id, status: "down", checkedAt: new Date() },
    ]);

    const res = await request(app)
      .get(`/api/services/${service._id}/logs`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.logs).toHaveLength(2);
    expect(res.body.data.pagination.total).toBe(2);
  });

  it("returns 403 for cross-user access", async () => {
    const { user } = await seedUser();
    const { token: otherToken } = await seedUser();
    const service = await seedService(user._id);

    const res = await request(app)
      .get(`/api/services/${service._id}/logs`)
      .set("Authorization", `Bearer ${otherToken}`);

    expect(res.status).toBe(403);
  });

  it("returns 404 for a non-existent service", async () => {
    const { token } = await seedUser();
    const fakeId = "64a1b2c3d4e5f6a7b8c9d0e1";

    const res = await request(app)
      .get(`/api/services/${fakeId}/logs`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(404);
  });

  it("returns 400 for an invalid service ID", async () => {
    const { token } = await seedUser();

    const res = await request(app)
      .get("/api/services/not-an-id/logs")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(400);
  });

  it("respects page and limit query params", async () => {
    const { user, token } = await seedUser();
    const service = await seedService(user._id);

    const logs = Array.from({ length: 5 }, (_, i) => ({
      serviceId: service._id,
      status: "operational",
      checkedAt: new Date(Date.now() - i * 1000),
    }));
    await HealthLog.create(logs);

    const res = await request(app)
      .get(`/api/services/${service._id}/logs?page=1&limit=2`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.logs).toHaveLength(2);
    expect(res.body.data.pagination.pages).toBe(3);
  });
});
