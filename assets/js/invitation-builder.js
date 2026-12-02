(() => {
'use strict';
const cfg=window.VEXORA_SUPABASE_CONFIG||{},$=id=>document.getElementById(id),form=$('builder-form'),status=$('studio-status'),button=$('save-button');
if(!window.supabase||!cfg.url||!cfg.anonKey){status.textContent='Supabase connection unavailable. Check the public project configuration and SDK.';status.classList.add('error');return;}
const db=window.supabase.createClient(cfg.url,cfg.anonKey);
let user=null,invitationId=new URLSearchParams(location.search).get('id'),saving=false;
const say=(m,error=false)=>{status.textContent=m;status.classList.toggle('error',error);};
const value=name=>String(new FormData(form).get(name)||'').trim();
const slugify=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70);
const fields=['title','event_type','template_key','host_names','event_date','venue_name','venue_address','message','product_key','slug','rsvp_enabled'];
function preview(){
 const names=value('host_names')||'Your names & your story',parts=names.split(/\s*&\s*/);
 $('pv-names').textContent='';
 if(parts.length>1){$('pv-names').append(document.createTextNode(parts[0]+' '));const amp=document.createElement('span');amp.className='preview-amp';amp.textContent='&';$('pv-names').append(amp,document.createElement('br'),document.createTextNode(parts.slice(1).join(' & ')));}
 else $('pv-names').textContent=names;
 $('pv-message').textContent=value('message')||'A celebration begins with a moment shared. Add your invitation message to see it here.';
 const date=value('event_date');$('pv-date').textContent=date?new Date(date).toLocaleString(undefined,{dateStyle:'long',timeStyle:'short'}):'Your event date';
 $('pv-venue').textContent=[value('venue_name'),value('venue_address')].filter(Boolean).join(' · ').toUpperCase()||'YOUR VENUE · YOUR CITY';
 const url=value('photo_url'),img=$('pv-photo');if(url){img.src=url;img.hidden=false;img.onerror=()=>{img.hidden=true;}}else{img.removeAttribute('src');img.hidden=true;}
 const theme=value('template_key'),card=$('invite-preview');card.style.background=theme==='floral'?'#fffaf5':theme==='modern'?'#f2f1e9':'#fffaf0';card.style.textAlign=theme==='modern'?'left':'center';card.style.alignItems=theme==='modern'?'flex-start':'center';
}
form.addEventListener('input',preview);
$('title').addEventListener('input',()=>{if(!invitationId&&!value('slug')){$('slug').value=slugify(value('title'));}});
async function load(){
 const {data:{session},error}=await db.auth.getSession();if(error||!session){location.replace('/pages/login.html');return;}user=session.user;
 if(invitationId){
  const {data,error}=await db.from('invitations').select([...fields, 'content'].join(',')).eq('id',invitationId).eq('user_id',user.id).single();
  if(error||!data){say('Could not load this invitation. Check that it belongs to your account.',true);return;}
  fields.forEach(k=>{const el=form.elements.namedItem(k);if(el&&data[k]!=null){if(el.type==='checkbox')el.checked=Boolean(data[k]);else el.value=k==='event_date'?new Date(data[k]).toISOString().slice(0,16):data[k];}});
  if(data.content?.photo_url)$('photo').value=data.content.photo_url;
 }
 preview();
}
async function save(e){
 e?.preventDefault();if(saving)return;
 if(!form.reportValidity())return;
 saving=true;button.disabled=true;button.textContent='SAVING…';
 try{
  const title=value('title'),slug=value('slug')||slugify(title);if(!slug)throw new Error('Please enter a valid invitation title or link slug.');
  const payload={user_id:user.id,title,slug,event_type:value('event_type'),template_key:value('template_key'),event_date:value('event_date')?new Date(value('event_date')).toISOString():null,venue_name:value('venue_name')||null,venue_address:value('venue_address')||null,host_names:value('host_names')||null,message:value('message')||null,product_key:value('product_key'),content:{photo_url:value('photo_url')||null},rsvp_enabled:$('rsvp-enabled').checked};
  if(invitationId){delete payload.user_id;const {data,error}=await db.from('invitations').update(payload).eq('id',invitationId).eq('user_id',user.id).select('id').single();if(error)throw error;if(!data?.id)throw new Error('The invitation could not be verified after saving.');}
  else{payload.status='draft';payload.public_enabled=false;const {data,error}=await db.from('invitations').insert(payload).select('id').single();if(error)throw error;invitationId=data.id;history.replaceState({},'',location.pathname+'?id='+encodeURIComponent(invitationId));}
  $('slug').value=slug;
  say('Draft saved securely to your VEXORA workspace.');
  return true;
 }catch(error){
  say(error.message||'Could not save invitation.',true);
  return false;
 }finally{
  saving=false;
  button.disabled=false;
  button.textContent='SAVE DRAFT';
 }
}
form.addEventListener('submit',save);
$('publish-button').addEventListener('click',async()=>{
 const publishButton=$('publish-button');
 if(saving||publishButton.disabled)return;
 publishButton.disabled=true;
 const originalText=publishButton.textContent;
 publishButton.textContent='PUBLISHING…';
 try{
  // Publishing always persists the latest form values first. A failed save
  // must stop here, including when editing an existing invitation.
  const saved=await save();
  if(!saved||!invitationId)return;
  const {data,error}=await db.from('invitations')
   .update({status:'published',public_enabled:true,rsvp_enabled:$('rsvp-enabled').checked})
   .eq('id',invitationId).eq('user_id',user.id)
   .select('id').single();
  if(error)throw error;
  if(!data?.id)throw new Error('The invitation could not be verified after publishing.');
  say('Invitation published. Public link: '+location.origin+'/pages/invitation.html?slug='+encodeURIComponent(value('slug')));
 }catch(error){
  say('Publish failed: '+(error.message||'Please try again.'),true);
 }finally{
  publishButton.disabled=false;
  publishButton.textContent=originalText;
 }
});
$('preview-template').addEventListener('click',()=>{preview();say('Live preview updated.');});
load().catch(e=>say(e.message,true));
})();