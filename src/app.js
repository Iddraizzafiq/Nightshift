'use strict';
const E=NightshiftEngine,T=NightshiftTools,cases=NightshiftScenarios;
const $=s=>document.querySelector(s), shell=$('#shell'),modal=$('#modal');
const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const paths={
 overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 files:'M2 6a2 2 0 012-2h6l2 3h8a2 2 0 012 2v9a2 2 0 01-2 2H4a2 2 0 01-2-2z',
 activity:'M2 12h5l3-9 4 18 3-9h5',arrow:'M4 12h16m-6-6 6 6-6 6',
 events:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
 findings:'M12 3 1.8 21h20.4z M12 9v5m0 3h.01', evidence:'M5 21V5q0-2 2-2h10q2 0 2 2v16l-7-5z',
 report:'M5 3h9l5 5v13H5z M14 3v6h5M9 13h6m-6 4h6',
 terminal:'M4 5l7 7-7 7m9 0h7',upload:'M12 16V3m-5 5 5-5 5 5M3 15v5h18v-5',
 check:'M22 12a10 10 0 11-20 0 10 10 0 0120 0M8 12l3 3 5-6',
 denied:'M22 12a10 10 0 11-20 0 10 10 0 0120 0M8 12h8',
 down:'M6 9l6 6 6-6',right:'M9 6l6 6-6 6',close:'M6 6l12 12M18 6 6 18',
 search:'M17 10a7 7 0 11-14 0 7 7 0 0114 0m-2 5 6 6',
 help:'M22 12a10 10 0 11-20 0 10 10 0 0120 0M9 9a3 3 0 116 0c0 3-3 2-3 5m0 3h.01',
 menu:'M3 6h18M3 12h18M3 18h18', replay:'M5 3v18l16-9z',pause:'M8 5v14m8-14v14',
 reset:'M3 10a9 9 0 119 11 9 9 0 01-8-5M3 4v6h6', clock:'M22 12a10 10 0 11-20 0 10 10 0 0120 0M12 6v6l4 2'
};
const icon=(k,s=18)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
const button=(a,label,cl='',title='')=>`<button data-act="${a}" class="${cl}" ${title?`title="${esc(title)}" aria-label="${esc(title)}"`:''}>${label}</button>`;
const links={overview:'Overview',files:'Case files',events:'Event explorer',findings:'Findings',evidence:'Evidence',report:'Case report',replay:'Replay'};
const verdicts={escalate:'Escalate for investigation',verify:'Verify with the owner',close:'Close as routine'};
const prefix='nightshift.v2.';
let memory={},volatile=false,noticeTimer,custom=null,timer,step=0,rate=1;
function read(key){if(Object.hasOwn(memory,key))return memory[key];try{return JSON.parse(localStorage.getItem(prefix+key))??memory[key]}catch{return memory[key]}}
function write(key,v){memory[key]=v;try{localStorage.setItem(prefix+key,JSON.stringify(v))}catch{volatile=true}}
let page='overview',cur,rows,alerts,work,query='',status='',subset=null,limit=50;
function save(){if(cur.key!=='custom'){write(cur.key,work);if(volatile)toast('Storage unavailable. This session only.')}else custom.work=work}
function load(c){
  cur=c;rows=E.parseLog(cur.log);alerts=T.findings(rows,c.policy);
  work=(c.key==='custom'?c.work:read(c.key))||{saved:[],note:'',answer:'',owner:''};
  if(c.key!=='custom')write('last',c.key);
  clearFilters();step=0;
}
function toast(s){$('#toast').textContent=s;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#toast').textContent='',3000)}
function popup(name,body){modal.innerHTML=`<div class="row"><h2>${esc(name)}</h2>${button('close',icon('close'),'plain','Close')}</div>${body}`;if(!modal.open)modal.showModal()}
function clearFilters(){status=query='';subset=null;limit=50}
function go(dest){clearInterval(timer);timer=null;modal.close();page=dest;render();window.scrollTo(0,0)}
function nav(k,count=''){return button('go:'+k,`${icon(k)}${links[k]}${count!==''?`<small>${count}</small>`:''}`,page===k?'nav active':'nav')}
function render(){
 const done=cases.filter(c=>read(c.key)?.result).length;
 shell.innerHTML=`<aside><div class="brand"><img src="./assets/signal.svg" alt="">Nightshift${button('menu',icon('close'),'mobile plain','Close sidebar')}</div>
 <nav>${nav('overview')}${nav('files')}<h4>Investigation</h4>${nav('events')}${nav('findings',alerts.length)}${nav('evidence',work.saved.length)}${nav('report')}
 <h4>Tools</h4>${nav('replay')}${button('terminal',icon('terminal')+'Terminal<kbd>/</kbd>','nav')}${button('import',icon('upload')+'Import log','nav')}</nav>
 <div class="foot"><div class="progress"><div class="row">Cases reviewed <b>${done}/${cases.length}</b></div><progress max="${cases.length}" value="${done}"></progress></div>
 ${button('help',icon('help')+'Quick guide','nav')}</div></aside>
 <div class="scrim" data-act="menu"></div><div class="stage"><header>${button('menu',icon('menu'),'mobile plain','Open sidebar')}<span class="crumb">Workspace ${icon('right',14)}</span>${links[page]}<div class="spacer"></div><span class="mode"><i></i>${custom===cur?'Local import':'Simulation'}</span>${button('cases',icon('files',16)+cur.code+icon('down',14),'switch','Switch case')}</header>
 <main><div class="row title"><div><div class="meta">${cur.code} &nbsp; / &nbsp; ${cur.level} ${work.result?' &nbsp; / &nbsp; Reviewed':''}</div><h1>${esc(cur.title)}</h1></div>
 ${page!=='report'?button('go:report',icon('report',16)+(work.result?'View report':'Write report'),'primary'):button('go:evidence','View evidence')}</div>
 <p class="brief">${esc(cur.brief)}</p>
 <div id="view"></div></main></div>`;
 const view=$('#view');
 if(page==='overview')view.innerHTML=metrics()+`<div class="split">${chart()}${findingPanel(true)}</div>`+table('Recent events',rows.slice(-5).reverse(),true);
 if(page==='files')view.innerHTML=caseList();
 if(page==='events')view.innerHTML=explorer();
 if(page==='findings')view.innerHTML=findingPanel(false);
 if(page==='evidence')view.innerHTML=table('Saved evidence',evidence())+`<p class="hint">Bookmark events in the explorer, then explain your decision in the case report.</p>`;
 if(page==='report')view.innerHTML=report();
 if(page==='replay')view.innerHTML=replay();
}
function caseList(){
 return `<div class="cases">${[...cases,...(custom?[custom]:[])].map(c=>{
 const w=c===custom?custom.work:read(c.key);
 return button('case:'+c.key,`<code>${c.code}</code><span>${esc(c.title)}</span><small>${c.level}</small><b>${w?.result?(w.result.score??'Done')+(w.result.score!=null?'/100':''):w?'In progress':c===cur?'Current':''}</b>${icon('right',15)}`,'case')}).join('')}</div>`
}
function metrics(){
 const accepted=rows.filter(e=>e.status==='accepted').length;
 return `<section class="metrics">${[['activity','Total events',rows.length,'events'],['check','Accepted',accepted,'accepted'],['denied','Denied',rows.length-accepted,'denied'],['findings','Findings',alerts.length,'findings']].map(([i,l,n,a])=>button('metric:'+a,`<span class="ico">${icon(i,19)}</span><span>${l}<strong>${n}</strong></span>`,i)).join('')}</section>`;
}
function chart(){
 const bins=E.minuteBins(rows),size=Math.ceil(bins.length/24), groups=[];
 for(let i=0;i<bins.length;i+=size){
   const chunk=bins.slice(i,i+size);
   groups.push({time:bins[i].time,...Object.fromEntries(['accepted','denied'].map(k=>[k,chunk.reduce((n,b)=>n+b[k],0)]))});
 }
 const max=Math.max(2,...groups.flatMap(x=>[x.accepted,x.denied]));
 const gap=960/groups.length;
 const series=['accepted','denied'].map(k=>{
   const points=groups.map((b,i)=>[(i+.5)*gap,148-137*b[k]/max]);
   const line=points.map(([x,y],i)=>i?`C${x-gap*.5} ${points[i-1][1]} ${x-gap*.5} ${y} ${x} ${y}`:`M${x} ${y}`).join(' ');
   return `<g class="${k}"><defs><linearGradient id="${k}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".26"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
   <path d="${line}V148H${gap/2}Z" fill="url(#${k})"/><path d="${line}" fill="none" stroke="currentColor" stroke-width="2.4" vector-effect="non-scaling-stroke"/></g>`;
 }).join('');
 return `<section class="card chart"><div class="row"><h2>Login activity</h2><div class="legend"><span class="accepted">Accepted</span><span class="denied">Denied</span></div></div>
 <div class="plot"><svg viewBox="0 0 960 150" preserveAspectRatio="none" aria-hidden="true">${[11,79,148].map(y=>`<path d="M0 ${y}H960" stroke="#32343f" stroke-dasharray="5 5"/>`).join('')}${series}</svg>
 <span class="max">${max}</span><span class="zero">0</span><div class="targets">${groups.map((b,i)=>button('time:'+b.time,`<span>${E.clock(b.time)} UTC<br>${b.accepted} accepted<br>${b.denied} denied</span>`,'point',`Filter ${E.clock(b.time)}, ${b.accepted} accepted and ${b.denied} denied`)).join('')}</div></div>
 <div class="ticks">${groups.map((b,i)=>i%Math.max(1,Math.ceil(groups.length/5))===0?`<span style="left:${(i+.5)*100/groups.length}%">${E.clock(b.time)}</span>`:"").join("")}</div>
 <div class="chartFoot">${size} min bins · UTC ${button('go:replay',icon('replay',13)+'Replay','link')}</div></section>`;
}
function findingPanel(small){
 return `<section class="card findingsPanel"><div class="row"><h2>Findings <em>${alerts.length}</em></h2>${small?button('go:findings','View all '+icon('right',14),'link'):''}</div>
 ${alerts.slice(0,small?2:alerts.length).map(f=>`<button class="finding" data-act="finding:${f.id}"><span class="flag">${icon('findings',17)}</span><span><b>${f.title}</b><small>${esc(f.detail)}</small><code>${f.id} · ${f.evidence.length} event${f.evidence.length===1?'':'s'}</code></span>${icon('right',15)}</button>`).join('')||'<p class="hint">No rules matched. Check the event log against the case brief before closing.</p>'}
 ${small?'':'<p class="hint">A finding is a lead. Use the case context to decide whether it needs escalation.</p>'}</section>`;
}
function evidence(){return rows.filter(e=>work.saved.includes(e.id))}
function mark(id){const on=work.saved.includes(id);return button('mark:'+id,icon('evidence',17),'mark plain'+(on?' saved':''),(on?'Remove ':'Bookmark ')+id)}
function table(title,items,small=false){
 return `<section class="card table"><div class="row"><h2>${title} ${small?'':`<em>${items.length}</em>`}</h2>${small?button('go:events','View all '+icon('right',14),'link'):''}</div>
 ${items.length?`<div class="scroll"><table><thead><tr>${['Event','Time (UTC)','Account','Source IP','Host','Result','Save'].map(s=>`<th>${s}</th>`).join('')}</tr></thead><tbody>${items.slice(0,limit).map(e=>`<tr data-act="event:${e.id}"><td>${button('event:'+e.id,e.id,'link')}</td><td>${E.clock(e.time,true)}</td><td>${esc(e.user)}</td><td>${esc(e.ip)}</td><td>${esc(e.host)}</td><td><span class="pill ${e.status}">${e.status}</span></td><td>${mark(e.id)}</td></tr>`).join('')}</tbody></table></div>${items.length>limit?button('more','Show more','more'):''}`:`<p class="hint">${page==='evidence'?'No saved evidence yet.':'No matching events.'}</p>`}</section>`
}
function inspect(e){
 popup('Event '+e.id,`<dl>${Object.entries({Timestamp:e.stamp,Account:e.user,'Source IP':e.ip,Host:e.host,Result:e.status}).map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
 <h4>Original record</h4><pre>${esc(e.raw)}</pre><div class="actions">${button('mark:'+e.id,icon('evidence',16)+(work.saved.includes(e.id)?'Remove evidence':'Save evidence'),'primary')}${button('related:'+e.id,'All events for account')}</div>`);
}
function explorer(){
 return `<div class="filters"><label class="search">${icon('search')}<input id="query" aria-label="Filter events" value="${esc(query)}" placeholder="Search user, host, IP or ID"></label>
 <select id="status" aria-label="Event result">${['','accepted','denied'].map(v=>`<option value="${v}" ${status===v?'selected':''}>${v||'All results'}</option>`).join('')}</select>
 ${button('clear','Clear')}${button('terminal',icon('terminal'),'','Open terminal')}</div>
 ${subset?`<div class="focus">${esc(subset.label)} ${button('clear',icon('close',14),'plain','Remove filter')}</div>`:''}
 <div id="records">${results()}</div><p class="hint">Select a row to inspect the raw record. Combine filters like <code>user:deploy host:relay-01</code>.</p>`;
}
function results(){return table('Event log',T.filter(subset?subset.events:rows,query).filter(e=>!status||e.status===status))}
function replay(){
 const count=rows.slice(0,step);
 return `<section class="card player"><div class="row"><h2>Log replay</h2><code>${step} / ${rows.length} events</code></div>
 <input aria-label="Replay position" type="range" min="0" max="${rows.length}" value="${step}" id="seek">
 <div class="actions">${button('play',timer?icon('pause')+'Pause':icon('replay')+'Play','primary')}${button('restart',icon('reset'),'','Rewind')}<select id="speed" aria-label="Events per second">${[1,2,5,10].map(n=>`<option ${n===rate?'selected':''} value="${n}">${n} / sec</option>`).join('')}</select><span class="spacer"></span>${T.findings(count,cur.policy).length} findings so far</div></section>`+table('Playback',count.reverse())
}
function play(){
 if(timer){clearInterval(timer);timer=null}
 else{
   if(step===rows.length) step=0;
   timer=setInterval(()=>{step++;if(step>=rows.length){clearInterval(timer);timer=null}$('#view').innerHTML=replay()},1000/rate);
 }
 $('#view').innerHTML=replay();
}
function report(){
 const result=work.result;
 return `<div class="reportGrid"><section class="card form"><div class="row"><h2>Investigation report</h2>${button('export','JSON','link')}${button('print','Print / PDF','link')}</div>
 ${result?`<div class="feedback"><h2>${cur===custom?'Report complete':`Score · ${result.score}/100`}</h2>${cur===custom?'<p>Imported logs are not graded.</p>':`<p>Decision ${result.verdict}/50 · Evidence ${result.evidence}/50</p><p>${cur.explanation}</p><p>Reference events: ${cur.expected.join(', ')}</p>`}${button('retry','Revise report')}</div>`:''}
 <div class="printonly">${esc(work.owner)} · ${esc(verdicts[work.answer]||"Draft")}<p>${esc(work.note)}</p></div><fieldset ${result?'disabled':''}>
 <label>Analyst (optional)<input id="owner" maxlength="50" placeholder="Your name or alias" value="${esc(work.owner)}"></label>
 <label>Decision<select id="answer"><option value="">Select a response</option>${Object.entries(verdicts).map(([v,s])=>`<option value="${v}" ${work.answer===v?'selected':''}>${s}</option>`).join('')}</select></label>
 <label>Reasoning and next steps<textarea id="note" rows="6" maxlength="3500" placeholder="What did you observe? What would you do next?">${esc(work.note)}</textarea></label></fieldset>
 ${result?``:`<p class="hint">${cur===custom?'Temporary session. Export before closing.':volatile?'Session only. Export before closing.':'Draft saved on this device. Only your decision and evidence are scored.'}</p><div class="actions">${button('submit','Submit report '+icon('arrow',16),'primary')}${button('reset','Reset case','plain')}</div>`}</section>
 <section class="card savedList"><div class="row"><h2>Evidence <em>${work.saved.length}</em></h2>${button('go:events','Add events','link')}</div>${evidence().map(e=>button('event:'+e.id,`<code>${e.id} · ${E.clock(e.time,true)} UTC</code><b>${esc(e.user)} · ${e.status}</b><small>${esc(e.host)} · ${esc(e.ip)}</small>`,'evidenceRow')).join('')||'<p class="hint">Bookmark supporting records from the event explorer.</p>'}</section></div>`;
}
function download(filename,data,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
function terminal(){
 popup('Terminal',`<form id="commandForm"><label class="search">${icon('terminal')}<input id="cmd" autocomplete="off" spellcheck="false" placeholder="Type a command" aria-label="Command"></label><button class="primary">Run</button></form>
 <p id="error" role="alert"></p><pre>user deploy   status denied
ip 192.0.2.14  host relay-01
event E01     finding F01
case handoff  case NS-01
all           help</pre><p class="hint">Combine exact filters, e.g. user deploy status accepted. Use ↑ and ↓ for history.</p>`);
 $('#cmd').focus();cursor=historyList.length;
}
const historyList=[];let cursor=0;
function command(value){
 const args=value.trim().split(/\s+/);const [verb,arg]=args;
 if(!value.trim())return;
 historyList.push(value);cursor=historyList.length;
 if(verb==='help')return terminal();
 if(verb==='all')return act('clear');
 if(verb==='case'){
   const c=cases.find(c=>c.key===arg||c.code===arg?.toUpperCase());if(c)return act('case:'+c.key)
 }
 if(verb==='event'||verb==='finding'){
   const found=(verb==='event'?rows:alerts).find(e=>e.id===arg?.toUpperCase());
   if(found)return act(verb+':'+found.id)
 }
 const parts=[];
 for(let i=0;i<args.length;i+=2){
  if(!['status','user','ip','host'].includes(args[i])||!args[i+1]){$('#error').textContent='Check the command or record ID in this case.';return}
  parts.push(args[i]+':'+args[i+1]);
 }
 clearFilters();query=parts.join(' ');go('events')
}
function upload(){
 popup('Import a sanitized log',`<p>Choose a CSV or JSON file with up to 1,000 login events spanning one day. Use fictional or anonymized records only. Imported data stays in memory until reload or replacement.</p>
 <pre>stamp,host,user,ip,status
2026-05-18T00:40:05Z,relay-01,mira,192.0.2.14,accepted</pre>
 <p>Use this exact CSV header or a JSON array of objects with the same fields. Status must be accepted or denied.</p>
 <input id="upload" type="file" accept=".csv,.json"><p role="alert" id="error"></p>${button('sample','Download sample CSV','link')}`)
}
function act(action){
 const [op,v]=action.split(':');
 switch(op){
 case 'menu':shell.classList.toggle('open');return;
 case 'close':modal.close();return;
 case 'cases':popup('Switch case',caseList());return;
 case 'case':load(v==='custom'?custom:cases.find(c=>c.key===v));go('overview');return;
 case 'go':if(v==='events')clearFilters();go(v);return;
 case 'metric':clearFilters();if(['accepted','denied'].includes(v))status=v;go(v==='findings'?v:'events');return;
 case 'clear':clearFilters();go('events');return;
 case 'time':{
   const duration=Math.ceil(E.minuteBins(rows).length/24)*60000;
   clearFilters();subset={label:`${E.clock(+v)} UTC · ${duration/60000} min`,events:rows.filter(e=>e.time>=+v&&e.time<+v+duration)};go('events');return}
 case 'finding':{
   const f=alerts.find(f=>f.id===v);clearFilters();subset={label:f.id+' · '+f.title,events:f.evidence};go('events');return}
 case 'event':if(timer)play();inspect(rows.find(e=>e.id===v));return;
 case 'related':clearFilters();query='user:'+rows.find(e=>e.id===v).user;go('events');return;
 case 'mark':{
   if(work.result){modal.close();toast('Choose Revise report to change submitted evidence.');return}
   const added=!work.saved.includes(v);
   if(added)work.saved.push(v);else work.saved=work.saved.filter(id=>id!==v);
   save();modal.close();render();toast(v+(added?' saved to evidence':' removed from evidence'));return}
 case 'more':limit+=50;render();return;
 case 'play':play();return;
 case 'restart':if(timer)play();step=0;render();return;
 case 'terminal':terminal();return;
 case 'help':popup('Your first investigation',`<ol><li>Open a case and read the brief. All bundled records are fictional.</li><li>Inspect a finding or filter the log. A pattern alone does not prove misuse.</li><li>Bookmark supporting events, including any that explain normal behavior.</li><li>Write a report and select a decision. You earn up to 50 points for the decision and 50 for precise evidence. Notes are for your own review.</li></ol><p>Press / to open the terminal. Use Replay to step through recorded events. Times are UTC.</p>`);return;
 case 'import':upload();return;
 case 'sample':download('sample.csv','stamp,host,user,ip,status\n'+cases[0].log.replaceAll(' ',','),'text/csv');return;
 case 'submit':
   if(!work.saved.length||!work.answer||!work.note.trim()){toast('Save evidence, select a decision and add your reasoning.');return}
   work.result=cur===custom?{}:T.grade(cur,work);save();go('report');return;
 case 'retry':delete work.result;save();render();return;
 case 'reset':popup('Reset this case?',`<p>Discard the notes and evidence for ${cur.code} on this device?</p>${button('discard','Discard draft','primary')}`);return;
 case 'discard':work={saved:[],note:'',answer:'',owner:''};save();go('overview');return;
 case 'export':download(cur.code+'-report.json',JSON.stringify({case:cur.title,code:cur.code,brief:cur.brief,...work,decision:verdicts[work.answer],evidence:evidence()},null,2),'application/json');return;
 case 'print':render();window.print();return;
 }
}
document.addEventListener('click',event=>{
 const target=event.target.closest('[data-act]');
 if(target)act(target.dataset.act);
});
document.addEventListener('input',({target:t})=>{
 if(t.id==='query'){query=t.value;limit=50;$('#records').innerHTML=results()}
 if(['answer','note','owner'].includes(t.id)){work[t.id]=t.value;save()}
});
document.addEventListener('change',async({target:t})=>{
 if(t.id==='status'){status=t.value;limit=50;$('#records').innerHTML=results()}
 if(t.id==='speed'){const playing=!!timer;rate=Number(t.value);if(playing){play();play()}}
 if(t.id==='seek'){if(timer)play();step=Number(t.value);render()}
 if(t.id==='upload'&&t.files.length){
   const f=t.files[0];
   try{
     if(f.size>500000||!/\.(csv|json)$/i.test(f.name))throw Error('Use CSV or JSON under 500 KB.');
     const log=T.parseFile(await f.text(),/\.json$/i.test(f.name));
     if(!t.isConnected||!modal.open)return;
     custom={key:'custom',code:'LOCAL',title:'Imported events',brief:'Review this local sample using the retry and account-spread rules. Export before reloading.',level:'Unscored',log};
     load(custom);go('overview')
   }catch(e){if(t.isConnected)$('#error').textContent=e instanceof SyntaxError?'Invalid JSON. Check the file format.':e.message;t.value=''}
 }
});
document.addEventListener('submit',e=>{if(e.target.id==='commandForm'){e.preventDefault();command($('#cmd').value)}});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')shell.classList.remove('open');
 if(e.target.id==='cmd'&&['ArrowUp','ArrowDown'].includes(e.key)){
   e.preventDefault();cursor=Math.min(historyList.length,Math.max(0,cursor+(e.key==='ArrowUp'?-1:1)));e.target.value=historyList[cursor]||'';return;
 }
 if(e.key==='/'&&!modal.open&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.target.matches('input,textarea,select')){e.preventDefault();terminal()}
});
load(cases.find(c=>c.key===read('last'))||cases[0]);render();
