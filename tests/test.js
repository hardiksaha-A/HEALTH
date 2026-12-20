// Run: npm test   (or: node tests/test.js [path/to/index.html])
const {JSDOM,VirtualConsole}=require("jsdom");const fs=require("fs");
const html=fs.readFileSync(process.argv[2]||__dirname+"/../src/index.html","utf8");
let P=0,F=0;const ok=(c,m)=>{c?P++:F++;console.log((c?"PASS ":"FAIL ")+m)};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function mk(){
  const errs=[],T=[];const vc=new VirtualConsole();vc.on("jsdomError",e=>errs.push(e.message));
  const dom=new JSDOM(html,{url:"https://example.test/",runScripts:"outside-only",virtualConsole:vc,pretendToBeVisual:true});
  const w=dom.window;w.scrollTo=()=>{};w.setTimeout=(f,ms)=>{T.push([f,ms]);return T.length};w.clearTimeout=()=>{};
  w.eval(html.match(/<script>([\s\S]*)<\/script>/)[1]);
  const $=id=>w.document.getElementById(id);
  const tick=(box,v)=>{const i=[...$(box).querySelectorAll("input")].find(x=>x.value===v);i.checked=true;i.dispatchEvent(new w.Event("change"))};
  const untick=(box,v)=>{const i=[...$(box).querySelectorAll("input")].find(x=>x.value===v);i.checked=false;i.dispatchEvent(new w.Event("change"))};
  const pick=(k,q,o)=>{const i=w.document.querySelector(`input[name="fu_${k}.${q}"][value="${o}"]`);i.checked=true;i.dispatchEvent(new w.Event("change"))};
  const vis=()=>["sc","s0","s1","sf","s2","s3","res","done"].find(i=>!$(i).hidden);
  const run=(nm,age,syms,dur,sev,his=[],o={})=>{$("cons").checked=true;$("nc").click();$("name").value=nm;$("age").value=age;$("n0").click();syms.forEach(s=>tick("sym",s));$("dur").value=dur;$("sev").value=sev;$("n1").click();(o.fu||[]).forEach(a=>pick(...a));if(vis()==="sf")$("nf").click();his.forEach(h=>tick("his",h));$("surg").value=o.surg||"";$("n2").click();(o.fam||[]).forEach(f=>tick("fam",f));["tob","alc","slp","diet"].forEach(h=>{if(o[h])$(h).value=o[h]});$("n3").click()};
  const recs=()=>Object.values(JSON.parse(w.localStorage.getItem("pc_records")||"{}"));
  const ls=k=>JSON.parse(w.localStorage.getItem(k)||"{}");
  const again=()=>{$("again").click();$("again").click()};
  const txt=()=>$("out").textContent,lvl=()=>["red","amb","grn"].find(c=>$("out").querySelector(".banner."+c));
  return {w,$,tick,untick,pick,vis,run,recs,ls,again,errs,T,txt,lvl};
}
(async()=>{
  const a=mk();
  ok(a.vis()==="sc"&&!/claude\.use/.test(html),"starts on consent; no Claude runtime dependency");
  a.$("nc").click();ok(a.vis()==="sc","consent required");
  a.$("lHi").click();a.$("cons").checked=true;a.$("nc").click();a.$("name").value="रामलाल";a.$("age").value="40";a.$("n0").click();
  a.tick("sym","chest");a.tick("sym","fever");a.$("sev").value=3;a.$("n1").click();
  ok(a.vis()==="sf"&&a.$("fuBox").textContent.includes("दर्द कब होता है?"),"follow-ups in Hindi");
  a.pick("chest","spread","arm");a.$("nf").click();a.$("surg").value="appendix 2019";a.$("n2").click();a.tick("fam","heart");a.$("tob").value="current";
  a.tick("his","diabetes");a.$("n3").click();
  ok(a.vis()==="res"&&a.lvl()==="red"&&a.txt().includes("रामलाल"),"result page shows summary with name");
  ok(a.$("del")&&a.$("res").contains(a.$("del"))===false,"no delete button before sending");
  ok(a.w.document.querySelectorAll(".chip.on").length>=4&&a.w.document.querySelector('#sym label.chip.on'),"selected chips get the .on highlight class (works without CSS :has)");
  // ---- send -> thank-you screen, form cleared
  await a.$("send").onclick();
  ok(a.vis()==="done"&&a.$("sub").textContent==="भेज दिया गया","after send: thank-you screen");
  const dt=a.$("done").textContent;
  ok(!dt.includes("रामलाल")&&!dt.includes("appendix")&&a.$("done").querySelector(".banner.red"),"thank-you page has NO personal data but keeps urgent guidance");
  ok(/संदर्भ कोड: [A-Z0-9]{5}/.test(dt),"reference code shown");
  ok(a.$("name").value===""&&a.$("age").value===""&&a.$("surg").value===""&&![...a.w.document.querySelectorAll("#sym input,#his input,#fam input")].some(i=>i.checked)&&a.$("cons").checked===false&&a.$("cs").textContent.startsWith("0"),"form fields cleared after send");
  ok(a.w.document.querySelectorAll(".chip.on").length===0,"highlights are cleared with the form");
  a.$("lEn").click();ok(a.$("done").textContent.includes("Seek medical care now")&&a.$("done").textContent.includes("Your reference code:"),"language switch re-renders thank-you page");
  let r=a.recs();
  ok(r.length===1&&r[0].name==="रामलाल"&&r[0].symptoms.includes("Chest pain")&&r[0].followups.length>0&&r[0].surgeries==="appendix 2019","record saved before clearing (English fields)");
  const timer=a.T.find(x=>x[1]===180000);ok(!!timer,"3-minute privacy timer set on thank-you page");
  // ---- doctor summary
  a.$("td").click();await wait(20);
  const det=a.$("list").querySelector("details");const tas=[...det.querySelectorAll("textarea")];
  ok(tas.length===8&&det.textContent.includes("Auto-generated draft"),"summary draft has 8 sections");
  const v=i=>tas[i].value;
  ok(v(0)==="Chest pain, Fever for 1–3 days (severe)","chief complaint: "+v(0));
  ok(v(1).includes("Chest pain – Does it spread anywhere? Arm")&&v(1).includes("Auto-triage: Urgent"),"HPI has follow-ups + triage");
  ok(v(2).includes("Medical: Diabetes")&&v(2).includes("Surgical / hospital: appendix 2019"),"past history");
  ok(v(3).includes("Medicines: None reported")&&v(3).includes("Allergies: None reported"),"drugs/allergies default text");
  ok(v(4)==="Heart disease or heart attack"&&v(5).includes("Tobacco"),"family + personal history");
  ok(v(6).includes("Constitutional: Fever")&&v(6).includes("Cardiovascular: Chest pain")&&v(6).includes("Other systems: not assessed."),"review of systems by system");
  ok(v(7).includes("ECG (heart tracing)"),"suggested tests listed");
  tas[1].value="EDITED HPI";[...det.querySelectorAll("button")].find(b=>b.textContent==="Reset to draft").click();
  ok(tas[1].value.includes("Auto-triage"),"Reset to draft restores the draft");
  tas[1].value="EDITED HPI";[...det.querySelectorAll("button")].find(b=>b.textContent==="Confirm summary").click();await wait(30);
  ok(a.ls("pc_summaries")[r[0].pid].sections.hpi==="EDITED HPI"&&Object.keys(a.ls("pc_reviews")).length===1,"Confirm saves edited summary + marks reviewed");
  const det2=a.$("list").querySelector("details");
  ok(det2.querySelector("textarea:nth-of-type(2)")&&[...det2.querySelectorAll("textarea")][1].value==="EDITED HPI"&&det2.textContent.includes("Confirmed")&&[...det2.querySelectorAll("button")].some(b=>b.textContent==="Update confirmation")&&a.$("cnt").textContent.startsWith("0 new"),"after confirm: edits shown, 'Confirmed', 'Update confirmation', 0 new");
  a.$("tp").click();
  // ---- delete from thank-you page removes record + summary
  a.$("sc").hidden=true;a.$("done").hidden=false; // return to thank-you view
  await a.$("del").onclick();ok(a.recs().length===0&&Object.keys(a.ls("pc_summaries")).length===0&&!a.$("ok2").hidden&&a.$("del").disabled,"delete removes record AND its summary");
  timer[0]();ok(a.vis()==="sc"&&a.$("doneOut").children.length===0||a.vis()==="sc","privacy timer returns to start");

  // ---- fresh / second patients
  const s=mk();s.run("Ann",40,["chest"],1,2);await s.$("send").onclick();s.$("fresh").click();
  ok(s.vis()==="sc"&&s.$("doneOut").children.length>=0,"Start new check-in -> consent screen");
  s.run("Bob",30,["cough"],1,2);await s.$("send").onclick();s.$("fresh").click();s.run("Cy",30,["fever"],1,2);await s.$("send").onclick();
  ok(s.recs().length===3,"three patients = three records");
  s.$("td").click();await wait(20);ok(s.$("cnt").textContent.startsWith("3 new"),"dashboard lists all");
  s.$("wipe").click();s.$("wipe").click();await wait(20);ok(s.recs().length===0&&Object.keys(s.ls("pc_summaries")).length===0,"clear all test data");
  // ---- send failure keeps the form
  const c=mk();c.run("Zed",30,["cough"],1,2);c.w.Storage.prototype.setItem=()=>{throw new Error("x")};await c.$("send").onclick();
  ok(c.vis()==="res"&&c.$("es").textContent.includes("Couldn’t send")&&!c.$("send").disabled&&c.$("name").value==="Zed","send failure: stays on results, form NOT cleared, can retry");
  // ---- earlier rules still work
  const cases=[["headache sudden",["headache"],{fu:[["headache","start","sudden"]]},"red","sudden, very severe"],["fever stiff neck",["fever"],{fu:[["fever","signs","neck"]]},"red","stiff neck"],["cough blood",["cough"],{fu:[["cough","kind","blood"]]},"red","Coughing up blood"],["tobacco + cough",["cough"],{tob:"current"},"amb","tobacco"],["alcohol + stomach",["stomach"],{alc:"reg"},"amb","Liver function test"]];
  for(const [m,sy,o,lv,tx] of cases){const z=mk();z.run("T",30,sy,sy[0]==="cough"&&o.tob?3:1,2,[],o);const good=z.lvl()===lv&&z.txt().includes(tx);ok(good,"rule: "+m)}
  let b=mk();b.run("A",30,["fever","cough"],1,2);ok(b.lvl()==="grn"&&b.txt().includes("Chest X-ray"),"fever+cough green + X-ray");
  b=mk();b.run("A",70,["fever"],1,2);ok(b.lvl()==="amb","fever age 70 amber");
  b=mk();b.run("A",30,["rash"],1,2);ok(b.$("bar").children.length===4,"no follow-ups for rash -> 4 steps");
  b=mk();b.$("cons").checked=true;b.$("nc").click();b.$("name").value="A";b.$("age").value="30";b.$("n0").click();b.tick("sym","chest");b.$("n1").click();b.pick("chest","spread","arm");b.$("bf").click();b.untick("sym","chest");b.tick("sym","rash");b.$("n1").click();ok(b.vis()==="s2","unticking a symptom removes its follow-ups");
  const x=mk();x.run("<img src=x onerror=1>",30,["cough"],1,2,[],{surg:"<b>x</b>"});ok(!x.$("out").querySelector("img")&&!x.$("out").querySelector("dd b"),"no HTML injection on results");
  await x.$("send").onclick();x.$("td").click();await wait(20);ok(!x.$("list").querySelector("img")&&!x.$("list").querySelector("dd b"),"no HTML injection on dashboard");
  ok([a,s,c,b,x].every(z=>z.errs.length===0),"no script errors "+JSON.stringify([a.errs,s.errs,c.errs,x.errs]));
  console.log(`\n${P} passed, ${F} failed`);process.exit(F?1:0);
})();
