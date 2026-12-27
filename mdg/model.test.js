const test=require('node:test')
const assert=require('node:assert/strict')
const {create,check,act}=require('./model')
test('8 requests, 6 active suppliers, 5 blocked',()=>{
 const s=create()
 assert.equal(s.active.length,6)
 assert.deepEqual(s.cases.map(c=>check(s,c).blocked),[true,false,true,false,true,true,true,false])
})
test('identity and normalized name are independent blocking rules',()=>{
 const s=create()
 for(const i of [0,4,5]){
  assert.equal(check(s,s.cases[i]).matches.length,1)
  assert.throws(()=>act(s,s.cases[i].id,'submit','test'))
 }
})
test('correction stays staged until approval',()=>{
 const s=create(), c=s.cases[2], d=c.data.slice()
 d[2]='71636'
 act(s,c.id,'edit','A',d)
 act(s,c.id,'submit','B')
 assert.equal(s.active[2][2],'71638')
 act(s,c.id,'approve','C')
 assert.equal(s.active[2][2],'71636')
 assert.equal(s.log[0].before[2],'7163')
 assert.throws(()=>act(s,c.id,'approve','D'))
})
test('no bypass, no empty rationale, no silent overwrite',()=>{
 const s=create(),c=s.cases[1]
 assert.throws(()=>act(s,c.id,'approve','skip'))
 assert.throws(()=>act(s,c.id,'submit',' '))
 act(s,c.id,'submit','ok')
 s.active[1][1]='Changed externally'
 assert.throws(()=>act(s,c.id,'approve','stale'))
})
test('return and rejection leave active data untouched',()=>{
 const s=create(),c=s.cases[1]
 for(const a of ['submit','return','reject'])act(s,c.id,a,'test')
 assert.deepEqual(s.active,create().active)
 assert.equal(c.status,'rejected')
})
test('new supplier is checked again on approval',()=>{
 const s=create(), c=s.cases[3]
 act(s,c.id,'submit','ok')
 s.active.push(c.data.slice())
 assert.throws(()=>act(s,c.id,'approve','collision'))
 s.active.pop()
 act(s,c.id,'approve','ok')
 assert.equal(s.active.length,7)
})
test('country-specific formats and required fields',()=>{
 const s=create(), c=s.cases[3]
 for(const [i,v] of [[0,' '],[2,'ABCDE'],[4,'FR'],[5,'AT-1234']]){
  const d=c.data.slice();d[i]=v
  assert.ok(check(s,{...c,data:d}).errors.length)
 }
})
