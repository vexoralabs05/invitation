(() => {
  'use strict';
  const cfg = window.VEXORA_SUPABASE_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const form = $('builder-form'), status = $('studio-status'), button = $('save-button');
  if (!window.supabase || (!window.VEXORA_DEMO_MODE && (!cfg.url || !cfg.anonKey))) {
    status.textContent = 'Application preview is unavailable. Please reload the workspace.';
    status.classList.add('error'); return;
  }
  const db = window.supabase.createClient(cfg.url, cfg.anonKey);
  let user = null, invitationId = new URLSearchParams(location.search).get('id');
  let saving = false, previewObjectUrl = null;
  const say = (message, error = false) => { status.textContent = message; status.classList.toggle('error', error); };
  const value = (name) => String(new FormData(form).get(name) || '').trim();
  const slugify = (text) => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70);
  const fields = ['title','event_type','template_key','host_names','event_date','venue_name','venue_address','message','product_key','slug','rsvp_enabled'];
  function safeExternalImageUrl(raw) {
    if (!raw) return null;
    try { const url = new URL(raw); return url.protocol === 'https:' ? url.href : null; }
    catch { return null; }
  }
  function preview() {
    const names = value('host_names') || 'Your names & your story', parts = names.split(/\s*&\s*/);
    $('pv-names').textContent = '';
    if (parts.length > 1) {
      $('pv-names').append(document.createTextNode(parts[0] + ' '));
      const amp = document.createElement('span'); amp.className = 'preview-amp'; amp.textContent = '&';
      $('pv-names').append(amp, document.createElement('br'), document.createTextNode(parts.slice(1).join(' & ')));
    } else $('pv-names').textContent = names;
    $('pv-message').textContent = value('message') || 'A celebration begins with a moment shared. Add your invitation message to see it here.';
    const rawDate = value('event_date');
    $('pv-date').textContent = rawDate ? new Date(rawDate).toLocaleString(undefined,{dateStyle:'long',timeStyle:'short'}) : 'Your event date';
    $('pv-venue').textContent = [value('venue_name'),value('venue_address')].filter(Boolean).join(' · ').toUpperCase() || 'YOUR VENUE · YOUR CITY';
    const file = $('photo-file').files?.[0], image = $('pv-photo');
    const url = file ? previewObjectUrl : safeExternalImageUrl(value('photo_url'));
    if (url) { image.src = url; image.hidden = false; image.onerror = () => { image.hidden = true; }; }
    else { image.removeAttribute('src'); image.hidden = true; }
    const theme=value('template_key'),card=$('invite-preview');
    card.style.background=theme==='floral'?'#fffaf5':theme==='modern'?'#f2f1e9':'#fffaf0';
    card.style.textAlign=theme==='modern'?'left':'center'; card.style.alignItems=theme==='modern'?'flex-start':'center';
  }
  form.addEventListener('input',preview);
  $('photo-file').addEventListener('change',()=>{
    if(previewObjectUrl)URL.revokeObjectURL(previewObjectUrl);
    const file=$('photo-file').files?.[0]; previewObjectUrl=file?URL.createObjectURL(file):null; preview();
  });
  $('title').addEventListener('input',()=>{if(!invitationId&&!value('slug'))$('slug').value=slugify(value('title'));});
  async function load(){
    const {data:{session},error}=await db.auth.getSession();
    if(error||!session){location.replace('/pages/login.html');return;} user=session.user;
    if(invitationId){
      const {data,error:loadError}=await db.from('invitations').select([...fields,'content'].join(',')).eq('id',invitationId).eq('user_id',user.id).single();
      if(loadError||!data){say('Could not load this invitation. Check that it belongs to your account.',true);return;}
      fields.forEach(key=>{const field=form.elements.namedItem(key);if(field&&data[key]!=null){if(field.type==='checkbox')field.checked=Boolean(data[key]);else field.value=key==='event_date'?new Date(data[key]).toISOString().slice(0,16):data[key];}});
      if(data.content?.photo_url)$('photo').value=data.content.photo_url;
    }
    preview();
  }
  async function save(event){
    event?.preventDefault(); if(saving)return false; if(!form.reportValidity())return false;
    saving=true;button.disabled=true;button.textContent='SAVING…';let uploadedPath=null;
    try{
      const title=value('title'),slug=value('slug')||slugify(title);
      if(!slug)throw new Error('Please enter a valid invitation title or link slug.');
      const selectedFile=$('photo-file').files?.[0]||null;
      if(selectedFile){
        if(!['image/jpeg','image/png','image/webp'].includes(selectedFile.type))throw new Error('Choose a JPG, PNG or WebP image.');
        if(selectedFile.size>5*1024*1024)throw new Error('Cover images must be 5 MB or smaller.');
      }
      const externalUrl=value('photo_url');
      if(externalUrl&&!safeExternalImageUrl(externalUrl))throw new Error('Cover image URL must use HTTPS. Or upload a JPG, PNG or WebP file.');
      const payload={
        user_id:user.id,title,slug,event_type:value('event_type'),template_key:value('template_key'),
        event_date:value('event_date')?new Date(value('event_date')).toISOString():null,
        venue_name:value('venue_name')||null,venue_address:value('venue_address')||null,
        host_names:value('host_names')||null,message:value('message')||null,
        product_key:value('product_key'),content:{photo_url:externalUrl||null},
        rsvp_enabled:$('rsvp-enabled').checked
      };
      if(!invitationId){
        const {data,error}=await db.from('invitations').insert({...payload,status:'draft',public_enabled:false}).select('id').single();
        if(error)throw error;if(!data?.id)throw new Error('The new invitation could not be verified.');
        invitationId=data.id;history.replaceState({},'',location.pathname+'?id='+encodeURIComponent(invitationId));
      }
      if(selectedFile && !window.VEXORA_DEMO_MODE){
        const extension=selectedFile.type==='image/jpeg'?'jpg':selectedFile.type==='image/png'?'png':'webp';
        uploadedPath=user.id+'/'+invitationId+'/'+crypto.randomUUID()+'.'+extension;
        const {error:uploadError}=await db.storage.from('invitation-media').upload(uploadedPath,selectedFile,{cacheControl:'3600',contentType:selectedFile.type,upsert:false});
        if(uploadError)throw uploadError;
        payload.content.photo_url=db.storage.from('invitation-media').getPublicUrl(uploadedPath).data.publicUrl;
      }
      delete payload.user_id;
      const {data,error}=await db.from('invitations').update(payload).eq('id',invitationId).eq('user_id',user.id).select('id').single();
      if(error)throw error;if(!data?.id)throw new Error('The invitation could not be verified after saving.');
      if(selectedFile){
        $('photo').value='';$('photo-file').value='';
        if(previewObjectUrl)URL.revokeObjectURL(previewObjectUrl);previewObjectUrl=null;preview();
      }
      $('slug').value=slug;
      say(window.VEXORA_DEMO_MODE && selectedFile
        ? 'Draft saved in this browser. The selected cover image is preview-only and is not uploaded in preview mode.'
        : 'Draft saved. Your invitation details are stored.');
      return true;
    }catch(error){
      if(uploadedPath)await db.storage.from('invitation-media').remove([uploadedPath]).catch(()=>{});
      say(error.message||'Could not save invitation.',true);return false;
    }finally{saving=false;button.disabled=false;button.textContent='SAVE DRAFT';}
  }
  form.addEventListener('submit',save);
  $('publish-button').addEventListener('click',async()=>{
    const publishButton=$('publish-button');if(saving||publishButton.disabled)return;
    publishButton.disabled=true;const originalText=publishButton.textContent;publishButton.textContent='PUBLISHING…';
    try{
      const saved=await save();if(!saved||!invitationId)return;
      const {data,error}=await db.from('invitations').update({status:'published',public_enabled:true,rsvp_enabled:$('rsvp-enabled').checked}).eq('id',invitationId).eq('user_id',user.id).select('id').single();
      if(error)throw error;if(!data?.id)throw new Error('The invitation could not be verified after publishing.');
      say('Invitation published. Public link: '+location.origin+'/pages/invitation.html?slug='+encodeURIComponent(value('slug')));
    }catch(error){say('Publish failed: '+(error.message||'Please try again.'),true);}
    finally{publishButton.disabled=false;publishButton.textContent=originalText;}
  });
  $('preview-template').addEventListener('click',()=>{preview();say('Live preview updated.');});
  load().catch(error=>say(error.message,true));
})();
