import { RequestError, text } from './accounts.js';

const courseFields = `SELECT c.id,c.faculty_id,c.details,c.version,c.is_demo,f.name AS teacher
  FROM courses c LEFT JOIN faculty f ON f.id=c.faculty_id`;

function courseRecord(row) {
  return row && { ...JSON.parse(row.details), id: row.id, facultyId: row.faculty_id,
    teacher: row.teacher, version: row.version, demo: Boolean(row.is_demo) };
}

export async function getCourse(db, id) {
  if (typeof id !== 'string' || !id) return null;
  return courseRecord(await db.prepare(`${courseFields} WHERE c.id=?`).bind(id).first());
}

export async function catalog(db) {
  const [courses, faculty] = await db.batch([
    db.prepare(`${courseFields} WHERE c.is_demo=0 ORDER BY c.position,c.id`),
    db.prepare('SELECT id,name,image,subject,experience,languages,about,version FROM faculty WHERE is_demo=0 ORDER BY id')
  ]);
  return { courses: courses.results.map(courseRecord), faculty: faculty.results };
}

function timetable(rows) {
  if (!Array.isArray(rows) || rows.length > 28) throw new RequestError(400, 'Use at most 28 weekly time slots.');
  return rows.map(row => {
    if (!row || !Array.isArray(row.days) || !row.days.length || row.days.length > 7 ||
      row.days.some(d => !Number.isInteger(d) || d < 0 || d > 6)) throw new RequestError(400, 'Select at least one valid weekday for each slot.');
    const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
    if (!time.test(row.from) || !time.test(row.to) || row.from === row.to) throw new RequestError(400, 'Enter distinct start and end times in Pakistan time.');
    return { days: [...new Set(row.days)].sort(), from: row.from, to: row.to };
  });
}

const conflict = () => new RequestError(409, 'This record changed. Reload the latest version before saving.');

export async function saveCourse(db, fields) {
  const course = await getCourse(db, fields.id);
  if (!course || course.demo) throw new RequestError(404, 'Course not found.');
  if (fields.version !== course.version) throw conflict();
  const title = text(fields.title, 'course title', 150);
  const description = text(fields.description, 'description', 1200);
  if (!Number.isSafeInteger(fields.fee) || fields.fee < 0 || fields.fee > 10000000) throw new RequestError(400, 'Enter a monthly fee between 0 and 10,000,000 PKR.');
  if (typeof fields.open !== 'boolean') throw new RequestError(400, 'Select an enrollment status.');
  const schedule = timetable(fields.schedule);
  const facultyId = fields.facultyId === null ? null : text(fields.facultyId, 'instructor ID');
  if (facultyId && !await db.prepare('SELECT id FROM faculty WHERE id=? AND is_demo=0').bind(facultyId).first()) throw new RequestError(400, 'Choose a public faculty profile.');
  const affectsClass = facultyId !== course.facultyId || JSON.stringify(schedule) !== JSON.stringify(course.schedule);
  const patch = { title, description, price: fields.fee.toLocaleString('en-US'), open: fields.open, schedule };
  for (const field of ['overview','duration','lesson','language']) {
    if (fields[field] !== undefined) patch[field] = text(fields[field], field, field === 'overview' ? 2500 : 100);
  }
  const saved = await db.prepare(`UPDATE courses SET details=json_patch(details,?),faculty_id=?,version=version+1
    WHERE id=? AND version=? AND (?=0 OR NOT EXISTS(SELECT 1 FROM class_sessions WHERE course_id=courses.id
      AND ended=0 AND COALESCE(ends,starts+86400000)>?)) RETURNING version`)
    .bind(JSON.stringify(patch), facultyId, course.id, course.version, Number(affectsClass), Date.now()).first();
  if (!saved) {
    if ((await getCourse(db, course.id)).version !== course.version) throw conflict();
    throw new RequestError(409, 'End the current class before changing its timetable or instructor.');
  }
  return { course: await getCourse(db, course.id) };
}

export async function saveFaculty(db, fields) {
  const name = text(fields.name, 'instructor name');
  const subject = text(fields.subject, 'teaching specialty', 160);
  const languages = text(fields.languages, 'teaching languages', 150);
  const about = text(fields.about, 'faculty biography', 2000);
  if (!Number.isInteger(fields.experience) || fields.experience < 0 || fields.experience > 90) throw new RequestError(400, 'Enter years of experience between 0 and 90.');
  const saved = await db.prepare(`UPDATE faculty SET name=?,subject=?,languages=?,about=?,experience=?,version=version+1
    WHERE id=? AND is_demo=0 AND version=? RETURNING id,name,subject,languages,about,experience,version,image`)
    .bind(name, subject, languages, about, fields.experience, text(fields.id, 'profile ID'), Number(fields.version) || 0).first();
  if (!saved) throw conflict();
  return { faculty: saved };
}
