import { nextClass } from '../shared/timetable.js';
import { catalog, getCourse, saveCourse, saveFaculty } from './catalog.js';
import { closeDemo, demoId, prepareDemo, reservedEmail } from './walkthrough.js';
import { RequestError, cookie, digest, emailAddress, equal, newPassword, passwordHash, randomToken, text } from './accounts.js';
import { endRoom, meetingToken, openRoom } from './daily.js';
import { listInbox, markSubmission, submitForm } from './forms.js';
import { exchangeRates } from './rates.js';

const day = 86400000;
const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
const homeFor = account => ({ teacher: '/teach', student: '/learn', staff: '/staff' })[account.role];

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
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      if (request.method === 'GET' && url.pathname === '/api/exchange-rates') return await exchangeRates(url, ctx);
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
    if (request.method === 'GET' && path === '/api/catalog') return json(await catalog(this.db));
    if (post && path === '/api/forms') {
      await this.limitAttempts(request, 'forms', 20);
      return json(await submitForm(this.db, fields));
    }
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
    const account = session && await this.query(`SELECT a.id,COALESCE(f.name,a.name) AS name,a.role,a.course_id,a.faculty_id,a.is_demo,s.expires
      FROM sessions s JOIN accounts a ON a.id=s.account_id LEFT JOIN faculty f ON f.id=a.faculty_id
      WHERE s.digest=? AND s.expires>?`, session, Date.now()).first();
    if (!post && request.method === 'GET' && path === '/api/me') return json(await this.dashboard(account));
    if (!account) throw new RequestError(401, 'Please log in to open your class.');
    if (path.startsWith('/api/staff/')) {
      if (account.role !== 'staff') throw new RequestError(403, 'School staff access required.');
      if (request.method === 'GET' && path === '/api/staff/inbox') return json(await listInbox(this.db, url.searchParams));
      if (post && path === '/api/staff/inbox') return json(await markSubmission(this.db, fields));
      if (post && path === '/api/staff/course') return json(await saveCourse(this.db, fields));
      if (post && path === '/api/staff/faculty') return json(await saveFaculty(this.db, fields));
      if (post && path === '/api/staff/teacher') return this.provisionTeacher(fields);
      if (post && path === '/api/staff/demo') return json(await prepareDemo(this.db));
      if (post && path === '/api/staff/demo/close') return json(await closeDemo(this.db, fields.start));
      if (request.method === 'GET' && path === '/api/staff/status') {
        const [access, window] = await this.db.batch([
          this.query("SELECT course_id FROM accounts WHERE role='teacher' AND is_demo=0 AND course_id IS NOT NULL"),
          this.query(`SELECT w.starts AS start,w.ends AS end FROM demo_windows w WHERE w.ends>? AND NOT EXISTS
            (SELECT 1 FROM class_sessions c WHERE c.course_id=w.course_id AND c.starts=w.starts AND c.ended=1)`, Date.now())
        ]);
        return json({ teachingLogins: access.results.map(a => a.course_id), window: window.results[0] || null });
      }
      throw new RequestError(404, 'Unknown school staff action.');
    }
    if (post && path === '/api/select') return this.select(account, fields.courseId);
    if (post && path === '/api/class/end') return this.end(account, fields.start);
    if (post && (path === '/api/class/start' || path === '/api/class/join')) return this.enter(account, fields.start, path === '/api/class/start', session);
    throw new RequestError(404, 'Page not found.');
  }

  async limitAttempts(request, group = 'auth', max = 50) {
    const now = Date.now();
    const source = await digest(group + ':' + (request.headers.get('CF-Connecting-IP') || 'local'));
    const [, counter] = await this.db.batch([
      this.query('DELETE FROM auth_attempts WHERE expires<=?', now),
      this.query(`INSERT INTO auth_attempts VALUES (?,1,?) ON CONFLICT(source) DO UPDATE SET count=count+1 RETURNING count`, source, now + 60000)
    ]);
    if (counter.results[0].count > max) throw new RequestError(429, 'Too many attempts. Try again in a minute.');
  }

  async signIn(request, fields, signup, previousSession) {
    const email = emailAddress(fields.email);
    const statements = [];
    let hash;
    let demoExpiry;
    if (signup) {
      if (reservedEmail(email)) throw new RequestError(400, 'Use a personal email address for student signup.');
      const name = text(fields.name, 'name');
      const credential = await newPassword(fields.password);
      hash = credential.hash;
      statements.push(this.query(`INSERT INTO accounts(name,email,salt,hash,role) VALUES (?,?,?,?,'student') ON CONFLICT(email) DO NOTHING`, name, email, credential.salt, hash));
    } else {
      const account = await this.query('SELECT salt,hash,is_demo FROM accounts WHERE email=?', email).first();
      if (typeof fields.password !== 'string' || fields.password.length > 256) throw new RequestError(400, 'Enter a valid password.');
      hash = await passwordHash(fields.password, account?.salt || '0'.repeat(64));
      if (!account || !equal(hash, account.hash)) throw new RequestError(401, 'The email or password is incorrect.');
      if (account.is_demo) {
        const window = await this.query('SELECT ends FROM demo_windows WHERE course_id=? AND ends>?', demoId, Date.now()).first();
        if (!window) throw new RequestError(403, 'Ask school staff to prepare a new walkthrough.');
        demoExpiry = window.ends;
      }
    }
    const token = randomToken();
    const key = await digest(token);
    const now = Date.now();
    const ttl = demoExpiry ? Math.max(0,demoExpiry-now) : fields.remember ? 30 * day : day;
    // Issue the session only if the credential still matches within this transaction.
    statements.push(
      this.query('INSERT INTO sessions SELECT ?,id,? FROM accounts WHERE email=? AND hash=?', key, now + ttl, email, hash),
      this.query('DELETE FROM sessions WHERE expires<=? OR (digest=? AND EXISTS(SELECT 1 FROM sessions WHERE digest=?))', now, previousSession, key),
      this.query('SELECT role,course_id FROM accounts JOIN sessions ON accounts.id=sessions.account_id WHERE digest=?', key)
    );
    const current = (await this.db.batch(statements)).at(-1).results[0];
    if (!current && signup) throw new RequestError(409, 'An account with this email already exists. Please log in.');
    if (!current) throw new RequestError(401, 'Please log in again.');
    return json({ home: homeFor(current), courseId: current.course_id }, 200, { 'Set-Cookie': cookie(request, token, Math.floor(ttl / 1000)) });
  }

  async manage(request, path, fields) {
    const secret = this.env.MEEMTARBIYA_ADMIN_KEY;
    if (!secret || !equal(await digest(request.headers.get('Authorization') || ''), await digest(`Bearer ${secret}`))) throw new RequestError(403, 'Academy owner access required.');
    const email = emailAddress(fields.email);
    if (reservedEmail(email)) throw new RequestError(400, 'Walkthrough accounts are managed in the staff editor.');
    if (path === '/api/manage/reset') {
      const token = randomToken();
      const row = await this.query(`INSERT INTO resets SELECT ?,id,? FROM accounts WHERE email=?
        ON CONFLICT(account_id) DO UPDATE SET digest=excluded.digest,expires=excluded.expires RETURNING account_id`, await digest(token), Date.now() + 900000, email).first();
      if (!row) throw new RequestError(404, 'Account not found.');
      return json({ token });
    }
    if (path === '/api/manage/staff') {
      const password = randomToken().slice(0, 24);
      const { salt, hash } = await newPassword(password);
      const row = await this.query(`INSERT INTO accounts(name,email,salt,hash,role) VALUES (?,?,?,?,'staff')
        ON CONFLICT(email) DO NOTHING RETURNING id`, text(fields.name, 'staff name'), email, salt, hash).first();
      if (!row) throw new RequestError(409, 'This email already has an account.');
      return json({ password });
    }
    if (path === '/api/manage/teacher') return this.provisionTeacher(fields);
    throw new RequestError(404, 'Unknown owner action.');
  }

  async provisionTeacher(fields) {
    const email = emailAddress(fields.email);
    if (reservedEmail(email)) throw new RequestError(400, 'Use a school email for teacher access.');
    const course = await getCourse(this.db, fields.courseId);
    if (!course || course.demo || !course.facultyId) throw new RequestError(400, 'Assign a public faculty profile to this course in the staff editor first.');
    if (fields.name && fields.name !== course.teacher) throw new RequestError(409, 'The name must match the assigned faculty profile.');
    const password = randomToken().slice(0, 24);
    const { salt, hash } = await newPassword(password);
    const changed = 'SELECT id FROM accounts WHERE email=? AND hash=?';
    const result = await this.db.batch([
      this.query(`INSERT INTO accounts(name,email,salt,hash,role,course_id,faculty_id)
        SELECT ?,?,?,?,'teacher',id,faculty_id FROM courses WHERE id=? AND faculty_id=? AND NOT EXISTS
          (SELECT 1 FROM accounts WHERE role='teacher' AND course_id=courses.id)
        ON CONFLICT(email) DO UPDATE SET role='teacher',course_id=excluded.course_id,faculty_id=excluded.faculty_id,
          salt=excluded.salt,hash=excluded.hash WHERE accounts.course_id IS NULL AND accounts.role!='staff'
          AND (accounts.faculty_id IS NULL OR accounts.faculty_id=excluded.faculty_id)`, course.teacher, email, salt, hash, course.id, course.facultyId),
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
    const user = account ? { name: account.name, role: account.role, courseId: account.course_id, demo: Boolean(account.is_demo) } : null;
    const course = await getCourse(this.db, user?.courseId);
    if (!course) {
      if (user?.demo) return { user, now, slot: null, options: [await getCourse(this.db, demoId)] };
      const teachers = await this.query('SELECT c.id,f.name FROM courses c JOIN faculty f ON f.id=c.faculty_id WHERE c.is_demo=0').raw();
      return { user, now, slot: null, teachers: Object.fromEntries(teachers) };
    }
    const session = await this.query('SELECT starts,ended,room_url FROM class_sessions WHERE course_id=?', course.id).first();
    let slot = await this.slot(course, now);
    if (slot && session?.starts === slot.start && session.ended) slot = course.demo ? null : nextClass(course.schedule, slot.end);
    return { user, course, now, teacher: course.teacher, slot,
      live: Boolean(slot && session?.starts === slot.start && !session.ended && session.room_url && slot.start <= now) };
  }

  async slot(course, now) {
    if (!course.demo) return nextClass(course.schedule, now);
    return this.query('SELECT starts AS start,ends AS end FROM demo_windows WHERE course_id=? AND ends>?', course.id, now).first();
  }

  async select(account, id) {
    if (account.role !== 'student') throw new RequestError(403, 'Your teaching course is assigned by the academy.');
    if (account.course_id === id && id) return json(await this.dashboard(account));
    if (account.course_id) throw new RequestError(409, 'You already have a course.');
    const row = await this.query(`UPDATE accounts SET course_id=? WHERE id=? AND role='student' AND (course_id IS NULL OR course_id=?)
      AND EXISTS(SELECT 1 FROM courses WHERE id=? AND is_demo=accounts.is_demo AND details->>'$.open'=1)
      AND (is_demo=0 OR EXISTS(SELECT 1 FROM demo_windows WHERE course_id=? AND ends>?)) RETURNING course_id`,
      text(id, 'course ID'), account.id, id, id, id, Date.now()).first();
    if (!row) throw new RequestError(409, 'This course is not available for selection.');
    return json(await this.dashboard({ ...account, course_id: row.course_id }));
  }

  async enter(account, start, opening, session) {
    if (opening && account.role !== 'teacher') throw new RequestError(403, 'Only the assigned teacher can start class.');
    const course = await getCourse(this.db, account.course_id);
    const now = Date.now();
    const slot = course && await this.slot(course, now);
    if (!slot || start !== slot.start || now < slot.start) throw new RequestError(409, 'Class is outside its scheduled time.');
    const key = this.env.DAILY_API_KEY;
    if (!key) throw new RequestError(503, 'Video classes are not connected yet. Please contact the academy.');
    if (opening) {
      await this.query(`INSERT INTO class_sessions(course_id,starts,ends,ended,room_name)
        SELECT c.id,?,?,0,? FROM courses c JOIN accounts a ON a.course_id=c.id AND a.faculty_id=c.faculty_id
        WHERE a.id=? AND a.role='teacher' AND c.id=? AND c.version=? AND (c.is_demo=0 OR EXISTS
          (SELECT 1 FROM demo_windows WHERE course_id=c.id AND starts=? AND ends>?))
        ON CONFLICT(course_id) DO UPDATE SET starts=excluded.starts,ends=excluded.ends,ended=0,room_name=excluded.room_name,room_url=NULL
        WHERE class_sessions.starts<excluded.starts OR (class_sessions.starts=excluded.starts AND class_sessions.ended=0 AND class_sessions.room_name IS NULL)`,
        start, slot.end, `meemtarbiya-${crypto.randomUUID()}`, account.id, course.id, course.version, start, now).run();
    }
    const room = await this.query('SELECT room_name,room_url FROM class_sessions WHERE course_id=? AND starts=? AND ended=0', course.id, start).first();
    if (!room || (!opening && !room.room_url)) throw new RequestError(409, 'Class is not open.');
    const url = room.room_url || await openRoom(key, room.room_name, slot);
    const token = await meetingToken(key, account, room.room_name, slot.end);
    // Recheck after contacting Daily: logout and End class can race a token request.
    const valid = await this.query(`SELECT 1 FROM class_sessions r JOIN sessions ON sessions.digest=?
      JOIN accounts a ON a.id=sessions.account_id AND a.course_id=r.course_id JOIN courses c ON c.id=r.course_id
      WHERE r.course_id=? AND starts=? AND ended=0 AND room_name=? AND a.id=? AND sessions.expires>?
      AND (a.role='student' OR (a.role='teacher' AND a.faculty_id=c.faculty_id))`,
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
    if (room?.room_name) {
      await endRoom(this.env.DAILY_API_KEY, room.room_name);
      await this.query('UPDATE class_sessions SET ended=1 WHERE course_id=? AND starts=?', account.course_id, start).run();
    }
    return json(await this.dashboard(account));
  }
}
