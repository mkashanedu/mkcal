/** I2 policy-safe fixes 2026-12-20 — no self-update, disclaimer, Terms,
 * honest claims, brand-led headers out (JCI/scales deliberately untouched).
 * Run: node tests/i2-policy-fixes.test.mjs */
import assert from "node:assert"; import fs from "node:fs"; import path from "node:path";
import { fileURLToPath } from "node:url";
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const app=path.join(repo,"artifacts/picu-drug-dose");
const read=r=>fs.readFileSync(path.join(app,r),"utf8");
let n=0,p=0; const test=(name,fn)=>{n++;try{fn();p++;console.log("PASS",name)}catch(e){console.log("FAIL",name,e.message)}};
const walk=d=>fs.readdirSync(path.join(app,d),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const src=["app","components","lib","constants","public"].flatMap(walk).filter(f=>/\.(tsx?|js|json|html)$/.test(f));
const all=src.map(f=>[f,read(f)]);
test("no UpdateChecker/apkUrl/downloads bypass anywhere in shipped source",()=>{
  for(const [f,s] of all) assert.ok(!/UpdateChecker|apkUrl|apkVersionCode|startsWith\("\/downloads\/"\)/.test(s),f);
  assert.ok(!fs.existsSync(path.join(app,"public/downloads/peadscal.apk")));
  const v=JSON.parse(read("public/app-version.json")); assert.equal(v.versionName,"1.5.2"); assert.ok(!("apkUrl" in v));
});
test("disclaimer v3: Play device sentence + attestation gate",()=>{
  const s=read("components/DisclaimerModal.tsx");
  assert.ok(s.includes("picu_disclaimer_v3"));
  assert.ok(s.includes("It is not a medical device and does not diagnose, treat, cure, or prevent any medical condition."));
  assert.ok(s.includes("I am a healthcare professional aged 18 or over"));
  assert.ok(s.includes("disabled={!attested}")&&s.includes("if (!attested) return;"));
  assert.ok(!s.includes("Harriet Lane Handbook"));
});
test("terms in-app + public, same section bodies, honest limits",()=>{
  const t=read("app/terms.tsx"),h=read("public/terms.html");
  const bodies=[...t.matchAll(/body: ("(?:[^"\\]|\\.)*")/g)].map(m=>JSON.parse(m[1]));
  assert.equal(bodies.length,12 /* K3: K1 open-source licences in terms.html */);
  for(const b of bodies) assert.ok(h.includes(b.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#x27;")),b.slice(0,60));
  for(const k of ["peadscal.netlify.app/delete-account","not a medical device","opens and calculates without internet after install","no report-photo scanning, no vial-photo reading and no voice entry","no lab photo, PDF or audio is sent to our server or to any AI service","does not update itself","not affiliated with"]) assert.ok(t.includes(k),k);
  assert.ok(!t.includes("Gemini")&&!h.includes("Gemini"),"terms: no Gemini claim while AI photo OFF");
  assert.ok(read("components/AppDrawer.tsx").includes('"/terms"'));
});
test("false claims gone from UI source",()=>{
  for(const [f,s] of all){
    assert.ok(!s.includes("500+ drugs"),f);
    assert.ok(!s.includes("stored securely on this device"),f);
    assert.ok(!s.includes("Works fully offline")&&!s.includes("available fully offline"),f);
    assert.ok(!/own verified data|verified entries, shown exactly|verified Oct/.test(s),f);
    assert.ok(!s.includes("ventilator management"),f);
  }
  assert.ok(read("public/manifest.json").includes("540 drug entries (426 with weight-based calculation"));
});
test("brand-led headers out, citations kept, JCI untouched",()=>{
  for(const [f,s] of all){
    assert.ok(!s.includes("Based on Harriet Lane & Nelson"),f);
    assert.ok(!s.includes("Pathways — AHA PALS"),f);
    assert.ok(!s.includes("Growth Charts — WHO Standards"),f);
    assert.ok(!s.includes("Hamilton C3 — Mode Dictionary"),f);
  }
  assert.ok(read("app/(tabs)/emergency.tsx").includes("not an AHA product"));
  assert.ok(read("components/VentilatorTool.tsx").includes("registered trademark of Hamilton Medical"));
  assert.ok(read("app/(tabs)/tools.tsx").includes("Patient Safety — JCI IPSG")); // user decision, not touched
});
test("login tells the truth about Firebase sync",()=>{
  const s=read("app/login.tsx");
  for(const k of ["Google Firebase","last weight and age","30 most recent calculations","no encryption layer","Terms of Use"]) assert.ok(s.includes(k),k);
});
console.log(`\ni2-policy-fixes: ${p}/${n} passed`); if(p!==n) process.exit(1);
