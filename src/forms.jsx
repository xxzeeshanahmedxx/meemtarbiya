import { useRef, useState } from 'react';
import { ArrowRight, Check, Heart } from 'lucide-react';
import { coachingServices, contactSubjects, experienceLevels, teachingAreas } from '../shared/forms.js';
import { api } from './catalog.jsx';

const copy = {
  contact: ['Send message', 'Message received', 'Your message is in the school staff inbox.'],
  instructor: ['Submit application', 'Application received', 'School staff can now review your teaching application.'],
  coaching: ['Send request', 'Coaching request received', 'Your request is in the staff inbox. A session has not been scheduled yet.'],
  sponsorship: ['Submit sponsorship interest', 'Sponsorship interest received', 'School staff can review your preference. No payment has been taken.'],
  newsletter: ['Subscribe', 'Thank you. Your newsletter signup is recorded.']
};

function Choice({ label, name, prompt, options }) {
  return <label>{label}<select name={name} required defaultValue=""><option value="" disabled>{prompt}</option>
    {options.map(value => <option key={value}>{value}</option>)}
  </select></label>;
}

function Fields({ kind, courses, service, courseId }) {
  const email = <label>{kind === 'instructor' ? 'Email address' : 'Email'}<input name="email" type="email" required autoComplete="email" maxLength={254} placeholder="you@example.com"/></label>;
  const phone = <label>{kind === 'instructor' ? 'Phone number' : 'Phone'}<input name="phone" type="tel" required autoComplete="tel" maxLength={32} placeholder="+92 300 000 0000"/></label>;
  const name = <label>{kind === 'coaching' ? 'Full name' : 'Name'}<input name="name" required autoComplete="name" maxLength={100} placeholder="Your full name"/></label>;
  if (kind === 'instructor') return <>
    <div className="form-row"><label>First name<input name="firstName" required autoComplete="given-name" maxLength={100} placeholder="Your first name"/></label>
      <label>Last name<input name="lastName" required autoComplete="family-name" maxLength={100} placeholder="Your last name"/></label></div>
    {email}{phone}<div className="form-row"><Choice label="Teaching area" name="area" prompt="Select an area" options={teachingAreas}/>
      <Choice label="Experience" name="experience" prompt="Select experience" options={experienceLevels}/></div>
    <label>Why would you like to teach with Meem?<textarea name="message" rows="4" maxLength={2000} placeholder="Tell us briefly about your experience and motivation"/></label>
  </>;
  if (kind === 'coaching') return <><div className="form-row">{name}{phone}</div>{email}
    <label>Coaching service<select name="service" required defaultValue={Object.hasOwn(coachingServices, service) ? service : ''}>
      <option value="" disabled>Select a service</option>{Object.entries(coachingServices).map(([slug, label]) => <option key={slug} value={slug}>{label}</option>)}
    </select></label><label>What would you like support with?<textarea name="message" rows="5" maxLength={2000} required/></label>
  </>;
  return <>{name}<div className="form-row">{email}{phone}</div>
    {kind === 'contact' ? <><Choice label="Subject" name="subject" prompt="Select a subject" options={contactSubjects}/>
      <label>Message<textarea name="message" required rows="5" maxLength={2000} placeholder="How can we help?"/></label></> : <>
      <label>Preferred course<select name="courseId" defaultValue={courses.some(c => c.id === courseId) ? courseId : ''}><option value="">Let Meem choose where needed most</option>
        {courses.map(c => <option key={c.id} value={c.id}>{c.title}{c.age ? ' · ' + c.age : ''}</option>)}
      </select></label><label>Message<textarea name="message" rows="4" maxLength={2000}/></label></>}
  </>;
}

export function SchoolForm({ kind, courses, service, courseId }) {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const attempt = useRef(null);
  const [button, title, receipt] = copy[kind];
  const newsletter = kind === 'newsletter';
  async function submit(event) {
    event.preventDefault();
    if (sending) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const body = JSON.stringify(fields);
    setError(''); setSending(true);
    try {
      if (attempt.current?.body !== body) attempt.current = { body, id: crypto.randomUUID() };
      await api('forms', { ...fields, kind, requestId: attempt.current.id });
      setSent(true);
    } catch (e) {
      setError(e instanceof TypeError ? 'Could not reach the school. Your entries are still here; please try again.' : e.message);
    } finally { setSending(false); }
  }
  if (sent && newsletter) return <b className="subscribed" role="status"><Check/>{title}</b>;
  if (sent) return <div className="success" role="status"><span><Check/></span><h2>{title}</h2><p>{receipt}</p></div>;
  const submitButton = <button type="submit" className={newsletter ? undefined : 'btn primary wide'} disabled={sending}>
    {sending ? 'Sending…' : button} {kind === 'sponsorship' ? <Heart/> : <ArrowRight/>}
  </button>;
  const alert = error && <p role="alert">{error}</p>;
  if (newsletter) return <div><form method="post" onSubmit={submit} aria-label="Newsletter signup" aria-busy={sending}>
    <input name="email" type="email" aria-label="Email for newsletter" required autoComplete="email" maxLength={254} placeholder="Your email address"/>{submitButton}
  </form>{alert}</div>;
  return <form method="post" className={kind === 'contact' ? 'apply-form contact-form' : 'apply-form'} onSubmit={submit} aria-busy={sending}>
    {kind === 'contact' && <h3>Send us a message</h3>}
    <p>School demo: use sample details. This form goes to the staff inbox.</p>
    <Fields kind={kind} courses={courses} service={service} courseId={courseId}/>{alert}{submitButton}
  </form>;
}
