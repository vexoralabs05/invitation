(() => {
'use strict';
const cfg=window.VEXORA_SUPABASE_CONFIG||{}, note=document.getElementById('notice');
if(!window.supabase||!cfg.url||!cfg.anonKey){note.hidden=false;note.textContent='Supabase connection is not configured.';return;}
const db=window.supabase.createClient(cfg.url,cfg.anonKey);
const say=(m,e=false)=>{note.hidden=false;note.textContent=m;note.classList.toggle('error',e);};
let user=null, services=[], budgetTotal=0;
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
function renderFinanceSummary(spent=0){const root=document.getElementById('finance-summary');root.innerHTML='';[['Planned budget',money(budgetTotal)],['Recorded expenses',money(spent)],['Remaining',money(budgetTotal-spent)]].forEach(([label,value])=>{const row=document.createElement('div');row.className='service-row';const a=document.createElement('span');a.textContent=label;const b=document.createElement('strong');b.textContent=value;row.append(a,b);root.append(row);});}
function renderBudgetAccess(){
 const planner=allowed('event_budget'),tracker=allowed('expense_tracker');
 document.getElementById('budget-locked').hidden=planner&&tracker;
 document.getElementById('budget-tools').hidden=!(planner&&tracker);
 if(planner&&tracker)loadBudgets();
}
async function loadTemplateCatalog(){const root=document.getElementById('template-catalog');if(!root)return;const {data,error}=await db.from('templates').select('id,title,description,product_key,html_path,preview_image_url').eq('status','published').order('created_at',{ascending:false});root.innerHTML='';if(error){root.textContent=error.message;return}if(!data?.length){root.textContent='දැනට templates publish කර නැත.';return}data.forEach(t=>{const row=document.createElement('div');row.className='data-row';const info=document.createElement('div'),title=document.createElement('strong'),desc=document.createElement('p');title.textContent=t.title;desc.textContent=(t.description||'')+' · '+t.product_key;info.append(title,desc);row.append(info);const preview=document.createElement('a');preview.href=t.html_path;preview.target='_blank';preview.rel='noopener';preview.textContent='Preview';row.append(preview);const btn=document.createElement('button');btn.textContent='Request design';btn.onclick=async()=>{const {error}=await db.from('orders').insert({user_id:user.id,product_key:t.product_key,template_id:t.id,customer_note:'Template request: '+t.title,status:'pending',admin_note:''});if(error){say(error.message,true);return}say('Design request sent. VEXORA team will contact you.');loadOrders()};row.append(btn);root.append(row)})}
async function loadOrders(){const {data,error}=await db.from('orders').select('id,status,product_key,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(8);const el=document.getElementById('orders');el.innerHTML='';if(error){el.textContent='No order information available yet.';return;}if(!data?.length){el.textContent='No orders yet.';return;}data.forEach(x=>{const d=document.createElement('div');d.className='data-row';d.textContent=x.product_key.replaceAll('-',' ')+' · '+x.status;el.append(d);});}
async function loadInvitations(){const {data,error}=await db.from('invitations').select('id,title,status,event_date').eq('user_id',user.id).order('created_at',{ascending:false}).limit(8);const el=document.getElementById('invitations');el.innerHTML='';if(error){el.textContent='Invitation information unavailable.';return;}if(!data?.length){el.textContent='No invitations yet. Create your first draft.';return;}data.forEach(x=>{const d=document.createElement('div');d.className='data-row';const info=document.createElement('span');info.textContent=x.title+' · '+x.status;const link=document.createElement('a');link.href='builder.html?id='+encodeURIComponent(x.id);link.textContent='Edit';link.setAttribute('aria-label','Edit '+x.title);d.append(info,link);el.append(d);});}
document.getElementById('service-request').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.currentTarget),key=f.get('service_key');const existing=services.find(s=>s.service_key===key);if(existing&&['pending','approved'].includes(existing.status)){say('This service is already '+existing.status+'.');return;}const {error}=await db.from('customer_services').upsert({user_id:user.id,service_key:key,status:'pending',customer_note:String(f.get('customer_note')||'')},{onConflict:'user_id,service_key'});if(error){say(error.message,true);return;}say('Service request sent. It will become active only after admin approval.');e.currentTarget.reset();await loadServices();});
async function loadBudgets(){const {data,error}=await db.from('event_budgets').select('*').eq('user_id',user.id).order('created_at',{ascending:false});const el=document.getElementById('budget-list');el.innerHTML='';if(error){say(error.message,true);return;}budgetTotal=(data||[]).reduce((sum,b)=>sum+Number(b.planned_amount||0),0);renderFinanceSummary();const select=document.querySelector('#expense-form select');select.innerHTML='';(data||[]).forEach(b=>{const o=document.createElement('option');o.value=b.id;o.textContent=b.event_name;select.append(o);const d=document.createElement('div');d.className='data-row';d.textContent=b.event_name+' · Planned '+money(b.planned_amount);el.append(d);});document.getElementById('expense-form').hidden=!(data||[]).length;await loadExpenses();}
async function loadExpenses(){const {data,error}=await db.from('budget_expenses').select('description,category,amount,expense_date,paid').eq('user_id',user.id).order('expense_date',{ascending:false}).limit(30);const el=document.getElementById('expense-list');el.innerHTML='';if(error){say(error.message,true);return;}const spent=(data||[]).reduce((sum,x)=>sum+Number(x.amount||0),0);renderFinanceSummary(spent);if(!data?.length){el.textContent='No expenses recorded yet.';return;}data.forEach(x=>{const d=document.createElement('div');d.className='data-row';d.textContent=x.expense_date+' · '+x.category+' — '+x.description+' · '+money(x.amount);el.append(d);});}
document.getElementById('budget-form').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const {error}=await db.from('event_budgets').insert({user_id:user.id,event_name:f.get('event_name'),planned_amount:Number(f.get('planned_amount'))});if(error){say(error.message,true);return;}say('Event budget created.');e.currentTarget.reset();loadBudgets();});
document.getElementById('expense-form').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const {error}=await db.from('budget_expenses').insert({user_id:user.id,budget_id:f.get('budget_id'),category:f.get('category'),description:f.get('description'),amount:Number(f.get('amount')),expense_date:f.get('expense_date')||new Date().toISOString().slice(0,10)});if(error){say(error.message,true);return;}say('Expense added.');e.currentTarget.reset();loadExpenses();});
document.getElementById('logout').addEventListener('click',async()=>{await db.auth.signOut();location.replace('/pages/login.html');});
start().catch(e=>say(e.message,true));
})();