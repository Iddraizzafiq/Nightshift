const test=require('node:test'), assert=require('node:assert/strict');
const cases=require('../src/scenarios'), E=require('../src/engine'), T=require('../src/tools');
test('ten cases have valid evidence and expected findings',()=>{
  assert.equal(new Set(cases.map(c=>c.key)).size,10);
  const counts=cases.map(c=>{
    const rows=E.parseLog(c.log);
    for (const id of c.expected) assert.ok(rows.some(e=>e.id===id));
    return T.findings(rows,c.policy).length;
  });
  assert.deepEqual(counts,[2,0,2,2,1,1,2,3,2,6]);
});
test('correct triage and precise evidence earn full marks, surplus evidence costs points',()=>{
  for(const c of cases){
    assert.equal(T.grade(c,{saved:c.expected,answer:c.answer}).score,100);
    assert.ok(T.grade(c,{saved:E.parseLog(c.log).map(e=>e.id),answer:c.answer}).score<100);
  }
});
test('search terms combine and support exact field matches',()=>{
  assert.deepEqual(T.filter(E.parseLog(cases[0].log),'user:deploy status:accepted relay').map(e=>e.id),['E08']);
});
test('both input formats validate the same schema and discard extra JSON data',()=>{
  const line='2026-05-18T00:40:05Z,relay-01,mira,192.0.2.14,accepted';
  const header='stamp,host,user,ip,status';
  const row=Object.fromEntries(header.split(',').map((k,i)=>[k,line.split(',')[i]]));
  assert.equal(T.parseFile(header+'\n'+line,false),T.parseFile(JSON.stringify([{...row,note:'ignored'}]),true));
  for(const invalid of ['bad',line.replace('mira','<script>'),line.replace('accepted','failed'),line+'\n'+line.replace('05-18','05-20')])
    assert.throws(()=>T.parseFile(header+'\n'+invalid,false));
});
