import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config();

const {
  DB_HOST = "127.0.0.1",
  DB_USER = "root",
  DB_PASS = "",
  DB_NAME = "space_invaders",
  DB_PORT = 3306
} = process.env;

const pool = mysql.createPool({
  host: DB_HOST,
  user: DB_USER,
  password: DB_PASS,
  database: DB_NAME,
  port: Number(DB_PORT),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

export async function query(sql, params) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

export default {
  query
};