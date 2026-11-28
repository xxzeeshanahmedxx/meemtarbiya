-- Keep login IDs, enrollments, password hashes, recovery links and sessions from v1.
ALTER TABLE accounts RENAME TO old_accounts;
ALTER TABLE sessions RENAME TO old_sessions;
ALTER TABLE resets RENAME TO old_resets;

CREATE TABLE accounts (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  salt TEXT NOT NULL, hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('student','teacher','staff')),
  course_id TEXT REFERENCES courses(id), faculty_id TEXT REFERENCES faculty(id),
  is_demo INTEGER NOT NULL DEFAULT 0,
  CHECK((role='teacher')=(faculty_id IS NOT NULL)),
  CHECK(role!='staff' OR course_id IS NULL)
);
CREATE TABLE sessions (digest TEXT PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE resets (digest TEXT PRIMARY KEY, account_id INTEGER NOT NULL UNIQUE REFERENCES accounts(id) ON DELETE CASCADE, expires INTEGER NOT NULL);

-- Preserve an existing teacher's identity rather than giving their login to a sample instructor.
INSERT INTO faculty(id,name,image,subject,experience,languages,about)
SELECT 'account-'||a.id,a.name,'male','Course instructor',0,'','' FROM old_accounts a
WHERE a.role='teacher' AND NOT EXISTS (SELECT 1 FROM faculty f WHERE f.name=a.name AND f.is_demo=0);
UPDATE courses SET faculty_id=(SELECT f.id FROM old_accounts a JOIN faculty f ON f.name=a.name
  WHERE a.course_id=courses.id AND a.role='teacher' AND f.is_demo=0 ORDER BY f.id LIMIT 1)
WHERE id IN (SELECT course_id FROM old_accounts WHERE role='teacher');
INSERT INTO accounts(id,name,email,salt,hash,role,course_id,faculty_id)
SELECT a.id,a.name,a.email,a.salt,a.hash,a.role,a.course_id,CASE WHEN a.role='teacher' THEN c.faculty_id END
FROM old_accounts a LEFT JOIN courses c ON c.id=a.course_id;
INSERT INTO sessions SELECT * FROM old_sessions;
INSERT INTO resets SELECT * FROM old_resets;
DROP TABLE old_sessions;
DROP TABLE old_resets;
DROP TABLE old_accounts;
CREATE UNIQUE INDEX assigned_teacher ON accounts(course_id) WHERE role='teacher';
CREATE INDEX account_sessions ON sessions(account_id);

-- Changing the public assignment immediately removes the former teacher's class access.
-- An already provisioned, unassigned login for the new instructor can take this course.
CREATE TRIGGER update_teaching_access AFTER UPDATE OF faculty_id ON courses
WHEN NEW.faculty_id IS NOT OLD.faculty_id BEGIN
  UPDATE accounts SET course_id=NULL WHERE role='teacher' AND course_id=NEW.id;
  UPDATE accounts SET course_id=NEW.id WHERE id=(SELECT id FROM accounts WHERE role='teacher'
    AND faculty_id=NEW.faculty_id AND course_id IS NULL ORDER BY id LIMIT 1);
END;

ALTER TABLE class_sessions ADD COLUMN ends INTEGER;
CREATE TABLE demo_windows (course_id TEXT PRIMARY KEY REFERENCES courses(id), starts INTEGER NOT NULL, ends INTEGER NOT NULL);
