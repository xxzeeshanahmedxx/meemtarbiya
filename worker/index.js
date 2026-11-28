import { DurableObject } from 'cloudflare:workers';
import { courseById, nextClass } from '../shared/timetable.js';
import { RequestError, cookie, digest, emailAddress, equal, initialize, newPassword, passwordHash, randomToken, text } from './accounts.js';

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
  fetch(request, env) {
    if (!new URL(request.url).pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    return env.ACADEMY.getByName('meemtarbiya').fetch(request);
  }
};

export class Academy extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    initialize(this.sql);
  }

  now() { return Date.now(); }
  first(query, ...args) { return this.sql.exec(query, ...args).toArray()[0]; }

  async fetch(request) {
    try {
      const url = new URL(request.url);
      const origin = request.headers.get('Origin');
      const websocket = request.headers.get('Upgrade')?.toLowerCase() === 'websocket';
      if ((request.method === 'POST' || websocket) && ((origin && origin !== url.origin) || request.headers.get('Sec-Fetch-Site') === 'cross-site')) throw new RequestError(403, 'Open the form on this website.');
      if (Number(request.headers.get('Content-Length')) > 8192) throw new RequestError(413, 'The form is too large.');
      const path = url.pathname;
      const fields = request.method === 'POST' ? await readFields(request) : {};
      if (request.method === 'POST' && path.startsWith('/api/manage/')) return await this.manage(request, path, fields);

      const token = request.headers.get('Cookie')?.match(/(?:^|;\s*)meemtarbiya_session=([a-f0-9]{64})(?:;|$)/)?.[1];
      const session = token ? await digest(token) : '';
      const account = this.first(`SELECT a.id,a.name,a.role,a.course_id,s.expires FROM sessions s JOIN accounts a ON a.id=s.account_id
        WHERE s.digest=? AND s.expires>?`, session, this.now());
      if (request.method === 'GET' && path === '/api/me') return json(this.dashboard(account));
      if (request.method === 'POST' && ['/api/signup','/api/login','/api/password'].includes(path)) {
        this.limitAttempts(request);
        if (path === '/api/password') return await this.reset(fields);
        return await this.signIn(request, fields, path === '/api/signup', session);
      }
      if (request.method === 'POST' && path === '/api/logout') {
        this.sql.exec('DELETE FROM sessions WHERE digest=?', session);
        this.closeSockets(`auth:${session}`, 'Signed out');
        return json({ ok: true }, 200, { 'Set-Cookie': cookie(request, '', 0) });
      }
      if (!account) throw new RequestError(401, 'Please log in to open your class.');
      if (request.method === 'POST' && path === '/api/select') return this.select(account, fields.courseId);
      if (request.method === 'POST' && path === '/api/class/start') return this.changeClass(account, fields.start, false);
      if (request.method === 'POST' && path === '/api/class/end') return this.changeClass(account, fields.start, true);
      if (websocket && request.method === 'GET' && path === '/api/class/room') return await this.connect(account, session);
      throw new RequestError(404, 'Page not found.');
    } catch (error) {
      if (error instanceof RequestError) return json({ error: error.message }, error.status);
      console.error(error);
      return json({ error: 'The classroom service is unavailable. Please try again.' }, 500);
    }
  }

  limitAttempts(request) {
    const now = this.now();
    const source = request.headers.get('CF-Connecting-IP') || 'local';
    this.sql.exec('DELETE FROM auth_attempts WHERE expires<=?', now);
    const { count } = this.first(`INSERT INTO auth_attempts VALUES (?,1,?) ON CONFLICT(source) DO UPDATE SET count=count+1 RETURNING count`, source, now + 60000);
    if (count > 50) throw new RequestError(429, 'Too many attempts. Try again in a minute.');
  }

  async signIn(request, fields, signup, previousSession) {
    const email = emailAddress(fields.email);
    let account;
    if (signup) {
      const name = text(fields.name, 'name');
      const { salt, hash } = await newPassword(fields.password);
      account = this.first(`INSERT INTO accounts(name,email,salt,hash,role) VALUES (?,?,?,?,'student')
        ON CONFLICT(email) DO NOTHING RETURNING id,hash`, name, email, salt, hash);
      if (!account) throw new RequestError(409, 'An account with this email already exists. Please log in.');
    } else {
      account = this.first('SELECT id,salt,hash FROM accounts WHERE email=?', email);
      const password = fields.password;
      if (typeof password !== 'string' || password.length > 256) throw new RequestError(400, 'Enter a valid password.');
      const hash = await passwordHash(password, account?.salt || '0'.repeat(64));
      if (!account || !equal(hash, account.hash)) throw new RequestError(401, 'The email or password is incorrect.');
    }
    const token = randomToken();
    const key = await digest(token);
    // Re-check the credential after async hashing in case an owner reset it meanwhile.
    const current = this.first('SELECT role,course_id FROM accounts WHERE id=? AND hash=?', account.id, account.hash);
    if (!current) throw new RequestError(401, 'Please log in again.');
    const ttl = fields.remember ? 30 * day : day;
    this.ctx.storage.transactionSync(() => {
      this.sql.exec('DELETE FROM sessions WHERE digest=? OR expires<=?', previousSession, this.now());
      this.sql.exec('INSERT INTO sessions VALUES (?,?,?)', key, account.id, this.now() + ttl);
    });
    if (previousSession) this.closeSockets(`auth:${previousSession}`, 'Signed out');
    return json({ home: homeFor(current), courseId: current.course_id }, 200, { 'Set-Cookie': cookie(request, token, ttl / 1000) });
  }

  async manage(request, path, fields) {
    const secret = this.env.MEEMTARBIYA_ADMIN_KEY;
    const supplied = request.headers.get('Authorization') || '';
    if (!secret || !equal(await digest(supplied), await digest(`Bearer ${secret}`))) throw new RequestError(403, 'Academy owner access required.');
    const email = emailAddress(fields.email);
    if (path === '/api/manage/reset') {
      const token = randomToken();
      const key = await digest(token);
      const account = this.first('SELECT id FROM accounts WHERE email=?', email);
      if (!account) throw new RequestError(404, 'Account not found.');
      this.sql.exec('INSERT OR REPLACE INTO resets VALUES (?,?,?)', key, account.id, this.now() + 15 * 60000);
      return json({ token });
    }
    if (path !== '/api/manage/teacher') throw new RequestError(404, 'Unknown owner action.');
    const course = courseById.get(fields.courseId);
    if (!course) throw new RequestError(400, 'Choose a course from the catalog.');
    const name = text(fields.name, 'teacher name');
    const password = randomToken().slice(0, 24);
    const { salt, hash } = await newPassword(password);
    const account = this.first('SELECT id,role,course_id FROM accounts WHERE email=?', email);
    if (account?.role === 'teacher' && account.course_id === course.id) return json({ assigned: true });
    if (account?.course_id) throw new RequestError(409, 'This account already has a course.');
    if (this.first("SELECT id FROM accounts WHERE role='teacher' AND course_id=?", course.id)) throw new RequestError(409, 'This course already has a teacher.');
    this.ctx.storage.transactionSync(() => {
      this.sql.exec(`INSERT INTO accounts(name,email,salt,hash,role,course_id) VALUES (?,?,?,?,'teacher',?)
        ON CONFLICT(email) DO UPDATE SET name=excluded.name,salt=excluded.salt,hash=excluded.hash,role='teacher',course_id=excluded.course_id`, name, email, salt, hash, course.id);
      if (account) this.invalidate(account.id);
    });
    return json({ assigned: true, password });
  }

  invalidate(id) {
    this.sql.exec('DELETE FROM sessions WHERE account_id=?', id);
    this.sql.exec('DELETE FROM resets WHERE account_id=?', id);
    this.closeSockets(`user:${id}`, 'Account updated');
  }

  async reset(fields) {
    const key = await digest(text(fields.token, 'recovery code', 64));
    const { salt, hash } = await newPassword(fields.password);
    const row = this.first('SELECT account_id FROM resets WHERE digest=? AND expires>?', key, this.now());
    if (!row) throw new RequestError(400, 'This recovery link is invalid or expired.');
    this.ctx.storage.transactionSync(() => {
      this.sql.exec('UPDATE accounts SET salt=?,hash=? WHERE id=?', salt, hash, row.account_id);
      this.invalidate(row.account_id);
    });
    return json({ ok: true });
  }

  dashboard(account) {
    const now = this.now();
    const user = account ? { name: account.name, role: account.role, courseId: account.course_id } : null;
    const course = courseById.get(user?.courseId);
    if (!course) {
      const teachers = Object.fromEntries(this.sql.exec("SELECT course_id,name FROM accounts WHERE role='teacher'").raw());
      return { user, now, slot: null, teachers };
    }
    const teacher = this.first("SELECT name FROM accounts WHERE role='teacher' AND course_id=?", course.id)?.name;
    const room = this.first('SELECT starts,ended FROM class_sessions WHERE course_id=?', course.id);
    let slot = nextClass(course.schedule, now);
    if (slot && room?.starts === slot.start && room.ended) slot = nextClass(course.schedule, slot.end);
    return { user, now, teacher: teacher || null, slot, live: Boolean(slot && room?.starts === slot.start && !room.ended && slot.start <= now) };
  }

  select(account, id) {
    if (account.role !== 'student') throw new RequestError(403, 'Your teaching course is assigned by the academy.');
    if (account.course_id === id && id) return json(this.dashboard(account));
    if (account.course_id) throw new RequestError(409, 'You already have a course.');
    if (!courseById.get(id)?.open) throw new RequestError(409, 'This course is not open for selection.');
    this.sql.exec("UPDATE accounts SET course_id=? WHERE id=? AND role='student' AND course_id IS NULL", id, account.id);
    return json(this.dashboard({ ...account, course_id: id }));
  }

  changeClass(account, start, end) {
    if (account.role !== 'teacher') throw new RequestError(403, 'Only the assigned teacher can start or end class.');
    if (end) {
      if (!Number.isSafeInteger(start)) throw new RequestError(400, 'Choose the current class.');
      this.sql.exec('UPDATE class_sessions SET ended=1 WHERE course_id=? AND starts=?', account.course_id, start);
      this.closeSockets(`room:${account.course_id}:${start}`, 'Class ended');
    } else {
      const { now, slot } = this.dashboard(account);
      if (!slot || start !== slot.start || slot.start > now) throw new RequestError(409, 'Class is outside its scheduled time.');
      this.sql.exec('INSERT OR REPLACE INTO class_sessions VALUES (?,?,0)', account.course_id, slot.start);
    }
    return json(this.dashboard(account));
  }

  closeSockets(tag, reason) {
    for (const socket of this.ctx.getWebSockets(tag)) if (socket.readyState === 1) socket.close(1000, reason);
  }

  broadcast(room, message, except) {
    const payload = JSON.stringify(message);
    for (const peer of this.ctx.getWebSockets(room)) if (peer !== except && peer.readyState === 1) peer.send(payload);
  }

  async connect(account, session) {
    const iceServers = [{ urls: 'stun:stun.cloudflare.com:3478' }];
    if (this.env.TURN_URL && this.env.TURN_SECRET) {
      const username = `${Math.floor(this.now() / 1000) + 4 * 3600}:${account.id}`;
      const encoder = new TextEncoder();
      const key = await crypto.subtle.importKey('raw', encoder.encode(this.env.TURN_SECRET), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
      const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(username));
      iceServers.push({ urls: this.env.TURN_URL, username, credential: btoa(String.fromCharCode(...new Uint8Array(signature))) });
    }
    const { slot, live } = this.dashboard(account);
    if (!live || !this.first('SELECT account_id FROM sessions WHERE digest=? AND expires>?', session, this.now())) throw new RequestError(403, 'Class is not open.');
    const room = `room:${account.course_id}:${slot.start}`;
    const id = crypto.randomUUID();
    const pair = new WebSocketPair();
    this.closeSockets(`user:${account.id}`, 'Class opened in another tab');
    const others = this.ctx.getWebSockets(room).filter(s => s.readyState === 1).map(s => {
      const { id, name, role } = s.deserializeAttachment();
      return { id, name, role };
    });
    const server = pair[1];
    this.ctx.acceptWebSocket(server, [room, `peer:${id}`, `auth:${session}`, `user:${account.id}`]);
    server.serializeAttachment({ id, name: account.name, role: account.role, room, until: Math.min(slot.end, account.expires) });
    server.send(JSON.stringify({ type: 'welcome', peers: others, iceServers }));
    this.broadcast(room, { type: 'joined', peer: { id, name: account.name, role: account.role } }, server);
    await this.scheduleAlarm();
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  webSocketMessage(socket, raw) {
    const member = socket.deserializeAttachment();
    if (this.now() >= member.until) return socket.close(1000, 'Class finished');
    if (typeof raw !== 'string' || raw.length > 131072) return socket.close(1009, 'Invalid message');
    let msg;
    try { msg = JSON.parse(raw); } catch { return socket.close(1003, 'Invalid message'); }
    if (msg?.type !== 'signal' || typeof msg.to !== 'string' || msg.to.length !== 36) return;
    const peer = this.ctx.getWebSockets(`peer:${msg.to}`)[0];
    if (peer?.readyState === 1 && peer !== socket && peer.deserializeAttachment().room === member.room) {
      peer.send(JSON.stringify({ type: 'signal', from: member.id, description: msg.description, candidate: msg.candidate }));
    }
  }

  webSocketClose(socket) {
    const { id, room } = socket.deserializeAttachment();
    this.broadcast(room, { type: 'left', id }, socket);
  }

  async scheduleAlarm() {
    const active = this.ctx.getWebSockets().filter(s => s.readyState === 1);
    if (active.length) await this.ctx.storage.setAlarm(Math.min(...active.map(s => s.deserializeAttachment().until)));
  }

  async alarm() {
    for (const socket of this.ctx.getWebSockets()) {
      if (socket.readyState === 1 && socket.deserializeAttachment().until <= this.now()) socket.close(1000, 'Class finished');
    }
    await this.scheduleAlarm();
  }
}
