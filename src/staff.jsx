import { useCallback, useEffect, useState } from 'react';
import { api, CatalogPending, useCatalog } from './catalog.jsx';
import { Inbox } from './inbox.jsx';
import logo from './assets/meem-logo.webp';
<!-- staff.css rules are now in layout.css -->

const tabs = { courses: 'Courses', faculty: 'Faculty', inbox: 'Forms inbox', walkthrough: 'Classroom walkthrough' };
const weekdays = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const courseLabel = c => c.title + (c.age ? ` · ${c.age}` : '');
const timeLabel = ms => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', hour: 'numeric', minute: '2-digit' }).format(ms) + ' PKT';

function Schedule({ slots, onChange }) {
  function update(index, patch) { onChange(slots.map((slot, i) => i === index ? { ...slot, ...patch } : slot)); }
  return <fieldset className="staff-schedule"><legend>Weekly timetable · Pakistan time</legend>
    <p>Choose each meeting’s days and times. An end time earlier than its start means the class finishes the next day.</p>
    {slots.map((slot, index) => <fieldset key={index} className="staff-slot"><legend>Meeting {index + 1}</legend>
      <div className="staff-days">{weekdays.map((day, n) => <label key={day}><input type="checkbox" checked={slot.days.includes(n)}
        onChange={e => update(index, { days: e.target.checked ? [...slot.days,n].sort() : slot.days.filter(d => d !== n) })}/>{day}</label>)}</div>
      <div className="staff-row"><label>From<input type="time" required value={slot.from} onChange={e => update(index,{from:e.target.value})}/></label>
        <label>To<input type="time" required value={slot.to} onChange={e => update(index,{to:e.target.value})}/></label></div>
      <button type="button" className="class-link" onClick={() => onChange(slots.filter((_,i) => i !== index))}>Remove meeting {index+1}</button>
    </fieldset>)}
    {!slots.length && <p>No timetable announced.</p>}
    <button type="button" className="btn outline" onClick={() => onChange([...slots,{days:[1],from:'09:00',to:'09:50'}])}>Add meeting</button>
  </fieldset>;
}

function TeacherLogin({ course, hasLogin, run, busy }) {
  const [issued,setIssued] = useState(null);
  return <section className="staff-extra"><h3>Teacher login</h3>
    <p>{!course.teacher ? 'Save an instructor assignment first.' : hasLogin ? `${course.teacher} has a login for this course.` : `${course.teacher} is listed on the course. Issue a login when they are ready to teach.`}</p>
    {course.teacher && !hasLogin && <form className="class-form" onSubmit={e => {
      e.preventDefault(); const email = new FormData(e.currentTarget).get('email');
      run(async () => { const result = await api('staff/teacher',{ courseId:course.id,email,name:course.teacher }); setIssued(result.password ? {email,password:result.password} : null); }, 'Teacher login assigned.');
    }}><label>Teacher’s school email<input name="email" type="email" required autoComplete="off"/></label><button className="btn outline" disabled={busy}>Issue teacher login</button></form>}
    {issued && <p className="staff-secret">Give {issued.email} this password privately: <code>{issued.password}</code></p>}
  </section>;
}

function CourseEditor({ course, faculty, run, busy, hasLogin }) {
  const [draft,setDraft] = useState(course);
  const change = (name,value) => setDraft(old => ({ ...old,[name]:value }));
  const fee = String(draft.price).replaceAll(',','');
  function save(e) {
    e.preventDefault();
    run(async () => {
      const result = await api('staff/course', { id:draft.id,version:draft.version,title:draft.title,description:draft.description,
        fee:Number(fee),open:Boolean(draft.open),facultyId:draft.facultyId,schedule:draft.schedule,
        overview:draft.overview,language:draft.language,lesson:draft.lesson,duration:draft.duration });
      setDraft(result.course);
    }, 'Course saved. Its public page and classroom now use these details.');
  }
  return <><form className="class-form staff-form" onSubmit={save}><div className="staff-heading"><h2>Edit course</h2>
    <a href={'/course-details/'+course.id} target="_blank" rel="noreferrer">View course ↗</a></div>
    <label>Course title<input value={draft.title} maxLength={150} required onChange={e=>change('title',e.target.value)}/></label>
    <label>Catalog description<textarea value={draft.description} maxLength={1200} required onChange={e=>change('description',e.target.value)}/></label>
    <div className="staff-row"><label>Monthly fee (PKR)<input type="number" min="0" max="10000000" step="1" value={fee} required onChange={e=>change('price',e.target.value)}/></label>
      <label>Enrollment<select value={draft.open?'open':'closed'} onChange={e=>change('open',e.target.value==='open')}><option value="open">Open</option><option value="closed">Closed</option></select></label></div>
    <label>Assigned instructor<select value={draft.facultyId || ''} onChange={e=>change('facultyId',e.target.value || null)}>
      <option value="">To be announced</option>{faculty.map(f=><option key={f.id} value={f.id}>{f.name} · {f.subject}</option>)}</select></label>
    <details className="staff-details"><summary>Course overview and lesson details</summary><div className="class-form">
      <label>Overview<textarea value={draft.overview} required maxLength={2500} onChange={e=>change('overview',e.target.value)}/></label>
      {[['duration','Program duration'],['lesson','Lesson length'],['language','Teaching language']].map(([key,label])=><label key={key}>{label}<input value={draft[key]} required maxLength={100} onChange={e=>change(key,e.target.value)}/></label>)}
    </div></details>
    <Schedule slots={draft.schedule} onChange={slots=>change('schedule',slots)}/>
    <button className="btn primary" disabled={busy}>Save course</button>
  </form><TeacherLogin key={course.id+':'+course.facultyId} course={course} hasLogin={hasLogin} busy={busy} run={run}/></>;
}

function FacultyEditor({ person, courses, run, busy }) {
  const [draft,setDraft] = useState(person);
  const assigned = courses.filter(c => c.facultyId === person.id);
  function change(key,value) { setDraft(old=>({...old,[key]:value})); }
  return <form className="class-form staff-form" onSubmit={e=>{
    e.preventDefault();run(async()=>{const {faculty}=await api('staff/faculty',{id:draft.id,version:draft.version,name:draft.name,
      subject:draft.subject,languages:draft.languages,experience:Number(draft.experience),about:draft.about});setDraft(faculty);},'Faculty profile saved. Assigned courses now show this instructor’s details.');
  }}><div className="staff-heading"><h2>Edit faculty profile</h2><a href={'/faculty/'+person.id} target="_blank" rel="noreferrer">View profile ↗</a></div>
    {[['name','Full name',100],['subject','Teaching specialty',160],['languages','Teaching languages',150]].map(([key,label,max])=><label key={key}>{label}<input required maxLength={max} value={draft[key]} onChange={e=>change(key,e.target.value)}/></label>)}
    <label>Years of experience<input type="number" min="0" max="90" required value={draft.experience} onChange={e=>change('experience',e.target.value)}/></label>
    <label>Biography<textarea required maxLength={2000} value={draft.about} onChange={e=>change('about',e.target.value)}/></label>
    <p><strong>Assigned courses:</strong> {assigned.length ? assigned.map(courseLabel).join('; ') : 'None yet'}. Change assignments in Courses.</p>
    <button className="btn primary" disabled={busy}>Save faculty profile</button>
  </form>;
}

function Walkthrough({ window: session, run, busy }) {
  const [issued,setIssued] = useState(null);
  const credentials = session?.start === issued?.start ? issued?.credentials : null;
  return <section className="staff-form"><span className="eyebrow">Private rehearsal</span><h2>Show a class from both sides</h2>
    <p>Prepare a 30-minute practice class whenever you need it. It has its own teacher, student and room. The public timetable stays as it is.</p>
    <ol className="demo-steps"><li><b>Prepare the class here.</b> Keep this staff page open for the temporary logins.</li>
      <li><b>Sign in as Demo Teacher</b> in another browser profile. Select <strong>Start class</strong>.</li>
      <li><b>Sign in as Demo Student</b> on a phone or a separate profile. Choose <strong>School walkthrough</strong>, then <strong>Join class</strong>.</li>
      <li>Turn on audio or video when ready. Have the teacher select <strong>End class</strong> to finish for everyone.</li></ol>
    {session ? <><p className="class-note">Prepared until <strong>{timeLabel(session.end)}</strong>. Use <code>/login</code> on each device.</p>
      {credentials ? <div className="staff-credentials">{credentials.map(c=><section key={c.role}><h3>Demo {c.role}</h3><p>{c.email}</p><code>{c.password}</code></section>)}</div> : <p>Passwords are shown only when prepared. If you lost them, finish this walkthrough and prepare a new one.</p>}
      <button className="btn outline" disabled={busy} onClick={()=>run(async()=>{await api('staff/demo/close',{start:session.start});setIssued(null);},'Walkthrough closed.')}>Finish walkthrough</button>
    </> : <button className="btn primary" disabled={busy} onClick={()=>run(async()=>setIssued(await api('staff/demo',{})),'Practice logins are ready.')}>Prepare walkthrough</button>}
  </section>;
}

export function Staff({ user, onLogout }) {
  const { courses,faculty,ready,refresh,error:catalogError } = useCatalog();
  const [tab,setTab]=useState(()=>Object.hasOwn(tabs,location.hash.slice(1))?location.hash.slice(1):'courses');
  const [courseId,setCourseId]=useState('');
  const [facultyId,setFacultyId]=useState('');
  const [status,setStatus]=useState(null);
  const [reload,setReload]=useState(0);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [error,setError]=useState('');
  const load = useCallback(async()=>setStatus(await api('staff/status')),[]);
  useEffect(()=>{const check=()=>load().catch(e=>setError(e.message));check();window.addEventListener('focus',check);return()=>window.removeEventListener('focus',check);},[load]);
  async function run(action, message) {
    setBusy(true);setError('');setNotice('');
    try {await action();setNotice(message);await Promise.all([load(),refresh()]);}
    catch(e){setError(e.message);} finally {setBusy(false);}
  }
  const course=courses.find(c=>c.id===courseId)||courses[0];
  const person=faculty.find(f=>f.id===facultyId)||faculty[0];
  if (!ready) return <CatalogPending/>;
  return <main className="staff-page"><header className="staff-bar"><div><img src={logo} width="38" height="38" alt=""/><strong>Meem Tarbiya</strong></div>
    <button type="button" className="class-link" onClick={onLogout}>Log out</button></header><div className="staff-shell">
    <span className="eyebrow">School staff · {user.name}</span><h1>School workspace</h1><p>Update the catalog, answer form submissions or open a practice classroom.</p>
    <nav className="staff-nav" aria-label="School workspace">{Object.entries(tabs).map(([key,label])=><button key={key} type="button" disabled={busy} aria-current={tab===key?'page':undefined} onClick={()=>{setTab(key);history.replaceState(null,'','#'+key);setNotice('');setError('');}}>{label}</button>)}</nav>
    <div aria-live="polite">{notice && <p className="class-note">{notice}</p>}{(error||catalogError) && <p role="alert">{error||catalogError}</p>}</div>
    {tab==='courses' && course && <section className="staff-card"><label className="staff-picker">Choose a course<select disabled={busy} value={course.id} onChange={e=>{setCourseId(e.target.value);setNotice('');}}>{courses.map(c=><option key={c.id} value={c.id}>{courseLabel(c)} · #{c.id}</option>)}</select></label>
      <CourseEditor key={course.id+':'+reload} course={course} faculty={faculty} run={run} busy={busy} hasLogin={status?.teachingLogins.includes(course.id)}/></section>}
    {tab==='faculty' && person && <section className="staff-card"><label className="staff-picker">Choose an instructor<select disabled={busy} value={person.id} onChange={e=>{setFacultyId(e.target.value);setNotice('');}}>{faculty.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
      <FacultyEditor key={person.id+':'+reload} person={person} courses={courses} run={run} busy={busy}/></section>}
    {tab==='inbox' && <Inbox/>}
    <div hidden={tab!=='walkthrough'} className="staff-card">{status ? <Walkthrough window={status.window} busy={busy} run={run}/> : <p role="status">Loading walkthrough status…</p>}</div>
    <footer className="staff-footer">{tab!=='inbox' && <button type="button" disabled={busy} className="class-link" onClick={()=>run(async()=>{await refresh();setReload(n=>n+1);},'Latest records loaded.')}>Reload saved data</button>}
      <a href="/docs/site-connections.html" target="_blank" rel="noreferrer">Site connections map ↗</a></footer>
  </div></main>;
}
