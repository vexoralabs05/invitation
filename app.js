'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const db=supabase.createClient(window.VEXORA_INVITATIONS.url,window.VEXORA_INVITATIONS.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const app=$('#app'), modal=$('#modal'), toastEl=$('#toast');
const S={session:null,admin:false,customer:false,events:[],guests:[],tables:[],tasks:[],media:[],activity:[],requests:[],eventId:null,view:'overview',filter:'all',search:'',loading:false,authEmail:'',guest:null,token:null};
let templates=[],catalogError=false,category='All';






const navSections=[['Workspace',[['overview','Overview','overview'],['customer-requests','Customer requests','mail'],['events','Event management','calendar'],['guests','Guest management','users'],['rsvp','RSVP management','mail'],['activity','Live activity','activity']]],['Invitation',[['builder','Invitation builder','pen'],['templates-admin','Template manager','image'],['sending','Invitation sending','send'],['qr','QR management','qr'],['checkin','Check-in','check']]],['Planning',[['seating','Seating planner','grid'],['venue','Venue manager','pin'],['tasks','Task manager','list'],['gallery','Guest gallery','image'],['media','Photo, video & music','music'],['analytics','Budget & analytics','chart'],['settings','Settings','settings']]]];
const paths={overview:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',calendar:'M4 5h16v16H4zM8 2v6m8-6v6M4 10h16',users:'M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m12-14a4 4 0 1 1-8 0 4 4 0 0 1 8 0m5 6a4 4 0 0 1 2 3v5',mail:'M3 5h18v14H3zM3 5l9 7 9-7',activity:'M2 12h5l3-7 4 14 3-7h5',pen:'m5 16 11-11 3 3L8 19l-4 1zm9-9 3 3',send:'m3 11 18-8-8 18-3-9zM10 12l11-9',qr:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h3v3h-3zm4 4h3v3h-3zm-4 3h3',check:'M4 4h16v16H4zm4 8 3 3 5-6',grid:'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',pin:'M12 22s7-6 7-13a7 7 0 1 0-14 0c0 7 7 13 7 13zm0-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',list:'M9 5h12M9 12h12M9 19h12M3 5h1m-1 7h1m-1 7h1',image:'M3 3h18v18H3zm1 15 6-6 4 4 2-2 5 4M8 8h.01',music:'M9 18V5l12-2v13M9 18a3 2 0 1 1-6 0 3 2 0 0 1 6 0m12-2a3 2 0 1 1-6 0 3 2 0 0 1 6 0',chart:'M4 20h16M6 17V9m6 8V4m6 13v-6',settings:'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',plus:'M12 5v14M5 12h14',logout:'M9 4H4v16h5m5-12 4 4-4 4m-6-4h13',menu:'M4 6h16M4 12h16M4 18h16',copy:'M8 8h12v12H8zM4 16V4h12',arrow:'M5 12h14m-5-5 5 5-5 5',budget:'M5 5h14v14H5zm4 7h6m-3-3v6'};
function icon(k){return '<svg class="icon-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="'+(paths[k]||paths.overview)+'"/></svg>'}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const escAttr=esc;
function safeUrl(v){
 try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}
}
function tpl(id){return templates.find(t=>t.id===id)||templates[0]||{...baseDesign,name:'Invitation',type:'Wedding',sample:'You are invited'}}
const baseDesign={paper:'#f7eedf',ink:'#4d3923',accent:'#ab895a',font:'serif',layout:'framed',ornament:'✦',image_url:''};
const validHex=(v,f)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:f;
const layouts=['framed','minimal','botanical','confetti','midnight','agenda'];
function design(t={},e={}){const out={...baseDesign,...t};for(const k of ['paper','ink','accent','font','layout','ornament','image_url'])if(e['design_'+k]!=null)out[k]=e['design_'+k];out.paper=validHex(out.paper,baseDesign.paper);out.ink=validHex(out.ink,baseDesign.ink);out.accent=validHex(out.accent,baseDesign.accent);out.layout=layouts.includes(out.layout)?out.layout:baseDesign.layout;out.font=['serif','sans','mono'].includes(out.font)?out.font:'serif';return out}
function paperClass(t){return 'paper-'+({framed:'ivory',minimal:'ivory'}[t.layout]||t.layout)+' layout-'+t.layout}
function paperStyles(t){return '--paper:'+t.paper+';--ink:'+t.ink+';--accent:'+t.accent+';font-family:'+({serif:'Georgia,serif',sans:'system-ui,sans-serif',mono:'monospace'}[t.font])}
function artBackground(t){const u=safeUrl(t.image_url);return u?'<img class="paper-backdrop" src="'+esc(u)+'" alt="" aria-hidden="true" referrerpolicy="no-referrer">':''}
const sampleDates={ivory:'14 February 2027',botanical:'21 March 2027',starlight:'17 April 2027',rose:'08 May 2027',linen:'12 June 2027'};
async function loadTemplates(){
 const nonce=routeNonce, admin=S.admin && location.hash.startsWith('#/admin');
 try{
   let q=db.from('vxi_templates').select('*');
   if(!admin) q=q.eq('is_listed',true);
   const items=await qp(q.order('created_at').order('id'));
   if(nonce!==routeNonce)return;
   catalogError=false;
   templates=(items||[]).map(t=>({...t,type:t.event_type,sample:t.sample_title,date:sampleDates[t.id]||'Your special date'}));
   const priority=['ivory','botanical','starlight','rose','linen'];
   const rank=t=>priority.includes(t.id)?priority.indexOf(t.id):t.type==='Wedding'?5:6;
   templates.sort((a,b)=>rank(a)-rank(b));
 } catch(error){
   if(nonce!==routeNonce)return;
   catalogError=true;templates=[];
   if(admin)throw error;
 }
}
function inquiryLink(t=null){return 'https://wa.me/94727397294?text='+encodeURIComponent('Hello Vexora Invitations! I would like to discuss a digital invitation'+(t?' using the '+t.name+' template':'')+'. Can you help me with the details?')}

function toast(message){
 const parent=modal.open?modal:document.body;
 if(toastEl.parentElement!==parent)parent.append(toastEl);
 toastEl.textContent=message;toastEl.classList.add('toast-show');
 clearTimeout(toastEl._t);toastEl._t=setTimeout(()=>toastEl.classList.remove('toast-show'),3800);
}
function resetToast(){
 clearTimeout(toastEl._t);toastEl.classList.remove('toast-show');toastEl.textContent='';
 if(modal.contains(toastEl))document.body.append(toastEl);
}
function err(error){
 const msg=error?.message||'Something went wrong. Please try again.';
 toast(error?.code==='23503'?'This record is in use. Change the linked records first.':error?.code==='23505'?'That entry already exists.':error?.code==='23514'?'Check the required fields and limits.':msg);
}
function button(label,action,id='',type='',ico=''){return '<button class="btn '+type+'" type="button" data-action="'+esc(action)+'" data-id="'+esc(id)+'">'+(ico?icon(ico):'')+esc(label)+'</button>'}
function brand(){return '<a href="./" class="brand" aria-label="Vexora Invitations home"><img width="43" height="48" src="./mark.svg" alt=""><span class="brand-copy"><strong>Vexora</strong><small>Invitations</small></span></a>'}
paths.eye='M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0';
paths.chat='M20.8 11.8a8.9 8.9 0 0 1-13.2 7.9L3 21l1.3-4.5a8.9 8.9 0 1 1 16.5-4.7zM9 8c-.9 0-1.7 1-.9 2.8s3 4.2 5.3 4.8c1.4.3 2.3-.6 2.4-1.5l-2.3-1.3-.9 1c-1.2-.5-2.4-1.8-2.9-2.9l.9-.9L9.5 8Z';
paths.chevron='m9 5 7 7-7 7';
paths.close='M5 5l14 14M19 5 5 19';
function contact(label,t=null,cls='primary'){
 return '<a class="btn '+cls+'" href="'+esc(inquiryLink(t))+'" target="_blank" rel="noopener noreferrer">'+icon('chat')+esc(label)+'</a>';
}
function publicHeader(){
 return '<header class="public-header">'+brand()+
 '<nav id="public-menu" aria-label="Main navigation"><a href="#/templates">Collection</a><a href="#/about-service">How it works</a><a href="#/faq">FAQ</a></nav>'+
 '<div class="row">'+(S.session&&!S.admin?'<a class="btn primary" href="#/customer">My account</a>':'<a class="btn primary" href="#/customer/login">Customer login</a>')+contact('Get in touch')+'<button class="nav-toggle" type="button" aria-controls="public-menu" aria-label="Menu" aria-expanded="false" data-action="public-menu">'+icon('menu')+'</button></div></header>';
}
function footer(){return '<footer class="public-footer"><span>© '+new Date().getFullYear()+' Vexora Labs · Digital Invitations</span><span class="row"><a href="https://vexoralabs.com.lk">Vexora Labs</a><a href="#/customer/login">Customer account</a></span></footer>'}
function currentEvent(){return S.events.find(x=>x.id===S.eventId)||null}
function gBy(id){return S.guests.find(x=>x.id===id)}
function money(x,e=currentEvent()){return new Intl.NumberFormat('en',{style:'currency',currency:e?.currency||'LKR',maximumFractionDigits:2}).format(Number(x)||0)}
function fmtDate(d){if(!d)return '—';try{return new Intl.DateTimeFormat('en',{dateStyle:'full',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'))}catch{return d}}
function fmtTime(t){if(!t)return '';const [h,m]=t.split(':');return ((+h%12)||12)+':'+m+' '+(+h>=12?'PM':'AM')}
function fmtStamp(t){return t?new Date(t).toLocaleString():'—'}
function statusText(s){return ({attending:'Attending',declined:'Declined',pending:'Pending'}[s]||s)}
function pill(s,text){return '<span class="pill '+esc(s)+'">'+esc(text||statusText(s))+'</span>'}
function eventStatus(e){return e.is_published?pill('published','Published'):pill('draft','Draft')}
function noData(msg='Create an event to start planning.',cta=true){return '<div class="empty"><span class="eyebrow">Your workspace</span><strong>Nothing here yet</strong><p>'+esc(msg)+'</p>'+(cta?button('Create event','event-new','','primary','plus'):'')+'</div>'}
function head(title,description,actions=''){return '<div class="page-head"><div><h1>'+esc(title)+'</h1><p>'+esc(description)+'</p></div><div class="row">'+actions+'</div></div>'}
function panel(title,body){return '<section class="panel"><h3>'+esc(title)+'</h3>'+body+'</section>'}
function qp(fn){return fn.then(x=>{if(x.error)throw x.error;return x.data})}
function inviteLink(g){return window.VEXORA_INVITATIONS.origin+'/#/invite/'+g.token}
function stats(){let attending=S.guests.filter(g=>g.rsvp_status==='attending'),declined=S.guests.filter(g=>g.rsvp_status==='declined'),pending=S.guests.filter(g=>g.rsvp_status==='pending');return {total:S.guests.length,capacity:S.guests.reduce((a,g)=>a+g.party_limit,0),attending:attending.length,declined:declined.length,pending:pending.length,people:attending.reduce((a,g)=>a+g.attending_count,0),checked:S.guests.filter(g=>g.checked_in_at).length}}
function botanical(){
 const leaf='<path d="M0 0Q-14 -12 1 -34Q13 -15 0 0ZM0 -1L1 -29" fill="none"/>';
 const foliage=[[14,94,-34],[25,65,-20],[48,40,-9],[80,23,35],[107,19,70],[35,53,79],[18,85,58],[64,29,90]];
 const flower='<g transform="translate(50 46)">'+Array.from({length:8},(_,i)=>'<path transform="rotate('+(i*45)+')" d="M0 0C-15 -21 13 -25 0 0Z"/>').join('')+'<circle r="4" fill="currentColor"/></g>';
 return '<svg class="sprig" viewBox="0 0 148 134" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M12 131Q9 8 130 18M20 81Q53 24 100 19"/>'+foliage.map(([x,y,r])=>'<g transform="translate('+x+' '+y+') rotate('+r+')">'+leaf+'</g>').join('')+flower+'<g transform="translate(75 4) scale(.58)">'+flower+'</g></svg>';
}
function decoration(t){
 if(t.layout==='botanical'||t.layout==='framed')return botanical().repeat(2);
 return '';
}
function art(t,cls='preview-card',data={}){
 t=design(t,data);
 const name=data.host_names||data.event_title||t.sample||'You are invited';
 const kind=data.event_type||t.type||t.event_type||'Wedding';
 return '<div class="'+cls+' '+paperClass(t)+'" style="'+paperStyles(t)+'">'+artBackground(t)+decoration(t)+
 '<span class="mini-detail">'+esc(kind)+' invitation</span><div class="paper-ornament" aria-hidden="true">'+esc(t.ornament)+'</div>'+
 '<div class="paper-name">'+esc(name)+'</div><div class="paper-line"></div>'+
 '<div class="paper-date">'+esc(data.event_date?fmtDate(data.event_date):t.date)+'</div>'+
 (data.venue?'<div class="paper-date">'+esc(data.venue)+'</div>':'')+'</div>';
}
function listed(){return templates.filter(t=>t.is_listed!==false)}
function templateGrid(selected=null,admin=false){
 const cards=admin?templates:listed().filter(t=>category==='All'||t.type===category);
 if(!cards.length)return '<div class="empty"><p>'+(catalogError?'We couldn’t load the collection. Check your connection and try again.':'No designs are available here yet.')+'</p>'+(catalogError?button('Try again','retry'):contact('Request a design'))+'</div>';
 return '<div class="templates">'+cards.map(t=>'<button type="button" class="template-card '+(selected===t.id?'selected':'')+'" data-action="'+(admin?'choose-template':'preview-template')+'" data-id="'+esc(t.id)+'"><div class="mount">'+art(t)+'</div><div class="copy"><div><strong>'+esc(t.name)+'</strong><small>'+esc(t.type)+(selected===t.id?' · Selected':'')+'</small></div>'+icon(selected===t.id?'check':'arrow')+'</div></button>').join('')+'</div>';
}
function filters(){
 const types=['All',...new Set(listed().map(t=>t.type))];
 if(!types.includes(category))category='All';
 return types.length>1?'<div class="categories" role="group" aria-label="Filter designs">'+types.map(k=>'<button type="button" data-action="category" data-id="'+esc(k)+'" aria-pressed="'+(category===k)+'">'+esc(k)+'</button>').join('')+'</div>':'';
}
const anchors={'#/templates':'collection','#/about-service':'process','#/faq':'questions'};
function jumpToSection(){
 const section=document.getElementById(anchors[location.hash]);
 if(section){section.scrollIntoView({block:'start'});section.focus({preventScroll:true})}
 else window.scrollTo(0,0);
}
function publicLanding(){
 document.title='Vexora Invitations · Digital Wedding Invitations';
 const first=listed().find(t=>t.type==='Wedding')||listed()[0];
 const sample=first?button('Try a preview','preview-template',first.id,'ghost','eye'):'';
 app.innerHTML=publicHeader()+`
 <main class="studio" id="content">
  <section class="opener">
   <div class="intro">
    <span class="kicker">Digital wedding invitations</span>
    <h1>An invitation<br>to <em>remember.</em></h1>
    <p>Give every guest a personal invitation, with your wedding details, a private QR pass and an easy way to RSVP.</p>
    <div class="intro-actions"><a class="btn primary" href="#/templates">Explore designs ${icon('arrow')}</a>${sample}</div>
   </div>
   <div class="still"><img width="1402" height="1122" fetchpriority="high" src="./vendor/stationery.jpg" alt="A gold botanical wedding invitation for Amara and Nimal, with an olive envelope, wax seal and white roses"></div>
  </section>
  <section class="collection wrap" id="collection" tabindex="-1">
   <div class="section-top"><div><span class="kicker">The collection</span><h2>Find your design</h2></div>${filters()}</div>
   <div id="designs" aria-live="polite">${templateGrid()}</div>
  </section>
  <section id="process" class="process" tabindex="-1">
   <div class="wrap"><span class="kicker">How it works</span><h2>From the first look to the last RSVP</h2>
   <ol>
    <li>${icon('pen')}<h3>Choose a design</h3><p>Try your names, date and venue on a design. Tell us which one you love on WhatsApp.</p></li>
    <li>${icon('mail')}<h3>Make it personal</h3><p>We prepare your invitation, add a note for each guest and set up your RSVP deadline.</p></li>
    <li>${icon('qr')}<h3>Share and celebrate</h3><p>Send each guest their own link. We help you track replies, plan seating and check in guests by QR.</p></li>
   </ol></div>
  </section>
  <section class="questions wrap" id="questions" tabindex="-1"><div><span class="kicker">FAQ</span><h2>Before you send</h2>${contact('Ask on WhatsApp')}</div>
   <div><details><summary>Do guests need an app?</summary><p>No. Their invitation, RSVP form and QR pass open in a browser on their phone or computer.</p></details>
    <details><summary>Can I personalize each invitation?</summary><p>Yes. You can choose the design, guest name, message and how many people each invitation covers.</p></details>
    <details><summary>Who can open a guest link?</summary><p>Anyone with the link or QR can view that invitation and reply while RSVPs are open. Share it privately. Contact us to replace a lost or forwarded link.</p></details>
    <details><summary>How do I order?</summary><p>Choose a design and contact us on WhatsApp for a quote. We confirm the details and payment with you before your invitations go live.</p></details>
   </div>
  </section>
 </main>`+footer();
 jumpToSection();
}
function login(message=''){document.title='Admin sign in · Vexora Invitations';app.innerHTML=publicHeader()+'<main class="login-wrap" id="content"><section class="panel login-box"><span class="eyebrow">Private administration</span><h1>Welcome back.</h1><p>Enter your authorized Vexora email to receive a sign-in link.</p>'+(message?'<p class="message">'+esc(message)+'</p>':'')+'<form id="login-form"><label class="field">Admin email<input type="email" name="email" autocomplete="email" value="'+esc(S.authEmail)+'" required placeholder="you@example.com"></label><button class="btn primary" type="submit">Send sign-in link '+icon('arrow')+'</button></form><form id="otp-form" '+(S.authEmail?'':'hidden')+'><label class="field">One-time code (if provided)<input name="code" autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]{6,10}" required maxlength="10"></label><button class="btn" type="submit">Verify code</button></form><a class="muted" href="#/templates">Back to the collection</a></section></main>'+footer()}
function adminShell(content){const view=S.view;let nav=navSections.map(([section,links])=>'<div class="nav-section">'+section+'</div>'+links.map(([id,label,ico])=>'<a class="nav-link '+(view===id?'active':'')+'" href="#/control-room/'+id+'">'+icon(ico)+esc(label)+'</a>').join('')).join('');app.innerHTML='<div class="admin-shell"><aside class="sidebar" id="sidebar">'+brand()+'<label class="sidebar-search">'+icon('list')+'<input id="workspace-search" aria-label="Find workspace section" placeholder="Find a section…" autocomplete="off"><kbd>Ctrl K</kbd></label>'+nav+'<div class="sidebar-bottom"><a class="nav-link" href="./">'+icon('arrow')+'View public site</a><button type="button" class="btn ghost" data-action="logout">'+icon('logout')+' Sign out</button></div></aside><div class="scrim" data-action="close-sidebar" hidden></div><div class="admin-content"><header class="topbar"><div class="row"><button type="button" class="btn icon menu-toggle" data-action="toggle-sidebar" aria-label="Toggle navigation" aria-controls="sidebar" aria-expanded="false">'+icon('menu')+'</button><span class="live"><i></i> Event workspace</span></div><div class="row"><select class="event-select" id="select-event" aria-label="Current event">'+(S.events.length?S.events.map(e=>'<option value="'+e.id+'" '+(e.id===S.eventId?'selected':'')+'>'+esc(e.title)+'</option>').join(''):'<option value="">No events</option>')+'</select>'+button('New event','event-new','','primary','plus')+'</div></header><main id="content" class="content">'+content+'</main></div></div>';document.title='Admin · Vexora Invitations'}
function stat(label,value,desc,ico){return '<div class="stat"><div class="stat-head">'+esc(label)+icon(ico)+'</div><strong>'+esc(value)+'</strong><small>'+esc(desc)+'</small></div>'}
function responseChart(s){let vals=[['Attending',s.attending,'yes'],['Pending',s.pending,'pending'],['Declined',s.declined,'no']];let max=Math.max(1,...vals.map(x=>x[1]));return '<div class="response-chart" aria-label="RSVP response count">'+vals.map(([label,n,k])=>'<div class="chart-col"><strong>'+n+'</strong><div class="chart-bar-track"><span class="chart-bar '+k+'" style="height:'+Math.max(n?8:0,n/max*100)+'%"></span></div><small>'+label+'</small></div>').join('')+'</div>'}
function activityList(limit=8){return S.activity.length?'<div class="resource-list">'+S.activity.slice(0,limit).map(x=>'<div class="resource"><div><strong>'+esc(x.action)+'</strong><p>'+esc(x.detail)+'</p></div><small>'+esc(fmtStamp(x.created_at))+'</small></div>').join('')+'</div>':noData('Guest replies and check-ins will appear here.',false)}
function overview(){const e=currentEvent(),s=stats();if(!e)return head('Overview','Manage every celebration from your workspace.',button('Create event','event-new','','primary','plus'))+noData();return head('Overview',e.title+' · '+fmtDate(e.event_date),eventStatus(e)+button('Edit event','event-edit',e.id,'ghost','pen'))+'<div class="stats">'+stat('Invitations',s.total,'Guest records','users')+stat('Attending',s.people,s.attending+' accepted invitations','check')+stat('Pending',s.pending,'Awaiting response','mail')+stat('Estimated cost',money(Number(e.fixed_cost)+s.people*Number(e.cost_per_guest),e),'Based on confirmed attendance','budget')+'</div><div class="grid2">'+panel('RSVP summary',responseChart(s)+'<div class="bar-label"><span>'+s.total+' invitations</span><span>'+s.people+' confirmed guests</span></div><div class="progress"><span class="yes" style="width:'+(s.total?s.attending/s.total*100:0)+'%"></span><span class="pending" style="width:'+(s.total?s.pending/s.total*100:0)+'%"></span><span class="no" style="width:'+(s.total?s.declined/s.total*100:0)+'%"></span></div><div class="row">'+pill('attending',s.attending+' attending')+pill('pending',s.pending+' pending')+pill('declined',s.declined+' declined')+'</div><div style="margin-top:16px"><a class="btn" href="#/control-room/rsvp">Open RSVP management</a></div>')+panel('Event status','<p>'+esc(e.host_names||e.title)+'</p><p>'+esc(e.venue||'Venue not set')+'</p><div class="row" style="margin-top:15px">'+button('Add guest','guest-new','','primary','plus')+'<a class="btn" href="#/control-room/builder">Invitation builder</a></div>')+'</div><div style="margin-top:18px">'+panel('Recent activity',activityList(5))+'</div>'}
function events(){return head('Event management','Create and manage customer celebrations.',button('New event','event-new','','primary','plus'))+(S.events.length?'<div class="grid3">'+S.events.map(e=>'<article class="event-card '+(e.id===S.eventId?'active':'')+'"><div class="row between">'+pill('draft',e.event_type)+eventStatus(e)+' '+pill(e.payment_status==='paid'?'published':'pending',e.payment_status==='paid'?'Payment confirmed':'Payment pending')+'</div><h3>'+esc(e.title)+'</h3><p>'+esc(fmtDate(e.event_date))+'</p><p>Customer: '+esc(e.customer_name||'Not provided')+'</p><div class="row">'+button('Open','event-open',e.id,'primary')+button('Edit','event-edit',e.id)+button('Delete','event-delete',e.id,'danger small')+'</div></article>').join('')+'</div>':noData())}
function guestRows(filter='all'){return S.guests.filter(g=>(filter==='all'||g.rsvp_status===filter)&&(!S.search||[g.name,g.email,g.phone].some(x=>String(x).toLowerCase().includes(S.search.toLowerCase()))))}
function guestTable(mode='guests'){const rows=guestRows(mode==='rsvp'?S.filter:'all');if(!rows.length)return noData('No matching guest records.',false);return '<div class="table-wrap"><table><thead><tr><th>Guest</th><th>Allowed</th><th>RSVP</th><th>Attending</th><th>Actions</th></tr></thead><tbody>'+rows.map(g=>'<tr><td><strong>'+esc(g.name)+'</strong><small>'+esc(g.email||g.phone||'No contact details')+'</small></td><td>'+g.party_limit+'</td><td>'+pill(g.rsvp_status)+'</td><td>'+g.attending_count+'</td><td><div class="row">'+button('Edit','guest-edit',g.id,'small')+button('QR / Link','share',g.id,'small')+(mode==='guests'?button('Remove','guest-delete',g.id,'danger small'):'')+'</div></td></tr>').join('')+'</tbody></table></div>'}
function guests(rsvp=false){const e=currentEvent();if(!e)return head(rsvp?'RSVP management':'Guest management','Select or create an event first.')+noData();const s=stats();return head(rsvp?'RSVP management':'Guest management',rsvp?'Review guest decisions and confirmed party sizes.':'Add, customize and remove individual guests.',button('Add guest','guest-new','','primary','plus')+(!rsvp?button('Import CSV','guest-import','','ghost'):'')+button('Export CSV','export-guests','','ghost'))+(rsvp?'<div class="stats">'+stat('Accepted',s.attending,'Invitations','check')+stat('Declined',s.declined,'Invitations','mail')+stat('Pending',s.pending,'Awaiting a reply','activity')+stat('Confirmed people',s.people,'Total headcount','users')+'</div>':'')+'<div class="panel"><div class="filters"><input id="search-guests" placeholder="Search by name, phone or email" aria-label="Search guests" value="'+esc(S.search)+'">'+(rsvp?'<select id="filter-rsvp" aria-label="RSVP filter">'+['all','attending','pending','declined'].map(k=>'<option value="'+k+'" '+(k===S.filter?'selected':'')+'>'+esc(k==='all'?'All responses':statusText(k))+'</option>').join('')+'</select>':'')+'</div><div id="guest-table">'+guestTable(rsvp?'rsvp':'guests')+'</div></div>'}
function builder(){const e=currentEvent();if(!e)return head('Invitation builder','Create a customer event before selecting a template.')+noData();return head('Invitation builder','Select a template, customize this event independently, then activate it after payment.',button('Customize this invitation','event-design',e.id,'primary','pen')+button('Guest experience','event-experience',e.id,'ghost')+button('Edit event','event-edit',e.id,'ghost')+button('Template manager','open-templates','','ghost'))+'<div class="panel"><div class="row between"><div><h3>Choose a collection</h3><p>Templates are independent of event data.</p></div>'+eventStatus(e)+'</div>'+templateGrid(e.template,true)+'</div><div class="grid2" style="margin-top:18px">'+panel('Live template preview',art(tpl(e.template),'invitation-art',{...e,event_title:e.title})) +panel('Publishing','<p>Published events allow their unique guest invitations to open. Unpublish to disable all guest links without deleting records.</p><div class="row" style="margin-top:18px">'+pill(e.payment_status==='paid'?'published':'pending',e.payment_status==='paid'?'Payment confirmed':'Payment pending')+button('Confirm payment','payment-confirm',e.id,'ghost')+button(e.is_published?'Unpublish event':'Activate invitation','publish',e.id,e.is_published?'danger':'primary')+'</div><hr style="border:0;border-top:1px solid #ffffff16;margin:20px 0"><p>Customize the message, name and RSVP allowance for each guest in Guest Management.</p><a style="margin-top:14px" class="btn" href="#/control-room/guests">Manage guests</a>')+'</div>'}
function sending(qrOnly=false){const e=currentEvent();if(!e)return head(qrOnly?'QR management':'Invitation sending','Select an event.')+noData();return head(qrOnly?'QR management':'Invitation sending','Every guest has a unique, private invitation link.',button('Add guest','guest-new','','primary','plus'))+(!e.is_published?'<div class="message" style="margin-bottom:16px">This event is unpublished. Guest links will not open until you publish the event.</div>':'')+(S.guests.length?'<div class="grid3">'+S.guests.map(g=>'<div class="event-card"><div class="row between"><h3>'+esc(g.name)+'</h3>'+pill(g.rsvp_status)+'</div><p>'+g.party_limit+' invited · '+g.attending_count+' confirmed</p><div class="row">'+button(qrOnly?'View QR':'Share invitation','share',g.id,'primary','qr')+button('Copy link','copy-link',g.id,'ghost','copy')+'</div></div>').join('')+'</div>':noData('Add guests to create unique links and QR codes.',false))}
function checkin(){const e=currentEvent();if(!e)return head('Check-in','Select an event.')+noData();return head('Check-in','Record arrival of invited guests.',button('Find invite by link / QR token','checkin-scan','','primary','qr'))+'<div class="stats">'+stat('Guest records',S.guests.length,'Invited','users')+stat('Confirmed people',stats().people,'RSVP headcount','check')+stat('Checked-in invitations',stats().checked,'Marked arrived','check')+stat('Awaiting arrival',Math.max(0,stats().attending-S.guests.filter(g=>g.rsvp_status==='attending'&&g.checked_in_at).length),'Confirmed invitations','clock')+'</div><div class="panel">'+(S.guests.length?'<div class="resource-list">'+S.guests.map(g=>'<div class="resource"><div><strong>'+esc(g.name)+'</strong><p>'+esc(statusText(g.rsvp_status))+' · '+g.attending_count+' confirmed '+(g.checked_in_at?' · Arrived '+esc(fmtStamp(g.checked_in_at)):'')+'</p></div>'+button(g.checked_in_at?'Undo check-in':'Check in','checkin',g.id,g.checked_in_at?'ghost':'primary','check')+'</div>').join('')+'</div>':noData('Add guests first.',false))+'</div>'}
function seating(){const e=currentEvent();if(!e)return head('Seating planner','Select an event.')+noData();return head('Seating planner','Create tables and assign invited parties.',button('Add table','table-new','','primary','plus'))+'<div class="grid3">'+(S.tables.length?S.tables.map(t=>{const assigned=S.guests.filter(g=>g.seat_table_id===t.id),used=assigned.reduce((a,g)=>a+(g.rsvp_status==='attending'?g.attending_count:g.rsvp_status==='declined'?0:g.party_limit),0);return '<article class="event-card"><h3>'+esc(t.name)+'</h3><p>'+used+' / '+t.capacity+' places planned</p>'+(used>t.capacity?pill('declined','Over capacity'):'')+'<div class="bar-track"><div style="width:'+Math.min(100,used/t.capacity*100)+'%"></div></div>'+assigned.map(g=>'<small>'+esc(g.name)+'</small>').join('')+'<div class="row">'+button('Edit','table-edit',t.id,'small')+button('Remove','table-delete',t.id,'danger small')+'</div></article>'}).join(''):noData('Create seating tables first.',false))+'</div><div style="margin-top:18px">'+panel('Assign guests',S.guests.length?'<div class="resource-list">'+S.guests.map(g=>'<div class="resource"><div><strong>'+esc(g.name)+'</strong><p>'+g.party_limit+' invited · '+esc(statusText(g.rsvp_status))+'</p></div><select data-seat-guest="'+g.id+'" aria-label="Table for '+escAttr(g.name)+'" style="width:auto"><option value="">Unassigned</option>'+S.tables.map(t=>'<option value="'+t.id+'" '+(g.seat_table_id===t.id?'selected':'')+'>'+esc(t.name)+'</option>').join('')+'</select></div>').join('')+'</div>':noData('No guests yet.',false))+'</div>'}
function venue(){const e=currentEvent();if(!e)return head('Venue manager','Select an event.')+noData();return head('Venue manager','Location and guest-facing event details.',button('Edit event details','event-edit',e.id,'primary','pen'))+panel('Venue details','<h2>'+esc(e.venue||'Venue not set')+'</h2><p>'+esc(fmtDate(e.event_date))+' '+esc(fmtTime(e.event_time))+' · '+esc(e.timezone)+'</p><p style="margin-top:14px">Dress code: '+esc(e.dress_code||'Not set')+'</p>'+(safeUrl(e.venue_map_url)?'<a class="btn" style="margin-top:15px" href="'+esc(safeUrl(e.venue_map_url))+'" target="_blank" rel="noopener noreferrer">Open map</a>':''))}
function tasks(){if(!currentEvent())return head('Task manager','Select an event.')+noData();return head('Task manager','Plan the work before your event.',button('New task','task-new','','primary','plus'))+panel('Checklist',S.tasks.length?'<div class="resource-list">'+S.tasks.map(t=>'<div class="resource"><label class="check"><input type="checkbox" data-task-toggle="'+t.id+'" '+(t.done?'checked':'')+'><span><strong '+(t.done?'style="text-decoration:line-through"':'')+'>'+esc(t.title)+'</strong><small style="display:block">'+esc(t.due_date||'No deadline')+'</small></span></label>'+button('Remove','task-delete',t.id,'danger small')+'</div>').join('')+'</div>':noData('Add tasks to your event checklist.',false))}
function media(gallery=false){const e=currentEvent();if(!e)return head(gallery?'Guest gallery':'Photo, video & music','Select an event.')+noData();let items=S.media.filter(m=>gallery?m.kind==='photo':true);return head(gallery?'Guest gallery':'Photo, video & music',gallery?'Review and approve photo links for your event.':'Manage approved media links for your invitation.',button('Add media link','media-new','','primary','plus'))+(gallery?'<div class="message" style="margin-bottom:14px">Guest photo-link submissions are '+(e.allow_guest_gallery?'enabled':'disabled')+'. You can change this in Settings. Submissions are private until approved.</div>':'')+(items.length?'<div class="grid3">'+items.map(m=>'<div class="event-card"><div class="row between">'+pill('draft',m.kind)+pill(m.approved?'published':'pending',m.approved?'Approved':'Pending')+'</div><h3>'+esc(m.title)+'</h3><a class="btn" target="_blank" rel="noopener noreferrer" href="'+esc(safeUrl(m.url))+'">Open media link</a><div class="row">'+button(m.approved?'Hide':'Approve','media-approve',m.id,m.approved?'ghost small':'primary small')+button('Delete','media-delete',m.id,'danger small')+'</div></div>').join('')+'</div>':noData('Add a photo, video, or music link. Only approved items are shown to guests.',false))}
function analytics(){const e=currentEvent(),s=stats();if(!e)return head('Budget & analytics','Select an event.')+noData();const estimated=Number(e.fixed_cost)+s.people*Number(e.cost_per_guest),max=Number(e.fixed_cost)+s.capacity*Number(e.cost_per_guest),remaining=Number(e.target_budget)-estimated;return head('Budget & analytics','Estimate your event cost from confirmed headcount.',button('Edit budget','event-edit',e.id,'primary','pen')+button('Export guests','export-guests','','ghost'))+'<div class="stats">'+stat('Budget target',money(e.target_budget),'Planned total','budget')+stat('Confirmed estimate',money(estimated),'Fixed + attending guests','chart')+stat('Maximum estimate',money(max),'If all invited people attend','users')+stat('Budget remaining',money(remaining),'Target minus estimate','budget')+'</div><div class="grid2">'+panel('Cost inputs','<div class="resource-list"><div class="resource"><span>Fixed event costs</span><strong>'+money(e.fixed_cost)+'</strong></div><div class="resource"><span>Cost per confirmed person</span><strong>'+money(e.cost_per_guest)+'</strong></div><div class="resource"><span>Confirmed people</span><strong>'+s.people+'</strong></div></div>')+panel('Response breakdown',['attending','declined','pending'].map(k=>{let n=s[k];return '<div class="bar-label"><span>'+esc(statusText(k))+'</span><strong>'+n+'</strong></div><div class="bar-track"><div style="width:'+(s.total?n/s.total*100:0)+'%"></div></div>'}).join('')+'<p>Counts update when guest replies are refreshed.</p>')+'</div>'}
function settings(){let e=currentEvent();return head('Settings','Admin access, publication and event rules.',button('Export event backup','export-event','','ghost'))+panel('Account & security','<p>Signed in as '+esc(S.session?.user?.email||'authorized admin')+'. Admin-only data is protected by database-level access rules. Each guest link is a private bearer link; share it only with the intended person.</p><div class="row" style="margin-top:14px">'+button('Sign out','logout','','ghost')+'</div>')+(e?'<div style="margin-top:18px">'+panel('Event rules','<form id="settings-form" class="stack"><label class="check"><input type="checkbox" name="allow_rsvp_changes" '+(e.allow_rsvp_changes?'checked':'')+'> Allow guests to change their RSVP</label><label class="check"><input type="checkbox" name="allow_guest_gallery" '+(e.allow_guest_gallery?'checked':'')+'> Allow guest photo-link submissions (moderated)</label><label class="field">RSVP deadline<input type="date" name="rsvp_deadline" value="'+esc(e.rsvp_deadline||'')+'"></label><button class="btn primary" type="submit">Save RSVP & gallery rules</button></form>')+'</div>':'')}
function adminView(){if(!isWorkspace())return;const views={overview,'customer-requests':customerRequestsPage,'customer-requests':customerRequestsPage,events,guests:()=>guests(false),rsvp:()=>guests(true),activity:()=>head('Live activity','Recent guest changes and check-ins.',button('Refresh','refresh','','ghost'))+panel('Activity log',activityList(100)),builder,'templates-admin':templateManager,sending:()=>sending(false),qr:()=>sending(true),checkin,seating,venue,tasks,gallery:()=>media(true),media:()=>media(false),analytics,settings};adminShell((Object.hasOwn(views,S.view)?views[S.view]:overview)())}
let refreshId=0;
function isWorkspace(){return S.admin&&!!S.session&&location.hash.startsWith('#/control-room')}
function clearWorkspace(){
 ++refreshId;
 Object.assign(S,{admin:false,customer:false,authEmail:'',events:[],guests:[],tables:[],media:[],tasks:[],activity:[],requests:[],eventId:null,view:'overview',search:'',filter:'all'});
 templates=[];closeModal();
 try{localStorage.removeItem('vxi-current-event')}catch{}
}
async function rows(makeQuery){
 const results=[];
 for(let offset=0;;offset+=500){
   const part=await qp(makeQuery().range(offset,offset+499));
   results.push(...part);
   if(part.length<500)return results;
 }
}
async function refreshEvents(preferred=null){
 if(!isWorkspace())return;
 const request=++refreshId;
 const events=await rows(()=>db.from('vxi_events').select('*').order('created_at',{ascending:false}).order('id'));
 if(request!==refreshId||!isWorkspace())return;
 let stored;
 try{stored=localStorage.getItem('vxi-current-event')}catch{}
 const id=[preferred,S.eventId,stored].find(id=>events.some(e=>e.id===id))||events[0]?.id||null;
 await refreshEvent(id,events);
}
async function refreshEvent(id=S.eventId,events=S.events){
 if(!isWorkspace())return;
 const request=++refreshId;
 const q=table=>rows(()=>db.from(table).select('*').eq('event_id',id).order('id'));
 const data=id?await Promise.all([q('vxi_guests'),q('vxi_tables'),q('vxi_tasks'),q('vxi_media'),qp(db.from('vxi_activity').select('*').eq('event_id',id).order('created_at',{ascending:false}).limit(100))]):[[],[],[],[],[]];
 if(request!==refreshId||!isWorkspace())return;
 S.events=events;S.eventId=id;
 [S.guests,S.tables,S.tasks,S.media,S.activity]=data;
 try{if(id)localStorage.setItem('vxi-current-event',id);else localStorage.removeItem('vxi-current-event')}catch{}
 S.guests.sort((a,b)=>a.name.localeCompare(b.name));
 S.tasks.sort((a,b)=>Number(a.done)-Number(b.done)||String(a.due_date||'9999').localeCompare(String(b.due_date||'9999')));
}
function reserved(g){return g.rsvp_status==='attending'?g.attending_count:g.rsvp_status==='declined'?0:g.party_limit}
function plannedSeats(tableId,exclude){return S.guests.filter(g=>g.seat_table_id===tableId&&g.id!==exclude).reduce((sum,g)=>sum+reserved(g),0)}
function validateDeadline(deadline,day){if(deadline&&deadline>day)throw Error('The RSVP deadline must be on or before the event date.')}

function showModal(title,body){resetToast();modal.innerHTML='<div class="modal-top"><h2 id="modal-title">'+esc(title)+'</h2><button class="btn icon" type="button" data-action="modal-close" aria-label="Close">×</button></div>'+body;modal.scrollTop=0;if(!modal.open)modal.showModal()}
let importDraft=null;
function closeModal(){importDraft=null;resetToast();if(modal.open)modal.close();modal.innerHTML=''}
modal.addEventListener('close',()=>{if(!modal.open){importDraft=null;if(modal.contains(toastEl))resetToast();modal.replaceChildren()}});

function field(name,label,value='',type='text',extra='',wide=false){return '<label class="field '+(wide?'wide':'')+'">'+esc(label)+'<input type="'+esc(type)+'" name="'+name+'" value="'+escAttr(value)+'" '+extra+'></label>'}
function area(name,label,value='',max=1000,wide=true){return '<label class="field '+(wide?'wide':'')+'">'+esc(label)+'<textarea name="'+name+'" maxlength="'+max+'">'+esc(value)+'</textarea></label>'}
function selectField(name,label,value,options,extra=''){return '<label class="field">'+esc(label)+'<select name="'+name+'" '+extra+'>'+options.map(o=>{const [k,l]=Array.isArray(o)?o:[o,o];return '<option value="'+esc(k)+'" '+(value===k?'selected':'')+'>'+esc(l)+'</option>'}).join('')+'</select></label>'}
function section(label){return '<div class="section-label">'+esc(label)+'</div>'}
function actions(save='Save'){return '<div class="form-actions"><button type="button" class="btn ghost" data-action="modal-close">Cancel</button><button type="submit" class="btn primary">'+esc(save)+'</button></div>'}
function eventForm(id=null){const e=S.events.find(x=>x.id===id)||{};showModal(id?'Edit event':'Create customer event','<form id="event-form" data-id="'+esc(id||'')+'"><div class="form-grid">'+section('Customer details')+field('customer_name','Customer name',e.customer_name,'text','maxlength="160" required',true)+field('customer_email','Customer email',e.customer_email,'email','maxlength="254"')+field('customer_phone','Customer phone',e.customer_phone,'tel','maxlength="40"')+section('Payment & activation')+selectField('payment_status','Payment received?',e.payment_status||'pending',[['pending','Not yet confirmed'],['paid','Confirmed by admin']])+field('payment_note','Internal payment reference / note',e.payment_note,'text','maxlength="500"')+section('Event & invitation')+field('title','Event title',e.title,'text','required maxlength="160"',true)+selectField('event_type','Event type',e.event_type||'Wedding',['Wedding','Birthday','Event','Meeting'])+selectField('template','Template',e.template||'ivory',templates.map(t=>[t.id,t.name]))+field('host_names','Couple / host names',e.host_names,'text','maxlength="160"',true)+field('event_date','Date',e.event_date,'date','required')+field('event_time','Time',e.event_time?.slice(0,5)||'','time')+selectField('timezone','Time zone',e.timezone||'Asia/Colombo',['Asia/Colombo','Asia/Dubai','Europe/London','Europe/Rome','Europe/Moscow','America/New_York','UTC'])+field('rsvp_deadline','RSVP deadline',e.rsvp_deadline,'date')+field('venue','Venue / address',e.venue,'text','maxlength="300"',true)+field('venue_map_url','Map link (HTTPS)',e.venue_map_url,'url','maxlength="1500"',true)+field('dress_code','Dress code',e.dress_code,'text','maxlength="300"',true)+area('invitation_note','Invitation message',e.invitation_note,2000)+section('Budget planning')+selectField('currency','Currency',e.currency||'LKR',['LKR','USD','EUR','GBP','AED','SAR','RUB'])+field('target_budget','Budget target',e.target_budget||0,'number','min="0" max="999999999999" step="0.01"')+field('fixed_cost','Fixed costs',e.fixed_cost||0,'number','min="0" max="999999999999" step="0.01"')+field('cost_per_guest','Cost per guest',e.cost_per_guest||0,'number','min="0" max="999999999999" step="0.01"')+'</div>'+actions(id?'Save changes':'Create event')+'</form>')}
function guestForm(id=null){if(!currentEvent())return toast('Create an event first.');const g=gBy(id)||{};showModal(id?'Customize guest':'Add guest','<form id="guest-form" data-id="'+esc(id||'')+'"><div class="form-grid">'+field('name','Guest name',g.name,'text','required maxlength="160"',true)+field('email','Email',g.email,'email','maxlength="254"')+field('phone','Phone (international)',g.phone,'tel','maxlength="40"')+field('party_limit','Maximum invited people',g.party_limit||1,'number','min="1" max="20" required')+selectField('rsvp_status','RSVP',g.rsvp_status||'pending',[['pending','Pending'],['attending','Attending'],['declined','Declined']])+field('attending_count','Confirmed people',g.attending_count||0,'number','min="0" max="20"')+selectField('seat_table_id','Seating table',g.seat_table_id||'', [['','Unassigned'],...S.tables.map(t=>[t.id,t.name])])+area('personal_message','Personalized invitation message',g.personal_message,1000)+area('reply_note','RSVP reply / dietary note',g.reply_note,1000)+'</div>'+actions(id?'Save guest':'Add guest')+'</form>')}
function tableForm(id=null){if(!currentEvent())return;let t=S.tables.find(x=>x.id===id)||{};showModal(id?'Edit seating table':'New seating table','<form id="table-form" data-id="'+(id||'')+'"><div class="form-grid">'+field('name','Table name',t.name,'text','required maxlength="100"')+field('capacity','Capacity',t.capacity||8,'number','required min="1" max="100"')+'</div>'+actions()+'</form>')}
function taskForm(){if(!currentEvent())return;showModal('New task','<form id="task-form" class="stack">'+field('title','Task title','','text','required maxlength="160"')+field('due_date','Due date','','date')+actions('Add task')+'</form>')}
function mediaForm(){if(!currentEvent())return;showModal('Add media link','<form id="media-form" class="stack">'+selectField('kind','Media type',S.view==='gallery'?'photo':'video',[['photo','Photo'],['video','Video'],['music','Music']])+field('title','Title','','text','required maxlength="160"')+field('url','Secure HTTPS link','','url','required maxlength="1500"')+'<label class="check"><input type="checkbox" name="approved" checked> Approve for guest viewing</label>'+actions('Add media')+'</form>')}
function qrSvg(value){let q=qrcode(0,'M');q.addData(value);q.make();return q.createSvgTag(5,20)}
function fileDownload(name,content,type){const a=document.createElement('a');const u=URL.createObjectURL(new Blob([content],{type}));a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function filename(s){return String(s||'invitation').replace(/[^a-zA-Z0-9_-]/g,'-').slice(0,70)||'invitation'}
async function copyText(value){if(navigator.clipboard){await navigator.clipboard.writeText(value)}else{const el=document.createElement('textarea');el.value=value;(modal.open?modal:document.body).append(el);el.select();if(!document.execCommand('copy')){el.remove();throw Error('Copy failed; copy the displayed link manually.')}el.remove()}toast('Copied to clipboard')}
function shareModal(id){const g=gBy(id),e=currentEvent();if(!g||!e)return;const url=inviteLink(g);let phone=String(g.phone||'').replace(/\D/g,'');if(/^0\d{9}$/.test(phone))phone='94'+phone.slice(1);let text='Hello '+g.name+'! You are invited to '+e.title+'. View your personal invitation and RSVP here: '+url;const wa=phone.length>=8&&phone.length<=15?'https://wa.me/'+phone+'?text='+encodeURIComponent(text):'';showModal('Invitation for '+g.name,(!e.is_published?'<div class="message">Event is still a draft. Publish before sharing.</div>':'')+'<p>Share only with this guest. The QR code opens their unique invitation.</p><div class="qr-preview">'+qrSvg(url)+'</div><div class="copy-field"><input aria-label="Unique guest link" readonly value="'+escAttr(url)+'">'+button('Copy','copy-link',g.id,'primary small','copy')+'</div><div class="row" style="margin-top:15px">'+button('Download QR','download-qr',g.id,'primary','qr')+'<a class="btn" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">Open invitation</a>'+(wa?'<a class="btn" href="'+esc(wa)+'" target="_blank" rel="noopener noreferrer">WhatsApp draft</a>':'')+'</div><div class="revoke">'+button('Replace link and QR','rotate-link',g.id,'danger small')+'<small>Use this if a link has been shared by mistake.</small></div>')}
function csvCell(x){let v=String(x??'');if(/^[\s\u0000-\u001f]*[=+\-@＝＋－＠]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'}
function exportGuests(){let e=currentEvent();if(!e)return toast('No event selected.');let rows=[['Guest','Email','Phone','Invitation limit','RSVP','Attending count','Reply note','Checked in','Table'],...S.guests.map(g=>[g.name,g.email,g.phone,g.party_limit,g.rsvp_status,g.attending_count,g.reply_note,g.checked_in_at,S.tables.find(t=>t.id===g.seat_table_id)?.name||''])];fileDownload(filename(e.title)+'-guests.csv',rows.map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8')}
function exportEvent(){if(!currentEvent())return toast('No event selected.');fileDownload(filename(currentEvent().title)+'-backup.json',JSON.stringify({event:currentEvent(),guests:S.guests,tables:S.tables,tasks:S.tasks,media:S.media},null,2),'application/json')}
function guestView(j){const t=design(j.template_design||tpl(j.template)),note=j.invitation_note||'We would love to have you join us.';document.title=j.event_title+' · Vexora Invitations';app.innerHTML='<main class="guest-shell" id="content"><div class="guest-card"><div class="guest-footer">'+brand()+'</div><section class="invitation-art '+paperClass(t)+'" style="'+paperStyles(t)+'">'+artBackground(t)+decoration(t)+'<span class="mini-detail">'+esc(j.event_type)+' invitation</span><div class="paper-ornament">'+esc(t.ornament)+'</div><div class="paper-name">'+esc(j.host_names||j.event_title)+'</div>'+(j.host_names?'<p style="margin-top:12px">'+esc(j.event_title)+'</p>':'')+'<div class="paper-line"></div><div class="paper-date">'+esc(fmtDate(j.event_date))+(j.event_time?' · '+esc(fmtTime(j.event_time)):'')+'</div><div class="paper-date">'+esc(j.venue||'Venue to be announced')+'</div><div class="paper-line"></div><p>Dear '+esc(j.guest_name)+',</p><p style="margin-top:10px">'+esc(j.personal_message||note)+'</p><div class="guest-links"><button class="btn" data-action="to-reply">View RSVP</button><button class="btn" data-action="to-pass">My QR pass</button></div></section><section class="panel"><h2>Event details</h2><div class="resource"><div><strong>Date & time</strong><p>'+esc(fmtDate(j.event_date))+' '+esc(fmtTime(j.event_time))+' · '+esc(j.timezone)+'</p></div>'+pill('published',j.event_type)+'</div><div class="resource" style="margin-top:8px"><div><strong>Venue</strong><p>'+esc(j.venue||'To be announced')+'</p></div>'+(safeUrl(j.venue_map_url)?'<a class="btn small" href="'+esc(safeUrl(j.venue_map_url))+'" target="_blank" rel="noopener noreferrer">Map</a>':'')+'</div>'+(j.dress_code?'<div class="resource" style="margin-top:8px"><div><strong>Dress code</strong><p>'+esc(j.dress_code)+'</p></div></div>':'')+(j.table_name?'<div class="resource" style="margin-top:8px"><strong>Your table</strong>'+esc(j.table_name)+'</div>':'')+'</section><section class="panel" id="pass" tabindex="-1"><div class="row between"><h2>Your invitation pass</h2>'+pill('published','Personal QR')+'</div><p>Keep your unique invitation QR private. Show it to the organizer at check-in.</p><div class="qr-preview">'+qrSvg(window.VEXORA_INVITATIONS.origin+'/#/invite/'+S.token)+'</div><div class="row">'+button('Download my QR','guest-qr-download','','primary','qr')+'</div></section><section class="panel" id="reply" tabindex="-1"><div class="row between"><h2>RSVP</h2>'+pill(j.rsvp_status)+'</div><p style="margin:8px 0">Your invitation covers up to '+j.party_limit+' '+(j.party_limit===1?'person':'people')+'.</p>'+((j.rsvp_deadline||j.event_date)?'<small>Reply by '+esc(fmtDate(j.rsvp_deadline||j.event_date))+'</small>':'')+(j.rsvp_open?'<form id="guest-rsvp-form" class="guest-rsvp" style="margin-top:14px"><label class="field">Guests attending<select name="headcount">'+Array.from({length:j.party_limit},(_,i)=>'<option value="'+(i+1)+'" '+((j.attending_count||1)===i+1?'selected':'')+'>'+(i+1)+'</option>').join('')+'</select></label>'+area('reply_note','Message or dietary requirements (optional)',j.reply_note,1000)+'<button type="submit" name="reply" value="attending" class="btn primary">Accept invitation</button><button type="submit" name="reply" value="declined" class="btn">Decline invitation</button></form>':'<div class="message" style="margin-top:12px">RSVP is closed. Your recorded response: '+esc(statusText(j.rsvp_status))+'.</div>')+'</section>'+(j.media?.length?'<section class="panel"><h2>Our gallery & media</h2><div class="gallery">'+j.media.filter(m=>safeUrl(m.url)).map(m=>{const u=safeUrl(m.url);return '<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+(m.kind==='photo'?'<img src="'+esc(u)+'" alt="'+esc(m.title)+'" loading="lazy" referrerpolicy="no-referrer">':'')+'<strong>'+esc(m.title)+'</strong><small style="display:block">'+esc(m.kind)+'</small></a>'}).join('')+'</div></section>':'')+(j.allow_guest_gallery?'<section class="panel"><h2>Share a photo</h2><p>Submit a secure image link for the organizer to approve.</p><form id="photo-submit" class="stack" style="margin-top:12px">'+field('title','Photo title','','text','required maxlength="160"')+field('url','HTTPS photo link','','url','required maxlength="1500"')+'<button class="btn primary" type="submit">Submit photo link</button></form></section>':'')+'<div class="guest-footer">Made with care · Vexora Invitations</div></div></main>';window.VexoraGuestExperience?.mount(j,S.token)}
function guestUnavailable(offline=false){
 document.title='Invitation unavailable · Vexora';
 app.innerHTML='<main class="loading" id="content">'+brand()+'<h1>'+(offline?'Couldn’t load your invitation':'Invitation unavailable')+'</h1><p>'+(offline?'Check your connection and try again.':'This invitation may have been replaced or unpublished. Please contact the organizer.')+'</p>'+(offline?button('Try again','retry','','primary'):'')+'<a class="btn" href="./">Back to home</a></main>';
}
const featureLabels=[['animated_envelope','Animated envelope'],['countdown','Wedding countdown'],['love_story','Love story timeline'],['photo_gallery','Photo gallery'],['wedding_films','Wedding films'],['rsvp','Guest RSVP'],['guest_qr','Guest QR passes'],['seating','Seating planner'],['guestbook','Guestbook'],['music','Background music'],['multilingual','Sinhala / Tamil language'],['whatsapp_updates','WhatsApp updates']];
function customerAuthPage(register=false,message=''){document.title='Customer portal · Vexora';app.innerHTML=publicHeader()+'<main class="login-wrap" id="content"><section class="panel login-box"><span class="eyebrow">Customer portal</span><h1>'+(register?'Create your account.':'Welcome back.')+'</h1><p>'+(register?'Register to submit and track your invitation request.':'Sign in to manage your invitation request.')+'</p>'+(message?'<p class="message">'+esc(message)+'</p>':'')+'<form id="customer-auth-form" data-register="'+register+'">'+(register?field('customer_name','Your name','','text','required maxlength="160"'):'')+'<label class="field">Email address<input type="email" name="email" autocomplete="email" required maxlength="254"></label><button class="btn primary" type="submit">'+(register?'Create account':'Send sign-in link')+'</button></form><p>'+(register?'<a href="#/customer/login">Already registered? Sign in</a>':'<a href="#/customer/register">Create an account</a>')+'</p><a href="#/templates">Back to collection</a></section></main>'+footer()}
function requestStatus(s){return ({pending:'Awaiting admin review',approved:'Approved',rejected:'Not approved',in_progress:'Being prepared',completed:'Completed'}[s]||s)}
function customerRequestsMarkup(){return S.requests.length?'<div class="resource-list">'+S.requests.map(r=>'<article class="event-card"><div class="row between"><h3>'+esc(r.event_type)+' request</h3>'+pill(r.status==='approved'||r.status==='completed'?'published':r.status==='rejected'?'declined':'pending',requestStatus(r.status))+'</div><p><strong>'+esc(r.host_names||r.customer_name)+'</strong> · '+esc(r.template_id)+'</p><p>'+esc(r.event_date||'Date to be confirmed')+' · '+esc(r.venue||'Venue to be confirmed')+'</p><p>'+esc(r.note||'No additional note')+'</p>'+(r.admin_note?'<div class="message">Admin note: '+esc(r.admin_note)+'</div>':'')+'<details><summary>Requested and approved features</summary><p>Requested: '+esc(featureLabels.filter(([k])=>r.requested_features?.[k]).map(([,v])=>v).join(', ')||'None')+'</p><p>Approved: '+esc(featureLabels.filter(([k])=>r.approved_features?.[k]).map(([,v])=>v).join(', ')||'Not approved yet')+'</p></details></article>').join('')+'</div>':'<div class="empty"><strong>No requests yet</strong><p>Choose a design and submit your first request.</p><a class="btn primary" href="#/templates">Explore templates</a></div>'}
function customerDashboard(){app.innerHTML=publicHeader()+'<main class="content" id="content"><div class="page-head"><div><span class="eyebrow">Customer workspace</span><h1>My invitation requests</h1><p>Submit requirements and follow admin approval.</p></div><div class="row">'+button('New invitation request','customer-new-request','','primary','plus')+button('Sign out','customer-logout','','ghost')+'</div></div><div class="grid2">'+panel('Your account','<p>'+esc(S.session?.user?.email||'Signed-in customer')+'</p>')+panel('Approval process','<p>1. Submit requirements. 2. Admin reviews and approves features. 3. Admin prepares and publishes your invitation.</p>')+'</div><div style="margin-top:18px">'+panel('Your requests',customerRequestsMarkup())+'</div></main>'+footer()}
function customerRequestForm(){const meta=S.session?.user?.user_metadata||{};showModal('Request a personalized invitation','<p>Your choices are requests only. Admin approval is required before features are enabled.</p><form id="customer-request-form" class="stack"><div class="form-grid">'+field('customer_name','Your name',meta.full_name||meta.name||'','text','required maxlength="160"')+field('customer_phone','Phone / WhatsApp','','tel','maxlength="40"')+selectField('event_type','Occasion','Wedding',['Wedding','Birthday','Event'])+selectField('template_id','Preferred template',templates.find(t=>t.event_type==='Wedding')?.id||templates[0]?.id||'ivory',templates.map(t=>[t.id,t.name]))+field('host_names','Couple / host names','','text','maxlength="160"',true)+field('event_date','Event date','','date')+field('venue','Venue (optional)','','text','maxlength="300"',true)+area('note','Additional requirements','',2000)+'</div><div class="section-label">Requested features</div><div class="grid2">'+featureLabels.map(([k,v])=>'<label class="check"><input type="checkbox" name="feature_'+k+'"> '+esc(v)+'</label>').join('')+'</div>'+actions('Submit for admin approval')+'</form>')}
let customerCallbackError=false;
async function customerRoute(nonce,h){if(!S.session){customerAuthPage(h.endsWith('/register'),customerCallbackError?'This sign-in link could not be verified. Request a fresh link and try again.':'');customerCallbackError=false;return}try{await loadTemplates();if(nonce!==routeNonce)return;if(await qp(db.rpc('vxi_admin_check'))){location.hash='#/control-room';return}S.customer=true;S.requests=await qp(db.from('vxi_customer_requests').select('*').eq('customer_id',S.session.user.id).order('created_at',{ascending:false}));if(nonce!==routeNonce)return;customerDashboard();if(h.endsWith('/new'))customerRequestForm()}catch(e){if(nonce===routeNonce)app.innerHTML=publicHeader()+'<main class="content"><div class="message error">Unable to load customer portal: '+esc(e.message)+'</div></main>'+footer()}}
function customerRequestsPage(){return head('Customer requests','Review requirements and approve features for each customer.',button('Refresh requests','refresh-requests','','ghost'))+(S.requests.length?'<div class="resource-list">'+S.requests.map(r=>'<article class="event-card"><div class="row between"><h3>'+esc(r.customer_name)+' · '+esc(r.event_type)+'</h3>'+pill(r.status==='approved'||r.status==='completed'?'published':r.status==='rejected'?'declined':'pending',requestStatus(r.status))+'</div><p>'+esc(r.customer_email)+' · '+esc(r.customer_phone||'No phone')+'</p><p>'+esc(r.host_names||'Names not provided')+' · '+esc(r.event_date||'Date not set')+'</p><p>'+esc(r.note||'No note')+'</p><p>Requested: '+esc(featureLabels.filter(([k])=>r.requested_features?.[k]).map(([,v])=>v).join(', ')||'None')+'</p><div class="row">'+button('Review & approve','request-review',r.id,'primary')+button('Reject','request-reject',r.id,'danger small')+'</div></article>').join('')+'</div>':'<div class="empty"><strong>No customer requests</strong></div>')}
function adminRequestReview(id){const r=S.requests.find(x=>x.id===id);if(!r)return;showModal('Review customer request','<form id="request-review-form" data-id="'+esc(id)+'"><p>'+esc(r.customer_name)+' · '+esc(r.customer_email)+'</p><div class="section-label">Features to approve</div><div class="grid2">'+featureLabels.map(([k,v])=>'<label class="check"><input type="checkbox" name="approved_'+k+'" '+(r.approved_features?.[k]?'checked':'')+'> '+esc(v)+(r.requested_features?.[k]?' (requested)':'')+'</label>').join('')+'</div>'+area('admin_note','Message to customer',r.admin_note,2000)+selectField('status','Status',r.status,[['approved','Approved'],['in_progress','In progress'],['completed','Completed']])+'<div class="message">Approval does not publish an invitation. Admin creates and publishes the event separately.</div>'+actions('Save approval')+'</form>')}

let routeNonce=0;
async function route(){const nonce=++routeNonce;++refreshId;closeModal();S.guest=null;S.token=null;S.admin=false;S.customer=false;document.title='Vexora Invitations';document.querySelector('meta[name="robots"]')?.remove();let h=location.hash;let params=new URLSearchParams(location.search);if((params.has('admin')||S.session)&&(!h||h==='#')&&params.has('admin')){history.replaceState(null,'',location.pathname+'#/control-room');h='#/control-room'}if(params.has('customer')&&(!h||h==='#'||(!h.startsWith('#/')&&['access_token','refresh_token','error','error_code','error_description'].some(k=>new URLSearchParams(h.slice(1)).has(k))))){customerCallbackError=!!h&&h!=='#'&&!S.session;h=customerCallbackError?'#/customer/login':'#/customer';history.replaceState(null,'',location.pathname+h)}if(h==='#/admin'||h.startsWith('#/admin/')){location.hash=h.replace('#/admin','#/control-room');return}
 if(h.startsWith('#/invite/')){S.token=h.slice('#/invite/'.length);document.querySelector('meta[name="robots"]')?.remove();const meta=document.createElement('meta');meta.name='robots';meta.content='noindex,nofollow';document.head.append(meta);if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(S.token)){guestUnavailable();return}app.innerHTML='<main class="loading"><div class="logo-mark">V</div><p>Opening your invitation…</p></main>';try{let j=await qp(db.rpc('vxi_guest_get',{p_token:S.token}));if(nonce!==routeNonce)return;if(j){S.guest=j;guestView(j)}else guestUnavailable()}catch(error){if(nonce===routeNonce)guestUnavailable(true)}return}
 if(h.startsWith('#/customer')){await customerRoute(nonce,h);return}
 if(h.startsWith('#/control-room')){const meta=document.createElement('meta');meta.name='robots';meta.content='noindex,nofollow';document.head.append(meta);S.view=h.split('/')[2]||'overview';if(!S.session){login();return}app.innerHTML='<main class="loading"><div class="logo-mark">V</div><p>Opening admin workspace…</p></main>';try{const a=await qp(db.rpc('vxi_admin_check'));if(nonce!==routeNonce)return;S.admin=a===true;if(!S.admin){login('This account does not have admin access. Use your authorized Vexora email.');return}await loadTemplates();if(nonce!==routeNonce)return;await refreshEvents();S.requests=await qp(db.from('vxi_customer_requests').select('*').order('created_at',{ascending:false}));if(nonce===routeNonce)adminView()}catch(error){if(nonce===routeNonce){clearWorkspace();login('Could not load the workspace. Check your connection and try again.');}}return}
 if(!$('.studio')){app.innerHTML='<main class="loading"><p>Loading invitations…</p></main>';await loadTemplates();if(nonce===routeNonce)publicLanding()}else jumpToSection();
}
function raw(name,fd){return String(fd.get(name)||'').trim()}
function int(name,fd){return Number(raw(name,fd)||0)}
async function mutate(fn,message){
 const nonce=routeNonce;await fn;if(nonce!==routeNonce||!isWorkspace())return;
 closeModal();await refreshEvents();if(nonce===routeNonce){adminView();toast(message)}
}
function focusSection(selector){const el=$(selector);if(!el)return;el.tabIndex=-1;el.focus({preventScroll:true});el.scrollIntoView({block:'start'})}
function publicMenu(open){
 const btn=$('.nav-toggle');if(!btn)return;
 btn.setAttribute('aria-expanded',String(open));btn.innerHTML=icon(open?'close':'menu');$('#public-menu').classList.toggle('open',open);
}
function sidebar(open){
 $('#sidebar')?.classList.toggle('open',open);
 $('.menu-toggle')?.setAttribute('aria-expanded',String(open));
 if($('.scrim'))$('.scrim').hidden=!open;
}

function openPublicPreview(id){
 const t=listed().find(item=>item.id===id);if(!t)return;
 showModal(t.name,'<div class="try-design"><div id="sample-art">'+art(t,'invitation-art')+'</div><div class="stack" id="sample-fields" data-id="'+esc(t.id)+'">'+
 '<h3>Make it yours</h3>'+field('names',t.type==='Wedding'?'Your names':'Your title',t.sample,'text','maxlength="80" autocomplete="off"')+
 field('day','Event date','','date')+field('place','Venue','','text','maxlength="100" autocomplete="off" placeholder="Venue or city"')+
 '<small>This preview stays on your device. The WhatsApp draft includes only the design name.</small>'+contact('Ask about this design',t)+'</div></div>');
}
document.addEventListener('input',ev=>{
 const box=ev.target.closest('#sample-fields');if(!box)return;
 const t=listed().find(x=>x.id===box.dataset.id);if(!t)return;
 $('#sample-art').innerHTML=art(t,'invitation-art',{host_names:$('[name=names]',box).value.trim(),event_date:$('[name=day]',box).value,venue:$('[name=place]',box).value.trim()});
});
async function runAction(action,id){let e=currentEvent(),g=gBy(id);switch(action){
case 'modal-close':closeModal();return;
case 'toggle-sidebar':sidebar(!$('#sidebar')?.classList.contains('open'));return;
case 'public-menu':publicMenu(!$('#public-menu')?.classList.contains('open'));return;
case 'to-pass':focusSection('#pass');return;
case 'to-reply':focusSection('#reply');return;
case 'skip':focusSection('#content');return;
case 'retry':if($('.studio')){await loadTemplates();if($('.studio'))publicLanding()}else await route();return;
case 'category':
 category=id;
 $$('.categories button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.id===id)));
 $('#designs').innerHTML=templateGrid();return;
case 'close-sidebar':sidebar(false);return;
case 'preview-template':openPublicPreview(id);return;
case 'guest-qr-download':if(S.token&&S.guest)fileDownload(filename(S.guest.guest_name)+'-invitation-qr.svg',qrSvg(window.VEXORA_INVITATIONS.origin+'/#/invite/'+S.token),'image/svg+xml');return;
case 'logout':{
 const {error}=await db.auth.signOut({scope:'local'});if(error)throw error;
 S.session=null;clearWorkspace();if(location.hash.startsWith('#/admin'))login();return;
}
case 'refresh':if(isWorkspace()){await refreshEvents();adminView();toast('Refreshed')}return;
case 'customer-new-request':customerRequestForm();return;
case 'customer-logout':{const {error}=await db.auth.signOut({scope:'local'});if(error)throw error;S.session=null;S.customer=false;S.requests=[];location.hash='#/';return}
case 'refresh-requests':if(isWorkspace()){S.requests=await qp(db.from('vxi_customer_requests').select('*').order('created_at',{ascending:false}));adminView();toast('Requests refreshed')}return;
case 'request-review':adminRequestReview(id);return;
case 'request-reject':{if(confirm('Reject this customer request?')){await qp(db.from('vxi_customer_requests').update({status:'rejected',admin_note:'Please contact Vexora to discuss changes.'}).eq('id',id));S.requests=await qp(db.from('vxi_customer_requests').select('*').order('created_at',{ascending:false}));adminView();toast('Request rejected')}return}
}
if(!isWorkspace())return;
switch(action){
case 'event-experience':{const event=S.events.find(x=>x.id===id);if(event)guestExperienceForm(event);return;}
case 'open-templates':location.hash='#/admin/templates-admin';break;
case 'template-new':templateForm();break;
case 'template-edit':templateForm(id);break;
case 'template-copy':templateForm(id,true);break;
case 'template-delete':{const t=tpl(id);if(t.builtin){toast('Starter templates can be edited or hidden, but not deleted.');return}if(confirm('Delete this unused custom template?')){await qp(db.from('vxi_templates').delete().eq('id',id));await loadTemplates();adminView();toast('Template deleted')}break}
case 'event-design':if(e)eventDesignForm(e);break;
case 'reset-event-design':if(e&&confirm('Restore the selected template’s default design?'))await mutate(qp(db.from('vxi_events').update({design_paper:null,design_ink:null,design_accent:null,design_font:null,design_layout:null,design_ornament:null,design_image_url:null}).eq('id',e.id)),'Template defaults restored');break;
case 'payment-confirm':if(e&&confirm('Confirm that payment was received from this customer?'))await mutate(qp(db.from('vxi_events').update({payment_status:'paid'}).eq('id',e.id)),'Payment confirmed');break;
case 'event-new':eventForm();break;
case 'event-edit':eventForm(id);break;
case 'event-open':await refreshEvent(id);if(isWorkspace()&&S.eventId===id){location.hash='#/admin/overview';adminView()}break;
case 'event-delete':if(confirm('Delete this event and all of its guests, tables, tasks and invitations? This cannot be undone.'))await mutate(qp(db.from('vxi_events').delete().eq('id',id)),'Event removed');break;
case 'guest-import':guestImportForm();break;
case 'guest-import-template':fileDownload('vexora-guest-import.csv',VexoraGuestTools.SAMPLE,'text/csv;charset=utf-8');break;
case 'guest-new':guestForm();break;
case 'guest-edit':guestForm(id);break;
case 'guest-delete':if(confirm('Remove '+(g?.name||'this guest')+' and invalidate their invitation link?'))await mutate(qp(db.from('vxi_guests').delete().eq('id',id)),'Guest removed');break;
case 'share':shareModal(id);break;
case 'rotate-link':{
 if(!g||!e||!confirm('Replace the link for '+g.name+'? Their old link and printed QR will stop working immediately.'))return;
 const token=crypto.randomUUID(),nonce=routeNonce;
 await qp(db.from('vxi_guests').update({token}).eq('event_id',e.id).eq('id',id).eq('token',g.token).select('id').single());
 if(nonce!==routeNonce||!isWorkspace()||S.eventId!==e.id)return;
 g.token=token;
 shareModal(id);toast('New link ready. The previous link and QR are disabled.');
 break;
}
case 'copy-link':if(g)await copyText(inviteLink(g));break;
case 'download-qr':if(g)fileDownload(filename(g.name)+'-invitation-qr.svg',qrSvg(inviteLink(g)),'image/svg+xml');break;
case 'choose-template':if(e){await mutate(qp(db.from('vxi_events').update({template:tpl(id).id,design_paper:null,design_ink:null,design_accent:null,design_font:null,design_layout:null,design_ornament:null,design_image_url:null}).eq('id',e.id)),'Template saved')}break;
case 'publish':if(e&&!e.is_published&&e.payment_status!=='paid'){toast('Confirm payment before activating invitations.');return}if(e&&confirm(e.is_published?'Unpublish this event and disable its guest links?':'Publish this event so guests can access their private invitations?'))await mutate(qp(db.from('vxi_events').update({is_published:!e.is_published}).eq('id',e.id)),e.is_published?'Event unpublished':'Event published');break;
case 'export-guests':exportGuests();break;case 'export-event':exportEvent();break;
case 'checkin':if(g)await mutate(qp(db.from('vxi_guests').update({checked_in_at:g.checked_in_at?null:new Date().toISOString()}).eq('id',g.id)),g.checked_in_at?'Check-in cleared':'Guest checked in');break;
case 'checkin-scan':showModal('Find invitation','<p>Paste the unique guest link or token. A QR-reading app can copy the link from the code.</p><form id="checkin-form" class="stack" style="margin-top:14px">'+field('token','Invitation link or UUID','','text','required')+actions('Find guest')+'</form>');break;
case 'table-new':tableForm();break;case 'table-edit':tableForm(id);break;
case 'table-delete':if(confirm('Remove this table? Assigned guests will become unassigned.'))await mutate(qp(db.from('vxi_tables').delete().eq('id',id)),'Table removed');break;
case 'task-new':taskForm();break;case 'task-delete':if(confirm('Remove this task?'))await mutate(qp(db.from('vxi_tasks').delete().eq('id',id)),'Task removed');break;
case 'media-new':mediaForm();break;
case 'media-approve':{let m=S.media.find(x=>x.id===id);if(m)await mutate(qp(db.from('vxi_media').update({approved:!m.approved}).eq('id',id)),m.approved?'Media hidden':'Media approved');break;}
case 'media-delete':if(confirm('Remove this media link?'))await mutate(qp(db.from('vxi_media').delete().eq('id',id)),'Media removed');break;
}}
document.addEventListener('click',async ev=>{
 const link=ev.target.closest('a[href^="#/"]');
 if(link){publicMenu(false);if(link.hash===location.hash){ev.preventDefault();if($('.studio'))jumpToSection();else if(isWorkspace())sidebar(false)}return}
 const el=ev.target.closest('[data-action]');if(!el)return;
 ev.preventDefault();if(el.dataset.busy)return;
 el.dataset.busy='1';
 try{await runAction(el.dataset.action,el.dataset.id)}catch(error){err(error)}finally{delete el.dataset.busy}
});
document.addEventListener('input',ev=>{if(ev.target.id==='workspace-search'){let term=ev.target.value.trim().toLowerCase();$$('.sidebar .nav-link').forEach(link=>{link.hidden=!!term&&!link.textContent.toLowerCase().includes(term)});return}if(ev.target.id==='search-guests'){S.search=ev.target.value;$('#guest-table').innerHTML=guestTable(S.view==='rsvp'?'rsvp':'guests')}});
document.addEventListener('change',async ev=>{const t=ev.target;try{if(t.id==='select-event'){const target=t.value;S.search='';S.filter='all';t.disabled=true;$('.content').inert=true;try{await refreshEvent(target);adminView()}finally{if(t.isConnected){t.value=S.eventId||'';t.disabled=false;$('.content').inert=false}}return}if(t.id==='filter-rsvp'){S.filter=t.value;$('#guest-table').innerHTML=guestTable('rsvp');return}if(t.dataset.taskToggle){await mutate(qp(db.from('vxi_tasks').update({done:t.checked}).eq('id',t.dataset.taskToggle)),'Task updated');return}if(t.dataset.seatGuest){let g=gBy(t.dataset.seatGuest),table=S.tables.find(x=>x.id===t.value);if(table){let used=S.guests.filter(x=>x.id!==g.id&&x.seat_table_id===table.id).reduce((a,x)=>a+(x.rsvp_status==='attending'?x.attending_count:x.rsvp_status==='declined'?0:x.party_limit),0);let needed=g.rsvp_status==='attending'?g.attending_count:g.rsvp_status==='declined'?0:g.party_limit;if(used+needed>table.capacity){toast('This table does not have enough available seats.');t.value=g.seat_table_id||'';return}}await mutate(qp(db.from('vxi_guests').update({seat_table_id:t.value||null}).eq('id',g.id)),'Seating saved')}}catch(error){if(t.dataset.taskToggle||t.dataset.seatGuest)adminView();err(error)}});
document.addEventListener('submit',async ev=>{
 const form=ev.target;if(!form.id)return;ev.preventDefault();
 if(form.dataset.busy)return;
 const fd=new FormData(form),submitter=ev.submitter,nonce=routeNonce;
 const buttons=$$('button[type=submit]',form);
 form.dataset.busy='1';buttons.forEach(b=>b.disabled=true);
 try{
if(form.id==='customer-auth-form'){const register=form.dataset.register==='true';const email=raw('email',fd).toLowerCase();const name=raw('customer_name',fd);const {error}=await db.auth.signInWithOtp({email,options:{shouldCreateUser:register,data:register?{full_name:name}:undefined,emailRedirectTo:window.VEXORA_INVITATIONS.origin+'/?customer=1'}});if(error)throw error;if(nonce===routeNonce)customerAuthPage(register,'If this email can be used, check your inbox for a sign-in link.');return}
if(form.id==='customer-request-form'){if(!S.session||!S.customer)throw Error('Please sign in as a customer.');const requested={};for(const [k] of featureLabels)requested[k]=fd.has('feature_'+k);await qp(db.from('vxi_customer_requests').insert({customer_id:S.session.user.id,customer_name:raw('customer_name',fd),customer_email:S.session.user.email,customer_phone:raw('customer_phone',fd),event_type:raw('event_type',fd),template_id:raw('template_id',fd),host_names:raw('host_names',fd),event_date:raw('event_date',fd)||null,venue:raw('venue',fd),note:raw('note',fd),requested_features:requested,approved_features:{},status:'pending'}));if(nonce!==routeNonce)return;closeModal();await customerRoute(nonce,'#/customer');toast('Request submitted for admin approval.');return}
if(form.id==='request-review-form'){if(!S.admin)throw Error('Admin access required.');const approved={};for(const [k] of featureLabels)approved[k]=fd.has('approved_'+k);await qp(db.from('vxi_customer_requests').update({approved_features:approved,admin_note:raw('admin_note',fd),status:raw('status',fd)}).eq('id',form.dataset.id));S.requests=await qp(db.from('vxi_customer_requests').select('*').order('created_at',{ascending:false}));closeModal();adminView();toast('Customer approval saved.');return}
if(form.id==='login-form'){S.authEmail=raw('email',fd).toLowerCase();let {error}=await db.auth.signInWithOtp({email:S.authEmail,options:{shouldCreateUser:false,emailRedirectTo:window.VEXORA_INVITATIONS.origin+'/?admin=1'}});if(nonce!==routeNonce)return;if(error&&error.status!==400&&error.status!==422)throw Error('Sign-in request failed. Wait a moment and try again.');login('If this address is registered, check your email for a sign-in link or code.');return}
if(form.id==='otp-form'){const {data,error}=await db.auth.verifyOtp({email:S.authEmail,token:raw('code',fd),type:'email'});if(error)throw error;if(nonce===routeNonce){S.session=data.session;await route()}return}
if(form.id==='guest-rsvp-form'){const reply=submitter?.value||'attending';let j=await qp(db.rpc('vxi_guest_respond',{p_token:S.token,p_status:reply,p_count:reply==='declined'?0:int('headcount',fd),p_note:raw('reply_note',fd)}));if(nonce!==routeNonce||!form.isConnected)return;if(!j)throw Error('Could not submit RSVP.');S.guest=j;guestView(j);focusSection("#reply");toast(reply==='attending'?'Thank you! Your attendance is confirmed.':'Thank you. Your response has been recorded.');return}
if(form.id==='photo-submit'){let url=safeUrl(raw('url',fd));if(!url)throw Error('Use a valid HTTPS photo link.');await qp(db.rpc('vxi_guest_submit_photo',{p_token:S.token,p_title:raw('title',fd),p_url:url}));if(nonce!==routeNonce)return;form.reset();toast('Photo link submitted for organizer approval.');return}
if(!isWorkspace())return;const e=currentEvent(),id=form.dataset.id||null;
if(form.id==='template-form'){let row=designFromForm(fd);row.name=raw('name',fd);row.event_type=raw('event_type',fd);row.sample_title=raw('sample_title',fd);row.is_listed=fd.has('is_listed');const file=fd.get('art_file');if(file?.size)row.image_url=await uploadArtwork(file);if(id)await qp(db.from('vxi_templates').update(row).eq('id',id));else{row.id='custom-'+crypto.randomUUID().slice(0,12);await qp(db.from('vxi_templates').insert(row))}await loadTemplates();closeModal();adminView();toast(id?'Template updated':'Creative template saved');return}
if(form.id==='event-experience-form'){if(!e||e.id!==id)throw Error('Select the correct event.');const guest_content={envelope:fd.has('envelope'),countdown:fd.has('countdown'),story:experienceLines(raw('story',fd),3),schedule:experienceLines(raw('schedule',fd),3),faq:experienceLines(raw('faq',fd),2),order:raw('order',fd).split(',')};if(!['story,schedule,faq','story,faq,schedule','schedule,story,faq','schedule,faq,story','faq,story,schedule','faq,schedule,story'].includes(guest_content.order.join(',')))throw Error('Choose a valid section order.');await mutate(qp(db.from('vxi_events').update({guest_content}).eq('id',id)),'Guest experience saved');return}
if(form.id==='event-design-form'){if(!e)throw Error('Select an event');let row=designFromForm(fd);const file=fd.get('art_file');if(file?.size)row.image_url=await uploadArtwork(file);const fields=Object.fromEntries(Object.entries(row).map(([k,v])=>['design_'+k,v]));await mutate(qp(db.from('vxi_events').update(fields).eq('id',e.id)),'Invitation design saved');return}
if(form.id==='event-form'){let row={};for(const k of ['customer_name','customer_email','customer_phone','title','event_type','template','host_names','event_date','venue','dress_code','invitation_note','timezone','currency','payment_status','payment_note'])row[k]=raw(k,fd);row.event_time=raw('event_time',fd)||null;row.rsvp_deadline=raw('rsvp_deadline',fd)||null;validateDeadline(row.rsvp_deadline,row.event_date);row.venue_map_url=raw('venue_map_url',fd);if(row.payment_status==='pending'&&id&&S.events.find(x=>x.id===id)?.is_published)row.is_published=false;if(row.venue_map_url&&!safeUrl(row.venue_map_url))throw Error('Map URL must use HTTPS.');for(const k of ['target_budget','fixed_cost','cost_per_guest'])row[k]=int(k,fd);let result=await qp(id?db.from('vxi_events').update(row).eq('id',id).select().single():db.from('vxi_events').insert(row).select().single());if(nonce!==routeNonce)return;closeModal();await refreshEvents(result.id);adminView();toast(id?'Event updated':'Event created');return}
if(!e)throw Error('Select an event first.');
if(form.id==='guest-import-form'){await previewGuestImport(form,fd,nonce);return}
if(form.id==='guest-import-confirm'){await confirmGuestImport(form,nonce);return}
if(form.id==='guest-form'){let row={event_id:e.id,name:raw('name',fd),email:raw('email',fd),phone:raw('phone',fd),personal_message:raw('personal_message',fd),party_limit:int('party_limit',fd),rsvp_status:raw('rsvp_status',fd),attending_count:int('attending_count',fd),reply_note:raw('reply_note',fd),seat_table_id:raw('seat_table_id',fd)||null};if(row.rsvp_status==='attending'){if(row.attending_count<1||row.attending_count>row.party_limit)throw Error('Confirmed count must be between 1 and the invited party limit.')}else row.attending_count=0;const table=S.tables.find(t=>t.id===row.seat_table_id);if(table&&plannedSeats(table.id,id)+reserved(row)>table.capacity)throw Error('This table does not have enough seats. Choose another table or leave it unassigned.');const existing=id?gBy(id):null;if(!existing||existing.rsvp_status!==row.rsvp_status||existing.attending_count!==row.attending_count)row.responded_at=row.rsvp_status==='pending'?null:new Date().toISOString();await mutate(qp(id?db.from('vxi_guests').update(row).eq('id',id):db.from('vxi_guests').insert(row)),id?'Guest updated':'Guest added');return}
if(form.id==='table-form'){const row={event_id:e.id,name:raw('name',fd),capacity:int('capacity',fd)};if(id&&plannedSeats(id)>row.capacity)throw Error('Move guests before reducing table capacity.');await mutate(qp(id?db.from('vxi_tables').update(row).eq('id',id):db.from('vxi_tables').insert(row)),'Table saved');return}
if(form.id==='task-form'){await mutate(qp(db.from('vxi_tasks').insert({event_id:e.id,title:raw('title',fd),due_date:raw('due_date',fd)||null})),'Task added');return}
if(form.id==='media-form'){let url=safeUrl(raw('url',fd));if(!url)throw Error('Enter a valid HTTPS link.');await mutate(qp(db.from('vxi_media').insert({event_id:e.id,kind:raw('kind',fd),title:raw('title',fd),url,approved:fd.has('approved')})),'Media added');return}
if(form.id==='settings-form'){validateDeadline(raw('rsvp_deadline',fd),e.event_date);await mutate(qp(db.from('vxi_events').update({allow_rsvp_changes:fd.has('allow_rsvp_changes'),allow_guest_gallery:fd.has('allow_guest_gallery'),rsvp_deadline:raw('rsvp_deadline',fd)||null}).eq('id',e.id)),'Settings saved');return}
if(form.id==='checkin-form'){let v=raw('token',fd);let match=v.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i),g=match&&S.guests.find(x=>x.token===match[0].toLowerCase());if(!g)throw Error('This invitation does not belong to the current event.');showModal('Confirm check-in','<p><strong>'+esc(g.name)+'</strong><br>'+esc(statusText(g.rsvp_status))+' · '+g.attending_count+' attending</p><div class="form-actions">'+button(g.checked_in_at?'Undo check-in':'Confirm arrival','checkin',g.id,'primary','check')+'</div>');return}
}catch(error){if(nonce===routeNonce)err(error)}finally{delete form.dataset.busy;buttons.forEach(b=>b.disabled=false)}
});
window.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&!modal.open){sidebar(false);publicMenu(false)}
 if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'&&$('#workspace-search')&&!modal.open){
  event.preventDefault();if(innerWidth<=760)sidebar(true);$('#workspace-search').focus();
 }
});
window.addEventListener('hashchange',()=>{S.search='';S.filter='all';route()});
db.auth.onAuthStateChange((event,session)=>{
 const old=S.session?.user?.id;S.session=session;
 const changed=event==='SIGNED_IN'&&session?.user?.id!==old;
 if(event==='SIGNED_OUT'||changed){
  if(location.hash.startsWith('#/control-room')||location.hash.startsWith('#/customer')){
   ++routeNonce;clearWorkspace();app.replaceChildren();setTimeout(route,0);
  }else if(old){const gallery=!!$('.studio');clearWorkspace();if(gallery){app.replaceChildren();setTimeout(route,0)}}
 }
});
(async()=>{try{const {data,error}=await db.auth.getSession();if(error)console.warn(error);S.session=data?.session||null}catch(error){console.warn(error)}await route()})();

function templateManager(){return head('Template manager','Starter and creative templates. Listed designs appear on the public website.',button('New creative template','template-new','','primary','plus'))+'<div class="grid3">'+templates.map(t=>'<article class="event-card">'+art(t,'preview-card')+'<div class="row between"><h3>'+esc(t.name)+'</h3>'+pill(t.is_listed!==false?'published':'draft',t.is_listed!==false?'Listed':'Hidden')+'</div><p>'+esc(t.event_type||t.type)+'</p><div class="row">'+button('Customize','template-edit',t.id,'primary small')+button('Duplicate','template-copy',t.id,'small')+(!t.builtin?button('Delete','template-delete',t.id,'danger small'):'')+'</div></article>').join('')+'</div>'}
function designFields(t){t=design(t);return '<div class="form-grid">'+field('paper','Paper / background',t.paper,'color')+field('ink','Text color',t.ink,'color')+field('accent','Accent color',t.accent,'color')+selectField('font','Typography',t.font,[['serif','Elegant serif'],['sans','Modern sans serif'],['mono','Editorial monospace']])+selectField('layout','Visual style',t.layout,[['framed','Elegant frame'],['minimal','Minimal'],['botanical','Botanical'],['confetti','Confetti'],['midnight','Midnight'],['agenda','Modern agenda']])+field('ornament','Decoration / symbol',t.ornament,'text','maxlength="12"')+field('image_url','Background image URL (optional)',t.image_url,'url','maxlength="1500"',true)+'<label class="field wide">Upload creative background artwork (public in published templates)<input type="file" name="art_file" accept="image/png,image/jpeg,image/webp,image/avif"><em>PNG, JPG, WebP, AVIF · maximum 5 MB. Do not upload private guest images here.</em></label></div>'}
function templateForm(id=null,duplicate=false){const t=id?tpl(id):{...baseDesign,name:'',event_type:'Wedding',sample_title:'You are invited'};showModal(id&&!duplicate?'Customize template':'New creative template','<form id="template-form" data-id="'+(id&&!duplicate?esc(id):'')+'"><div class="form-grid">'+field('name','Template name',duplicate?t.name+' copy':t.name,'text','required maxlength="100"',true)+selectField('event_type','Category',t.event_type||t.type||'Wedding',['Wedding','Birthday','Event','Meeting'])+field('sample_title','Demo title',t.sample_title||t.sample||'You are invited','text','maxlength="120"')+'</div>'+designFields(t)+'<label class="check" style="margin-top:12px"><input type="checkbox" name="is_listed" '+(t.is_listed!==false?'checked':'')+'> Show in public template gallery</label><div class="design-preview" id="design-preview">'+art(t,'preview-card')+'</div>'+actions('Save creative template')+'</form>')}
function eventDesignForm(e){const t=design(tpl(e.template),e);showModal('Customize this invitation','<p>This changes only the selected event, not the reusable template.</p><form id="event-design-form">'+designFields(t)+'<div class="design-preview" id="design-preview">'+art(t,'preview-card',{event_title:e.title,event_date:e.event_date,host_names:e.host_names})+'</div><div class="row">'+button('Reset to template defaults','reset-event-design','','ghost')+'</div>'+actions('Save event design')+'</form>')}
function designFromForm(fd){const out={};for(const k of ['paper','ink','accent','font','layout','ornament','image_url'])out[k]=raw(k,fd);for(const k of ['paper','ink','accent'])if(!/^#[0-9A-Fa-f]{6}$/.test(out[k]))throw Error('Choose valid colors.');if(out.image_url&&!safeUrl(out.image_url))throw Error('Image URL must be HTTPS.');if(!layouts.includes(out.layout)||!['serif','sans','mono'].includes(out.font))throw Error('Invalid design choice.');return out}
async function uploadArtwork(file){if(!['image/png','image/jpeg','image/webp','image/avif'].includes(file.type)||file.size>5242880)throw Error('Choose a PNG, JPG, WebP or AVIF of 5 MB or less.');let bitmap;try{bitmap=await createImageBitmap(file);if(bitmap.width*bitmap.height>25000000)throw Error()}catch{throw Error('Choose a readable image of up to 25 megapixels.')}finally{bitmap?.close()}const ext={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/avif':'avif'}[file.type],path=crypto.randomUUID()+'.'+ext;await qp(db.storage.from('vxi-template-art').upload(path,file,{contentType:file.type,upsert:false}));const {data}=db.storage.from('vxi-template-art').getPublicUrl(path);return data.publicUrl}
document.addEventListener('input',ev=>{let form=ev.target.closest('#template-form,#event-design-form');if(!form||!$('#design-preview'))return;try{let fd=new FormData(form),t={...designFromForm(fd),name:raw('name',fd)||'Your design',sample:raw('sample_title',fd)||currentEvent()?.title||'You are invited',type:raw('event_type',fd)||currentEvent()?.event_type||'Wedding'};$('#design-preview').innerHTML=art(t,'preview-card');}catch{}})

function experienceLines(text,columns){const rows=String(text||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(rows.length>12)throw Error('Maximum 12 rows per section.');return rows.map(line=>{const values=line.split('|').map(x=>x.trim());if(values.length!==columns||values.some(x=>!x||x.length>500))throw Error('Use the indicated | separated format and a maximum of 500 characters per field.');return values})}
function guestExperienceForm(e){const c=e.guest_content||{},join=key=>Array.isArray(c[key])?c[key].filter(Array.isArray).map(row=>row.join(' | ')).join('\n'):'';const order=Array.isArray(c.order)?c.order.join(','):'story,schedule,faq';showModal('Guest experience','<p>Choose the presentation features for this event. Text is visible to the invited guest only; never enter private contact information or keys.</p><form id="event-experience-form" data-id="'+esc(e.id)+'" class="stack"><label class="check"><input name="envelope" type="checkbox" '+(c.envelope!==false?'checked':'')+'> Animated wedding envelope</label><label class="check"><input name="countdown" type="checkbox" '+(c.countdown!==false?'checked':'')+'> Live countdown</label>'+area('story','Love story — date | title | description (one per line)',join('story'),6000)+area('schedule','Public celebration schedule — time | title | venue (one per line)',join('schedule'),6000)+area('faq','FAQ — question | answer (one per line)',join('faq'),6000)+selectField('order','Section order',order,[['story,schedule,faq','Story · Schedule · FAQ'],['story,faq,schedule','Story · FAQ · Schedule'],['schedule,story,faq','Schedule · Story · FAQ'],['schedule,faq,story','Schedule · FAQ · Story'],['faq,story,schedule','FAQ · Story · Schedule'],['faq,schedule,story','FAQ · Schedule · Story']])+'<button type="submit" class="btn primary">Save guest experience</button></form>')}

function guestImportForm(){
 const e=currentEvent();if(!e||!isWorkspace()||S.view!=='guests')return;
 importDraft=null;
 showModal('Import guests from CSV','<p>Selected event: <strong>'+esc(e.title)+'</strong>. Download the template, replace the sample row with your guests, then preview. Up to 200 guests per batch; UTF-8 CSV only (256 KB). Existing matching guests are rejected. No messages are sent.</p><div class="row" style="margin:14px 0">'+button('Download CSV template','guest-import-template','','ghost')+'</div><form id="guest-import-form" data-id="'+esc(e.id)+'" class="stack"><label class="field">Guest CSV file<input name="csv" type="file" accept=".csv,text/csv" required><em>Preview is processed locally; save only after review.</em></label>'+actions('Preview import')+'</form>');
}
async function previewGuestImport(form,fd,nonce){
 const e=currentEvent(),file=fd.get('csv');
 if(!e||e.id!==form.dataset.id||!file||!file.size)throw Error('Select a CSV file for this event.');
 if(file.size>VexoraGuestTools.MAX_SIZE)throw Error('The CSV file must be 256 KB or less.');
 let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())}catch{throw Error('Save the CSV as UTF-8 and try again.')}
 if(nonce!==routeNonce||!isWorkspace()||!form.isConnected||S.eventId!==e.id)return;
 const list=VexoraGuestTools.guestRows(text,S.guests);
 importDraft={eventId:e.id,route:nonce,list};
 showModal('Review '+list.length+' guest'+(list.length===1?'':'s'),'<p>Selected event: <strong>'+esc(e.title)+'</strong>. '+list.reduce((n,g)=>n+g.party_limit,0)+' maximum invited people. All guests will be added as pending. Existing records will not be changed; no invitations or messages will be sent.</p><div class="table-wrap" style="margin:14px 0"><table><thead><tr><th>Guest</th><th>Contact</th><th>Allowed</th><th>Message</th></tr></thead><tbody>'+list.map(g=>'<tr><td>'+esc(g.name)+'</td><td>'+esc([g.email,g.phone].filter(Boolean).join(' · ')||'—')+'</td><td>'+g.party_limit+'</td><td>'+esc(g.personal_message||'—')+'</td></tr>').join('')+'</tbody></table></div><form id="guest-import-confirm" data-id="'+esc(e.id)+'" class="stack"><label class="check"><input type="checkbox" name="confirm" required> I have reviewed the guest list and selected event.</label>'+actions('Import '+list.length+' guest'+(list.length===1?'':'s'))+'</form>');
}
async function confirmGuestImport(form,nonce){
 const e=currentEvent(),draft=importDraft;
 const valid=()=>!!e&&!!draft&&nonce===routeNonce&&draft.route===nonce&&isWorkspace()&&S.eventId===e.id&&e.id===draft.eventId&&form.dataset.id===e.id&&form.isConnected;
 if(!valid()||!form.elements.confirm.checked)throw Error('Review this event and confirm before importing.');
 const existing=await rows(()=>db.from('vxi_guests').select('id,name,email,phone').eq('event_id',e.id).order('id'));
 if(!valid())return;
 VexoraGuestTools.assertUnique(draft.list,existing);
 // A single PostgREST insert is transactional: generated IDs and tokens remain server-owned.
 const list=draft.list.map(g=>({...g,event_id:e.id,rsvp_status:'pending',attending_count:0}));
 importDraft=null;
 await mutate(qp(db.from('vxi_guests').insert(list)),list.length+' guest'+(list.length===1?'':'s')+' imported. No messages sent.');
}
