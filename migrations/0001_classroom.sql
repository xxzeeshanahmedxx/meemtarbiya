CREATE TABLE accounts (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  salt TEXT NOT NULL,
  hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'teacher')),
  course_id TEXT,
  CHECK (role = 'student' OR course_id IS NOT NULL)
);
CREATE UNIQUE INDEX assigned_teacher ON accounts(course_id) WHERE role = 'teacher';

CREATE TABLE sessions (digest TEXT PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE INDEX account_sessions ON sessions(account_id);
CREATE TABLE resets (digest TEXT PRIMARY KEY, account_id INTEGER NOT NULL UNIQUE REFERENCES accounts(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE class_sessions (
  course_id TEXT PRIMARY KEY,
  starts INTEGER NOT NULL,
  ended INTEGER NOT NULL DEFAULT 0,
  room_name TEXT,
  room_url TEXT
);
CREATE TABLE auth_attempts (source TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);
