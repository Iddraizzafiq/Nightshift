'use strict';
const NightshiftTools=(()=>{
  const engine=typeof module==='undefined'?NightshiftEngine:require('./engine.js');
  function findings(events,policy={}) {
    const list=engine.detectFindings(events);
    function flag(kind,title,detail,e) {
      list.push({id:'F'+String(list.length+1).padStart(2,'0'),kind,title,detail,evidence:[e]});
    }
    for(const e of events) {
      if(policy.retired?.includes(e.user)) flag('retired','Retired account activity',e.user+' on '+e.host+' · '+e.status,e);
      if(e.status!=='accepted') continue;
      if(Object.hasOwn(policy.assigned||{},e.user) && e.ip!=='192.0.2.'+policy.assigned[e.user])
        flag('source','Unexpected source',e.user+' signed in from '+e.ip,e);
      if(Object.hasOwn(policy.hosts||{},e.user) && !policy.hosts[e.user].includes(e.host))
        flag('scope','Host outside scope',e.user+' signed in to '+e.host,e);
    }
    return list;
  }
  function filter(events,query) {
    const terms=query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return events.filter(e=>terms.every(t=>{
      const match=/^(host|user|ip|status|id|stamp):(.+)$/.exec(t);
      return match ? e[match[1]].toLowerCase()===match[2] : (e.id+' '+e.raw).toLowerCase().includes(t);
    }));
  }
  function parseFile(text,json) {
    const fields=['stamp','host','user','ip','status'];
    const clean=text.replace(/^\uFEFF/,'').trim();
    const rows=json?JSON.parse(clean):clean.split(/\r?\n/).map(line=>line.split(',').map(s=>s.trim().replace(/^"([^"]*)"$/,'$1')));
    if(!json && rows.shift().join(',')!==fields.join(',')) throw Error('Use the exact CSV header shown below.');
    if(!Array.isArray(rows)||!rows.length||rows.length>1000)throw Error('Choose a file with 1–1,000 events.');
    const log=rows.map((row,i)=>{
      const vals=json?fields.map(k=>row?.[k]):row;
      if(vals.length!==5 || vals.some(v=>typeof v!=='string'||!/^[-A-Za-z0-9_.:@]{1,80}$/.test(v)))
        throw Error('Invalid fields in record '+(i+1));
      return vals.join(' ');
    }).join('\n');
    const events=engine.parseLog(log);
    if(events.at(-1).time-events[0].time>86400000)throw Error('Use a log covering up to 24 hours.');
    return log;
  }
  function grade(c,work) {
    const hits=work.saved.filter(id=>c.expected.includes(id)).length;
    const evidence=Math.round(50*2*hits/(work.saved.length+c.expected.length));
    const verdict=work.answer===c.answer?50:0;
    return {score:verdict+evidence,verdict,evidence};
  }
  return {findings,filter,parseFile,grade};
})();
if(typeof module!=='undefined') module.exports=NightshiftTools;
