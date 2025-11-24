import request from "supertest";
import app from "../server.js";

// Mockear el módulo de db para pruebas sin MySQL
jest.mock("../db/db.js", () => {
  return {
    query: jest.fn(async (sql, params) => {
      if (sql.startsWith("SELECT")) {
        return [
          { id: 1, name: "Alice", score: 200, created_at: new Date() },
          { id: 2, name: "Bob", score: 150, created_at: new Date() },
        ];
      } else if (sql.startsWith("INSERT")) {
        return { insertId: 123 };
      }
      return [];
    }),
  };
});

describe("API /api/scores", () => {
  it("GET /api/scores should return list of scores", async () => {
    const res = await request(app).get("/api/scores");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it("POST /api/scores should insert a new score", async () => {
    const payload = { name: "Test", score: 999 };
    const res = await request(app).post("/api/scores").send(payload);
    expect([201, 200]).toContain(res.status); // puede devolver 201
    expect(res.body.success).toBe(true);
    expect(res.body.id).toBeDefined();
  });

  it("POST /api/scores with invalid payload should fail", async () => {
    const res = await request(app).post("/api/scores").send({ name: 123, score: "x" });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});