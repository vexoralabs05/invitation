const test=require('node:test'),assert=require('node:assert/strict');
const {guestRows,assertUnique,MAX_SIZE}=require('../guest-tools.js');
const head='name,email,phone,party_limit,personal_message\r\n';
test('quoted CSV supports commas escaped quotes BOM and multiline notes',()=>{
 const rows=guestRows('\uFEFF'+head+'"A, B","x@example.com","+94 77 1234567",2,"Hello ""friend""\r\nWelcome"\r\n');
 assert.deepEqual(rows,[{name:'A, B',email:'x@example.com',phone:'+94 77 1234567',party_limit:2,personal_message:'Hello "friend"\nWelcome'}]);
});
test('reject malformed, oversized, ambiguous or excessive CSV',()=>{
 for(const text of [head+'A,,,0,',head+'A,,,21,',head+'A,,,1.5,',head+'A,bad,,1,',head+'A,,abc,1,',head+'A,,,1,extra,unexpected',head+'"A"bad,,,1,',head+'"A,,,1,',head+'A,,,1,'+'x'.repeat(1001),head+'A,,,1,'+'x'.repeat(MAX_SIZE),head+'A,,,1,\n'.repeat(201),'name,email\nA,x@example.com'])
   assert.throws(()=>guestRows(text));
});
test('reject duplicates in file or existing event; permit family members sharing contacts',()=>{
 assert.throws(()=>guestRows(head+'Ada,a@example.com,,2,\nADA,A@example.com,,1,'));
 assert.throws(()=>guestRows(head+'Ada,,,2,',[{name:'Ada',email:'old@example.com'}]));
 const rows=guestRows(head+'Ada,a@example.com,,2,\nBob,a@example.com,,1,');
 assert.equal(rows.length,2);
 assert.throws(()=>assertUnique(rows,[{name:'Bob',email:'a@example.com'}]));
});
test('requires precise headers and does not consume spreadsheet expressions',()=>{
 const rows=guestRows(head+'<img src=x>,,,1,=1+1');
 assert.equal(rows[0].name,'<img src=x>');assert.equal(rows[0].personal_message,'=1+1');
});
