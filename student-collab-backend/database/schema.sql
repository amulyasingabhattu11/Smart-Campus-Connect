-- ============================================
-- Student Collab App - MySQL Schema
-- Run this file to set up your database
-- ============================================

CREATE DATABASE IF NOT EXISTS student_collab;
USE student_collab;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100)  NOT NULL,
  email       VARCHAR(150)  NOT NULL UNIQUE,
  password    VARCHAR(255)  NOT NULL,
  roll_number VARCHAR(20)   NOT NULL UNIQUE,
  year        VARCHAR(20)   NOT NULL,
  branch      VARCHAR(100)  NOT NULL,
  created_at  TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Interests table (lookup)
CREATE TABLE IF NOT EXISTS interests (
  id   INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE
);

-- User interests (many-to-many)
CREATE TABLE IF NOT EXISTS user_interests (
  user_id     INT NOT NULL,
  interest_id INT NOT NULL,
  PRIMARY KEY (user_id, interest_id),
  FOREIGN KEY (user_id)     REFERENCES users(id)     ON DELETE CASCADE,
  FOREIGN KEY (interest_id) REFERENCES interests(id) ON DELETE CASCADE
);

-- Connections table
CREATE TABLE IF NOT EXISTS connections (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  requester_id INT NOT NULL,
  receiver_id  INT NOT NULL,
  status       ENUM('pending','accepted','rejected') DEFAULT 'accepted',
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_connection (requester_id, receiver_id),
  FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (receiver_id)  REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================
-- Seed Data
-- ============================================

INSERT IGNORE INTO interests (name) VALUES
  ('FinTech'), ('AI'), ('GreenTech'), ('HealthTech'), ('EdTech'),
  ('BlockChain'), ('IoT'), ('Cybersecurity'), ('Cloud Computing'),
  ('Data Science'), ('Web Development'), ('Mobile Development');

-- Seed users (passwords are all "pass" bcrypt hashed)
INSERT IGNORE INTO users (name, email, password, roll_number, year, branch) VALUES
  ('John Doe',      'john@example.com',   '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'CS21001', '3rd Year', 'Computer Science'),
  ('Maria Garcia',  'maria@example.com',  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'CS21055', '4th Year', 'Computer Science'),
  ('Sarah Johnson', 'sarah@example.com',  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'CS21002', '3rd Year', 'Computer Science'),
  ('Mike Chen',     'mike@example.com',   '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'IT21015', '2nd Year', 'Information Technology'),
  ('Emily Davis',   'emily@example.com',  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'CS21025', '4th Year', 'Computer Science'),
  ('Priya Sharma',  'priya@example.com',  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'CS21048', '2nd Year', 'Computer Science'),
  ('David Lee',     'david@example.com',  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'EC21019', '3rd Year', 'Electronics'),
  ('Aisha Patel',   'aisha@example.com',  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'CS21033', '1st Year', 'Computer Science'),
  ('Ryan Wilson',   'ryan@example.com',   '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'IT21009', '4th Year', 'Information Technology'),
  ('Sneha Reddy',   'sneha@example.com',  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'CS21061', '2nd Year', 'Computer Science');

-- Seed user interests
INSERT IGNORE INTO user_interests (user_id, interest_id)
SELECT u.id, i.id FROM users u, interests i WHERE
  (u.email='john@example.com'  AND i.name IN ('AI','Data Science','Web Development')) OR
  (u.email='maria@example.com' AND i.name IN ('HealthTech','Data Science','AI')) OR
  (u.email='sarah@example.com' AND i.name IN ('FinTech','BlockChain','Web Development')) OR
  (u.email='mike@example.com'  AND i.name IN ('AI','Cloud Computing','IoT')) OR
  (u.email='emily@example.com' AND i.name IN ('GreenTech','HealthTech','AI')) OR
  (u.email='priya@example.com' AND i.name IN ('EdTech','AI','Mobile Development')) OR
  (u.email='david@example.com' AND i.name IN ('IoT','Cloud Computing','Data Science')) OR
  (u.email='aisha@example.com' AND i.name IN ('Cybersecurity','BlockChain','FinTech')) OR
  (u.email='ryan@example.com'  AND i.name IN ('Web Development','Cloud Computing','Mobile Development')) OR
  (u.email='sneha@example.com' AND i.name IN ('Data Science','GreenTech','AI'));