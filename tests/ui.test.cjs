const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
test('renders all case views, opens evidence, scores and restores progress',()=>{
  const elements={}, db=new Map();
  const context=vm.createContext({
    document:{querySelector:selector=>elements[selector]??={close(){},showModal(){}},addEventListener(){}},
    window:{scrollTo(){}},localStorage:{getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)},
    clearInterval(){},setTimeout(){},clearTimeout(){}
  });
  const run=s=>vm.runInContext(s,context);
  for(const name of ['cases','engine','scenarios','tools','app'])
    run(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'));
  run('for(const c of cases){load(c);for(const dest of Object.keys(links)){go(dest); if(!$("#view").innerHTML)throw Error(dest)}}');
  run('act("case:midnight");command("finding F01")');
  assert.equal(run('subset.events.length'),4);
  run('act("event:E08");act("mark:E08");go("report")');
  assert.match(elements['#view'].innerHTML,/E08/);
  run('work.answer="escalate";work.note="Check records";act("submit");load(cases[0])');
  assert.equal(run('work.result.score'),63);
  run('act("retry");act("discard")');
  assert.equal(run('work.saved.length'),0);
});
