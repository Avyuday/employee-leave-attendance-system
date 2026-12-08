-- =====================================================================
-- Employee Leave and Attendance Administration System
-- MySQL 8.x / InnoDB   |   Run this file FIRST, then data.sql
-- =====================================================================
CREATE DATABASE IF NOT EXISTS leave_attendance_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE leave_attendance_db;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS attendance;
DROP TABLE IF EXISTS leave_requests;
DROP TABLE IF EXISTS employees;
DROP TABLE IF EXISTS leave_types;
DROP TABLE IF EXISTS departments;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. departments  (parent of employees) --------------------------------
CREATE TABLE departments (
  id               BIGINT       NOT NULL AUTO_INCREMENT,
  department_code  VARCHAR(20)  NOT NULL,
  department_name  VARCHAR(100) NOT NULL,
  location         VARCHAR(150) NOT NULL,
  active           TINYINT(1)   NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_departments_code UNIQUE (department_code)
) ENGINE = InnoDB;

-- 2. employees  (each employee belongs to ONE department) --------------
CREATE TABLE employees (
  id             BIGINT       NOT NULL AUTO_INCREMENT,
  employee_code  VARCHAR(20)  NOT NULL,
  first_name     VARCHAR(50)  NOT NULL,
  last_name      VARCHAR(50)  NOT NULL,
  email          VARCHAR(100) NOT NULL,
  phone          VARCHAR(15)  NULL,
  designation    VARCHAR(100) NOT NULL,
  joining_date   DATE         NOT NULL,
  department_id  BIGINT       NOT NULL,
  status         VARCHAR(10)  NOT NULL DEFAULT 'ACTIVE',
  PRIMARY KEY (id),
  CONSTRAINT uq_employees_code  UNIQUE (employee_code),
  CONSTRAINT uq_employees_email UNIQUE (email),
  CONSTRAINT fk_employees_department FOREIGN KEY (department_id)
    REFERENCES departments (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT ck_employees_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
) ENGINE = InnoDB;
CREATE INDEX idx_employees_department ON employees (department_id);

-- 3. leave_types  (master data) ----------------------------------------
CREATE TABLE leave_types (
  id            BIGINT        NOT NULL AUTO_INCREMENT,
  leave_code    VARCHAR(10)   NOT NULL,
  leave_name    VARCHAR(100)  NOT NULL,
  annual_quota  DECIMAL(5,1)  NOT NULL,
  description   VARCHAR(255)  NULL,
  active        TINYINT(1)    NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT uq_leave_types_code UNIQUE (leave_code),
  CONSTRAINT ck_leave_types_quota CHECK (annual_quota > 0)
) ENGINE = InnoDB;

-- 4. leave_requests  (LINKING entity: employee x leave type) -------------
CREATE TABLE leave_requests (
  id              BIGINT        NOT NULL AUTO_INCREMENT,
  employee_id     BIGINT        NOT NULL,
  leave_type_id   BIGINT        NOT NULL,
  from_date       DATE          NOT NULL,
  to_date         DATE          NOT NULL,
  total_days      DECIMAL(5,1)  NOT NULL,
  reason          VARCHAR(500)  NOT NULL,
  status          VARCHAR(10)   NOT NULL DEFAULT 'PENDING',
  reviewed_by     VARCHAR(100)  NULL,
  review_remarks  VARCHAR(255)  NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_leave_requests_employee FOREIGN KEY (employee_id)
    REFERENCES employees (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_leave_requests_type FOREIGN KEY (leave_type_id)
    REFERENCES leave_types (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT ck_leave_requests_dates CHECK (to_date >= from_date),
  CONSTRAINT ck_leave_requests_days  CHECK (total_days > 0),
  CONSTRAINT ck_leave_requests_status
    CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'))
) ENGINE = InnoDB;
CREATE INDEX idx_leave_requests_employee ON leave_requests (employee_id, from_date, to_date);
CREATE INDEX idx_leave_requests_status   ON leave_requests (status);

-- 5. attendance  (one record per employee per date) ----------------------
CREATE TABLE attendance (
  id                 BIGINT       NOT NULL AUTO_INCREMENT,
  employee_id        BIGINT       NOT NULL,
  attendance_date    DATE         NOT NULL,
  check_in           TIME         NULL,
  check_out          TIME         NULL,
  attendance_status  VARCHAR(20)  NOT NULL,
  remarks            VARCHAR(255) NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_attendance_employee_date UNIQUE (employee_id, attendance_date),
  CONSTRAINT fk_attendance_employee FOREIGN KEY (employee_id)
    REFERENCES employees (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT ck_attendance_status CHECK (attendance_status IN
    ('PRESENT', 'ABSENT', 'HALF_DAY', 'ON_LEAVE', 'WORK_FROM_HOME'))
) ENGINE = InnoDB;
CREATE INDEX idx_attendance_date ON attendance (attendance_date);
