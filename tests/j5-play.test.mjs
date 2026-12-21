import assert from "node:assert"; import fs from "node:fs"; import {createRequire} from "node:module";
const R=new URL("../",import.meta.url).pathname, A=R+"artifacts/picu-drug-dose/", r=p=>fs.readFileSync(p,"utf8");
let n=0; const t=(c,m)=>{assert.ok(c,m);n++};
const del=r(A+"lib/accountDeletion.ts");
t(del.includes('"favorites"')&&del.includes('"appBackup", "data"')&&del.includes("deleteUser(user)"),"3 cloud locations + auth user");
t(del.indexOf("cloudDataGone(uid)")<del.indexOf("deleteUser(user)"),"verify before auth delete");
t(del.includes("reauthenticateWithCredential")&&del.includes("reauthenticateWithPopup"),"reauth both providers");
t(r(A+"components/SyncBridge.tsx").includes("isAccountDeleting(uid)")&&r(A+"context/FavoritesContext.tsx").includes("isAccountDeleting(uid)"),"sync guards");
t(r(A+"app/login.tsx").includes("<DeleteAccountCard />")&&!r(A+"app/login.tsx").includes('provider="apple"'),"card mounted, apple button gone");
t(fs.existsSync(A+"public/delete-account.html")&&r(R+"netlify.toml").includes('from = "/delete-account"'),"web route");
for(const f of ["app/privacy-policy.tsx","public/privacy-policy.html","app/terms.tsx","public/terms.html"]){
 const s=r(A+f); t(!s.includes("no in-app account-deletion button")&&s.includes("delete-account")&&!s.includes("human reviewers")&&!s.includes("Gemini")&&s.includes("no report-photo scanning, no vial-photo reading and no voice entry")&&s.includes("no lab photo, PDF or audio is sent to our server or to any AI service"),f+" truth (AI photo OFF 2026-12-21)");}
t(!r(A+"app/privacy-policy.tsx").includes("MK Studio PK"),"legal name");
const vial=r(A+"components/features/VialCheckTool.tsx");
t(vial.includes("stagePhoto")&&vial.includes("Send this photo to be read")&&!vial.includes("never saved anywhere"),"vial consent");
t(r(A+"lib/labI18n.ts").includes("human reviewers")&&!r(A+"lib/labI18n.ts").includes("tap Explain"),"lab warning");
t(r(A+"components/ai/ByokSettings.tsx").includes("Free-tier warning"),"byok warning");
const req=createRequire(import.meta.url);
for(const f of ["ai.js","lab-scan.js"]){
 const h=req(R+"netlify/functions/"+f).handler;
 delete process.env.AI_PHOTO_FEATURES_ENABLED;
 const d=await h({httpMethod:"POST",headers:{},body:"{}"});
 t(d.statusCode===410&&JSON.parse(d.body).code==="FEATURE_DISABLED",f+" disabled default 410");
 process.env.AI_PHOTO_FEATURES_ENABLED="true";
 const x=await h({httpMethod:"POST",headers:{origin:"https://evil.example",host:"peadscal.netlify.app"},body:"{}"});
 t(x.statusCode===403,f+" cross-site 403");
 const y=await h({httpMethod:"POST",headers:{"sec-fetch-site":"cross-site"},body:"{}"});
 t(y.statusCode===403,f+" sec-fetch 403");
 t(r(R+"netlify/functions/"+f).includes("SHARED_AI_HOURLY_CAP"),f+" global cap");
}
delete process.env.AI_PHOTO_FEATURES_ENABLED;
console.log(`j5-play ${n}/${n}`);
