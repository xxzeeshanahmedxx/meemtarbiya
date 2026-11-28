import { RequestError } from './accounts.js';

const unavailable = () => new RequestError(502, 'The video service could not open the room. Please try again.');

async function daily(key, path, body) {
  if (!key) throw new RequestError(503, 'Video classes are not connected yet. Please contact the academy.');
  try {
    return await fetch(`https://api.daily.co/v1/${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(12000)
    });
  } catch { throw unavailable(); }
}

export async function openRoom(key, name, slot) {
  let response = await daily(key, 'rooms', {
    name, privacy: 'private', properties: {
      nbf: Math.floor(slot.start / 1000), exp: Math.floor(slot.end / 1000), eject_at_room_exp: true,
      enable_knocking: false, start_audio_off: true, start_video_off: true,
      enable_prejoin_ui: false, enforce_unique_user_ids: true
    }
  });
  // A second start, or a retry after a lost response, uses the same reserved room.
  if (response.status === 400 || response.status === 409) response = await daily(key, `rooms/${name}`);
  if (!response.ok) throw unavailable();
  const room = await response.json();
  if (room.name !== name || room.privacy !== 'private' || !room.url?.startsWith('https://')) throw unavailable();
  return room.url;
}

export async function meetingToken(key, account, name, end) {
  const expires = Math.min(Date.now() + 120000, end, account.expires);
  const response = await daily(key, 'meeting-tokens', { properties: {
    room_name: name, user_id: String(account.id), user_name: account.name,
    is_owner: account.role === 'teacher', exp: Math.floor(expires / 1000),
    start_audio_off: true, start_video_off: true
  } });
  if (!response.ok) throw unavailable();
  const { token } = await response.json();
  if (!token) throw unavailable();
  return token;
}

export async function endRoom(key, name) {
  // Room expiry ejects connected participants and also rejects unused meeting tokens.
  const response = await daily(key, `rooms/${name}`, { properties: {
    exp: Math.floor(Date.now() / 1000) + 3, eject_at_room_exp: true
  } });
  if (!response.ok && response.status !== 404) throw new RequestError(502, 'Could not end the video call. Please try again.');
}
