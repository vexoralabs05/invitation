/* Vexora Invitations — presentation layer only; authorization remains server-side. */
(() => {
'use strict';
let openedInvitation=null,interval=null;
const tzAllowed=new Set(['Asia/Colombo','Asia/Dubai','Europe/London','Europe/Rome','Europe/Moscow','America/New_York','UTC']);
function eventInstant(date,time,zone){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')||!tzAllowed.has(zone))return null;
 const [y,m,d]=date.split('-').map(Number),parts=(time||'00:00:00').split(':').map(Number),[h,min,sec=0]=parts;
 if(![y,m,d,h,min,sec].every(Number.isFinite)||h>23||min>59||sec>59)return null;
 const target=Date.UTC(y,m-1,d,h,min,sec);let instant=target;
 const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 for(let i=0;i<4;i++){const p=Object.fromEntries(fmt.formatToParts(new Date(instant)).filter(v=>v.type!=='literal').map(v=>[v.type,+v.value]));const observed=Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second);const diff=target-observed;if(diff===0)return instant;instant+=diff}
 return null;
}
function calText(s){return String(s??'').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/[\u0000-\u001f\u007f]/g,'')}
function fold(line){const enc=new TextEncoder();let result='',size=0;for(const ch of line){const n=enc.encode(ch).length;if(size+n>73){result+='\r\n ';size=1}result+=ch;size+=n}return result}
function stamp(ms){return new Date(ms).toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z')}
function calendar(j){
 const ms=eventInstant(j.event_date,j.event_time,j.timezone);if(ms===null)return null;
 const id=globalThis.crypto?.randomUUID?.()||'event-'+Date.now();
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Vexora Invitations//Calendar//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+id+'@vexoralabs.com.lk','DTSTAMP:'+stamp(Date.now())];
 if(j.event_time)lines.push('DTSTART:'+stamp(ms));else lines.push('DTSTART;VALUE=DATE:'+j.event_date.replace(/-/g,''));
 lines.push('SUMMARY:'+calText(j.event_title||'Invitation'),'LOCATION:'+calText(j.venue||''),'END:VEVENT','END:VCALENDAR');
 return lines.map(fold).join('\r\n')+'\r\n';
}
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
function download(content){const u=URL.createObjectURL(new Blob([content],{type:'text/calendar;charset=utf-8'}));const a=make('a');a.href=u;a.download='vexora-event.ics';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function btn(label,action){const b=make('button','btn',label);b.type='button';b.addEventListener('click',action);return b}
function focus(el){el.tabIndex=-1;el.focus({preventScroll:true});el.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
function mount(j,token){
 clearInterval(interval);interval=null;
 const root=document.querySelector('.guest-card');if(!root)return;
 const content=j.guest_content||{},art=root.querySelector('.invitation-art'),wedding=j.event_type==='Wedding';if(!art)return;
 if(wedding&&content.envelope!==false&&openedInvitation!==token){const welcome=make('section','vxi-envelope');welcome.setAttribute('aria-label','Open wedding invitation');
 const ribbon=make('div','vxi-envelope-ribbon','YOU ARE INVITED'),envelope=make('div','vxi-envelope-shape'),seal=make('span','vxi-envelope-seal','V'),title=make('h2','',j.host_names||j.event_title),sub=make('p','','A special invitation, just for you.');envelope.append(seal);const open=btn('Open invitation',()=>{openedInvitation=token;welcome.classList.add('vxi-envelope-open');root.classList.remove('vxi-envelope-pending');setTimeout(()=>{welcome.remove();if(art.isConnected)focus(art)},matchMedia('(prefers-reduced-motion: reduce)').matches?0:350)});open.classList.add('primary');const skip=btn('Skip animation',()=>{openedInvitation=token;welcome.remove();root.classList.remove('vxi-envelope-pending');focus(art)});skip.classList.add('ghost');welcome.append(ribbon,envelope,title,sub,open,skip);root.insertBefore(welcome,art);root.classList.add('vxi-envelope-pending')}
 else root.classList.remove('vxi-envelope-pending');
 const controls=make('div','vxi-guest-controls');
 const ms=eventInstant(j.event_date,j.event_time,j.timezone),ics=calendar(j);
 if(ics)controls.append(btn('Add to calendar',()=>download(calendar(j))));
 controls.append(btn('Print invitation',()=>window.print()));art.append(controls);
 if(wedding&&content.countdown!==false&&ms!==null){const cd=make('section','panel vxi-countdown'),head=make('h2','','Counting the moments'),subtitle=make('p','','Until we celebrate together'),grid=make('div','vxi-countdown-grid');const units=['Days','Hours','Minutes','Seconds'],values=[];for(const label of units){const tile=make('div','vxi-countdown-tile'),num=make('strong','','00');values.push(num);tile.append(num,make('span','',label));grid.append(tile)}cd.append(head,subtitle,grid);art.after(cd);const tick=()=>{if(!cd.isConnected){clearInterval(interval);interval=null;return}const delta=Math.max(0,Math.floor((ms-Date.now())/1000));if(delta===0)subtitle.textContent='Our celebration day has arrived.';const parts=[Math.floor(delta/86400),Math.floor(delta/3600)%24,Math.floor(delta/60)%60,delta%60];parts.forEach((v,i)=>values[i].textContent=String(v).padStart(2,'0'));};tick();interval=setInterval(tick,1000)}
 const sections={story:'Our love story',schedule:'Celebration schedule',faq:'Frequently asked questions'};
 const order=Array.isArray(content.order)?[...new Set([...content.order,...Object.keys(sections)])].filter(k=>Object.hasOwn(sections,k)):Object.keys(sections);
 const detail=root.querySelector('.vxi-countdown')||art;let after=detail;
 for(const key of order){if(!Array.isArray(content[key]))continue;const rows=content[key].filter(row=>Array.isArray(row)&&row.length===(key==='faq'?2:3)&&row.every(x=>typeof x==='string'&&x.length<=500)).slice(0,12);if(!rows.length)continue;const block=make('section','panel vxi-experience-section');block.id='vxi-'+key;block.append(make('h2','',sections[key]));for(const row of rows){if(key==='faq'){const item=make('details','vxi-faq'),summary=make('summary','',row[0]);item.append(summary,make('p','',row[1]));block.append(item)}else{const item=make('article','vxi-timeline-item'),meta=make('span','vxi-timeline-meta',row[0]),title=make('h3','',row[1]),text=make('p','',row[2]);item.append(meta,title,text);block.append(item)}}after.after(block);after=block}
 const nav=make('nav','vxi-guest-dock');nav.setAttribute('aria-label','Invitation quick navigation');nav.append(btn('Invitation',()=>focus(art)),btn('RSVP',()=>focus(root.querySelector('#reply'))),btn('QR pass',()=>focus(root.querySelector('#pass'))));root.append(nav);
 for(const link of root.querySelectorAll('.gallery a')){const img=link.querySelector('img');if(!img)continue;link.addEventListener('click',event=>{event.preventDefault();const uri=new URL(img.src);if(uri.protocol!=='https:')return;let dialog=make('dialog','vxi-lightbox'),close=btn('Close',()=>dialog.close()),photo=make('img');photo.alt=img.alt;photo.referrerPolicy='no-referrer';photo.src=uri.href;dialog.append(close,photo);document.body.append(dialog);dialog.addEventListener('close',()=>{dialog.remove();link.focus()},{once:true});dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});dialog.showModal();close.focus()})}
}
if(typeof module!=='undefined'&&module.exports)module.exports={eventInstant,calendar};
else window.VexoraGuestExperience={mount};
})();
