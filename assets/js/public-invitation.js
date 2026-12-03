(() => {
  'use strict';
  const cfg = window.VEXORA_SUPABASE_CONFIG || {};
  const root = document.getElementById('invitation');
  const section = document.getElementById('rsvp-section');
  const form = document.getElementById('rsvp-form');
  const notice = document.getElementById('rsvp-notice');
  const accessNotice = document.getElementById('rsvp-access-notice');
  const params = new URLSearchParams(location.search);
  const slug = params.get('slug');
  const guestToken = params.get('guest');

  if (!window.supabase || (!window.VEXORA_DEMO_MODE && (!cfg.url || !cfg.anonKey))) {
    root.textContent = 'Invitation service is temporarily unavailable.';
    return;
  }

  const db = window.supabase.createClient(cfg.url, cfg.anonKey);
  let invitation = null, submitting = false;
  const el = (tag,text,className) => {
    const node=document.createElement(tag);node.textContent=text||'';
    if(className)node.className=className;return node;
  };
  const safeImageUrl = (value) => {
    if(typeof value!=='string'||!value.trim())return null;
    try{const url=new URL(value,location.origin);return url.protocol==='https:'?url.href:null;}
    catch{return null;}
  };
  const formatDate = (value) => {
    if(!value)return 'Date to be announced';
    const date=new Date(value);
    return Number.isNaN(date.getTime())?'Date to be announced':
      date.toLocaleString(undefined,{dateStyle:'full',timeStyle:'short'});
  };

  function renderInvitation(){
    const allowedThemes=new Set(['classic','floral','modern']);
    const theme=allowedThemes.has(invitation.template_key)?invitation.template_key:'classic';
    root.className='invite theme-'+theme;
    root.replaceChildren();
    root.append(el('p',theme==='floral'?'TOGETHER WITH THEIR FAMILIES':theme==='modern'?'A DAY TO REMEMBER':'WITH JOY IN OUR HEARTS','eyebrow'));
    if(theme==='floral')root.append(el('div','✿','ornament floral-ornament'));
    root.append(el('h1',invitation.host_names||invitation.title||'You are invited','names'));
    root.append(el('p',invitation.message||'We would be delighted to celebrate this special occasion with you.','message'));
    const imageUrl=safeImageUrl(invitation.content?.photo_url);
    if(imageUrl){
      const img=document.createElement('img');img.className='cover';img.src=imageUrl;
      img.alt='Event cover';img.loading='eager';img.referrerPolicy='no-referrer';
      img.onerror=()=>img.remove();root.append(img);
    }
    root.append(el('p',formatDate(invitation.event_date),'date'));
    root.append(el('p',[invitation.venue_name,invitation.venue_address].filter(Boolean).join(' · ')||'VENUE DETAILS TO BE ANNOUNCED','venue'));
    root.append(el('p',theme==='floral'?'KINDLY JOIN US FOR THIS SPECIAL CELEBRATION':theme==='modern'?'GOOD PEOPLE · GOOD TIMES · GREAT MEMORIES':'WE WOULD BE HONOURED BY YOUR PRESENCE','closing'));
    document.title=(invitation.title||'You are invited')+' | VEXORA';
    section.hidden=!invitation.rsvp_enabled;
  }

  async function prepareGuestRsvp(){
    if(!invitation.rsvp_enabled)return;
    section.hidden=false;
    form.hidden=true;
    accessNotice.hidden=false;
    if(!guestToken||!/^[a-f0-9]{24}$/.test(guestToken)){
      accessNotice.textContent='This event uses personal RSVP links. Please open the link shared with you by your host.';
      return;
    }
    const {data,error}=await db.rpc('get_public_rsvp_guest',{p_slug:slug,p_invite_code:guestToken});
    if(error||!data?.email||!data?.full_name){
      accessNotice.textContent='This personal RSVP link is invalid or no longer available. Please contact your host.';
      return;
    }
    form.elements.namedItem('full_name').value=data.full_name;
    form.elements.namedItem('email').value=data.email;
    form.elements.namedItem('full_name').readOnly=true;
    form.elements.namedItem('email').readOnly=true;
    form.hidden=false;
    accessNotice.hidden=true;
  }

  async function load(){
    if(!slug||slug.length>70){
      root.replaceChildren(el('h1','Invitation link is invalid','names'));
      section.hidden=true;return;
    }
    const {data,error}=await db.rpc('get_public_invitation',{p_slug:slug});
    if(error||!data){
      root.replaceChildren(el('h1','Invitation not found','names'),el('p','This invitation may be private, unpublished or no longer available.','message'));
      section.hidden=true;return;
    }
    invitation=data;renderInvitation();await prepareGuestRsvp();
  }

  form.addEventListener('submit',async(event)=>{
    event.preventDefault();
    if(submitting||!invitation?.rsvp_enabled||!guestToken)return;
    if(!form.reportValidity())return;
    submitting=true;
    const button=form.querySelector('button[type="submit"]');
    button.disabled=true;notice.className='notice';notice.textContent='Sending your response…';
    try{
      const values=new FormData(form);
      const {data,error}=await db.rpc('submit_public_rsvp',{
        p_slug:slug,p_full_name:values.get('full_name'),p_email:values.get('email'),
        p_phone:values.get('phone')||null,p_response:values.get('response'),
        p_party_size:Number(values.get('party_size')||1),
        p_meal_preference:values.get('meal_preference')||null,
        p_message:values.get('message')||null,p_invite_code:guestToken
      });
      if(error||!data?.success){
        notice.classList.add('error');notice.textContent=data?.message||'We could not submit your RSVP. Please try again.';
        return;
      }
      notice.textContent=data.message||'Your RSVP has been received. Thank you!';
      form.querySelector('button[type="submit"]').textContent='UPDATE RSVP';
    }catch{
      notice.classList.add('error');notice.textContent='A network error occurred. Please try again.';
    }finally{submitting=false;button.disabled=false;}
  });

  load().catch(()=>{
    root.replaceChildren(el('h1','Unable to load invitation','names'));
    section.hidden=true;
  });
})();
