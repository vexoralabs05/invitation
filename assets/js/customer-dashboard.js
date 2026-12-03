(() => {
'use strict';
const cfg=window.VEXORA_SUPABASE_CONFIG||{}, note=document.getElementById('notice');
if(!window.supabase||(!window.VEXORA_DEMO_MODE&&(!cfg.url||!cfg.anonKey))){note.hidden=false;note.textContent='Supabase connection is not configured.';return;}
const db=window.supabase.createClient(cfg.url,cfg.anonKey);
const say=(m,e=false)=>{note.hidden=false;note.textContent=m;note.classList.toggle('error',e);};
let user=null, services=[], budgetTotal=0, invitationRows=[];
const money=n=>new Intl.NumberFormat('en-LK',{style:'currency',currency:'LKR',maximumFractionDigits:2}).format(Number(n||0));
const allowed=k=>services.some(s=>s.service_key===k&&s.status==='approved');
async function start(){
 const {data:{session},error}=await db.auth.getSession(); if(error||!session){location.replace('/pages/login.html');return;} user=session.user;
 const {data:profile,error:profileError}=await db.from('profiles').select('full_name,email,role').eq('id',user.id).maybeSingle();
 if(profileError){say('Could not verify account role: '+profileError.message,true);return;}
 if(profile?.role==='super_admin'||profile?.role==='admin'){location.replace('/pages/admin.html');return;}
 document.getElementById('customer-name').textContent=profile?.full_name||user.user_metadata?.full_name||'Customer';
 document.getElementById('customer-email').textContent=profile?.email||user.email;
 document.getElementById('welcome').textContent='ආයුබෝවන්, '+(profile?.full_name||user.user_metadata?.full_name||'Customer')+'! ඔබගේ VEXORA workspace එකට සාදරයෙන් පිළිගනිමු.';
 await Promise.all([loadServices(),loadOrders(),loadInvitations(),loadTemplateCatalog()]);
}
async function loadServices(){
 const {data,error}=await db.from('customer_services').select('*').eq('user_id',user.id).order('requested_at',{ascending:false});
 if(error){say('Could not load service access. Run the latest Supabase migration first: '+error.message,true);return;}
 services=data||[]; renderServices(); renderBudgetAccess();
}
function renderServices(){
 const el=document.getElementById('services');el.innerHTML='';
 const labels={invitation_builder:'Invitation builder',rsvp:'Online RSVP',event_budget:'Event budget planner',expense_tracker:'Expense tracker'};
 Object.entries(labels).forEach(([key,label])=>{
 const s=services.find(x=>x.service_key===key);const row=document.createElement('div');row.className='service-row';
 const name=document.createElement('strong');name.textContent=label;const state=document.createElement('span');state.className='pill '+(s?.status||'');state.textContent=s?.status||'not requested';row.append(name,state);el.append(row);
 });
}
function renderFinanceSummary(spent=0){
 const root=document.getElementById('finance-summary');root.replaceChildren();
 const rows=allowed('event_budget')
  ?[['Planned budget',money(budgetTotal)],['Recorded expenses',money(spent)],['Remaining',money(budgetTotal-spent)]]
  :allowed('expense_tracker')?[['Recorded expenses',money(spent)]]:[];
 rows.forEach(([label,value])=>{
  const row=document.createElement('div');row.className='service-row';
  const a=document.createElement('span');a.textContent=label;
  const b=document.createElement('strong');b.textContent=value;
  row.append(a,b);root.append(row);
 });
}
function renderBudgetAccess(){
 const planner=allowed('event_budget'),tracker=allowed('expense_tracker');
 const locked=document.getElementById('budget-locked');
 const tools=document.getElementById('budget-tools');
 const budgetForm=document.getElementById('budget-form');
 const expenseForm=document.getElementById('expense-form');
 tools.hidden=!(planner||tracker);
 locked.hidden=planner||tracker;
 locked.textContent='Budget planner සහ expense tracker සඳහා වෙන වෙනම අවසර ඉල්ලන්න.';
 budgetForm.hidden=!planner;
 expenseForm.hidden=!tracker;
 if(planner||tracker)loadBudgets();
}
async function loadTemplateCatalog(){const root=document.getElementById('template-catalog');if(!root)return;const {data,error}=await db.from('templates').select('id,title,description,product_key,html_path,preview_image_url').eq('status','published').order('created_at',{ascending:false});root.innerHTML='';if(error){root.textContent=error.message;return}if(!data?.length){root.textContent='දැනට templates publish කර නැත.';return}data.forEach(t=>{const row=document.createElement('div');row.className='data-row';const info=document.createElement('div'),title=document.createElement('strong'),desc=document.createElement('p');title.textContent=t.title;desc.textContent=(t.description||'')+' · '+t.product_key;info.append(title,desc);row.append(info);const preview=document.createElement('a');preview.href=t.html_path;preview.target='_blank';preview.rel='noopener';preview.textContent='Preview';row.append(preview);const btn=document.createElement('button');btn.textContent='Request design';btn.onclick=async()=>{const {error}=await db.from('orders').insert({user_id:user.id,product_key:t.product_key,template_id:t.id,customer_note:'Template request: '+t.title,status:'pending',admin_note:''});if(error){say(error.message,true);return}say('Design request sent. VEXORA team will contact you.');loadOrders()};row.append(btn);root.append(row)})}
async function loadOrders(){const {data,error}=await db.from('orders').select('id,status,product_key,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(8);const el=document.getElementById('orders');el.innerHTML='';if(error){el.textContent='No order information available yet.';return;}if(!data?.length){el.textContent='No orders yet.';return;}data.forEach(x=>{const d=document.createElement('div');d.className='data-row';d.textContent=x.product_key.replaceAll('-',' ')+' · '+x.status;el.append(d);});}
async function loadInvitations(){
 const {data,error}=await db.from('invitations').select('id,title,status,event_date,slug,rsvp_enabled').eq('user_id',user.id).order('created_at',{ascending:false}).limit(100);
 const el=document.getElementById('invitations');el.innerHTML='';
 const guestSelect=document.getElementById('guest-invitation');
 guestSelect.replaceChildren(new Option('Choose an invitation',''));
 if(error){el.textContent='Invitation information unavailable.';return;}
 invitationRows=data||[];
 if(!invitationRows.length){el.textContent='No invitations yet. Create your first draft.';document.getElementById('guest-summary').textContent='Create an invitation before adding guests.';return;}
 invitationRows.forEach(x=>{
  const d=document.createElement('div');d.className='data-row';
  const info=document.createElement('span');info.textContent=x.title+' · '+x.status;
  const link=document.createElement('a');link.href='builder.html?id='+encodeURIComponent(x.id);link.textContent='Edit';link.setAttribute('aria-label','Edit '+x.title);
  d.append(info,link);el.append(d);
  guestSelect.add(new Option(x.title+' · '+x.status,x.id));
 });
 const published=invitationRows.find(x=>x.status==='published')||invitationRows[0];
 if(published){guestSelect.value=published.id;await loadGuests();}
}
async function loadGuests(){
 const invitationId=document.getElementById('guest-invitation').value;
 const root=document.getElementById('guest-list'),summary=document.getElementById('guest-summary');
 root.replaceChildren();
 if(!invitationId){summary.textContent='Select an invitation to manage its guest list.';return;}
 const {data,error}=await db.from('guests').select('id,full_name,email,phone,invite_code,created_at,rsvps(response,party_size,responded_at)').eq('invitation_id',invitationId).order('created_at',{ascending:false});
 if(error){summary.textContent='Could not load guests: '+error.message;return;}
 const rows=data||[],responded=rows.filter(x=>x.rsvps?.length).length;
 summary.textContent=rows.length+' guests · '+responded+' responses received · '+(rows.length-responded)+' awaiting response';
 if(!rows.length){root.textContent='No guests added yet.';return;}
 rows.forEach(x=>{
  const row=document.createElement('div');row.className='data-row guest-row';
  const details=document.createElement('div'),name=document.createElement('strong'),meta=document.createElement('small');
  name.textContent=x.full_name;meta.textContent=[x.email,x.phone].filter(Boolean).join(' · ')||'No contact details';
  details.append(name,meta);
  const response=x.rsvps?.[0],status=document.createElement('span');status.className='guest-status '+(response?.response||'');
  status.textContent=response?response.response.toUpperCase()+' · '+(response.party_size||1)+' guest(s)':'AWAITING RSVP';
  const edit=document.createElement('button');edit.type='button';edit.textContent='Edit';edit.setAttribute('aria-label','Edit '+x.full_name);
  edit.addEventListener('click',()=>{
   const form=document.getElementById('guest-form');form.elements.namedItem('guest_id').value=x.id;
   form.elements.namedItem('full_name').value=x.full_name||'';
   form.elements.namedItem('email').value=x.email||'';
   form.elements.namedItem('phone').value=x.phone||'';
   document.getElementById('guest-submit').textContent='Save guest';
   document.getElementById('guest-cancel').hidden=false;
   form.scrollIntoView({behavior:'smooth',block:'center'});
   form.elements.namedItem('full_name').focus();
  });
  const invite=document.createElement('button');invite.type='button';invite.textContent='Copy RSVP link';
  const currentInvitation=invitationRows.find(item=>item.id===invitationId);
  invite.disabled=!x.email||currentInvitation?.status!=='published'||!currentInvitation?.rsvp_enabled;
  invite.title=!x.email?'Add an email address to create a personal RSVP link':currentInvitation?.status!=='published'?'Publish this invitation first':!currentInvitation?.rsvp_enabled?'Enable RSVP for this invitation':'Copy this guest’s personal RSVP link';
  invite.addEventListener('click',async()=>{
   if(invite.disabled)return;
   const url=new URL('/pages/invitation.html',location.origin);
   url.searchParams.set('slug',currentInvitation.slug);
   url.searchParams.set('guest',x.invite_code);
   try{await navigator.clipboard.writeText(url.toString());say('Personal RSVP link copied for '+x.full_name+'.');}
   catch{say('Could not copy the link. Check browser clipboard permission.',true);}
  });
  const remove=document.createElement('button');remove.type='button';remove.textContent='Remove';remove.setAttribute('aria-label','Remove '+x.full_name);
  remove.addEventListener('click',async()=>{
   if(!window.confirm('Remove '+x.full_name+' from this guest list?'))return;
   const {error}=await db.from('guests').delete().eq('id',x.id);
   if(error){say('Could not remove guest: '+error.message,true);return;}
   say('Guest removed.');await loadGuests();
  });
  row.append(details,status,edit,invite,remove);root.append(row);
 });
}
document.getElementById('guest-invitation').addEventListener('change',loadGuests);
function resetGuestForm(){
 const form=document.getElementById('guest-form');form.reset();form.elements.namedItem('guest_id').value='';
 document.getElementById('guest-submit').textContent='Add guest';
 document.getElementById('guest-cancel').hidden=true;
}
document.getElementById('guest-cancel').addEventListener('click',resetGuestForm);
document.getElementById('guest-form').addEventListener('submit',async e=>{
 e.preventDefault();
 const invitationId=document.getElementById('guest-invitation').value;
 if(!invitationId){say('Select an invitation first.',true);return;}
 const f=new FormData(e.currentTarget),guestId=String(f.get('guest_id')||'');
 const payload={full_name:String(f.get('full_name')||'').trim(),email:String(f.get('email')||'').trim().toLowerCase()||null,phone:String(f.get('phone')||'').trim()||null};
 if(!guestId)payload.invitation_id=invitationId;
 const button=document.getElementById('guest-submit');button.disabled=true;
 const query=guestId
  ?db.from('guests').update(payload).eq('id',guestId).eq('invitation_id',invitationId)
  :db.from('guests').insert(payload);
 const {data,error}=await query.select('id').single();
 button.disabled=false;
 if(error||!data?.id){say('Could not save guest: '+(error?.message||'Record was not updated.'),true);return;}
 say(guestId?'Guest details updated.':'Guest added to the invitation.');
 resetGuestForm();await loadGuests();
});
document.getElementById('export-guests').addEventListener('click',()=>{
 const invitationId=document.getElementById('guest-invitation').value;
 if(!invitationId){say('Select an invitation first.',true);return;}
 db.from('guests').select('full_name,email,phone,rsvps(response,party_size,responded_at)').eq('invitation_id',invitationId).order('created_at',{ascending:true}).then(({data,error})=>{
  if(error){say('Could not export guest list: '+error.message,true);return;}
  const cols=['Guest name','Email','Phone','RSVP response','Party size','Responded at'];
  const cell=value=>{const raw=String(value??'');const safe=/^\s*[=+\-@]/.test(raw)?"'"+raw:raw;return '"'+safe.replaceAll('"','""')+'"';};
  const rows=(data||[]).map(x=>[x.full_name,x.email,x.phone,x.rsvps?.[0]?.response||'pending',x.rsvps?.[0]?.party_size||'',x.rsvps?.[0]?.responded_at||'']);
  const csv=[cols,...rows].map(row=>row.map(cell).join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='vexora-guest-list.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 });
});
document.getElementById('service-request').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.currentTarget),key=f.get('service_key');const existing=services.find(s=>s.service_key===key);if(existing&&['pending','approved'].includes(existing.status)){say('This service is already '+existing.status+'.');return;}let result;
if(existing?.status==='rejected'){
 result=await db.from('customer_services').update({status:'pending',admin_note:'',reviewed_at:null,reviewed_by:null}).eq('user_id',user.id).eq('service_key',key).eq('status','rejected').select('id').maybeSingle();
}else{
 result=await db.from('customer_services').insert({user_id:user.id,service_key:key,status:'pending',customer_note:String(f.get('customer_note')||'')}).select('id').single();
}
if(result.error||!result.data?.id){say('Could not submit the service request: '+(result.error?.message||'Request was not saved.'),true);return;}say('Service request sent. It will become active only after admin approval.');e.currentTarget.reset();await loadServices();});
async function loadBudgets(){
 const planner=allowed('event_budget'),tracker=allowed('expense_tracker');
 const columns=planner?'*':'id,event_name';
 const {data,error}=await db.from('event_budgets').select(columns).eq('user_id',user.id).order('created_at',{ascending:false});
 const el=document.getElementById('budget-list');el.replaceChildren();
 if(error){say('Could not load event budgets: '+error.message,true);return;}
 const rows=data||[];
 budgetTotal=planner?rows.reduce((sum,b)=>sum+Number(b.planned_amount||0),0):0;
 renderFinanceSummary();
 const select=document.querySelector('#expense-form select');select.replaceChildren();
 rows.forEach(b=>{
  const o=document.createElement('option');o.value=b.id;o.textContent=b.event_name;select.append(o);
  if(planner){const d=document.createElement('div');d.className='data-row';d.textContent=b.event_name+' · Planned '+money(b.planned_amount);el.append(d);}
 });
 document.getElementById('expense-form').hidden=!tracker||!rows.length;
 if(!rows.length&&planner)el.textContent='Create your first event budget to start tracking expenses.';
 else if(!rows.length&&tracker)el.textContent='No event budgets are available. Ask your administrator to create a budget or enable Event Budget Planner.';
 if(tracker)await loadExpenses();
}
async function loadExpenses(){const {data,error}=await db.from('budget_expenses').select('description,category,amount,expense_date,paid').eq('user_id',user.id).order('expense_date',{ascending:false}).limit(30);const el=document.getElementById('expense-list');el.innerHTML='';if(error){say(error.message,true);return;}const spent=(data||[]).reduce((sum,x)=>sum+Number(x.amount||0),0);renderFinanceSummary(spent);if(!data?.length){el.textContent='No expenses recorded yet.';return;}data.forEach(x=>{const d=document.createElement('div');d.className='data-row';d.textContent=x.expense_date+' · '+x.category+' — '+x.description+' · '+money(x.amount);el.append(d);});}
document.getElementById('budget-form').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const {error}=await db.from('event_budgets').insert({user_id:user.id,event_name:f.get('event_name'),planned_amount:Number(f.get('planned_amount'))});if(error){say(error.message,true);return;}say('Event budget created.');e.currentTarget.reset();loadBudgets();});
document.getElementById('expense-form').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const {error}=await db.from('budget_expenses').insert({user_id:user.id,budget_id:f.get('budget_id'),category:f.get('category'),description:f.get('description'),amount:Number(f.get('amount')),expense_date:f.get('expense_date')||new Date().toISOString().slice(0,10)});if(error){say(error.message,true);return;}say('Expense added.');e.currentTarget.reset();loadExpenses();});
document.getElementById('logout').addEventListener('click',async()=>{await db.auth.signOut();location.replace('/pages/login.html');});
start().catch(e=>say(e.message,true));
})();