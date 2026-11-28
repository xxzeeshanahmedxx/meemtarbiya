import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ArrowRight, Clock, Video } from 'lucide-react';
import logo from './assets/meem-logo.webp';
import { courseById, timeZone, weeklyTimes } from '../shared/timetable.js';
import { Classroom } from './classroom.jsx';

async function api(action, fields) {
  const response = await fetch(`/api/${action}`, fields === undefined ? { cache: 'no-store' } : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fields)
  });
  if (!response.headers.get('Content-Type')?.includes('application/json')) throw new Error('The class service is unavailable. Please try again.');
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Please try again.');
  return data;
}

const openCourses = [...courseById.values()].filter(c => c.open);
const home = user => user.role === 'teacher' ? '/teach' : '/learn';
const label = c => c.age ? `${c.title} — ${c.age}` : c.title;
const courseQuery = id => courseById.has(id) ? `?course=${encodeURIComponent(id)}` : '';
const classDate = new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
const TeacherDirectory = createContext({});

export function PublicClassGate({ children }) {
  const [teachers, setTeachers] = useState(null);
  useEffect(() => {
    let active = true;
    function checkAccount() {
      api('me').then(({ user, teachers }) => {
        if (!active) return;
        if (user?.courseId) location.replace(home(user));
        else setTeachers(teachers || {});
      }).catch(() => { if (active) setTeachers({}); });
    }
    function restored(event) { if (event.persisted) checkAccount(); }
    checkAccount();
    window.addEventListener('pageshow', restored);
    return () => { active = false; window.removeEventListener('pageshow', restored); };
  }, []);
  return teachers ? <TeacherDirectory.Provider value={teachers}>{children}</TeacherDirectory.Provider> : <main className="class-loading" aria-busy="true">Opening Meem Tarbiya…</main>;
}

function Timetable({ course }) {
  const times = weeklyTimes(course);
  return <div className="class-times"><strong>Weekly timetable · Pakistan time</strong>
    {times.length ? <ul>{times.map(t => <li key={t}>{t}</li>)}</ul> : <p>Schedule to be announced.</p>}
  </div>;
}

export function CourseSelection({ course, children }) {
  const teachers = useContext(TeacherDirectory);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function select() {
    setBusy(true); setError('');
    try {
      const { user } = await api('me');
      if (!user) return location.assign('/login' + courseQuery(course.id));
      if (user.role === 'student' && !user.courseId) await api('select', { courseId: course.id });
      location.assign(home(user));
    } catch (e) { setError(e.message); setBusy(false); }
  }
  return <aside className="enroll-card" id="enrollment">
    <h3>{label(course)}</h3>
    <div className="enroll-top"><small>Monthly course fee</small><h2>{children}</h2></div>
    {teachers[course.id] && <p>Teacher: {teachers[course.id]}</p>}
    <Timetable course={course}/>
    <p>Select the one course you’ll attend. There’s no cart, saved list, or online payment.</p>
    <button type="button" className="btn primary wide" disabled={!course.open || busy} onClick={select}>
      {course.open ? 'Select this course' : 'Enrollment closed'} {course.open && <ArrowRight size={17}/>}
    </button>
    {error && <p role="alert">{error}</p>}
  </aside>;
}

function Brand({ children, linkHome = false }) {
  const name = <span><img src={logo} alt=""/> Meem Tarbiya</span>;
  return <div className="class-brand">{linkHome ? <a href="/">{name}</a> : name}{children}</div>;
}

function AuthForm({ mode, intended, recovery }) {
  const signup = mode === '/sign-up';
  const reset = mode === '/forget-password';
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const query = courseQuery(intended?.id);
  async function submit(event) {
    event.preventDefault(); setError('');
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    if ((signup || reset) && fields.password !== fields.confirm) return setError('Your passwords do not match.');
    setBusy(true);
    try {
      if (reset) {
        await api('password', { token: recovery, password: fields.password });
        return location.replace('/login');
      }
      const result = await api(signup ? 'signup' : 'login', { name: fields.name, email: fields.email, password: fields.password, remember: fields.remember === 'on' });
      if (intended?.open && result.home === '/learn' && !result.courseId) {
        try { await api('select', { courseId: intended.id }); }
        catch { return location.replace('/learn' + query); }
      }
      location.replace(result.home);
    } catch (e) { setError(e.message); setBusy(false); }
  }
  return <main className="class-page"><section className="class-panel auth-panel">
    <Brand linkHome/><span className="eyebrow">Your classroom</span>
    <h1>{reset ? 'Reset your password' : signup ? 'Create your account' : 'Log in'}</h1>
    {reset && !recovery ? <>
      <p>Ask the academy for a one-time recovery link for your account.</p>
      <a className="btn primary" href="mailto:tarbiyahonline@meemacademy.org?subject=Class%20account%20recovery">Contact the academy</a>
    </> : <form className="class-form" onSubmit={submit}>
      {intended?.open && !reset && <p className="class-note">Selected course: <strong>{label(intended)}</strong></p>}
      {signup && <label>Full name<input name="name" autoComplete="name" maxLength={100} required/></label>}
      {!reset && <label>Email address<input type="email" name="email" autoComplete="username" maxLength={254} required/></label>}
      <label>{reset ? 'New password' : 'Password'}<input type="password" name="password" minLength={signup || reset ? 8 : 1} maxLength={256} autoComplete={signup || reset ? 'new-password' : 'current-password'} required/></label>
      {(signup || reset) && <label>Confirm password<input type="password" name="confirm" autoComplete="new-password" maxLength={256} required/></label>}
      {!reset && !signup && <div className="class-form-help"><label><input type="checkbox" name="remember"/> Remember me</label><a href="/forget-password">Forgot password?</a></div>}
      {error && <p role="alert">{error}</p>}
      <button className="btn primary wide" disabled={busy}>{reset ? 'Save password' : signup ? 'Create account' : 'Log in'}{intended?.open && !reset ? ' and select course' : ''} <ArrowRight size={17}/></button>
    </form>}
    <p className="class-form-foot">{signup || reset ? <a href={'/login' + query}>Back to login</a> : <>New student? <a href={'/sign-up' + query}>Create an account</a></>}</p>
  </section></main>;
}

function ChooseCourse({ intended, teachers, onSelect }) {
  const [id, setId] = useState(intended?.open ? intended.id : '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const course = courseById.get(id);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try { onSelect(await api('select', { courseId: id })); }
    catch (e) { setError(e.message); setBusy(false); }
  }
  return <><h1>Choose your course</h1><p>Pick one course. Come back here to join each class. No cart or checkout.</p>
    <form className="class-form" onSubmit={submit}>
      <label>Course<select value={id} onChange={e => setId(e.target.value)} required>
        <option value="">Choose an open course</option>{openCourses.map(c => <option key={c.id} value={c.id}>{label(c)}</option>)}
      </select></label>
      {course && <>{teachers?.[id] && <p>Teacher: {teachers[id]}</p>}<Timetable course={course}/></>}
      {error && <p role="alert">{error}</p>}
      <button className="btn primary wide" disabled={!course || busy}>Select this course <ArrowRight size={17}/></button>
    </form></>;
}

function countdown(ms) {
  const minutes = Math.max(1, Math.ceil(ms / 60000));
  if (minutes < 60) return `Starts in ${minutes} min`;
  if (minutes < 1440) return `Starts in ${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  const days = Math.floor(minutes / 1440);
  return `Starts in ${days} day${days === 1 ? '' : 's'}`;
}

function classButton(slot, now, teacher, live) {
  if (!slot) return 'Schedule pending';
  if (now < slot.start) return countdown(slot.start - now);
  if (now >= slot.end) return 'Class finished';
  if (teacher) return live ? 'Return to class' : 'Start class';
  return live ? 'Join class' : 'Waiting for your teacher';
}

export function Portal({ path }) {
  const intended = courseById.get(new URLSearchParams(location.search).get('course'));
  const [recovery] = useState(() => location.hash.slice(1));
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [meeting, setMeeting] = useState(null);
  const [notice, setNotice] = useState('');
  const [tick, setTick] = useState(Date.now);
  const latest = useRef(0);
  const privatePage = path === '/teach' || path === '/learn';
  const accept = useCallback(value => {
    if (value.now < latest.current) return;
    latest.current = value.now;
    const received = Date.now();
    setTick(received); setData({ ...value, received });
    setMeeting(current => value.live && current?.start === value.slot?.start ? current : null);
  }, []);

  useEffect(() => {
    if (recovery && path === '/forget-password') history.replaceState(null, '', path);
    if (path === '/checkout-payment') { location.replace('/learn' + courseQuery(intended?.id)); return; }
    let active = true;
    let timer;
    async function load() {
      try {
        const value = await api('me');
        if (!active) return;
        if (!value.user && privatePage) return location.replace('/login' + courseQuery(intended?.id));
        if (value.user && path !== '/forget-password' && path !== home(value.user)) return location.replace(home(value.user) + (!value.user.courseId ? courseQuery(intended?.id) : ''));
        accept(value); setError('');
        if (privatePage) timer = setTimeout(load, value.slot && value.now >= value.slot.start - 60000 ? 3000 : 15000);
      } catch (e) {
        if (active) { setError(e.message); timer = setTimeout(load, 5000); }
      }
    }
    load();
    return () => { active = false; clearTimeout(timer); };
  }, [path, privatePage, intended, recovery, accept]);

  useEffect(() => {
    if (!data?.slot || meeting) return;
    const timer = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [data?.slot?.start, meeting]);

  async function enter() {
    setBusy(true); setNotice('');
    try {
      const action = data.user.role === 'teacher' ? 'class/start' : 'class/join';
      const { meeting: credentials, ...value } = await api(action, { start: data.slot.start });
      if (value.now < latest.current) { setNotice('Your class status changed. Please try again.'); return; }
      accept(value);
      if (value.live && credentials) setMeeting({ ...credentials, start: value.slot.start });
      else setNotice('Class is not open yet.');
    } catch (e) { setNotice(e.message); }
    finally { setBusy(false); }
  }

  async function leave(end = false, message = '') {
    try {
      if (end) accept(await api('class/end', { start: meeting.start }));
      setMeeting(null); setNotice(message);
      if (!end) accept(await api('me'));
    } catch (e) { setNotice(e.message); }
  }

  async function logout() {
    try { await api('logout', {}); location.replace('/login'); }
    catch (e) { setNotice(e.message); }
  }

  if (!data) return <main className="class-loading" role="status">{error || 'Opening your class…'}</main>;
  if (!privatePage) return <AuthForm mode={path} intended={intended} recovery={recovery}/>;
  if (!data.user) return <main className="class-loading">Opening login…</main>;
  const course = courseById.get(data.user.courseId);
  const teacher = data.user.role === 'teacher';
  const now = data.now + (tick - data.received);
  const during = data.slot && now >= data.slot.start && now < data.slot.end;
  const action = classButton(data.slot, now, teacher, data.live);
  return <main className="class-page"><section className={'class-panel' + (meeting ? ' room-panel' : '')}>
    <Brand><button type="button" className="class-link" onClick={logout}>Log out</button></Brand>
    {notice && <p role="status" className="class-note">{notice}</p>}{error && <p role="alert">{error}</p>}
    {!course ? <ChooseCourse intended={intended} teachers={data.teachers} onSelect={accept}/> : <>
      <span className="eyebrow">{teacher ? 'My teaching class' : 'My class'}</span><h1>{label(course)}</h1>
      {meeting && data.live ? <Classroom meeting={meeting} teacher={teacher} onLeave={leave}/> : <>
        {!teacher && data.teacher && <p>Teacher: {data.teacher}</p>}
        <p className="class-when"><Clock size={19}/>{data.slot ? `${classDate.format(data.slot.start)} · Pakistan time` : 'The academy will announce your class time here.'}</p>
        <button type="button" className="btn primary wide class-enter" onClick={enter} disabled={busy || !during || (!teacher && !data.live)}><Video size={20}/> {action}</button>
      </>}
    </>}
  </section></main>;
}
