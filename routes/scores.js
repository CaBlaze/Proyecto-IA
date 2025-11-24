import express from "express";
import db from "../db/db.js";

const router = express.Router();

// Obtener top scores (limit opcional)
router.get("/", async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const rows = await db.query(
      "SELECT id, name, score, created_at FROM high_scores ORDER BY score DESC, created_at ASC LIMIT ?",
      [limit]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error("GET /api/scores error:", err);
    res.status(500).json({ success: false, error: "DB error" });
  }
});

// Añadir una nueva puntuación
router.post("/", async (req, res) => {
  try {
    const { name, score } = req.body;
    if (typeof name !== "string" || typeof score !== "number") {
      return res.status(400).json({ success: false, error: "Invalid payload" });
    }
    const result = await db.query("INSERT INTO high_scores (name, score) VALUES (?, ?)", [name, score]);
    res.status(201).json({ success: true, id: result.insertId });
  } catch (err) {
    console.error("POST /api/scores error:", err);
    res.status(500).json({ success: false, error: "DB error" });
  }
});

export default router;