CREATE DATABASE IF NOT EXISTS student_portal_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE student_portal_db;

CREATE TABLE IF NOT EXISTS students (
  id INT NOT NULL AUTO_INCREMENT,
  student_name VARCHAR(150) NOT NULL,
  student_id VARCHAR(50) NOT NULL,
  course VARCHAR(100) NOT NULL,
  year_level VARCHAR(30) NOT NULL,
  section VARCHAR(30) NOT NULL,
  email VARCHAR(254) NOT NULL,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  INDEX IX_students_student_id (student_id)
);
