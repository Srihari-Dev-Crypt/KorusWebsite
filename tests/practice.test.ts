import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,empty,tick,view,midnight,matches,institutional} from '../lib/practice.ts'
const admin={id:'a',admin:true,email:'a@example.org'}
const lead={id:'l',admin:false,email:'l@kiit.ac.in'}
const now=midnight('2026-12-19')+600
const slot={action:'book',purpose:'Practice',room:'0',day:'2026-12-19',from:'10:07',to:'19:00'}
test('cross-crew booking remains separate from administration',()=>{
 const actor={...lead,allCrews:true}
 for(let crew=0;crew<9;crew++){
  const s=setup()
  s.leads[0].crew=-1
  apply(s,actor,{...slot,crew:String(crew),room:crew<4?'0':'2'},now)
  assert.equal(s.slots[0].crew,crew)
  assert.equal(view(s,actor,now).slots.length,1)
  assert.equal(view(s,actor,now).admin,false)
  assert.throws(()=>apply(s,actor,{action:'settings',days:'7',grace:'15'},now))
 }
 const s=setup()
 apply(s,lead,{...slot,crew:'3',allCrews:'true'},now)
 assert.equal(s.slots[0].crew,1)
})
test('reason required, dance overlap needs mutual consent and different crews',()=>{
 const s=setup()
 const actor={...lead,allCrews:true}
 const dance={...slot,room:'2',crew:'4',shared:'on'}
 assert.throws(()=>apply(s,actor,{...dance,purpose:'  '},now))
 assert.throws(()=>apply(s,actor,{...dance,purpose:'x'.repeat(501)},now))
 apply(s,actor,dance,now)
 assert.throws(()=>apply(s,actor,dance,now))
 assert.throws(()=>apply(s,actor,{...dance,crew:'5',shared:''},now))
 apply(s,actor,{...dance,crew:'5'},now)
 assert.equal(s.slots.length,2)
 assert.equal(s.slots[1].purpose,'Practice')
 apply(s,actor,{...slot,crew:'1',shared:'on'},now)
 assert.throws(()=>apply(s,actor,{...slot,crew:'2',shared:'on'},now))
 const other={...lead,id:'other'}
 s.leads.push({...s.leads[0],id:'other',crew:6})
 assert.equal(view(s,other,now).slots[0].purpose,undefined)
})
test('presidency can decide pending requests without admin or booking powers',()=>{
 const s=setup()
 const reviewer={id:'reviewer',email:'review@example.org',admin:false,reviewer:true}
 apply(s,lead,slot,now)
 const id=s.slots[0].id
 assert.equal(view(s,reviewer,now).slots[0].purpose,'Practice')
 assert.equal(view(s,reviewer,now).settings,null)
 for(const action of ['book','lead','settings','cancel','move','block','in','out'])
   assert.throws(()=>apply(s,reviewer,{...slot,action,id},now))
 apply(s,reviewer,{action:'approve',id},now)
 assert.equal(s.slots[0].status,'Confirmed')
 assert.equal(view(s,reviewer,now).slots.length,0)
 assert.throws(()=>apply(s,reviewer,{action:'reject',id},now))
 apply(s,lead,{...slot,room:'1'},now)
 apply(s,reviewer,{action:'reject',id:s.slots[1].id},now)
 assert.equal(s.slots[1].status,'Rejected')
})
function setup(){
 const s=empty()
 apply(s,lead,{action:'apply',roll:'123456',crew:'1'},now)
 assert.throws(()=>apply(s,admin,{action:'lead',id:'l',status:'Approved'},now))
 apply(s,admin,{action:'lead',id:'l',status:'Approved'},now,true)
 return s
}
test('identity, scope and holds',()=>{
 assert.ok(matches(4,'Do-U')&&matches(5,'TEC')&&institutional(lead.email)&&!institutional('l@school.kiit.ac.in')&&!institutional('x@evilkiit.ac.in'))
 const s=setup()
 assert.throws(()=>apply(s,lead,{...slot,room:'2'},now))
 apply(s,lead,slot,now)
 apply(s,lead,{...slot,room:'1'},now)
 apply(s,admin,{...slot,room:'2',crew:'5'},now)
 assert.equal(view(s,lead,now).slots.length,2)
 assert.equal(view(s,{...lead,id:'unknown'},now).slots.length,0)
 assert.throws(()=>apply(s,lead,slot,now))
 assert.throws(()=>apply(s,lead,{action:'approve',id:s.slots[0].id},now))
 apply(s,admin,{action:'settings',grace:'10',days:'0'},now)
 assert.equal(s.slots[0].status,'Pending')
})
test('all-or-nothing series and closure decisions',()=>{
 const s=setup()
 s.settings.repeat=true
 apply(s,lead,{...slot,day:'2026-12-26'},now)
 assert.throws(()=>apply(s,lead,{...slot,until:'2026-12-26'},now))
 assert.equal(s.slots.length,1)
 const p={...slot,action:'block',day:'2026-12-26',r0:'on'}
 assert.throws(()=>apply(s,admin,p,now))
 apply(s,admin,{...p,['resolve'+s.slots[0].id]:'keep'},now)
 assert.equal(s.slots[0].status,'Pending')
 assert.equal(s.blocks.length,1)
})
test('attendance and release',()=>{
 const s=setup()
 s.settings.manual=false
 apply(s,lead,slot,now)
 const id=s.slots[0].id
 apply(s,lead,{action:'in',id},now+8)
 apply(s,lead,{action:'out',id},now+15)
 apply(s,lead,{...slot,from:'10:15'},now+15)
 tick(s,now+30)
 assert.equal(s.slots[1].status,'No show')
 apply(s,lead,{...slot,from:'10:30'},now+30)
 apply(s,lead,{action:'in',id:s.slots[2].id},now+30)
 tick(s,now+540)
 assert.equal(s.slots[2].estimated,true)
})
test('reminders are unique and cancellation stops future ones',()=>{
 const s=setup()
 apply(s,admin,{...slot,crew:'1',day:'2026-12-20'},now)
 tick(s,now+7);tick(s,now+8)
 assert.equal(s.notes.filter(n=>n.reminder).length,1)
 apply(s,lead,{action:'cancel',id:s.slots[0].id},now+12)
 tick(s,now+1387)
 assert.equal(s.notes.filter(n=>n.reminder).length,1)
})
