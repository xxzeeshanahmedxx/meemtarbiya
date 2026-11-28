import { courseById, nextClass } from '../shared/timetable.js';
import { RequestError, cookie, digest, emailAddress, equal, newPassword, passwordHash, randomToken, text } from './accounts.js';
import { endRoom, meetingToken, openRoom } from './daily.js';

const day = 86400000;
const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
const homeFor = account => account.role === 'teacher' ? '/teach' : '/learn';

async function readFields(request) {
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) throw new RequestError(415, 'Use the form on this website.');
  const raw = await request.text();
  if (raw.length > 8192) throw new RequestError(413, 'The form is too large.');
  try {
    const fields = JSON.parse(raw);
    if (!fields || typeof fields !== 'object' || Array.isArray(fields)) throw new Error();
    return fields;
  } catch { throw new RequestError(400, 'The form could not be read.'); }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      const academy = new ClassroomService(env);
      return await academy.handle(request, url);
    } catch (error) {
      if (error instanceof RequestError) return json({ error: error.message }, error.status);
      console.error(error);
      return json({ error: 'The classroom service is unavailable. Please try again.' }, 500);
    }
  }
};

class ClassroomService {
  constructor(env) {
    this.env = env;
    this.db = env.DB.withSession('first-primary');
  }

  query(sql, ...values) { return this.db.prepare(sql).bind(...values); }

  async handle(request, url) {
    const path = url.pathname;
    const post = request.method === 'POST';
    const origin = request.headers.get('Origin');
    if (post && ((origin && origin !== url.origin) || request.headers.get('Sec-Fetch-Site') === 'cross-site')) throw new RequestError(403, 'Open the form on this website.');
    if (Number(request.headers.get('Content-Length')) > 8192) throw new RequestError(413, 'The form is too large.');
    const fields = post ? await readFields(request) : {};
    if (post && path.startsWith('/api/manage/')) return this.manage(request, path, fields);

    const token = request.headers.get('Cookie')?.match(/(?:^|;\s*)meemtarbiya_session=([a-f0-9]{64})(?:;|$)/)?.[1];
    const session = token ? await digest(token) : '';
    if (post && ['/api/signup','/api/login','/api/password'].includes(path)) {
      await this.limitAttempts(request);
      if (path === '/api/password') return this.reset(fields);
      return this.signIn(request, fields, path === '/api/signup', session);
    }
    if (post && path === '/api/logout') {
      await this.query('DELETE FROM sessions WHERE digest=?', session).run();
      return json({ ok: true }, 200, { 'Set-Cookie': cookie(request, '', 0) });
    }
    const account = session && await this.query(`SELECT a.id,a.name,a.role,a.course_id,s.expires FROM sessions s JOIN accounts a ON a.id=s.account_id
      WHERE s.digest=? AND s.expires>?`, session, Date.now()).first();
    if (!post && request.method === 'GET' && path === '/api/me') return json(await this.dashboard(account));
    if (!account) throw new RequestError(401, 'Please log in to open your class.');
    if (post && path === '/api/select') return this.select(account, fields.courseId);
    if (post && path === '/api/class/end') return this.end(account, fields.start);
    if (post && (path === '/api/class/start' || path === '/api/class/join')) return this.enter(account, fields.start, path === '/api/class/start', session);
    throw new RequestError(404, 'Page not found.');
  }

  async limitAttempts(request) {
    const now = Date.now();
    const [, counter] = await this.db.batch([
      this.query('DELETE FROM auth_attempts WHERE expires<=?', now),
      this.query(`INSERT INTO auth_attempts VALUES (?,1,?) ON CONFLICT(source) DO UPDATE SET count=count+1 RETURNING count`, request.headers.get('CF-Connecting-IP') || 'local', now + 60000)
    ]);
    if (counter.results[0].count > 50) throw new RequestError(429, 'Too many attempts. Try again in a minute.');
  }

  async signIn(request, fields, signup, previousSession) {
    const email = emailAddress(fields.email);
    const statements = [];
    let hash;
    if (signup) {
      const name = text(fields.name, 'name');
      const credential = await newPassword(fields.password);
      hash = credential.hash;
      statements.push(this.query(`INSERT INTO accounts(name,email,salt,hash,role) VALUES (?,?,?,?,'student') ON CONFLICT(email) DO NOTHING`, name, email, credential.salt, hash));
    } else {
      const account = await this.query('SELECT salt,hash FROM accounts WHERE email=?', email).first();
      if (typeof fields.password !== 'string' || fields.password.length > 256) throw new RequestError(400, 'Enter a valid password.');
      hash = await passwordHash(fields.password, account?.salt || '0'.repeat(64));
      if (!account || !equal(hash, account.hash)) throw new RequestError(401, 'The email or password is incorrect.');
    }
    const token = randomToken();
    const key = await digest(token);
    const ttl = fields.remember ? 30 * day : day;
    const now = Date.now();
    // Issue the session only if the credential still matches within this transaction.
    statements.push(
      this.query('INSERT INTO sessions SELECT ?,id,? FROM accounts WHERE email=? AND hash=?', key, now + ttl, email, hash),
      this.query('DELETE FROM sessions WHERE expires<=? OR (digest=? AND EXISTS(SELECT 1 FROM sessions WHERE digest=?))', now, previousSession, key),
      this.query('SELECT role,course_id FROM accounts JOIN sessions ON accounts.id=sessions.account_id WHERE digest=?', key)
    );
    const current = (await this.db.batch(statements)).at(-1).results[0];
    if (!current && signup) throw new RequestError(409, 'An account with this email already exists. Please log in.');
    if (!current) throw new RequestError(401, 'Please log in again.');
    return json({ home: homeFor(current), courseId: current.course_id }, 200, { 'Set-Cookie': cookie(request, token, ttl / 1000) });
  }

  async manage(request, path, fields) {
    const secret = this.env.MEEMTARBIYA_ADMIN_KEY;
    if (!secret || !equal(await digest(request.headers.get('Authorization') || ''), await digest(`Bearer ${secret}`))) throw new RequestError(403, 'Academy owner access required.');
    const email = emailAddress(fields.email);
    if (path === '/api/manage/reset') {
      const token = randomToken();
      const row = await this.query(`INSERT INTO resets SELECT ?,id,? FROM accounts WHERE email=?
        ON CONFLICT(account_id) DO UPDATE SET digest=excluded.digest,expires=excluded.expires RETURNING account_id`, await digest(token), Date.now() + 900000, email).first();
      if (!row) throw new RequestError(404, 'Account not found.');
      return json({ token });
    }
    if (path !== '/api/manage/teacher') throw new RequestError(404, 'Unknown owner action.');
    const course = courseById.get(fields.courseId);
    if (!course) throw new RequestError(400, 'Choose a course from the catalog.');
    const name = text(fields.name, 'teacher name');
    const password = randomToken().slice(0, 24);
    const { salt, hash } = await newPassword(password);
    const changed = 'SELECT id FROM accounts WHERE email=? AND hash=?';
    const result = await this.db.batch([
      this.query(`INSERT INTO accounts(name,email,salt,hash,role,course_id)
        SELECT ?,?,?,?,'teacher',? WHERE NOT EXISTS(SELECT 1 FROM accounts WHERE role='teacher' AND course_id=?)
        ON CONFLICT(email) DO UPDATE SET name=excluded.name,salt=excluded.salt,hash=excluded.hash,role='teacher',course_id=excluded.course_id
        WHERE accounts.course_id IS NULL`, name, email, salt, hash, course.id, course.id),
      this.query(`DELETE FROM sessions WHERE account_id=(${changed})`, email, hash),
      this.query(`DELETE FROM resets WHERE account_id=(${changed})`, email, hash),
      this.query('SELECT role,course_id,hash=? AS changed FROM accounts WHERE email=?', hash, email)
    ]);
    const account = result.at(-1).results[0];
    if (account?.role === 'teacher' && account.course_id === course.id) return json(account.changed ? { assigned: true, password } : { assigned: true });
    if (account?.course_id) throw new RequestError(409, 'This account already has a course.');
    throw new RequestError(409, 'This course already has a teacher.');
  }

  async reset(fields) {
    const key = await digest(text(fields.token, 'recovery code', 64));
    const { salt, hash } = await newPassword(fields.password);
    const target = 'SELECT account_id FROM resets WHERE digest=?';
    const changed = `SELECT id FROM accounts WHERE hash=? AND id=(${target})`;
    const [update] = await this.db.batch([
      this.query(`UPDATE accounts SET salt=?,hash=? WHERE id=(${target} AND expires>?) RETURNING id`, salt, hash, key, Date.now()),
      this.query(`DELETE FROM sessions WHERE account_id=(${changed})`, hash, key),
      this.query(`DELETE FROM resets WHERE account_id=(${changed})`, hash, key)
    ]);
    if (!update.results.length) throw new RequestError(400, 'This recovery link is invalid or expired.');
    return json({ ok: true });
  }

  async dashboard(account) {
    const now = Date.now();
    const user = account ? { name: account.name, role: account.role, courseId: account.course_id } : null;
    const course = courseById.get(user?.courseId);
    if (!course) {
      const teachers = await this.query("SELECT course_id,name FROM accounts WHERE role='teacher'").raw();
      return { user, now, slot: null, teachers: Object.fromEntries(teachers) };
    }
    const [teacher, room] = await this.db.batch([
      this.query("SELECT name FROM accounts WHERE role='teacher' AND course_id=?", course.id),
      this.query('SELECT starts,ended,room_url FROM class_sessions WHERE course_id=?', course.id)
    ]);
    const session = room.results[0];
    let slot = nextClass(course.schedule, now);
    if (slot && session?.starts === slot.start && session.ended) slot = nextClass(course.schedule, slot.end);
    return { user, now, teacher: teacher.results[0]?.name || null, slot,
      live: Boolean(slot && session?.starts === slot.start && !session.ended && session.room_url && slot.start <= now) };
  }

  async select(account, id) {
    if (account.role !== 'student') throw new RequestError(403, 'Your teaching course is assigned by the academy.');
    if (account.course_id === id && id) return json(await this.dashboard(account));
    if (!courseById.get(id)?.open) throw new RequestError(409, 'This course is not open for selection.');
    const row = await this.query(`UPDATE accounts SET course_id=? WHERE id=? AND role='student' AND (course_id IS NULL OR course_id=?) RETURNING course_id`, id, account.id, id).first();
    if (!row) throw new RequestError(409, 'You already have a course.');
    return json(await this.dashboard({ ...account, course_id: row.course_id }));
  }

  async enter(account, start, opening, session) {
    if (opening && account.role !== 'teacher') throw new RequestError(403, 'Only the assigned teacher can start class.');
    const course = courseById.get(account.course_id);
    const now = Date.now();
    const slot = course && nextClass(course.schedule, now);
    if (!slot || start !== slot.start || now < slot.start) throw new RequestError(409, 'Class is outside its scheduled time.');
    const key = this.env.DAILY_API_KEY;
    if (!key) throw new RequestError(503, 'Video classes are not connected yet. Please contact the academy.');
    if (opening) {
      await this.query(`INSERT INTO class_sessions(course_id,starts,ended,room_name) VALUES (?,?,0,?)
        ON CONFLICT(course_id) DO UPDATE SET starts=excluded.starts,ended=0,room_name=excluded.room_name,room_url=NULL
        WHERE class_sessions.starts<excluded.starts OR (class_sessions.starts=excluded.starts AND class_sessions.ended=0 AND class_sessions.room_name IS NULL)`,
        course.id, start, `meemtarbiya-${crypto.randomUUID()}`).run();
    }
    const room = await this.query('SELECT room_name,room_url FROM class_sessions WHERE course_id=? AND starts=? AND ended=0', course.id, start).first();
    if (!room || (!opening && !room.room_url)) throw new RequestError(409, 'Class is not open.');
    const url = room.room_url || await openRoom(key, room.room_name, slot);
    const token = await meetingToken(key, account, room.room_name, slot.end);
    // Recheck after contacting Daily: logout and End class can race a token request.
    const valid = await this.query(`SELECT 1 FROM class_sessions JOIN sessions ON sessions.digest=?
      WHERE course_id=? AND starts=? AND ended=0 AND room_name=? AND sessions.account_id=? AND sessions.expires>?`,
      session, course.id, start, room.room_name, account.id, Date.now()).first();
    if (!valid || Date.now() >= slot.end) throw new RequestError(409, 'Class is not open.');
    if (opening && !room.room_url) await this.query('UPDATE class_sessions SET room_url=? WHERE room_name=? AND starts=? AND ended=0', url, room.room_name, start).run();
    const dashboard = await this.dashboard(account);
    if (!dashboard.live || dashboard.slot.start !== start) throw new RequestError(409, 'Class is not open.');
    return json({ ...dashboard, meeting: { url, token } });
  }

  async end(account, start) {
    if (account.role !== 'teacher') throw new RequestError(403, 'Only the assigned teacher can end class.');
    if (!Number.isSafeInteger(start)) throw new RequestError(400, 'Choose the current class.');
    const room = await this.query('SELECT room_name,room_url FROM class_sessions WHERE course_id=? AND starts=? AND ended=0', account.course_id, start).first();
    if (room?.room_url) {
      await endRoom(this.env.DAILY_API_KEY, room.room_name);
      await this.query('UPDATE class_sessions SET ended=1 WHERE course_id=? AND starts=?', account.course_id, start).run();
    }
    return json(await this.dashboard(account));
  }
}
