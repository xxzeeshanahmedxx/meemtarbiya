import { existsSync } from 'node:fs';

const [action, email, third, teacherName] = process.argv.slice(2);
try {
  const origin = new URL(process.env.MEEMTARBIYA_ORIGIN || 'http://127.0.0.1:4174').origin;
  const local = ['127.0.0.1','localhost','[::1]'].includes(new URL(origin).hostname);
  if (local && existsSync('.dev.vars')) process.loadEnvFile('.dev.vars');
  if (!local && !origin.startsWith('https://')) throw new Error('Use HTTPS for the academy site.');
  let response;
  if (action === 'courses') {
    response = await fetch(`${origin}/api/catalog`, { redirect: 'error' });
  } else {
    if (!email || !(action === 'reset' || (action === 'teacher' && third) || (action === 'staff' && third))) {
      throw new Error('Usage: npm run academy -- courses | staff EMAIL "Full name" | teacher EMAIL COURSE_ID ["Faculty name"] | reset EMAIL');
    }
    if (!process.env.MEEMTARBIYA_ADMIN_KEY) throw new Error('Set MEEMTARBIYA_ADMIN_KEY to the owner secret configured on the Worker.');
    response = await fetch(`${origin}/api/manage/${action}`, {
      method:'POST', redirect:'error', headers:{Authorization:`Bearer ${process.env.MEEMTARBIYA_ADMIN_KEY}`,'Content-Type':'application/json'},
      body:JSON.stringify({email,courseId:action==='teacher'?third:undefined,name:action==='staff'?third:teacherName})
    });
  }
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('School service unavailable at '+origin);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  if (action==='courses') for (const c of data.courses) console.log(`${c.id}  ${c.title}${c.age?' ('+c.age+')':''} — ${c.teacher || 'No instructor assigned'}`);
  else if (action==='reset') console.log(`Recovery link (15 minutes): ${origin}/forget-password#${data.token}`);
  else if (data.password) console.log(`School login: ${origin}/login\nEmail: ${email}\nPassword: ${data.password}`);
  else console.log('This teacher is already assigned. Their password is unchanged.');
} catch (error) { console.error(error.message); process.exitCode=1; }
