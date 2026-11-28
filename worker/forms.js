import { coachingServices, contactSubjects, experienceLevels, formNames, teachingAreas } from '../shared/forms.js';
import { emailAddress, RequestError, text } from './accounts.js';
import { getCourse } from './catalog.js';

function choice(value, options, label) {
  if (!options.includes(value)) throw new RequestError(400, `Choose a valid ${label}.`);
  return value;
}

function message(value, required = false) {
  if (!required && (value == null || (typeof value === 'string' && !value.trim()))) return '';
  return text(value, 'message of up to 2,000 characters', 2000);
}

async function submissionDetails(db, kind, fields) {
  if (kind === 'newsletter') return {};
  const phone = text(fields.phone, 'phone number', 32);
  if ((phone.match(/\p{Nd}/gu) || []).length < 6) throw new RequestError(400, 'Enter a phone number including the area code.');
  if (kind === 'instructor') return {
    firstName: text(fields.firstName, 'first name'), lastName: text(fields.lastName, 'last name'), phone,
    area: choice(fields.area, teachingAreas, 'teaching area'), experience: choice(fields.experience, experienceLevels, 'experience level'),
    message: message(fields.message)
  };
  const name = text(fields.name, 'name');
  if (kind === 'contact') return { name, phone, subject: choice(fields.subject, contactSubjects, 'subject'), message: message(fields.message, true) };
  if (kind === 'coaching') {
    const service = choice(fields.service, Object.keys(coachingServices), 'coaching service');
    return { name, phone, service: coachingServices[service], message: message(fields.message, true) };
  }
  let course = null;
  if (fields.courseId !== '' && fields.courseId != null) {
    course = await getCourse(db, fields.courseId);
    if (!course || course.demo) throw new RequestError(400, 'Choose a course from the public catalog.');
  }
  return { name, phone, courseId: course?.id || '', course: course ? [course.title, course.age].filter(Boolean).join(' · ') : 'Let Meem choose where needed most', message: message(fields.message) };
}

export async function submitForm(db, fields) {
  const kind = choice(fields.kind, Object.keys(formNames), 'form');
  const email = emailAddress(fields.email);
  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(email)) throw new RequestError(400, 'Enter a single valid email address.');
  if (typeof fields.requestId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(fields.requestId)) {
    throw new RequestError(400, 'Reload the page and submit the form again.');
  }
  const details = JSON.stringify(await submissionDetails(db, kind, fields));
  const { meta } = await db.prepare(`INSERT INTO form_submissions(request_id,kind,email,details,received_at) VALUES(?,?,?,?,?)
    ON CONFLICT DO NOTHING`).bind(fields.requestId, kind, email, details, Date.now()).run();
  if (!meta.changes) {
    // Compare the submitted course ID, not its display title, which staff can edit between retries.
    const mismatch = await db.prepare(`SELECT 1 FROM form_submissions WHERE request_id=? AND
      (kind!=? OR email!=? OR json_remove(details,'$.course')!=json_remove(?,'$.course'))`)
      .bind(fields.requestId, kind, email, details).first();
    if (mismatch) throw new RequestError(409, 'This submission already has different details. Reload to start a new form.');
  }
  // Identical responses for retries and repeat signups keep the newsletter list private.
  return { ok: true };
}

export async function listInbox(db, params) {
  const status = choice(params.get('status') ?? 'new', ['new', 'handled'], 'inbox status');
  const conditions = ['handled=?'];
  const values = [Number(status === 'handled')];
  if (params.has('kind')) {
    conditions.push('kind=?');
    values.push(choice(params.get('kind'), Object.keys(formNames), 'form'));
  }
  if (params.has('before')) {
    const before = Number(params.get('before'));
    if (!Number.isSafeInteger(before) || before <= 0) throw new RequestError(400, 'Choose a valid inbox page.');
    conditions.push('id<?');
    values.push(before);
  }
  const pageSize = 20;
  const { results } = await db.prepare(`SELECT id,kind,email,details,received_at AS receivedAt FROM form_submissions
    WHERE ${conditions.join(' AND ')} ORDER BY id DESC LIMIT ?`).bind(...values, pageSize + 1).all();
  const items = results.slice(0, pageSize).map(row => ({ ...row, details: JSON.parse(row.details) }));
  return { items, next: results.length > pageSize ? items.at(-1).id : null };
}

export async function markSubmission(db, fields) {
  if (!Number.isSafeInteger(fields.id) || fields.id < 1 || typeof fields.handled !== 'boolean') throw new RequestError(400, 'Choose a submission and its status.');
  const row = await db.prepare('UPDATE form_submissions SET handled=? WHERE id=? RETURNING id').bind(Number(fields.handled), fields.id).first();
  if (!row) throw new RequestError(404, 'Submission not found.');
  return { ok: true };
}
