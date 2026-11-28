import courses from './courses.json' with { type: 'json' };

export const courseById = new Map(courses.map(course => [course.id, course]));
export const timeZone = 'Asia/Karachi';
const dayMs = 86_400_000;
const pakistanOffset = 5 * 3_600_000; // All academy timetables use PKT (UTC+05:00).
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function minutes(time) {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}

export function nextClass(schedule, now) {
  if (!schedule.length) return null;
  const local = new Date(now + pakistanOffset);
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - pakistanOffset;
  let next = null;
  // Include yesterday for sessions crossing midnight, and a full week for the next occurrence.
  for (let offset = -1; offset <= 7; offset++) {
    const weekday = (local.getUTCDay() + offset + 7) % 7;
    const day = midnight + offset * dayMs;
    for (const slot of schedule) {
      if (!slot.days.includes(weekday)) continue;
      const start = day + minutes(slot.from) * 60000;
      let end = day + minutes(slot.to) * 60000;
      if (end <= start) end += dayMs;
      if (end > now && (!next || start < next.start)) next = { start, end };
    }
  }
  return next;
}

function clockText(time) {
  const [hours, minute] = time.split(':');
  return `${Number(hours) % 12 || 12}:${minute} ${Number(hours) < 12 ? 'am' : 'pm'}`;
}

export function weeklyTimes(course) {
  return course.schedule.map(({ days, from, to }) => {
    const consecutive = days.length > 2 && days.every((d, i) => !i || d === days[i - 1] + 1);
    const dayText = consecutive ? `${weekdays[days[0]]}–${weekdays[days.at(-1)]}` : days.map(d => weekdays[d]).join(', ');
    return `${dayText} · ${clockText(from)} – ${clockText(to)}`;
  });
}
