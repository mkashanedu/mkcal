/**
 * Loop 19C (labs/Lab Scan) regression probes — one layer out from
 * reaudit-loop18-3's 405-case purge probe:
 *  A. 300 randomised CONCURRENT operations (purge + save-new-hold +
 *     enqueue + load + purge-queue in shuffled call order, random
 *     single-write fault) — no shown hold lost, no discarded hold
 *     resurrected, a save claiming shownSaved is really on device.
 *  B. 120 quota-capacity cases (total-store char cap, tight):
 *     purge under quota never loses a kept hold, ok => unreadable 0,
 *     retry with cap lifted completes clean.
 *  C. 60 duplicate-id-across-stores cases (same id, different
 *     payloads in main/backup/pool/queue): all shown, discard is
 *     payload-exact, restore into queue id-conflicts, purge keeps.
 *  D. Queue duplicate-id: second payload preserved, revealed after
 *     first is removed (preservation, not silent deletion).
 *  E. Census + the 15 UNVERIFIED entries stay labelled (loop19
 *     re-checked each against HL 24e then Nelson 22e — no general
 *     reference interval stated for any; see fix19-C-labs.md).
 *  F. SI-unit / bilirubin / acid-base spot probes with exact values.
 * Run: TMPDIR=~/workspace/.tmp-test node tests/audit-loop19c.test.mjs
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
const appDir = join(dirname(fileURLToPath(import.meta.url)), "..", "artifacts", "picu-drug-dose");
const outDir = mkdtempSync(join(tmpdir(), "peadscal-loop19c-"));
execFileSync(join(appDir, "node_modules", ".bin", "tsc"), [
  "constants/labRanges.ts","constants/labUnits.ts","lib/labQueue.ts","lib/labMutex.ts","lib/labInterpret.ts","lib/labCalc.ts",
  "--outDir", outDir, "--module","commonjs","--target","es2021","--moduleResolution","node","--skipLibCheck","--esModuleInterop",
], { cwd: appDir, stdio: "pipe" });
mkdirSync(join(outDir,"node_modules","react-native"),{recursive:true});
writeFileSync(join(outDir,"node_modules","react-native","index.js"),"module.exports={Platform:{OS:'web'},Linking:{openURL:async()=>{}}};");
mkdirSync(join(outDir,"node_modules","@react-native-async-storage","async-storage"),{recursive:true});
writeFileSync(join(outDir,"node_modules","@react-native-async-storage","async-storage","index.js"),`
module.exports={__esModule:true,default:{
 getItem:async(k)=>{const s=globalThis.__store||{}; if(globalThis.__fault&&globalThis.__fault("get",k)) throw new Error("get fault"); return k in s?s[k]:null;},
 setItem:async(k,v)=>{ if(globalThis.__fault&&globalThis.__fault("set",k,v)) throw new Error("QuotaExceededError"); 
   if(globalThis.__cap!=null){const s={...(globalThis.__store||{})}; s[k]=v; const tot=Object.values(s).reduce((n,x)=>n+x.length,0); if(tot>globalThis.__cap) throw new Error("QuotaExceededError cap");}
   (globalThis.__store=globalThis.__store||{})[k]=v;},
 removeItem:async(k)=>{ if(globalThis.__fault&&globalThis.__fault("remove",k)) throw new Error("remove fault"); const s=globalThis.__store||{}; delete s[k];},
}};`);
const require=createRequire(import.meta.url);
const Q=require(join(outDir,"lib/labQueue.js"));
const R=require(join(outDir,"constants/labRanges.js"));
const U=require(join(outDir,"constants/labUnits.js"));
const I=require(join(outDir,"lib/labInterpret.js"));
const HOLD="lab_scan_restore_hold_v1", BACKUP="lab_scan_restore_hold_backup_v1", QUAR="lab_scan_restore_hold_quarantine_v1", QUEUE="lab_scan_queue_v1";
const scan=(id,ts,ch,n=400)=>({id,ts,panelId:"cbc",band:"child",sex:"unspecified",images:[`data:image/jpeg;base64,${ch.repeat(n)}`]});
const tomb=q=>({id:q.id,ts:q.ts,hash:Q.holdPayloadHash(q)});
const malformed=(ts,id="bad")=>({id,ts,band:"child",panelId:"cbc",images:["not-a-data-url"]});
let seed=190019;
const rnd=()=>{seed=(seed*1103515245+12345)%2147483648; return seed/2147483648;};
const pick=a=>a[Math.floor(rnd()*a.length)];
let cases=0, violations=[];
const check=(cond,msg)=>{ if(!cond) violations.push(msg); };

// --- A: concurrent ops randomised: purge + save(new) + enqueue + loadHolds + purgeQueue in random call order, random single-write fault
for(let trial=0; trial<300; trial++){
  cases++;
  const now=Date.now();
  const x=scan("x"+trial,now-1000,"A"), y=scan("y"+trial,now-2000,"B"), z=scan("z"+trial,now-3000,"C");
  const fresh=scan("fresh"+trial,now-500,"D");
  globalThis.__store={}; globalThis.__cap=null;
  // random state shape
  const shape=trial%4;
  if(shape===0){ globalThis.__store[HOLD]=JSON.stringify([x,malformed(now-4000)]); globalThis.__store[BACKUP]=JSON.stringify({v:1,holds:[x,y],removed:[tomb(x)],droppedRaw:[z]}); }
  else if(shape===1){ globalThis.__store[HOLD]=JSON.stringify([x,z,malformed(now-4000)]); globalThis.__store[BACKUP]=JSON.stringify({v:1,holds:[y],removed:[tomb(z)],droppedRaw:[]}); }
  else if(shape===2){ globalThis.__store[HOLD]=JSON.stringify([x]); globalThis.__store[BACKUP]=JSON.stringify({v:1,holds:[],removed:[],droppedRaw:[y,malformed(now-4000,"bad2")]}); globalThis.__store[QUAR]="older-quarantine"; }
  else { globalThis.__store[HOLD]=JSON.stringify([x,y]); }
  globalThis.__store[QUEUE]=JSON.stringify([scan("q"+trial,now-1000,"E")]);
  const before=await Q.loadRestoreFailedHolds();
  const shownBefore=new Set(before.items.map(h=>h.id+"|"+Q.holdPayloadHash(h)));
  // random fault: fail nth write
  const failAt = rnd()<0.5 ? -1 : Math.floor(rnd()*6);
  let writes=0;
  globalThis.__fault=(op,k)=>{ if(op==="get") return false; return writes++===failAt; };
  const ops=[
    ()=>Q.purgeDroppedHoldsChecked(),
    ()=>Q.saveRestoreFailedHoldsChecked([fresh],[]),
    ()=>Q.enqueueScanChecked({panelId:"cbc",band:"child",sex:"unspecified",images:[`data:image/jpeg;base64,${"F".repeat(400)}`]}),
    ()=>Q.loadRestoreFailedHolds(),
    ()=>Q.purgeDroppedQueue(),
  ];
  // shuffle call order
  const order=[...ops].sort(()=>rnd()-0.5);
  const results=await Promise.all(order.map(f=>f().catch(e=>({threw:e.message}))));
  globalThis.__fault=null;
  const after=await Q.loadRestoreFailedHolds();
  const shownAfter=new Set(after.items.map(h=>h.id+"|"+Q.holdPayloadHash(h)));
  // every shown-before hold must still be shown or preservedValid (not lost)
  for(const s of shownBefore) check(shownAfter.has(s)||after.preservedValid>0, `A${trial} lost shown ${s} shape${shape} failAt${failAt} after=${[...shownAfter]} pv=${after.preservedValid}`);
  // fresh: if save reported shownSaved, fresh must be shown/preserved after; find save result
  const saveRes=results.find(r=>r&&typeof r==="object"&&"shownSaved" in r);
  if(saveRes&&saveRes.shownSaved) check([...shownAfter].some(s=>s.startsWith("fresh"+trial))||after.preservedValid>0,`A${trial} fresh claimed saved but absent`);
  // discarded z in shape1 must never show
  if(shape===1) check(![...shownAfter].some(s=>s.startsWith("z"+trial)),`A${trial} discarded z resurrected`);
  // queue: original q or enqueued must not both vanish if enqueue ok
  const enq=results.find(r=>r&&typeof r==="object"&&"queue" in r&&"ok" in r);
  const qload=await Q.loadQueueResult();
  if(enq&&enq.ok) check(qload.items.length>=1,`A${trial} enqueue ok but queue empty`);
  check(!qload.loadFailed,`A${trial} queue loadFailed after ops`);
}

// --- B: quota capacity model: purge/save/enqueue under tight cap
for(let trial=0; trial<120; trial++){
  cases++;
  const now=Date.now();
  const x=scan("x",now-1000,"A",2000), y=scan("y",now-2000,"B",2000);
  globalThis.__store={}; globalThis.__fault=null;
  globalThis.__store[HOLD]=JSON.stringify([x,malformed(now-3000)]);
  globalThis.__store[BACKUP]=JSON.stringify({v:1,holds:[x,y],removed:[tomb(x)],droppedRaw:[]});
  const total=Object.values(globalThis.__store).reduce((n,s)=>n+s.length,0);
  globalThis.__cap=total + Math.floor(rnd()*6000)-1000; // tight
  const before=await Q.loadRestoreFailedHolds();
  const purge=await Q.purgeDroppedHoldsChecked();
  globalThis.__cap=null;
  const after=await Q.loadRestoreFailedHolds();
  check(after.items.some(h=>h.id==="x"),`B${trial} x lost purge=${JSON.stringify(purge)} capDelta=${globalThis.__cap}`);
  if(purge.ok){ check(after.preservedUnreadable===0,`B${trial} ok but unreadable ${after.preservedUnreadable}`); check(after.items.some(h=>h.id==="y"),`B${trial} ok but y lost`); }
  // retry with cap lifted completes
  const retry=await Q.purgeDroppedHoldsChecked();
  const after2=await Q.loadRestoreFailedHolds();
  check(retry.ok&&after2.preservedUnreadable===0&&after2.items.map(h=>h.id).join()==="x,y",`B${trial} retry not clean ${JSON.stringify(retry)} ${after2.items.map(h=>h.id)} un=${after2.preservedUnreadable}`);
}

// --- C: duplicate ids across stores, different payloads
for(let trial=0; trial<60; trial++){
  cases++;
  const now=Date.now();
  const a=scan("dup",now-1000,"A"), b=scan("dup",now-2000,"B"), c=scan("dup",now-3000,"C"), d=scan("dup",now-4000,"D");
  globalThis.__store={}; globalThis.__fault=null; globalThis.__cap=null;
  globalThis.__store[HOLD]=JSON.stringify([a]);
  globalThis.__store[BACKUP]=JSON.stringify({v:1,holds:[b],removed:[],droppedRaw:[c]});
  globalThis.__store[QUEUE]=JSON.stringify([d]);
  const load=await Q.loadRestoreFailedHolds();
  check(load.items.length===3,`C${trial} dup-id holds shown=${load.items.length} expect3`);
  // discard b only
  const save=await Q.saveRestoreFailedHoldsChecked(load.items.filter(h=>!Q.queuedScansSamePayload(h,b)),[b]);
  const after=await Q.loadRestoreFailedHolds();
  check(after.items.length===2&&!after.items.some(h=>Q.queuedScansSamePayload(h,b)),`C${trial} discard b wrong: ${after.items.length}`);
  check(after.items.some(h=>Q.queuedScansSamePayload(h,a))&&after.items.some(h=>Q.queuedScansSamePayload(h,c)),`C${trial} a/c lost on b discard`);
  // restore a (dup id, different payload vs queue d) must id-conflict, not overwrite
  const rest=await Q.restoreQueuedScanChecked(a);
  check(!rest.ok&&rest.reason==="id-conflict",`C${trial} restore dup-id not conflict: ${JSON.stringify(rest).slice(0,120)}`);
  const q=await Q.loadQueueResult();
  check(q.items.length===1&&Q.queuedScansSamePayload(q.items[0],d),`C${trial} queue d overwritten`);
  // purge keeps both dup holds
  const purge=await Q.purgeDroppedHoldsChecked();
  const after2=await Q.loadRestoreFailedHolds();
  check(purge.ok&&after2.items.length===2,`C${trial} purge dup holds ${after2.items.length}`);
}

// --- D: queue duplicate id reveal + remove
{
  cases++;
  const now=Date.now(); const a=scan("dup",now-1000,"A"), b=scan("dup",now-2000,"B");
  globalThis.__store={[QUEUE]:JSON.stringify([a,b])}; globalThis.__fault=null; globalThis.__cap=null;
  const l1=await Q.loadQueueResult();
  assert.equal(l1.items.length,1); assert.equal(l1.droppedRaw.length,1);
  const rem=await Q.removeQueuedScan("dup");
  const l2=await Q.loadQueueResult();
  assert.equal(l2.items.length,1); assert.ok(Q.queuedScansSamePayload(l2.items[0],b),"preserved dup-id payload revealed, not deleted");
}

// --- E: census
let panels=R.LAB_PANELS.length, entries=0,num=0,qual=0,note=0,unv=[],maxPanel=0;
for(const p of R.LAB_PANELS){ maxPanel=Math.max(maxPanel,p.analytes.length); for(const a of p.analytes){entries++; if(a.kind==="numeric")num++; else if(a.kind==="qualitative")qual++; else if(a.kind==="note")note++; else console.log("kind?",a.kind,a.id); if(a.unverified)unv.push(a.id);} }
assert.deepEqual([panels,entries,num,qual,note,maxPanel],[22,184,127,41,16,15]);
assert.deepEqual(unv,["spo2","il6","bhb","fluid-ada","csf-rbc","tsat","pth","vldl","globulin","ag-ratio","afp","cea","ca125","ca199","psa"]);
// composites count via isSubAgeComposite over all entries/bands
let comp=0; const bands=["neonate","infant","child","adolescent","adult"];
for(const p of R.LAB_PANELS) for(const a of p.analytes) for(const b of bands) if(R.isSubAgeComposite(a,b,p.id)) comp++;
assert.equal(comp,200,"sub-age composite band-entries");

// --- F: SI / bilirubin / acid-base spot probes
const probes=[];
const bili=R.LAB_PANELS.flatMap(p=>p.analytes.map(a=>({p,a}))).find(x=>x.a.id==="bili-t");
probes.push(["bili neonate 15 flag",I.flagValue(bili.a,"neonate",15)]);
probes.push(["bili neonate 20 flag",I.flagValue(bili.a,"neonate",20)]);
probes.push(["bili neonate 25 flag",I.flagValue(bili.a,"neonate",25)]);
probes.push(["bili child 0.41 flag",I.flagValue(bili.a,"child",0.41)]);
// SI bilirubin umol/L -> mg/dL via convertScannedValue: inspect signature results
try{ probes.push(["bili 171 umol/L convert",JSON.stringify(U.convertScannedValue("bili-t","mg/dL",171,"µmol/L"))]); }catch(e){probes.push(["bili convert err",e.message]);}
try{ probes.push(["bili 171 umol/L ascii",JSON.stringify(U.convertScannedValue("bili-t","mg/dL",171,"umol/L"))]); }catch(e){probes.push(["err",e.message]);}
try{ probes.push(["creat 88.4 umol/L",JSON.stringify(U.convertScannedValue("creat","mg/dL",88.4,"µmol/L"))]); }catch(e){probes.push(["err",e.message]);}
try{ probes.push(["glucose 5.5 mmol/L",JSON.stringify(U.convertScannedValue("glucose","mg/dL",5.5,"mmol/L"))]); }catch(e){probes.push(["err",e.message]);}
try{ probes.push(["hb 120 g/L",JSON.stringify(U.convertScannedValue("hb","g/dL",120,"g/L"))]); }catch(e){probes.push(["err",e.message]);}
try{ probes.push(["unknown unit bili",JSON.stringify(U.convertScannedValue("bili-t","mg/dL",10,"furlongs"))]); }catch(e){probes.push(["err",e.message]);}
probes.push(["predictedPh 40/24",I.predictedPh(40,24).toFixed(3)]);
probes.push(["gas normal",JSON.stringify(I.interpretGas({ph:7.40,pco2:40,hco3:24,be:0},"arterial","child"))]);
probes.push(["gas met acid",JSON.stringify(I.interpretGas({ph:7.20,pco2:30,hco3:12,be:-12},"arterial","child"))]);
probes.push(["gas resp acid",JSON.stringify(I.interpretGas({ph:7.25,pco2:60,hco3:26,be:0},"arterial","child"))]);
probes.push(["gas inconsistent ph",JSON.stringify(I.interpretGas({ph:7.40,pco2:40,hco3:12,be:-12},"arterial","child"))]);
probes.push(["bili no unit 171",JSON.stringify(U.convertScannedValue("bili-t","mg/dL",171,null))]);
probes.push(["hba1c 48 mmol/mol",JSON.stringify(U.convertScannedValue("hba1c","%",48,"mmol/mol"))]);
probes.push(["na 140 mEq/L",JSON.stringify(U.convertScannedValue("na","mmol/L",140,"mEq/L"))]);
probes.push(["ca 2.4 mmol/L",JSON.stringify(U.convertScannedValue("ca","mg/dL",2.4,"mmol/L"))]);

const P=Object.fromEntries(probes);
assert.equal(P["bili neonate 15 flag"],"normal");
assert.equal(P["bili neonate 20 flag"],"category-high");
assert.equal(P["bili neonate 25 flag"],"critical-high");
assert.equal(P["bili child 0.41 flag"],"high");
assert.equal(JSON.parse(P["bili 171 umol/L convert"]).primaryValue,10);
assert.equal(JSON.parse(P["creat 88.4 umol/L"]).primaryValue,1);
assert.ok(Math.abs(JSON.parse(P["glucose 5.5 mmol/L"]).primaryValue-99.099)<0.01);
assert.equal(JSON.parse(P["hb 120 g/L"]).primaryValue,12);
assert.equal(JSON.parse(P["unknown unit bili"]).primaryValue,null);
assert.equal(JSON.parse(P["bili no unit 171"]).primaryValue,null,"SI-risk analyte without printed unit not prefilled");
assert.ok(Math.abs(JSON.parse(P["hba1c 48 mmol/mol"]).primaryValue-6.54)<0.01);
assert.equal(P["predictedPh 40/24"],"7.401");
assert.ok(/within the arterial normal range/.test(P["gas normal"]));
assert.ok(/Metabolic acidosis/.test(P["gas met acid"])&&/additional respiratory acidosis/.test(P["gas met acid"]));
assert.ok(/Respiratory acidosis/.test(P["gas resp acid"])&&/fits acute/.test(P["gas resp acid"]));
assert.ok(/INCONSISTENT GAS/.test(P["gas inconsistent ph"]));


assert.equal(cases,481);
assert.deepEqual(violations,[],violations.slice(0,10).join("\n"));
console.log("PASS 19C-A concurrent purge/save/enqueue/load randomised (300)");
console.log("PASS 19C-B quota-capacity purge (120)");
console.log("PASS 19C-C duplicate ids across stores (60)");
console.log("PASS 19C-D queue duplicate-id preservation/reveal");
console.log("PASS 19C-E census 22/184 (127/41/16), 15 unverified labelled, 200 composite band-entries");
console.log("PASS 19C-F SI/bilirubin/acid-base spot probes");
console.log("\n6/6 pass (481 probe cases, 0 violations)");
