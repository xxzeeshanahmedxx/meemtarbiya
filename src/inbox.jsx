import { useEffect, useState } from 'react';
import { formNames } from '../shared/forms.js';
import { api } from './catalog.jsx';

const date = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', dateStyle: 'medium', timeStyle: 'short' });
const labels = { name: 'Name', firstName: 'First name', lastName: 'Last name', phone: 'Phone', subject: 'Subject',
  area: 'Teaching area', experience: 'Experience', service: 'Coaching service', course: 'Preferred course', message: 'Message' };

function Submission({ item, handled, saving, onMark }) {
  const { kind, email, details } = item;
  const sender = details.name || [details.firstName, details.lastName].filter(Boolean).join(' ') || email;
  const recipient = encodeURIComponent(email).replace('%40', '@');
  return <details className="staff-details inbox-item"><summary>{formNames[kind]} · {sender}
    <time dateTime={new Date(item.receivedAt).toISOString()}>{date.format(item.receivedAt)} PKT</time></summary>
    <dl><div><dt>Email</dt><dd>{email}</dd></div>
      {Object.entries(labels).filter(([key]) => details[key]).map(([key, label]) => <div key={key}><dt>{label}</dt>
        <dd>{key === 'course' && details.courseId ? <a href={'/course-details/' + encodeURIComponent(details.courseId)} target="_blank" rel="noreferrer">{details.course} (#{details.courseId})</a> : details[key]}</dd>
      </div>)}
    </dl><div className="staff-heading"><a href={`mailto:${recipient}?subject=${encodeURIComponent('Meem Tarbiya: ' + formNames[kind])}`}>Reply by email</a>
      <button type="button" className="btn outline" disabled={saving} onClick={() => onMark(item.id)}>{handled ? 'Reopen' : 'Mark as handled'}</button>
    </div></details>;
}

export function Inbox() {
  const [status, setStatus] = useState('new');
  const [kind, setKind] = useState('');
  const [cursors, setCursors] = useState([]);
  const [revision, setRevision] = useState(0);
  const [page, setPage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const before = cursors.at(-1);
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ status });
    if (kind) params.set('kind', kind);
    if (before) params.set('before', before);
    setError(''); setPage(null);
    api('staff/inbox?' + params).then(result => { if (active) setPage(result); })
      .catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [status, kind, before, revision]);

  async function mark(id) {
    const handled = status === 'new';
    setSaving(true); setError(''); setNotice('');
    try {
      await api('staff/inbox', { id, handled });
      setNotice(handled ? 'Submission moved to Handled.' : 'Submission moved back to New.');
      setRevision(n => n + 1);
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  }
  return <section className="staff-card staff-form"><div className="staff-heading"><h2>Forms inbox</h2>
    <button type="button" className="class-link" disabled={saving} onClick={() => { setCursors([]); setNotice(''); setRevision(n => n + 1); }}>Refresh inbox</button></div>
    <p>Open a submission to read it. Reply by email opens your mail app; mark the request as handled when you’re finished.</p>
    <div className="staff-row"><label className="staff-picker">Status<select value={status} disabled={saving} onChange={e => { setStatus(e.target.value); setCursors([]); setNotice(''); }}>
      <option value="new">New</option><option value="handled">Handled</option></select></label>
      <label className="staff-picker">Form<select value={kind} disabled={saving} onChange={e => { setKind(e.target.value); setCursors([]); setNotice(''); }}>
        <option value="">All forms</option>{Object.entries(formNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select></label></div>
    {notice && <p role="status" className="class-note">{notice}</p>}{error && <p role="alert">{error}</p>}
    {!page && !error && <p role="status">Loading submissions…</p>}
    {page && <>{page.items.length === 0 && <p>No {status} submissions on this page.</p>}
      {page.items.map(item => <Submission key={item.id} item={item} handled={status === 'handled'} saving={saving} onMark={mark}/>)}
      {(before || page.next) && <nav className="staff-nav" aria-label="Inbox pages">
        {before && <button type="button" disabled={saving} onClick={() => setCursors(c => c.slice(0, -1))}>Newer submissions</button>}
        {page.next && <button type="button" disabled={saving} onClick={() => setCursors(c => [...c, page.next])}>Older submissions</button>}
      </nav>}</>}
  </section>;
}
