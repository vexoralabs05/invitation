// Local parsing and validation only. No network access or storage.
(function(root){
'use strict';
const MAX_SIZE=256*1024,MAX_ROWS=200;
const HEADER=['name','email','phone','party_limit','personal_message'];
const SAMPLE='name,email,phone,party_limit,personal_message\r\n"Guest Name","guest@example.com","0771234567",2,"We would love to see you!"\r\n';
function parseCSV(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX_SIZE)throw Error('Use a UTF-8 CSV file no larger than 256 KB.');
 if(text.includes('\0'))throw Error('CSV contains unsupported characters.');
 text=text.replace(/^\uFEFF/,'');
 const rows=[];let row=[],value='',state='start',line=1,started=1;
 const cell=()=>{row.push(value);value='';state='start';if(row.length>HEADER.length)throw Error('Line '+started+': too many columns.');};
 const end=()=>{cell();if(row.some(v=>v.trim()!=='')){rows.push({line:started,cells:row});if(rows.length>MAX_ROWS+1)throw Error('Import at most 200 guests at a time.');}row=[];};
 for(let i=0;i<text.length;i++){
  const c=text[i],nl=c==='\n'||c==='\r';
  if(state==='quoted'){
   if(c==='"'){if(text[i+1]==='"'){value+='"';i++;}else state='closed';}
   else if(nl){value+='\n';if(c==='\r'&&text[i+1]==='\n')i++;line++;}
   else value+=c;
  }else if(nl){end();if(c==='\r'&&text[i+1]==='\n')i++;line++;started=line;}
  else if(c===',')cell();
  else if(c==='"'){if(state!=='start')throw Error('Line '+line+': quotes must enclose the entire field.');state='quoted';}
  else {if(state==='closed')throw Error('Line '+line+': unexpected text after closing quote.');state='plain';value+=c;}
 }
 if(state==='quoted')throw Error('Unclosed quoted field starting near line '+started+'.');
 if(row.length||value||state!=='start')end();
 if(!rows.length)throw Error('Choose a CSV file with the template header and guest rows.');
 return rows;
}
const norm=v=>String(v??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
function identity(r){return [norm(r.name),norm(r.email),String(r.phone??'').replace(/\D/g,'')];}
function duplicate(a,b){const [an,ae,ap]=identity(a),[bn,be,bp]=identity(b);return an===bn&&(ae&&ae===be||ap&&ap===bp||(!ae&&!ap)||(!be&&!bp));}
function assertUnique(rows,existing=[]){
 const seen=[];
 for(const [i,g] of rows.entries()){
  if(existing.some(e=>duplicate(e,g)))throw Error('Guest row '+(i+1)+' already matches a guest in this event.');
  if(seen.some(e=>duplicate(e,g)))throw Error('Guest row '+(i+1)+' duplicates an earlier row.');
  seen.push(g);
 }
 return rows;
}
function guestRows(text,existing=[]){
 const parsed=parseCSV(text),header=parsed.shift().cells.map(v=>norm(v));
 if(header.length!==HEADER.length||header.some((v,i)=>v!==HEADER[i]))throw Error('Use the exact five-column CSV template: '+HEADER.join(', ')+'.');
 if(!parsed.length)throw Error('Add at least one guest row.');
 const rows=parsed.map(({line,cells})=>{
  if(cells.length!==HEADER.length)throw Error('Line '+line+': expected five columns.');
  const [name,email,phone,partyRaw,personal_message]=cells.map(v=>v.trim());
  if(!name||name.length>160||/[\r\n]/.test(name))throw Error('Line '+line+': guest name must be 1–160 characters, on one line.');
  if(email.length>254||(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))throw Error('Line '+line+': enter a valid email or leave it blank.');
  if(phone.length>40||(phone&&(!/^\+?[0-9 .()\-]+$/.test(phone)||!/^\d{7,15}$/.test(phone.replace(/\D/g,'')))))throw Error('Line '+line+': enter a valid phone or leave it blank.');
  if(!/^(?:[1-9]|1\d|20)$/.test(partyRaw))throw Error('Line '+line+': invitation limit must be a whole number from 1 to 20.');
  if(personal_message.length>1000)throw Error('Line '+line+': invitation message is limited to 1,000 characters.');
  return {name,email,phone,party_limit:Number(partyRaw),personal_message};
 });
 return assertUnique(rows,existing);
}
const api=Object.freeze({MAX_SIZE,MAX_ROWS,SAMPLE,guestRows,assertUnique});
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VexoraGuestTools=api;
})(typeof globalThis!=='undefined'?globalThis:window);
