// Run from the repository root with Playwright installed. All records are fixtures.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const catalog=[
  {
    "id": "agenda",
    "name": "The Briefing",
    "event_type": "Meeting",
    "sample_title": "You are invited",
    "paper": "#e9eef4",
    "ink": "#273d55",
    "accent": "#778ea5",
    "font": "sans",
    "layout": "agenda",
    "ornament": "◇",
    "image_url": "",
    "is_listed": true,
    "builtin": true
  },
  {
    "id": "botanical",
    "name": "Garden Romance",
    "event_type": "Wedding",
    "sample_title": "Maya & Noah",
    "paper": "#e5eddf",
    "ink": "#263c2f",
    "accent": "#74946e",
    "font": "serif",
    "layout": "botanical",
    "ornament": "❧",
    "image_url": "",
    "is_listed": true,
    "builtin": true
  },
  {
    "id": "confetti",
    "name": "Pink Confetti",
    "event_type": "Birthday",
    "sample_title": "A birthday to remember",
    "paper": "#ffdfec",
    "ink": "#713853",
    "accent": "#ce648d",
    "font": "sans",
    "layout": "confetti",
    "ornament": "✦",
    "image_url": "",
    "is_listed": true,
    "builtin": true
  },
  {
    "id": "ivory",
    "name": "Golden Vows",
    "event_type": "Wedding",
    "sample_title": "Amara & Nimal",
    "paper": "#f7eedf",
    "ink": "#4d3923",
    "accent": "#ab895a",
    "font": "serif",
    "layout": "framed",
    "ornament": "❦",
    "image_url": "",
    "is_listed": true,
    "builtin": true
  },
  {
    "id": "midnight",
    "name": "Midnight Gala",
    "event_type": "Event",
    "sample_title": "An evening together",
    "paper": "#202339",
    "ink": "#f1e9d2",
    "accent": "#bca36d",
    "font": "serif",
    "layout": "midnight",
    "ornament": "✧",
    "image_url": "",
    "is_listed": true,
    "builtin": true
  },
  {
    "id": "linen",
    "name": "Modern Linen",
    "event_type": "Wedding",
    "sample_title": "Aanya & Ravi",
    "paper": "#f7f5ef",
    "ink": "#262b25",
    "accent": "#80765c",
    "font": "serif",
    "layout": "minimal",
    "ornament": "✴",
    "image_url": "",
    "is_listed": true,
    "builtin": true
  },
  {
    "id": "rose",
    "name": "Rosewater",
    "event_type": "Wedding",
    "sample_title": "Isla & Luca",
    "paper": "#f5dfd8",
    "ink": "#603239",
    "accent": "#af6561",
    "font": "serif",
    "layout": "botanical",
    "ornament": "❀",
    "image_url": "",
    "is_listed": true,
    "builtin": true
  },
  {
    "id": "starlight",
    "name": "Starlit Vows",
    "event_type": "Wedding",
    "sample_title": "Tara & Kavin",
    "paper": "#172c37",
    "ink": "#fff4da",
    "accent": "#caaa70",
    "font": "serif",
    "layout": "midnight",
    "ornament": "✧",
    "image_url": "",
    "is_listed": true,
    "builtin": true
  }
];
function mock(catalog){
 const id='c1',event={id,title:'Wedding reception',customer_name:'Test',event_type:'Wedding',event_date:'2027-02-14',event_time:'10:00',host_names:'Amara & Nimal',venue:'Colombo, Sri Lanka',template:'ivory',timezone:'Asia/Colombo',currency:'LKR',fixed_cost:0,target_budget:50000,cost_per_guest:50,is_published:true,payment_status:'paid',allow_rsvp_changes:true};
 const guest={id:'guest',name:'Sample guest',token:'f8a60000-0000-4000-8000-000000000001',party_limit:2,rsvp_status:'pending',attending_count:0,event_id:id};
 let records={vxi_templates:catalog,vxi_events:[event],vxi_guests:[guest],vxi_tables:[],vxi_activity:[],vxi_tasks:[],vxi_media:[],vxi_customer_requests:[]};
 let j={...guest,...event,event_title:event.title,guest_name:guest.name,rsvp_open:true,template_design:catalog.find(t=>t.id==='ivory'),allow_guest_gallery:true,guest_content:{envelope:true,countdown:true,story:[['2020','Our first date','A beautiful evening']],schedule:[['10:00','Ceremony','Colombo']],faq:[['Dress code?','Formal']],order:['schedule','story','faq']}};
 let onAuth;window.replies=0;window.authRequests=[];window.guestInserts=[];window.injectExistingGuest=()=>records.vxi_guests.push({id:"late",name:"ZZ Race Guest",email:"late@example.com",phone:"",party_limit:1,rsvp_status:"pending",attending_count:0,event_id:id});
 const db={auth:{getSession:async()=>({data:{session:location.search.includes('staff')?{user:{id:'1'}}:location.search.includes('customer')&&!location.search.includes('fixtureAuthError')?{user:{id:'customer-1',email:'customer@example.com',user_metadata:{full_name:'Sample Customer'}}}:null}}),signInWithOtp:async payload=>{window.authRequests.push(structuredClone(payload));return {data:{user:null,session:null},error:null}},signOut:async()=>{onAuth('SIGNED_OUT',null);return {}},onAuthStateChange:fn=>onAuth=fn},
 from(name){let v=records[name];const q={order:()=>q,select:()=>q,eq:()=>q,limit:()=>q,range:()=>q,insert(obj){for(const row of (Array.isArray(obj)?obj:[obj])){if(name==='vxi_guests')window.guestInserts.push(structuredClone(row));v.push({...row,id:'request-'+(v.length+1),created_at:new Date().toISOString()})}return q},update(obj){Object.assign(v[0],obj);return q},single(){v=v[0];return q},then(fn){return Promise.resolve({data:structuredClone(v)}).then(fn)}};return q},
 async rpc(name,args){if(name==='vxi_admin_check')return {data:location.search.includes('staff')};if(name==='vxi_guest_respond'){window.replies++;await new Promise(r=>setTimeout(r,100));j.rsvp_status=args.p_status;j.attending_count=args.p_count}return {data:j}}};
 window.supabase={createClient:()=>db};
}


const server=http.createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 if(!['index.html','vendor/stationery.jpg','vendor/qrcode.js','vendor/supabase.js','app.js','config.js','mark.svg','styles.css','guest-experience.js','guest-experience.css','guest-tools.js'].includes(p)){res.writeHead(404);return res.end()}
 res.setHeader('content-type',({html:'text/html',js:'text/javascript',css:'text/css',jpg:'image/jpeg',svg:'image/svg+xml'})[p.split('.').pop()]+';charset=utf-8');
 if(p==='vendor/supabase.js')return res.end('('+mock.toString()+')('+JSON.stringify(catalog)+')');
 res.end(fs.readFileSync(p))
});
let browser;
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port+'/';
 browser=await chromium.launch(process.env.VXI_CHROMIUM?{executablePath:process.env.VXI_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']}:{channel:'chrome'});
 for(const width of [360,1280,768]){
 const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
 page.setDefaultTimeout(5000);
 const issues=[];
 page.on('pageerror',error=>issues.push(String(error)));
 await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
 const fit=async label=>{
  const delta=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  assert.ok(delta<=1,label+' at '+width+'px overflows by '+delta);
 };
 const click=selector=>page.locator(selector).first().click();
 await page.goto(base);
 await page.waitForSelector('.template-card');
 assert.equal(await page.locator('.template-card').count(),8);
 await fit('home');
 await click('[data-id="Wedding"]');
 assert.equal(await page.locator('.template-card').count(),5);
 await click('.template-card');
 await page.fill('[name=names]','Jo & Alex <sample>');
 assert.equal(await page.textContent('#sample-art .paper-name'),'Jo & Alex <sample>');
 await fit('preview');
 await click('[data-action=modal-close]');
 await page.goto(base+'#/admin');
 await page.waitForSelector('#login-form');
 await fit('login');
 await page.goto(base+'#/invite/f8a60000-0000-4000-8000-000000000001');
 await page.waitForSelector('#reply');await fit('guest');
 await page.getByRole('button',{name:'Open invitation',exact:true}).click();
 await page.waitForSelector('.vxi-envelope',{state:'detached'});
 await page.waitForSelector('.vxi-countdown-grid');
 assert.equal(await page.locator('.vxi-countdown-tile').count(),4);
 await fit('opened guest');
 const [calendarDownload]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Add to calendar'}).click()]);
 assert.equal(calendarDownload.suggestedFilename(),'vexora-event.ics');
 assert.equal(await page.locator('.vxi-guest-dock button').count(),3);
 await page.getByRole('heading',{name:'Our love story'}).waitFor();
 await page.getByRole('heading',{name:'Celebration schedule'}).waitFor();
 await page.getByText('Dress code?',{exact:true}).click();
 assert(await page.getByText('Formal',{exact:true}).isVisible());
 await fit('extended invitation');
 await page.evaluate(()=>{document.querySelector('[value=attending]').click();document.querySelector('[value=declined]').click()});
 await page.waitForSelector('#reply .attending');
 assert.equal(await page.evaluate(()=>window.replies),1);
 await page.goto(base+'#/invite/bad');await page.getByText('Invitation unavailable',{exact:true}).waitFor();
 await page.goto(base+'?staff#/admin');
 await page.waitForSelector('.page-head');
 const links=await page.locator('.sidebar a[href^="#/control-room"]').evaluateAll(nodes=>nodes.map(n=>n.hash));
 assert.ok(links.length>=16);
 for(const hash of links){
  await page.goto(base+'?staff'+hash);
  await page.waitForSelector('.page-head');
  await page.waitForFunction(h=>document.querySelector('.sidebar .active')?.hash===h,hash);
  await fit(hash);
 }
 await page.goto(base+'?staff#/control-room/builder');
 await page.waitForSelector('[data-action=event-experience]');
 await click('[data-action=event-experience]');
 await page.fill('[name=story]','2020 | First met | A wonderful day');
 await page.fill('[name=schedule]','10:00 | Ceremony | Colombo');
 await page.fill('[name=faq]','Dress code? | Formal');
 await page.selectOption('[name=order]','schedule,story,faq');
 await page.locator('#event-experience-form button[type=submit]').click();
 await page.waitForSelector('#event-experience-form',{state:'detached'});
 await click('[data-action=event-experience]');
 assert.equal(await page.inputValue('[name=story]'),'2020 | First met | A wonderful day');
 await click('[data-action=modal-close]');
 await page.goto(base+'#/customer/login');await page.waitForSelector('#customer-auth-form');
 await page.fill('#customer-auth-form [name=email]','fake@example.com');
 await page.locator('#customer-auth-form button[type=submit]').click();
 await page.getByText('If this email can be used, check your inbox for a sign-in link.').waitFor();
 assert.equal(await page.evaluate(()=>window.authRequests[0].options.emailRedirectTo),new URL(base).origin+'/?customer=1');
 assert.equal(await page.evaluate(()=>window.authRequests[0].options.shouldCreateUser),false);
 await page.goto(base+'?customer=1&fixtureAuthError=1#error=access_denied&error_code=otp_expired');
 await page.getByText('This sign-in link could not be verified. Request a fresh link and try again.').waitFor();
 assert.equal(await page.evaluate(()=>location.hash),'#/customer/login');
 await page.goto(base+'?customer=1#access_token=fixture-no-secret&refresh_token=fixture-no-secret');
 await page.waitForSelector('.page-head');
 assert.equal(await page.evaluate(()=>location.hash),'#/customer');
 await page.goto(base+'?customer');
 await page.waitForSelector('.page-head');
 assert.ok(await page.getByText('My invitation requests').count());
 await click('[data-action=customer-new-request]');
 await page.fill('[name=customer_name]','Sample Customer');
 await page.fill('[name=host_names]','Amara & Nimal');
 await page.check('[name=feature_countdown]');
 await page.locator('#customer-request-form button[type=submit]').click();
 await page.getByText('Amara & Nimal').waitFor();
 await page.evaluate(()=>{history.replaceState(null,'','?staff#/control-room/customer-requests');window.dispatchEvent(new HashChangeEvent('hashchange'))});
 await page.waitForSelector('[data-action=request-review]');
 await click('[data-action=request-review]');
 await page.check('[name=approved_countdown]');
 await page.selectOption('[name=status]','approved');
 await page.locator('#request-review-form button[type=submit]').click();
 await page.getByText('Approved',{exact:true}).waitFor();
 await page.goto(base+'?staff#/admin/guests');await click('[data-action=guest-import]');
 const importFile={name:'local-guests.csv',mimeType:'text/csv',buffer:Buffer.from('name,email,phone,party_limit,personal_message\r\nZZ Imported Guest,z@example.com,+94 77 1234567,2,"<img src=x>, welcome"\r\nZZ Other Guest,,,1,Hello')};
 await page.locator('input[name=csv]').setInputFiles(importFile);
 await page.locator('#guest-import-form button[type=submit]').click();
 await page.waitForSelector('#guest-import-confirm');
 assert.equal(await page.evaluate(()=>window.guestInserts.length),0);
 assert.equal(await page.locator('#modal img').count(),0);
 await fit('import preview');await click('[data-action=modal-close]');
 assert.equal(await page.evaluate(()=>window.guestInserts.length),0);
 await click('[data-action=guest-import]');await page.locator('input[name=csv]').setInputFiles(importFile);
 await page.locator('#guest-import-form button[type=submit]').click();
 await page.waitForSelector('#guest-import-confirm');await page.check('#guest-import-confirm [name=confirm]');
 await page.locator('#guest-import-confirm button[type=submit]').click();
 await page.waitForSelector('#guest-import-confirm',{state:'detached'});
 assert.equal(await page.evaluate(()=>window.guestInserts.length),2);
 assert.equal(await page.evaluate(()=>window.guestInserts.every(g=>g.event_id==='c1'&&g.rsvp_status==='pending'&&g.attending_count===0&&!g.token)),true);
 await page.getByText('ZZ Imported Guest',{exact:true}).waitFor();await fit('imported guest list');
 await click('[data-action=guest-import]');await page.locator('input[name=csv]').setInputFiles(importFile);
 await page.locator('#guest-import-form button[type=submit]').click();
 await page.waitForFunction(()=>document.querySelector('#toast')?.textContent.includes('already matches'));
 assert.equal(await page.evaluate(()=>window.guestInserts.length),2);await click('[data-action=modal-close]');
 const raceFile={name:'race-guests.csv',mimeType:'text/csv',buffer:Buffer.from('name,email,phone,party_limit,personal_message\nZZ Race Guest,late@example.com,,1,')};
 await click('[data-action=guest-import]');await page.locator('input[name=csv]').setInputFiles(raceFile);
 await page.locator('#guest-import-form button[type=submit]').click();
 await page.waitForSelector('#guest-import-confirm');await page.evaluate(()=>window.injectExistingGuest());
 await page.check('#guest-import-confirm [name=confirm]');await page.locator('#guest-import-confirm button[type=submit]').click();
 await page.waitForFunction(()=>document.querySelector('#toast')?.textContent.includes('already matches'));
 assert.equal(await page.evaluate(()=>window.guestInserts.length),2);await click('[data-action=modal-close]');
 await click('[data-action=share]');
 await page.waitForSelector('.qr-preview svg');await fit('share');
 const original=await page.inputValue('.copy-field input');
 page.once('dialog',dialog=>dialog.accept());
 await click('[data-action=rotate-link]');
 await page.waitForFunction(v=>document.querySelector('.copy-field input').value!==v,original);
 await click('[data-action=modal-close]');
 await click('[data-action=event-new]');await fit('event form');await click('[data-action=modal-close]');
 if(width<=760)await click('.menu-toggle');
 await click('[data-action=logout]');await page.waitForSelector('#login-form');
 assert.equal(await page.locator('.sidebar').count(),0);
 assert.deepEqual(issues,[]);
 console.log(width+'px passed. Tested gallery, personalization, guest RSVP, atomic CSV preview/confirmation, duplicate recheck, QR replacement, '+links.length+' admin views and logout.');
 await page.close();
 }
})().catch(err=>{console.error(err);process.exitCode=1}).finally(async()=>{await browser?.close();server.close()});
