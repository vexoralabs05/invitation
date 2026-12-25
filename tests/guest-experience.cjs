const assert=require('node:assert/strict'),{eventInstant,calendar}=require('../guest-experience.js');
assert.equal(new Date(eventInstant('2027-02-14','10:00','Asia/Colombo')).toISOString(),'2027-02-14T04:30:00.000Z');
assert.equal(new Date(eventInstant('2027-07-14','10:00','Europe/London')).toISOString(),'2027-07-14T09:00:00.000Z');
assert.equal(new Date(eventInstant('2027-02-14','10:00','Europe/Moscow')).toISOString(),'2027-02-14T07:00:00.000Z');
assert.equal(eventInstant('2027-02-14','10:00','invalid'),null);
const c=calendar({event_date:'2027-02-14',event_time:'10:00',timezone:'Asia/Colombo',event_title:'Wedding\r\nSUMMARY:Injected',venue:'Colombo, LK'});assert(c.includes('DTSTART:20270214T043000Z'));assert(!c.includes('\nSUMMARY:Injected'));assert(c.includes('Colombo\\, LK'));
console.log('PASS time zone and calendar sanitization');
