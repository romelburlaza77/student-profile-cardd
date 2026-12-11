import "dotenv/config";
import express from "express";
import mysql from "mysql2/promise";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const port = Number(process.env.API_PORT || 3001);
const dbPort = Number(process.env.DB_PORT || 3306);
const dbName = process.env.DB_NAME || "student_portal_db";
const tableName = process.env.DB_TABLE || "students";

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("API_PORT must be a valid TCP port.");
}

if (!Number.isInteger(dbPort) || dbPort < 1 || dbPort > 65535) {
  throw new Error("DB_PORT must be a valid TCP port.");
}

if (!/^[A-Za-z0-9_]+$/.test(tableName)) {
  throw new Error("DB_TABLE may contain only letters, numbers, and underscores.");
}

const table = `\`${tableName}\``;
const pool = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: dbPort,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: dbName,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

const columns =
  "id, student_name, student_id, course, year_level, section, email";

function mapStudent(row) {
  return {
    id: row.id,
    name: row.student_name,
    studentId: row.student_id,
    course: row.course,
    yearLevel: row.year_level,
    section: row.section,
    email: row.email,
  };
}

function readStudentInput(body) {
  const fields = ["name", "studentId", "course", "yearLevel", "section", "email"];
  if (
    typeof body !== "object" ||
    body === null ||
    fields.some(
      (field) =>
        typeof body[field] !== "string" ||
        body[field].trim().length === 0
    )
  ) {
    const error = new Error("Please complete all student fields.");
    error.statusCode = 400;
    throw error;
  }

  return {
    student_name: body.name.trim(),
    student_id: body.studentId.trim(),
    course: body.course.trim(),
    year_level: body.yearLevel.trim(),
    section: body.section.trim(),
    email: body.email.trim(),
  };
}

function reportError(response, error) {
  console.error(error);
  const status =
    error !== null && Number.isInteger(error.statusCode)
      ? error.statusCode
      : 500;
  response.status(status).json({
    error: error instanceof Error ? error.message : "The request failed.",
  });
}

export const app = express();
app.use(express.json());

app.get("/api/students", async (_request, response) => {
  try {
    const [rows] = await pool.query(
      `SELECT ${columns} FROM ${table} WHERE is_deleted = 0 ORDER BY id`
    );
    response.json(rows.map(mapStudent));
  } catch (error) {
    reportError(response, error);
  }
});

app.post("/api/students", async (request, response) => {
  try {
    const student = readStudentInput(request.body);
    const [result] = await pool.execute(
      `INSERT INTO ${table} (student_name, student_id, course, year_level, section, email, is_deleted)
       VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [
        student.student_name,
        student.student_id,
        student.course,
        student.year_level,
        student.section,
        student.email,
      ]
    );
    const [rows] = await pool.execute(
      `SELECT ${columns} FROM ${table} WHERE id = ?`,
      [result.insertId]
    );
    response.status(201).json(mapStudent(rows[0]));
  } catch (error) {
    reportError(response, error);
  }
});

app.put("/api/students/:id", async (request, response) => {
  try {
    const id = Number(request.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
      const error = new Error("Invalid student ID.");
      error.statusCode = 400;
      throw error;
    }

    const student = readStudentInput(request.body);
    await pool.execute(
      `UPDATE ${table}
       SET student_name = ?, student_id = ?, course = ?, year_level = ?, section = ?, email = ?
       WHERE id = ? AND is_deleted = 0`,
      [
        student.student_name,
        student.student_id,
        student.course,
        student.year_level,
        student.section,
        student.email,
        id,
      ]
    );
    const [rows] = await pool.execute(
      `SELECT ${columns} FROM ${table} WHERE id = ? AND is_deleted = 0`,
      [id]
    );
    if (rows.length === 0) {
      const error = new Error("Student not found.");
      error.statusCode = 404;
      throw error;
    }

    response.json(mapStudent(rows[0]));
  } catch (error) {
    reportError(response, error);
  }
});

app.delete("/api/students/:id", async (request, response) => {
  try {
    const id = Number(request.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
      const error = new Error("Invalid student ID.");
      error.statusCode = 400;
      throw error;
    }

    const [result] = await pool.execute(
      `UPDATE ${table} SET is_deleted = 1 WHERE id = ? AND is_deleted = 0`,
      [id]
    );
    if (result.affectedRows === 0) {
      const error = new Error("Student not found.");
      error.statusCode = 404;
      throw error;
    }

    response.json({ success: true });
  } catch (error) {
    reportError(response, error);
  }
});

app.use((error, _request, response, _next) => {
  reportError(response, error);
});

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  app.listen(port, "0.0.0.0", () => {
    console.log(
      `Student API listening on port ${port}; database: ${dbName}.${tableName}`
    );
  });
}
