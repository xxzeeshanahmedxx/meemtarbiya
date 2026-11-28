export class RequestError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function text(value, label, max = 100) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw new RequestError(400, `Enter a valid ${label}.`);
  return value.trim();
}

export function emailAddress(value) {
  const email = text(value, 'email address', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new RequestError(400, 'Enter a valid email address.');
  return email;
}

const encoder = new TextEncoder();
const hex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
export const randomToken = () => hex(crypto.getRandomValues(new Uint8Array(32)));
export const digest = async value => hex(await crypto.subtle.digest('SHA-256', encoder.encode(value)));

export function equal(a, b) {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

export async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: 100000 }, key, 256));
}

export async function newPassword(password) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 256) throw new RequestError(400, 'Use a password between 8 and 256 characters.');
  const salt = randomToken();
  return { salt, hash: await passwordHash(password, salt) };
}

export function cookie(request, token, seconds) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `meemtarbiya_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${secure}`;
}
