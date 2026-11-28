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
      assert.equal(new URL(request.url).origin,'https://api.daily.co');
      const path = new URL(request.url).pathname;
      const body = request.method==='POST' ? await request.json() : null;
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
