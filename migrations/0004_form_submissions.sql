CREATE TABLE form_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('contact','instructor','coaching','sponsorship','newsletter')),
  email TEXT NOT NULL COLLATE NOCASE,
  details TEXT NOT NULL CHECK (json_valid(details)),
  received_at INTEGER NOT NULL,
  handled INTEGER NOT NULL DEFAULT 0 CHECK (handled IN (0,1))
);

CREATE UNIQUE INDEX newsletter_email ON form_submissions(email) WHERE kind='newsletter';
CREATE INDEX inbox_by_status ON form_submissions(handled,id);
CREATE INDEX inbox_by_form ON form_submissions(handled,kind,id);
