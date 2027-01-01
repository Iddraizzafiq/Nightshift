"use strict";
// Context is separate from observations. An alert does not establish intent.
const NightshiftScenarios = (() => {
  const base = typeof module === "undefined" ? NightshiftCases : require("./cases.js");
  const pack = [
    {...base[0],level:"Easy", brief:"Review the deploy sign-in on relay-01 and check whether the activity on atlas-02 is related.",
      answer:"escalate", ids:"04 05 06 08 13 14 15",
      explanation:"The same source signed in as deploy after three denials. A different source hit three accounts on atlas-02. Verify the successful session and investigate these as separate leads."},
    {...base[1],level:"Easy", brief:"The morning shift is changing over. Check Robin’s and Pat’s retries against the handoff log. Both use assigned workstations.",
      answer:"close",ids:"02 03 05 06 07 08",
      explanation:"Robin has one retry. Pat’s denials are on separate machines and each is followed by a normal sign-in. Document the pattern without treating the retries as a single burst."}
  ];
  function add(key,title,level,brief,rows,policy,answer,ids,explanation) {
    const num=pack.length+1;
    const log=rows.split(' ').map((record,i)=>{
      const [user,host,source,denied]=record.split('/');
      const stamp=new Date(Date.UTC(2026,4,17+num, num+1,i, num*3)).toISOString().replace('.000Z','Z');
      return [stamp,host+'-01',user,'192.0.2.'+source,denied?'denied':'accepted'].join(' ');
    }).join('\n');
    pack.push({key,code:'NS-'+String(num).padStart(2,'0'),title,level,brief,log,policy,answer,ids,explanation});
  }
  add('archive','The quiet account','Easy','The archive account was retired last month. Check whether any sessions were accepted under that name.',
    'mia/vault/2 eli/edge/5 archive/vault/9/x sync/node/4 archive/vault/9 eli/edge/5 mia/edge/2',
    {retired:['archive']},'escalate','03 05','A denial was followed by a successful sign-in on a retired account. Confirm ownership and request a session review.');
  add('roaming','Change of address','Medium','Jo normally connects from 192.0.2.12. A support ticket mentions travel, but the new device has not been verified.',
    'jo/hub/12 ivy/core/8 jo/hub/77 lea/edge/5 log/core/42 ivy/core/8 jo/core/77',
    {assigned:{jo:12}},'verify','01 03 07','The source changed across two hosts. A travel note alone cannot verify the device. Confirm the change with Jo before closing.');
  add('kiosk','Shared terminal','Medium','A supervisor confirms three trainees used the training kiosk at 192.0.2.8 together. Check their retries and final outcomes.',
    'sam/lab/8/x noa/lab/8/x lin/lab/8/x lin/lab/8 sam/lab/8 noa/lab/8 eve/edge/20',
    {},'close','01 02 03 04 05 06','Three distinct accounts generated a finding, but all three completed the supervised exercise from the assigned kiosk. Record the verified context.');
  add('bridge','The extra stop','Medium','Sync is approved for edge-01 and vault-01 only. Review where its jobs actually ran.',
    'sync/edge/6 mia/core/3 sync/vault/6 sync/pay/6/x eli/lab/10 sync/pay/6 noa/lab/8',
    {hosts:{sync:['edge-01','vault-01']}},'escalate','04 06','The pay-01 denial and later success are both outside the documented job scope. Escalate the successful session for review.');
  add('cutover','Scheduled cutover','Medium','Change CH-17 authorizes the build account to move from .22 to .23 at 08:03 UTC. The inventory still lists .22.',
    'build/ci/22 ivy/desk/8 build/ci/22 build/ci/23 log/node/9 build/ci/23 mia/desk/7',
    {assigned:{build:22}},'close','01 03 04 06','The change matches the approved time and address. Record the ticket and request an inventory update.');
  add('contract','Expired contract','Hard','A contractor account was retired. Distinguish denied contractor activity from the active service account on the same machine.',
    'svc/hub/7 ana/lab/1 guest/hub/7/x svc/hub/7 guest/hub/7/x ivy/lab/9 guest/hub/7/x svc/hub/7 sam/core/8',
    {retired:['guest']},'verify','03 05 07 08','The guest attempts were denied. The accepted event belongs to svc. Check for an outdated job or unexpected use without declaring a guest session.');
  add('replica','Replica drift','Hard','The replica account is restricted to store-01 from .51. The backup account may access both hosts. Identify every accepted policy exception.',
    'replica/store/51 backup/store/11 replica/store/19 backup/edge/11 replica/edge/51/x replica/edge/51 mia/store/11 backup/store/11 replica/store/51',
    {assigned:{replica:51},hosts:{replica:['store-01']}},'escalate','03 06','One accepted session used a different address and another used an unapproved host. Both require review even though each matched one policy field.');
  add('overlap','Shift overlap','Hard','A team drill explains the three lab denials from .18. Audit was decommissioned last week. Separate the exercise from any unexpected access.',
    'kim/lab/18/x leo/lab/18/x noa/lab/18/x audit/ops/70/x kim/lab/18 audit/ops/70/x leo/lab/18 audit/ops/70/x audit/ops/70 noa/lab/18 log/ops/17',
    {retired:['audit']},'escalate','04 06 08 09','The drill explains the lab denials. The retired audit account succeeded after three retries on ops-01. Preserve those four records and escalate.');
  return pack.map(c=>({...c,expected:c.ids.split(' ').map(id=>'E'+id)}));
})();
if(typeof module!=='undefined') module.exports=NightshiftScenarios;
