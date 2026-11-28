import { newPassword, randomToken, RequestError } from './accounts.js';

export const demoId = 'school-demo';
export const reservedEmail = email => email.endsWith('@walkthrough.invalid');

export async function prepareDemo(db) {
  const start = Date.now();
  const end = start + 30 * 60000;
  const credentials = [];
  const statements = [
    db.prepare(`DELETE FROM demo_windows WHERE course_id=? AND (ends<=? OR EXISTS
      (SELECT 1 FROM class_sessions WHERE course_id=demo_windows.course_id AND starts=demo_windows.starts AND ended=1))`).bind(demoId, start),
    db.prepare('INSERT INTO demo_windows VALUES (?,?,?)').bind(demoId, start, end)
  ];
  for (const role of ['teacher','student']) {
    const teacher = role === 'teacher';
    const email = `${role}@walkthrough.invalid`;
    const password = randomToken().slice(0, 24);
    const { salt, hash } = await newPassword(password);
    statements.push(db.prepare(`INSERT INTO accounts(name,email,salt,hash,role,course_id,faculty_id,is_demo)
      VALUES (?,?,?,?,?,?,?,1) ON CONFLICT(email) DO UPDATE SET salt=excluded.salt,hash=excluded.hash,course_id=excluded.course_id
      WHERE accounts.is_demo=1 AND accounts.role=excluded.role`).bind(teacher ? 'Demo Teacher' : 'Demo Student', email, salt, hash, role, teacher ? demoId : null, teacher ? demoId : null));
    credentials.push({ role, email, password });
  }
  statements.push(db.prepare('DELETE FROM sessions WHERE account_id IN (SELECT id FROM accounts WHERE is_demo=1)'),
    db.prepare('DELETE FROM resets WHERE account_id IN (SELECT id FROM accounts WHERE is_demo=1)'));
  try { await db.batch(statements); }
  catch (error) {
    if (String(error.message).includes('UNIQUE constraint failed: demo_windows.course_id')) throw new RequestError(409, 'A walkthrough is already prepared. Finish it before preparing another.');
    throw error;
  }
  return { start, end, credentials };
}

export async function closeDemo(db, start) {
  if (!Number.isSafeInteger(start)) throw new RequestError(400, 'Choose the current walkthrough.');
  const isClosed = 'EXISTS(SELECT 1 FROM demo_windows WHERE course_id=? AND starts=? AND ends=0)';
  const [closed] = await db.batch([
    db.prepare(`UPDATE demo_windows SET ends=0 WHERE course_id=? AND starts=? AND NOT EXISTS
      (SELECT 1 FROM class_sessions WHERE course_id=? AND starts=? AND ended=0 AND room_url IS NOT NULL AND ends>?) RETURNING starts`)
      .bind(demoId, start, demoId, start, Date.now()),
    db.prepare(`UPDATE class_sessions SET ended=1 WHERE course_id=? AND starts=? AND ${isClosed}`).bind(demoId,start,demoId,start),
    db.prepare(`DELETE FROM sessions WHERE account_id IN (SELECT id FROM accounts WHERE is_demo=1) AND ${isClosed}`).bind(demoId,start)
  ]);
  if (!closed.results.length) throw new RequestError(409, 'If class is running, have the demo teacher end it first. Then refresh the walkthrough.');
  return { ok: true };
}
