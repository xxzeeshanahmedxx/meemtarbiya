import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { unstable_splitSqlQuery as split } from 'wrangler';

test('migrate existing accounts, edit the school catalog and run an isolated class', async t => {
  const rooms = new Map();
  const tokens = [];
  const mf = new Miniflare(convertV4MiniflareOptions({ modules:true,compatibilityDate:'2026-09-01',
    script:readFileSync('dist/meemtarbiya/index.js','utf8'),d1Databases:{DB:'school-test'},
    bindings:{MEEMTARBIYA_ADMIN_KEY:'test-owner',DAILY_API_KEY:'test-daily'},
    async outboundService(request) {
      const url = new URL(request.url);
      if (url.origin === 'https://api.frankfurter.dev') {
        assert.equal(url.pathname, '/v2/rates');
        assert.equal(url.searchParams.get('base'), 'PKR');
        const date = new Date().toISOString().slice(0, 10);
        return Response.json([
          { date, base: 'PKR', quote: 'USD', rate: 0.0036087 },
          { date, base: 'PKR', quote: 'GBP', rate: 0.002749 },
          { date, base: 'PKR', quote: 'AED', rate: 0.013253 }
        ]);
      }
      assert.equal(url.origin, 'https://api.daily.co');
      const path = url.pathname;
      const body = request.method === 'POST' ? await request.json() : null;
      if (path==='/v1/meeting-tokens') { tokens.push(body.properties);return Response.json({token:'ticket-'+tokens.length}); }
      if (path==='/v1/rooms') {
        assert.equal(body.privacy,'private');assert.equal(body.properties.enable_knocking,false);
        const room={...body,url:'https://example.daily.co/'+body.name};rooms.set(body.name,room);return Response.json(room);
      }
      const room=rooms.get(path.split('/').at(-1));assert.ok(room);
      if(body) Object.assign(room.properties,body.properties);
      return Response.json(room);
    }
  }));
  t.after(()=>mf.dispose());
  const db=await mf.getD1Database('DB');
  for(const file of readdirSync('migrations').sort()) {
    await db.batch(split(readFileSync('migrations/'+file,'utf8')).map(sql=>db.prepare(sql)));
    if(file==='0001_classroom.sql') await db.batch([
      db.prepare("INSERT INTO accounts VALUES(81,'Legacy student','legacy@example.invalid','s','h','student','217'),(82,'Usama Ali','biology@example.invalid','s','h','teacher','217')"),
      db.prepare("INSERT INTO sessions VALUES('test-session',81,1)"),db.prepare("INSERT INTO resets VALUES('test-reset',82,1)")]);
  }
  assert.equal((await db.prepare('SELECT faculty_id FROM accounts WHERE id=82').first()).faculty_id,'143');
  assert.equal((await db.prepare('SELECT COUNT(*) n FROM sessions JOIN accounts ON accounts.id=sessions.account_id').first()).n,1);
  assert.equal((await db.prepare('SELECT COUNT(*) n FROM resets').first()).n,1);
  assert.equal((await db.prepare('PRAGMA foreign_key_check').all()).results.length,0);
  async function request(path, fields, cookie='', status=200, owner=false) {
    const response=await mf.dispatchFetch('https://school.test/api/'+path,{method:fields?'POST':'GET',
      headers:{'Content-Type':'application/json',Cookie:cookie,...(owner?{Authorization:'Bearer test-owner'}:{})},body:fields?JSON.stringify(fields):undefined});
    const data=await response.json();assert.equal(response.status,status,path+': '+(data.error || response.status));
    return {data,cookie:response.headers.get('Set-Cookie')?.split(';')[0]};
  }
  const publicCatalog=async()=>(await request('catalog')).data;
  const {courses,faculty}=await publicCatalog();
  assert.equal(courses.length,18);assert.equal(faculty.length,10);assert.equal(courses.filter(c=>c.open).length,5);
  assert.deepEqual(courses.filter(c=>c.title==='Seerah & Case Studies').map(c=>c.id),['223','212']);
  assert.ok(!JSON.stringify({courses,faculty}).includes('school-demo'));
  const rates=(await request('exchange-rates')).data;
  assert.equal(rates.base,'PKR');
  assert.deepEqual(Object.keys(rates.rates).sort(),['AED','GBP','USD']);
  assert.equal(rates.rates.USD.rate,0.0036087);
  assert.match(rates.rates.USD.date,/^\d{4}-\d{2}-\d{2}$/);
  assert.equal(rates.rates.GBP.date,rates.rates.USD.date);
  assert.ok(!JSON.stringify(rates).includes('PKR 5,999'));
  await request('staff/status',null,'',401);
  const email='school@example.invalid';
  const provision=await request('manage/staff',{email,name:'School office'},'',200,true);
  const staff=(await request('login',{email,password:provision.data.password})).cookie;
  const student=(await request('signup',{name:'Learner',email:'learner@example.invalid',password:'student-password'})).cookie;
  await request('staff/status',null,student,403);
  await request('select',{courseId:'school-demo'},student,409);
  await request('select',{courseId:'221'},student);
  await request('select',{courseId:'208'},student,409);
  const course=courses.find(c=>c.id==='221');
  const instructor=faculty.find(f=>f.id===course.facultyId);
  await request('staff/faculty',{...instructor,name:'Updated faculty name'},staff);
  assert.equal((await request('me',null,student)).data.teacher,'Updated faculty name');
  const edit={id:course.id,version:course.version,title:'Updated course',description:course.description,fee:4321,open:true,
    schedule:[{days:[1],from:'23:45',to:'00:30'}],facultyId:course.facultyId};
  const saved=(await request('staff/course',edit,staff)).data.course;
  await request('staff/course',edit,staff,409);
  assert.equal((await request('me',null,student)).data.course.price,'4,321');
  assert.deepEqual((await publicCatalog()).courses.find(c=>c.id==='221').schedule,edit.schedule);
  const teachEmail='instructor@example.invalid';
  const teacherPass=(await request('staff/teacher',{email:teachEmail,courseId:'221'},staff)).data.password;
  const teacher=(await request('login',{email:teachEmail,password:teacherPass})).cookie;
  assert.equal((await request('me',null,teacher)).data.user.courseId,'221');
  const detached=(await request('staff/course',{...edit,version:saved.version,facultyId:null},staff)).data.course;
  assert.equal((await request('me',null,teacher)).data.user.courseId,null);
  assert.equal((await request('me',null,student)).data.teacher,null);
  await request('staff/course',{...edit,version:detached.version},staff);
  assert.equal((await request('me',null,teacher)).data.user.courseId,'221');

  await t.test('public forms reach only the staff inbox and survive retries', async () => {
    const contact = { kind:'contact', requestId:crypto.randomUUID(), email:'Family@example.invalid', name:'Sample family',
      phone:'+92 300 000 0000', subject:'Admissions', message:'A question about registration.' };
    const submit = (kind, fields = {}, status = 200) => request('forms', { ...contact, kind, requestId:crypto.randomUUID(), ...fields }, '', status);
    const inbox = async (params = '') => (await request('staff/inbox' + params, null, staff)).data;

    await Promise.all([request('forms',contact), request('forms',contact)]);
    await request('forms',{...contact,message:'Different content, same request ID'},'',409);
    await submit('instructor',{firstName:'Demo',lastName:'Applicant',area:'Arabic Language',experience:'3-5 years',message:''});
    await submit('coaching',{service:'business-and-life',message:'Help me plan my goals.'});
    await submit('sponsorship',{courseId:'223'});
    await submit('sponsorship',{courseId:'',message:''});
    const subscribe = email => submit('newsletter',{email});
    await Promise.all([subscribe('Reader@example.invalid'), subscribe('reader@example.invalid')]);
    const { items } = await inbox();
    assert.equal(items.length,6);
    const inquiry = items.find(i => i.kind === 'contact');
    assert.equal(inquiry.email,'family@example.invalid');
    assert.deepEqual(inquiry.details,{name:contact.name,phone:contact.phone,subject:contact.subject,message:contact.message});
    assert.equal(items.find(i=>i.kind==='instructor').details.lastName,'Applicant');
    assert.equal(items.find(i=>i.kind==='coaching').details.service,'Business & Life Coaching');
    assert.match(items.find(i=>i.details.courseId==='223').details.course,/Seerah & Case Studies/);
    assert.ok(items.find(i=>i.kind==='sponsorship' && i.details.courseId==='').details.course);
    const signup = items.find(i=>i.kind==='newsletter');
    assert.deepEqual(signup.details,{});
    const handled = { id:signup.id, handled:true };
    for (const [cookie,status] of [['',401],[student,403],[teacher,403]]) {
      await request('staff/inbox',null,cookie,status);
      await request('staff/inbox',handled,cookie,status);
    }
    await request('staff/inbox',handled,staff);
    await request('staff/inbox',handled,staff);
    await subscribe('READER@example.invalid');
    assert.equal((await inbox('?kind=newsletter')).items.length,0);
    assert.deepEqual((await inbox('?kind=newsletter&status=handled')).items,[signup]);
    await request('staff/inbox',{id:signup.id,handled:false},staff);
    assert.deepEqual((await inbox('?kind=newsletter')).items,[signup]);

    await submit('contact',{message:'  '},400);
    await submit('contact',{email:'one@example.invalid,two@example.invalid'},400);
    await submit('instructor',{firstName:'Demo',lastName:'Applicant',area:'Unknown area',experience:'3-5 years'},400);
    await submit('coaching',{service:'not-offered'},400);
    await submit('sponsorship',{courseId:'school-demo'},400);
    await submit('newsletter',{requestId:'invalid'},400);
    assert.equal((await inbox()).items.length,6);
    assert.ok(!JSON.stringify(await publicCatalog()).includes('family@example.invalid'));

    // Older records stay reachable when another submission arrives between pages.
    const seed = db.prepare('INSERT INTO form_submissions(request_id,kind,email,details,received_at) VALUES(?,?,?,?,?)');
    await db.batch(Array.from({length:20},()=>seed.bind(crypto.randomUUID(),'contact',contact.email,'{}',Date.now())));
    const first = await inbox('?kind=contact');
    assert.equal(first.items.length,20);
    await submit('contact',{message:'A later question'});
    assert.deepEqual((await inbox('?kind=contact&before='+first.next)).items,[inquiry]);
  });

  const demo=(await request('staff/demo',{},staff)).data;
  await request('staff/demo',{},staff,409);
  const [demoTeacher,demoStudent]=await Promise.all(demo.credentials.map(async c=>(await request('login',c)).cookie));
  await request('select',{courseId:'221'},demoStudent,409);
  await request('select',{courseId:'school-demo'},demoStudent);
  const slot={start:demo.start};
  await request('class/join',slot,demoStudent,409);await request('class/start',slot,demoStudent,403);
  const opened=(await request('class/start',slot,demoTeacher)).data;
  await request('staff/demo/close',slot,staff,409);
  const joined=(await request('class/join',slot,demoStudent)).data;
  assert.equal(opened.meeting.url,joined.meeting.url);assert.notEqual(opened.meeting.token,joined.meeting.token);
  assert.deepEqual(tokens.map(ticket=>ticket.is_owner),[true,false]);
  await request('class/end',slot,demoStudent,403);await request('class/end',slot,demoTeacher);
  await request('class/join',slot,demoStudent,409);
  const next=(await request('staff/demo',{},staff)).data;
  assert.notEqual(next.credentials[0].password,demo.credentials[0].password);
  assert.equal((await request('me',null,demoStudent)).data.user,null);
  await request('staff/demo/close',{start:next.start},staff);
  await request('login',next.credentials[0],'',403);
});

test('currency estimates fail closed when the rate service is unavailable', async t => {
  const mf = new Miniflare(convertV4MiniflareOptions({ modules:true,compatibilityDate:'2026-09-01',
    script:readFileSync('dist/meemtarbiya/index.js','utf8'),d1Databases:{DB:'rates-test'},
    bindings:{MEEMTARBIYA_ADMIN_KEY:'test-owner',DAILY_API_KEY:'test-daily'},
    async outboundService() { return new Response('upstream down',{status:502}); }
  }));
  t.after(()=>mf.dispose());
  const response=await mf.dispatchFetch('https://school.test/api/exchange-rates');
  assert.equal(response.status,503);
  assert.deepEqual(await response.json(),{error:'Currency estimates are temporarily unavailable.'});
  assert.equal(response.headers.get('Cache-Control'),'no-store');
});
