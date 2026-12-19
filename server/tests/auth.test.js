/**
 * Auth API — end-to-end tests
 * Covers: register, login, /me, validation, duplicates, auth guards
 */

const request = require("supertest");
const app = require("../src/app");
const { connectTestDB, disconnectTestDB, clearCollections, seedUser } = require("./setup");

beforeAll(async () => { await connectTestDB(); }, 60000);
afterAll(async () => { await disconnectTestDB(); }, 60000);
beforeEach(async () => { await clearCollections(); });

// ─── POST /api/auth/register ──────────────────────────────────────────────────

describe("POST /api/auth/register", () => {
  it("creates a new user and returns 201 with token", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Alice",
      email: "alice@example.com",
      password: "Password1!",
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe("alice@example.com");
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it("returns 409 when email is already registered", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Alice",
      email: "alice@example.com",
      password: "Password1!",
    });

    const res = await request(app).post("/api/auth/register").send({
      name: "Alice Again",
      email: "alice@example.com",
      password: "Password1!",
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it("returns 400 when name is missing", async () => {
    const res = await request(app).post("/api/auth/register").send({
      email: "bob@example.com",
      password: "Password1!",
    });
    expect(res.status).toBe(400);
  });

  it("returns 400 when email is invalid", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Bob",
      email: "not-an-email",
      password: "Password1!",
    });
    expect(res.status).toBe(400);
  });

  it("returns 400 when password is too short (< 8 chars)", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Bob",
      email: "bob@example.com",
      password: "abc",
    });
    expect(res.status).toBe(400);
  });

  it("returns 400 when password exceeds 72 bytes", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Bob",
      email: "bob@example.com",
      password: "A".repeat(73),
    });
    expect(res.status).toBe(400);
  });

  it("returns 400 when body is empty", async () => {
    const res = await request(app).post("/api/auth/register").send({});
    expect(res.status).toBe(400);
  });

  it("does not expose passwordHash in the response", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Alice",
      email: "alice@example.com",
      password: "Password1!",
    });
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });
});

// ─── POST /api/auth/login ─────────────────────────────────────────────────────

describe("POST /api/auth/login", () => {
  beforeEach(async () => {
    await request(app).post("/api/auth/register").send({
      name: "Alice",
      email: "alice@example.com",
      password: "Password1!",
    });
  });

  it("returns 200 with token on valid credentials", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: "alice@example.com",
      password: "Password1!",
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe("alice@example.com");
  });

  it("returns 401 on wrong password", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: "alice@example.com",
      password: "WrongPassword!",
    });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("returns 401 on non-existent email", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: "nobody@example.com",
      password: "Password1!",
    });
    expect(res.status).toBe(401);
  });

  it("returns 400 when email is missing", async () => {
    const res = await request(app).post("/api/auth/login").send({
      password: "Password1!",
    });
    expect(res.status).toBe(400);
  });

  it("returns 400 when password is missing", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: "alice@example.com",
    });
    expect(res.status).toBe(400);
  });

  it("does not expose passwordHash in the response", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: "alice@example.com",
      password: "Password1!",
    });
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });
});

// ─── GET /api/auth/me ─────────────────────────────────────────────────────────

describe("GET /api/auth/me", () => {
  it("returns 200 with user profile for authenticated user", async () => {
    const { token } = await seedUser();

    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBeTruthy();
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it("returns 401 without a token", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });

  it("returns 401 with a malformed token", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer not.a.valid.token");
    expect(res.status).toBe(401);
  });

  it("returns 401 with an expired/tampered token", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer eyJhbGciOiJIUzI1NiJ9.eyJpZCI6ImZha2UifQ.invalidsig");
    expect(res.status).toBe(401);
  });
});
