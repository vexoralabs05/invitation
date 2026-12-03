(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  if (params.get('demo') === '1') sessionStorage.setItem('vexora_demo_mode', '1');
  sessionStorage.setItem('vexora_demo_mode', '1');
  const KEY = 'vexora_demo_workspace_v1';
  const uid = () => 'demo-' + Math.random().toString(36).slice(2, 11);
  const now = () => new Date().toISOString();
  const stamp = (days) => new Date(Date.now() + days * 86400000).toISOString();
  const seed = () => {
    const customer = {id:'demo-customer',full_name:'Alex Morgan',email:'customer@vexora.demo',role:'customer',created_at:stamp(-32)};
    const invitation = {id:'demo-invitation-1',user_id:customer.id,title:'Alex & Jamie Wedding',slug:'alex-jamie-wedding',status:'published',event_date:stamp(45),event_type:'Wedding',template_key:'floral',host_names:'Alex & Jamie',venue_name:'The Garden Hall',venue_address:'Colombo, Sri Lanka',message:'Together with our families, we invite you to celebrate our special day.',product_key:'wedding-invitations',rsvp_enabled:true,public_enabled:true,content:{},created_at:stamp(-8)};
    const guests = [
      {id:'demo-guest-1',invitation_id:invitation.id,full_name:'Taylor Smith',email:'taylor@example.com',phone:'+94 77 123 4567',invite_code:'a1b2c3d4e5f60718293a4b5c',created_at:stamp(-5)},
      {id:'demo-guest-2',invitation_id:invitation.id,full_name:'Jordan Lee',email:'jordan@example.com',phone:'+94 71 234 5678',invite_code:'b2c3d4e5f60718293a4b5c6d',created_at:stamp(-4)},
      {id:'demo-guest-3',invitation_id:invitation.id,full_name:'Casey Perera',email:'casey@example.com',phone:'',invite_code:'c3d4e5f60718293a4b5c6d7e',created_at:stamp(-3)}
    ];
    return {
      profiles:[customer,{id:'demo-admin',full_name:'VEXORA Super Admin',email:'admin@vexora.demo',role:'super_admin',created_at:stamp(-180)},{id:'demo-staff',full_name:'Operations Staff',email:'staff@vexora.demo',role:'admin',created_at:stamp(-20)}],
      invitations:[invitation],guests,
      rsvps:[{id:'demo-rsvp-1',guest_id:guests[0].id,response:'attending',party_size:2,responded_at:stamp(-2)},{id:'demo-rsvp-2',guest_id:guests[1].id,response:'maybe',party_size:1,responded_at:stamp(-1)}],
      orders:[{id:'demo-order-1',user_id:customer.id,product_key:'wedding-invitations',status:'in_progress',customer_note:'Floral design package',created_at:stamp(-6)}],
      customer_services:[
        {id:'demo-service-1',user_id:customer.id,service_key:'invitation_builder',status:'approved',customer_note:'',requested_at:stamp(-10)},
        {id:'demo-service-2',user_id:customer.id,service_key:'rsvp',status:'approved',customer_note:'',requested_at:stamp(-9)},
        {id:'demo-service-3',user_id:customer.id,service_key:'event_budget',status:'approved',customer_note:'',requested_at:stamp(-7)},
        {id:'demo-service-4',user_id:customer.id,service_key:'expense_tracker',status:'approved',customer_note:'',requested_at:stamp(-7)}],
      templates:[
        {id:'demo-template-1',template_key:'floral',title:'Botanical Romance',description:'Soft botanical wedding invitation',product_key:'wedding-invitations',html_path:'../templates/floral.html',status:'published',created_at:stamp(-20)},
        {id:'demo-template-2',template_key:'classic',title:'Classic Elegance',description:'Timeless editorial layout',product_key:'wedding-invitations',html_path:'../templates/classic.html',status:'published',created_at:stamp(-18)},
        {id:'demo-template-3',template_key:'modern',title:'Modern Minimal',description:'Clean contemporary invitation',product_key:'event-invitations',html_path:'../templates/modern.html',status:'published',created_at:stamp(-16)}],
      customer_access:[{id:'demo-access-1',user_id:customer.id,product_key:'wedding-invitations',can_create:true,rsvp_enabled:true,granted_at:stamp(-8)}],
      event_budgets:[{id:'demo-budget-1',user_id:customer.id,event_name:'Alex & Jamie Wedding',planned_amount:850000,created_at:stamp(-6)}],
      budget_expenses:[
        {id:'demo-expense-1',user_id:customer.id,budget_id:'demo-budget-1',category:'Venue',description:'Venue deposit',amount:150000,expense_date:stamp(-4).slice(0,10),paid:true},
        {id:'demo-expense-2',user_id:customer.id,budget_id:'demo-budget-1',category:'Photography',description:'Booking advance',amount:50000,expense_date:stamp(-2).slice(0,10),paid:true}],
      admin_permissions:[{id:'demo-perm-1',admin_id:'demo-staff',permission_key:'customers.view'},{id:'demo-perm-2',admin_id:'demo-staff',permission_key:'orders.manage'}],
      admin_customer_assignments:[{id:'demo-assign-1',admin_id:'demo-staff',customer_id:customer.id,created_at:stamp(-10)}]
    };
  };
  const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||seed();}catch{return seed();}};
  let store=load(),activeUser=null;
  const persist=()=>localStorage.setItem(KEY,JSON.stringify(store));
  const profileFor=id=>store.profiles.find(x=>x.id===id);
  const session=()=>activeUser?{access_token:'demo-session',token_type:'bearer',user:{...activeUser,user_metadata:{full_name:profileFor(activeUser.id)?.full_name}}}:null;
  const ok=data=>({data,error:null}),fail=message=>({data:null,error:{message}});
  const clone=value=>JSON.parse(JSON.stringify(value));
  const accounts={
    'customer@vexora.demo':{id:'demo-customer',email:'customer@vexora.demo',password:'Demo1234!'},
    'admin@vexora.demo':{id:'demo-admin',email:'admin@vexora.demo',password:'Demo1234!'},
    'staff@vexora.demo':{id:'demo-staff',email:'staff@vexora.demo',password:'Demo1234!'}
  };
  class Query{
    constructor(table){this.table=table;this.action='select';this.payload=null;this.filters=[];this.sort=null;this.max=null;this.returning=false;this.conflict=null;this.columns='*';}
    select(columns='*'){this.columns=columns;this.returning=true;return this;}
    eq(key,value){this.filters.push(row=>row[key]===value);return this;}
    in(key,values){this.filters.push(row=>(values||[]).includes(row[key]));return this;}
    order(key,opts={}){this.sort={key,ascending:opts.ascending!==false};return this;}
    limit(n){this.max=Number(n);return this;}
    insert(value){this.action='insert';this.payload=value;return this;}
    update(value){this.action='update';this.payload=value;return this;}
    delete(){this.action='delete';return this;}
    upsert(value,opts={}){this.action='upsert';this.payload=value;this.conflict=opts.onConflict||'';return this;}
    rows(){if(!store[this.table])store[this.table]=[];return store[this.table];}
    filtered(){return this.rows().filter(row=>this.filters.every(fn=>fn(row)));}
    shape(row){
      const item=clone(row);
      if(this.table==='guests'&&this.columns.includes('rsvps('))item.rsvps=store.rsvps.filter(r=>r.guest_id===row.id);
      if(this.table==='rsvps'&&this.columns.includes('guests(')){const guest=store.guests.find(g=>g.id===row.guest_id);item.guests=guest?{...clone(guest),invitations:clone(store.invitations.find(i=>i.id===guest.invitation_id)||null)}:null;}
      if(this.columns.includes('profiles(')){const related=profileFor(row.user_id||row.admin_id);item.profiles=related?{full_name:related.full_name,email:related.email}:null;}
      return item;
    }
    async execute(){
      let rows=this.filtered(),result=[];
      if(this.action==='select')result=rows.slice();
      else if(this.action==='insert'){result=(Array.isArray(this.payload)?this.payload:[this.payload]).map(x=>({id:x.id||uid(),created_at:x.created_at||now(),...x}));this.rows().push(...result);}
      else if(this.action==='update'){rows.forEach(row=>Object.assign(row,this.payload));result=rows;}
      else if(this.action==='delete'){const ids=new Set(rows.map(x=>x.id));store[this.table]=this.rows().filter(x=>!ids.has(x.id));result=rows;}
      else if(this.action==='upsert'){result=(Array.isArray(this.payload)?this.payload:[this.payload]).map(entry=>{const keys=this.conflict.split(',').filter(Boolean);const found=keys.length?this.rows().find(row=>keys.every(k=>row[k]===entry[k])):null;if(found){Object.assign(found,entry);return found;}const created={id:entry.id||uid(),created_at:entry.created_at||now(),...entry};this.rows().push(created);return created;});}
      if(this.sort)result.sort((a,b)=>{const x=a[this.sort.key]||'',y=b[this.sort.key]||'';return(x<y?-1:x>y?1:0)*(this.sort.ascending?1:-1);});
      if(this.max!=null)result=result.slice(0,this.max);
      persist();return ok(result.map(row=>this.shape(row)));
    }
    then(resolve,reject){return this.execute().then(resolve,reject);}
    async single(){const r=await this.execute();if(r.error)return r;if(r.data.length!==1)return fail('Expected exactly one demo record.');return ok(r.data[0]);}
    async maybeSingle(){const r=await this.execute();if(r.error)return r;if(r.data.length>1)return fail('Expected at most one demo record.');return ok(r.data[0]||null);}
  }
  const demoClient={
    auth:{
      getSession:async()=>ok({session:session()}),
      signInWithPassword:async({email,password})=>{const a=accounts[String(email||'').toLowerCase()];if(!a||a.password!==password)return fail('Invalid login credentials');activeUser={id:a.id,email:a.email};localStorage.setItem('vexora_demo_user',a.id);return ok({user:session().user,session:session()});},
      signUp:async({email,options})=>{const id=uid(),profile={id,email,full_name:options?.data?.full_name||'New Customer',role:'customer',created_at:now()};store.profiles.push(profile);persist();activeUser={id,email};return ok({user:session().user,session:session()});},
      signOut:async()=>{activeUser=null;localStorage.removeItem('vexora_demo_user');sessionStorage.removeItem('vexora_demo_mode');return ok({});},
      resetPasswordForEmail:async()=>ok({}),updateUser:async()=>ok({user:session()?.user}),
      onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})
    },
    from:table=>new Query(table),
    rpc:async(name,args={})=>{
      if(name==='get_public_invitation'){const item=store.invitations.find(x=>x.slug===args.p_slug&&x.status==='published'&&x.public_enabled);return ok(item?clone(item):null);}
      if(name==='get_public_rsvp_guest'){const item=store.invitations.find(x=>x.slug===args.p_slug);const guest=item&&store.guests.find(x=>x.invitation_id===item.id&&x.invite_code===args.p_invite_code);return ok(guest?{full_name:guest.full_name,email:guest.email}:null);}
      if(name==='submit_public_rsvp'){
        const item=store.invitations.find(x=>x.slug===args.p_slug&&x.status==='published');
        const guest=item&&store.guests.find(x=>x.invitation_id===item.id&&x.invite_code===args.p_invite_code);
        if(!guest)return ok({success:false,message:'This demo RSVP link is invalid.'});
        const existing=store.rsvps.find(x=>x.guest_id===guest.id);
        const response={guest_id:guest.id,response:args.p_response,party_size:Number(args.p_party_size||1),responded_at:now(),message:args.p_message||''};
        if(existing)Object.assign(existing,response);else store.rsvps.push({id:uid(),...response});
        persist();return ok({success:true,message:'Your demo RSVP has been saved. Thank you!'});
      }
      return fail('This demo action is not available.');
    },
    functions:{invoke:async(name,{body={}}={})=>{if(name!=='create-sub-admin')return fail('Unknown demo function.');const email=String(body.email||'').trim().toLowerCase();if(!email||store.profiles.some(p=>p.email===email))return fail('Enter a unique email address.');const id=uid(),profile={id,email,full_name:String(body.full_name||'New Sub-admin'),role:'admin',created_at:now()};store.profiles.push(profile);accounts[email]={id,email,password:'Demo1234!'};persist();return ok({email,id,temporary_password:'Demo1234!'});}},
    storage:{from:()=>({upload:async()=>fail('File uploads are disabled in demo mode.'),getPublicUrl:()=>({data:{publicUrl:''}}),remove:async()=>ok({})})}
  };
  const savedId=localStorage.getItem('vexora_demo_user');if(savedId){const p=profileFor(savedId);if(p)activeUser={id:p.id,email:p.email};}
  persist();
  window.supabase=window.supabase||{};
  window.supabase.createClient=()=>demoClient;
  window.VEXORA_DEMO_MODE=true;
  window.VEXORA_DEMO_RESET=()=>{localStorage.removeItem(KEY);localStorage.removeItem('vexora_demo_user');sessionStorage.removeItem('vexora_demo_mode');location.reload();};
  console.info('[VEXORA] Frontend workspace mode active. Browser-only sample data is enabled.');
  if (!document.querySelector('.demo-banner')) {
    const banner=document.createElement('div');
    banner.className='demo-banner';
    banner.innerHTML='<span>PREVIEW MODE · Browser-only demo data</span><button type="button" data-demo-reset>Reset demo workspace</button>';
    document.body.insertBefore(banner,document.body.firstChild);
    banner.querySelector('[data-demo-reset]').addEventListener('click',()=>window.VEXORA_DEMO_RESET());
  }
})();