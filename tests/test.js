// Run: npm test   (or: node tests/test.js [path/to/index.html])
const {JSDOM,VirtualConsole}=require("jsdom");const fs=require("fs");
const html=fs.readFileSync(process.argv[2]||__dirname+"/../src/index.html","utf8");
let P=0,F=0;const ok=(c,m)=>{c?P++:F++;console.log((c?"PASS ":"FAIL ")+m)};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function mk(){
  const errs=[],T=[];const vc=new VirtualConsole();vc.on("jsdomError",e=>errs.push(e.message));
  const dom=new JSDOM(html,{url:"https://example.test/",runScripts:"outside-only",virtualConsole:vc,pretendToBeVisual:true});
  const w=dom.window;w.scrollTo=()=>{};w.setTimeout=(f,ms)=>{T.push([f,ms]);return T.length};w.clearTimeout=()=>{};
  Object.defineProperty(w,"crypto",{value:require("crypto").webcrypto,configurable:true});w.eval(html.match(/<script>([\s\S]*)<\/script>/)[1]+";window.__t={store,FLOW,setStaff:r=>{staff=r?{role:r}:null}};");
  const $=id=>w.document.getElementById(id);
  const tick=(box,v)=>{const i=[...$(box).querySelectorAll("input")].find(x=>x.value===v);i.checked=true;i.dispatchEvent(new w.Event("change"))};
  const untick=(box,v)=>{const i=[...$(box).querySelectorAll("input")].find(x=>x.value===v);i.checked=false;i.dispatchEvent(new w.Event("change"))};
  const pick=(k,q,o)=>{const i=w.document.querySelector(`input[name="fu_${k}.${q}"][value="${o}"]`);i.checked=true;i.dispatchEvent(new w.Event("change"))};
  const vis=()=>["sc","s0","s1","sf","s2","s3","res","pv","bk","bkp","bkc","done"].find(i=>!$(i).hidden);
  const run=(nm,age,syms,dur,sev,his=[],o={})=>{$("cons").checked=true;$("nc").click();$("name").value=nm;$("age").value=age;$("n0").click();syms.forEach(s=>tick("sym",s));$("dur").value=dur;$("sev").value=sev;$("other").value=o.other||"";$("n1").click();(o.fu||[]).forEach(a=>pick(...a));if(vis()==="sf")$("nf").click();his.forEach(h=>tick("his",h));$("surg").value=o.surg||"";$("allergy").value=o.allergy||"";$("meds").value=o.meds||"";$("n2").click();(o.fam||[]).forEach(f=>tick("fam",f));["tob","alc","slp","diet"].forEach(h=>{if(o[h])$(h).value=o[h]});$("n3").click()};
  const recs=()=>Object.values(JSON.parse(w.localStorage.getItem("pc_records")||"{}"));
  const ls=k=>JSON.parse(w.localStorage.getItem(k)||"{}");
  const sendIt=async()=>{$("pre").click();return $("send").onclick()};const again=()=>{$("again").click();$("again").click()};
  const txt=()=>$("out").textContent,lvl=()=>["red","amb","grn"].find(c=>$("out").querySelector(".banner."+c));
  const td=()=>{w.__t.setStaff("doctor");$("td").click()},tl=()=>{w.__t.setStaff("pathology");$("tl").click()};
  return {td,tl,sendIt,w,$,tick,untick,pick,vis,run,recs,ls,again,errs,T,txt,lvl};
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
  await a.sendIt();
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
  a.td();await wait(20);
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
  const s=mk();s.run("Ann",40,["chest"],1,2);await s.sendIt();s.$("fresh").click();
  ok(s.vis()==="sc"&&s.$("doneOut").children.length>=0,"Start new check-in -> consent screen");
  s.run("Bob",30,["cough"],1,2);await s.sendIt();s.$("fresh").click();s.run("Cy",30,["fever"],1,2);await s.sendIt();
  ok(s.recs().length===3,"three patients = three records");
  s.td();await wait(20);ok(s.$("cnt").textContent.startsWith("3 new"),"dashboard lists all");
  s.$("wipe").click();s.$("wipe").click();await wait(20);ok(s.recs().length===0&&Object.keys(s.ls("pc_summaries")).length===0,"clear all test data");
  // ---- send failure keeps the form
  const c=mk();c.run("Zed",30,["cough"],1,2);c.w.Storage.prototype.setItem=()=>{throw new Error("x")};await c.sendIt();
  ok(c.vis()==="pv"&&c.$("esp").textContent.includes("Couldn’t send")&&!c.$("send").disabled&&c.$("name").value==="Zed","send failure: stays on preview, form NOT cleared, can retry");
  // ---- earlier rules still work
  const cases=[["headache sudden",["headache"],{fu:[["headache","start","sudden"]]},"red","sudden, very severe"],["fever stiff neck",["fever"],{fu:[["fever","signs","neck"]]},"red","stiff neck"],["cough blood",["cough"],{fu:[["cough","kind","blood"]]},"red","Coughing up blood"],["tobacco + cough",["cough"],{tob:"current"},"amb","tobacco"],["alcohol + stomach",["stomach"],{alc:"reg"},"amb","Liver function test"]];
  for(const [m,sy,o,lv,tx] of cases){const z=mk();z.run("T",30,sy,sy[0]==="cough"&&o.tob?3:1,2,[],o);const good=z.lvl()===lv&&z.txt().includes(tx);ok(good,"rule: "+m)}
  let b=mk();b.run("A",30,["fever","cough"],1,2);ok(b.lvl()==="grn"&&b.txt().includes("Chest X-ray"),"fever+cough green + X-ray");
  b=mk();b.run("A",70,["fever"],1,2);ok(b.lvl()==="amb","fever age 70 amber");
  b=mk();b.run("A",30,["rash"],1,2);ok(b.$("bar").children.length===4,"no follow-ups for rash -> 4 steps");
  b=mk();b.$("cons").checked=true;b.$("nc").click();b.$("name").value="A";b.$("age").value="30";b.$("n0").click();b.tick("sym","chest");b.$("n1").click();b.pick("chest","spread","arm");b.$("bf").click();b.untick("sym","chest");b.tick("sym","rash");b.$("n1").click();ok(b.vis()==="s2","unticking a symptom removes its follow-ups");
  const x=mk();x.run("<img src=x onerror=1>",30,["cough"],1,2,[],{surg:"<b>x</b>"});ok(!x.$("out").querySelector("img")&&!x.$("out").querySelector("dd b"),"no HTML injection on results");
  await x.sendIt();x.td();await wait(20);ok(!x.$("list").querySelector("img")&&!x.$("list").querySelector("dd b"),"no HTML injection on dashboard");
  // ---- phase 0: safety fixes
  const P0=[],m0=()=>{const z=mk();P0.push(z);return z};
  let z=m0();z.run("A",30,[],1,2,[],{other:"severe chest pain"});ok(z.lvl()==="red"&&z.txt().includes("may be serious"),"free text 'chest pain' -> urgent");
  z=m0();z.run("A",30,[],1,2,[],{other:"tired since morning"});ok(z.lvl()==="amb"&&z.txt().includes("could not check"),"free text only, no keyword -> not green");
  z=m0();z.run("A",30,[],1,2,[],{other:"I want to die"});ok(z.lvl()==="red"&&z.txt().includes("harming yourself"),"self-harm text -> urgent with support message");
  z=m0();z.$("lHi").click();z.run("A",30,[],1,2,[],{other:"सीने में दर्द है"});ok(z.lvl()==="red","Hindi free-text keyword -> urgent");
  z=m0();z.run("A",30,["rash"],1,2,[],{other:"itchy at night"});ok(z.lvl()==="grn","ticked symptom + harmless note stays green");
  z=m0();z.run("A",0,["fever"],1,2);ok(z.lvl()==="red"&&z.txt().includes("baby")&&!z.txt().includes("Paracetamol"),"fever under 1 year -> urgent, no paracetamol tip");
  z=m0();z.run("A",30,["fever"],1,2);ok(z.txt().includes("Paracetamol"),"adult fever still gets paracetamol tip");
  z=m0();z.$("cons").checked=true;z.$("nc").click();z.$("name").value="Zed";z.$("age").value=30;z.$("n0").click();
  const tm=z.T.filter(x=>x[1]===300000).pop();ok(!!tm,"idle timer set on a form screen");tm[0]();ok(z.vis()==="sc"&&z.$("name").value===""&&!z.$("cons").checked,"idle timeout clears the form and returns to start");
  z=m0();z.run("A",30,["cough"],1,2);await z.sendIt();z.td();await wait(20);
  const rc=z.recs()[0];ok(rc.v===2&&rc.symptomIds.join()==="cough"&&[...z.$("list").querySelectorAll("textarea")].some(e=>e.value.includes("Respiratory: Cough")),"record has schema version + stable symptom ids; draft uses them");
  // ---- phase 2: preview before send
  z=m0();z.run("Ravi",40,["chest","fever"],1,3,["diabetes"],{surg:"appendix 2019",allergy:"penicillin",meds:"metformin",fam:["heart"],tob:"current",other:"since morning",fu:[["chest","spread","arm"]]});
  await z.$("send").onclick();ok(z.vis()==="res"&&z.recs().length===0,"send does nothing outside the preview");
  z.$("pre").click();ok(z.vis()==="pv"&&z.recs().length===0&&z.$("sub").textContent==="Preview","preview opens; nothing saved yet");
  const pvT=[...z.$("pvOut").querySelectorAll("dd")].map(e=>e.textContent);
  z.$("pvBack").click();ok(z.vis()==="res","Back returns to guidance");z.$("pre").click();z.$("pvEdit").click();ok(z.vis()==="s0"&&z.$("name").value==="Ravi","Edit returns to answers, nothing lost");
  z.$("n0").click();z.$("n1").click();z.$("nf").click();z.$("n2").click();z.$("n3").click();z.$("pre").click();await z.$("send").onclick();
  const R=z.recs()[0],need=[R.name,R.symptoms.join(", "),R.other,R.history.join(", "),R.allergies,R.medicines,R.surgeries,R.family.join(", "),R.habits.join("; "),R.followups.join("\n"),R.alerts.join("\n"),R.tests.join(", ")];
  ok(z.vis()==="done"&&need.every(v=>v&&pvT.includes(v)),"preview shows every saved field exactly: "+need.filter(v=>!pvT.includes(v)).join("|"));
  ok(z.$("pvOut").children.length===0,"preview cleared after sending");
  z=m0();z.$("lHi").click();z.run("राम",40,["fever"],1,2);z.$("pre").click();ok(z.$("pvOut").textContent.includes("नाम")&&!z.$("pvEnP").hidden&&z.$("pvOut").textContent.includes("बुखार"),"preview in Hindi with English-notice");
  // ---- phase 3: test booking
  const dstr=n=>{const x=new Date();x.setDate(x.getDate()+n);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")};
  const tickTests=(z,n)=>[...z.$("out").querySelectorAll("input[type=checkbox]")].slice(0,n).forEach(i=>{i.checked=true;i.dispatchEvent(new z.w.Event("change"))});
  const clickBook=z=>[...z.$("out").querySelectorAll("button")].pop().click();
  const fill=(z,o={})=>{z.$("bphone").value=o.phone??"9876543210";if(o.mode!==null)z.tick("bmode",o.mode||"lab");z.$("baddr").value=o.addr||"";z.$("bdate").value=o.date??dstr(2);z.$("bslot").value=o.slot??"10-12"};
  const sleep=()=>wait(30);
  z=m0();z.run("Meera",35,["fever","cough"],1,2,[],{});
  ok(z.$("out").querySelectorAll("input[type=checkbox]").length>=3,"each recommended test has a tick box");
  clickBook(z);ok(z.vis()==="res"&&z.$("out").textContent.includes("at least one test"),"booking needs at least one ticked test");
  tickTests(z,2);clickBook(z);ok(z.vis()==="bk"&&z.$("bkSum").querySelectorAll("li").length===2,"booking form lists the ticked tests");
  const names2=[...z.$("bkSum").querySelectorAll("li b")].map(e=>e.textContent);
  const errOf=()=>z.$("ebk2").textContent;
  fill(z,{phone:"123",mode:"lab"});z.$("bkRev").click();ok(errOf().includes("10 digits"),"phone must have 10 digits");
  fill(z,{mode:null});[...z.$("bmode").querySelectorAll("input")].forEach(i=>i.checked=false);z.$("bkRev").click();ok(errOf().includes("how you want"),"collection type required");
  fill(z,{mode:"home",addr:"abc"});z.$("bkRev").click();ok(errOf().includes("home address"),"home collection needs an address");
  ok(!z.$("bAddrBox").hidden,"address box shown for home collection");
  fill(z,{mode:"lab",date:dstr(0)});z.$("bkRev").click();ok(errOf().includes("tomorrow"),"today/past date rejected");
  fill(z,{date:dstr(31)});z.$("bkRev").click();ok(errOf().includes("30 days"),"date more than 30 days ahead rejected");
  fill(z,{slot:""});z.$("bkRev").click();ok(errOf().includes("time slot"),"time slot required");
  fill(z,{});z.$("bkRev").click();ok(z.vis()==="bkp"&&z.$("bkpOut").textContent.includes("Meera")&&z.$("bkpOut").textContent.includes("Visit the lab")&&!z.$("bkpOut").textContent.includes("Fever"),"booking preview shows details, no symptoms");
  const S3=z.w.__t.store;ok((await S3.bookings()).length===0,"nothing saved before confirming");
  z.$("bkpBack").click();ok(z.vis()==="bk"&&z.$("bphone").value==="9876543210","Back keeps the booking form filled");z.$("bkRev").click();
  await z.$("bkConf").onclick();await sleep();
  let B=(await S3.bookings());ok(z.vis()==="bkc"&&B.length===1&&B[0].status==="requested"&&B[0].pid===""&&B[0].tests.length===2&&B[0].name==="Meera"&&B[0].phone==="9876543210","booking saved as requested with the right tests");
  const ref=B[0].bid.slice(-5).toUpperCase();ok(z.$("bkcOut").textContent.includes(ref)&&z.$("bkcOut").textContent.includes("Requested"),"confirmation shows reference code and status");
  z.$("bkcBack").click();ok(z.vis()==="res","back to results after booking");
  // cancel
  z=m0();z.run("Nita",30,["fever"],1,2);tickTests(z,1);clickBook(z);fill(z,{mode:"home",addr:"12 Gandhi Road, Gaya"});z.$("bkRev").click();
  ok(z.$("bkpOut").textContent.includes("12 Gandhi Road"),"home booking preview shows the address");
  await z.$("bkConf").onclick();await sleep();
  const cb=[...z.$("bkcOut").querySelectorAll("button")];ok(cb.length===1,"cancel button shown while requested");
  cb[0].click();await sleep();B=(await z.w.__t.store.bookings());
  ok(B.length===1&&B[0].status==="cancelled"&&z.$("bkcOut").textContent.includes("Cancelled")&&z.$("bkcOut").querySelectorAll("button").length===0,"patient can cancel a requested booking");
  // after collection: no cancel
  z=m0();z.run("Om",30,["fever"],1,2);tickTests(z,1);clickBook(z);fill(z,{});z.$("bkRev").click();await z.$("bkConf").onclick();await sleep();
  const S4=z.w.__t.store,id4=(await S4.bookings())[0].bid;await S4.setStatus(id4,"confirmed");await S4.setStatus(id4,"collected");
  z.$("lHi").click();await sleep();ok(z.$("bkcOut").querySelectorAll("button").length===0&&z.$("bkcOut").textContent.includes("नमूना लिया गया"),"no cancel after sample collected; status in Hindi");
  // link to record, thank-you page shows reference only
  z.$("lEn").click();z.$("bkcBack").click();await z.sendIt();await sleep();
  const rec4=z.recs()[0],bk4=await S4.booking(id4);
  ok(bk4.pid===rec4.pid,"booking linked to the sent record");
  ok(z.vis()==="done"&&!z.$("doneBkW").hidden&&z.$("doneBk").textContent.includes(id4.slice(-5).toUpperCase())&&!z.$("done").textContent.includes("Om")&&!z.$("doneBk").textContent.includes("9876543210"),"thank-you page lists booking reference without personal data");
  z.$("del").click();await sleep();ok((await S4.bookings()).length===0&&z.$("doneBkW").hidden,"deleting sent data also deletes its bookings");
  z=m0();z.$("lHi").click();z.run("राम",40,["fever"],1,2);tickTests(z,1);clickBook(z);ok(z.$("bk").textContent.includes("जांच बुक करें")&&z.$("bslot").options[1].textContent.includes("सुबह"),"booking form in Hindi");
  z.$("bkBackB").click();ok(z.vis()==="res"&&z.$("out").querySelectorAll("input:checked").length===1,"ticked tests are remembered");
  z=m0();z.run("Idle",30,["fever"],1,2);tickTests(z,1);clickBook(z);fill(z,{});z.$("bkRev").click();z.T.filter(x=>x[1]===300000).pop()[0]();
  ok(z.vis()==="sc"&&z.$("bkpOut").children.length===0&&z.$("bphone").value==="","idle timeout clears the booking form");
  // ---- phase 4: pathology tab
  const lb=(z,x)=>[...z.$("llist").querySelectorAll("button")].find(b=>b.textContent===x),st=async z=>(await z.w.__t.store.bookings())[0].status;
  z=m0();z.run("Zed",40,["fever","cough"],1,2);tickTests(z,2);clickBook(z);fill(z,{date:dstr(3)});z.$("bkRev").click();await z.$("bkConf").onclick();await sleep();z.$("bkcBack").click();await z.sendIt();await sleep();
  const S5=z.w.__t.store;z.tl();await sleep();
  ok(z.vis()===undefined&&!z.$("lab").hidden&&z.$("llist").children.length===1&&z.$("llist").textContent.includes("Zed")&&z.$("llist").textContent.includes("Requested"),"pathology tab lists the booking");
  z.$("llist").querySelector("input[type=date]").value=dstr(4);lb(z,"Update slot").click();await sleep();ok((await S5.bookings())[0].date===dstr(4),"staff can change the date");
  lb(z,"Confirm booking").click();await sleep();ok(await st(z)==="confirmed","staff confirm");
  lb(z,"Sample collected").click();await sleep();ok(await st(z)==="collected","staff mark sample collected");
  const ins=()=>[...z.$("llist").querySelectorAll("input[type=text],input:not([type])")];ok(ins().length===4,"result fields: value + note per test");
  lb(z,"Mark result ready").click();await sleep();ok(await st(z)==="collected"&&z.$("llist").textContent.includes("Enter a result for every test"),"cannot mark ready without all results");
  ins()[0].value="Hb 13";lb(z,"Save results").click();await sleep();ok(Object.keys((await S5.bookings())[0].results).length===1,"partial results can be saved");
  ins()[2].value="Normal";ins()[3].value="clear";lb(z,"Mark result ready").click();await sleep();ok(await st(z)==="ready"&&z.$("llist").children.length===0,"ready once every test has a result; leaves the open list");z.$("lflt").value="ready";z.$("lflt").dispatchEvent(new z.w.Event("change"));ok(z.$("llist").textContent.includes("Hb 13")&&z.$("llist").textContent.includes("Normal"),"Result ready filter shows the results");
  z.td();await sleep();ok(z.$("list").textContent.includes("Lab tests")&&z.$("list").textContent.includes("Hb 13")&&z.$("list").textContent.includes("Normal (clear)"),"results flow to the doctor's view");
  z=m0();const S6=z.w.__t.store,mkB=(bid,date,urg,name)=>S6.saveBooking({bid:"bb"+bid,pid:"",name,age:30,sex:"Male",phone:"9876543210",tests:["cbc"],mode:"lab",address:"",date,slot:"08-10",urg});
  await mkB("a",dstr(5),"red","A");await mkB("b",dstr(2),"grn","B");await mkB("c",dstr(2),"red","C");await mkB("d",dstr(1),"grn","D");await S6.setStatus("bbd","cancelled");
  z.tl();await sleep();const ord=[...z.$("llist").querySelectorAll(".card .top b")].map(e=>e.textContent.slice(-1)).join("");
  ok(ord==="CBA","sorted by date, then urgent first; cancelled hidden from open list ("+ord+")");
  z.$("lflt").value="all";z.$("lflt").dispatchEvent(new z.w.Event("change"));ok(z.$("llist").children.length===4&&z.$("llist").textContent.includes("Urgent case"),"All filter shows cancelled; urgent flagged");
  z.$("lflt").value="active";z.$("lflt").dispatchEvent(new z.w.Event("change"));lb(z,"Cancel booking").click();await sleep();ok((await S6.bookings()).filter(b=>b.status==="cancelled").length===2&&z.$("llist").children.length===2,"staff can cancel a booking");
  // ---- phase 5: staff passwords
  const pwIn=(z,...v)=>v.forEach((x,i)=>z.$("pa"+(i+1)).value=x),go5=async z=>{await z.$("lgo").onclick();await wait(150)},shown=(z,i)=>!z.$(i).hidden;
  z=m0();z.run("Pat",30,["fever"],1,2);await z.sendIt();await wait(20);const S7=z.w.__t.store;
  z.$("td").click();await wait(30);ok(shown(z,"login")&&!shown(z,"doc")&&z.$("lh").textContent.includes("Doctor")&&z.$("lt").textContent.includes("No password set"),"doctor tab asks for login first; patient data not shown");
  pwIn(z,"short","short");await go5(z);ok(z.$("lerr").textContent.includes("8 characters")&&!shown(z,"doc"),"short password refused");
  pwIn(z,"longenough1","different1");await go5(z);ok(z.$("lerr").textContent.includes("do not match"),"mismatch refused");
  pwIn(z,"Doctor#2027","Doctor#2027");await go5(z);await wait(50);
  const u7=await S7.user("doctor");ok(shown(z,"doc")&&z.$("list").textContent.includes("Pat")&&u7.iters>=100000&&u7.salt&&u7.hash&&!JSON.stringify(u7).includes("Doctor#2027"),"first use creates a salted hash (not the password) and opens the dashboard");
  z.$("lout1").click();ok(z.vis()==="sc"&&z.$("list").children.length===0&&!shown(z,"doc"),"log out clears the dashboard");
  z.$("td").click();await wait(30);ok(z.$("lt").textContent.includes("Enter the Doctor"),"returning staff are asked for the password");
  pwIn(z,"wrong");await go5(z);ok(z.$("lerr").textContent==="Wrong password."&&!shown(z,"doc"),"wrong password refused");
  for(let i=0;i<4;i++){pwIn(z,"wrong"+i);await go5(z)}
  ok(z.$("lerr").textContent.includes("Too many")&&(await S7.user("doctor")).lockUntil>Date.now(),"5 wrong tries lock the account");
  pwIn(z,"Doctor#2027");await go5(z);ok(!shown(z,"doc")&&z.$("lerr").textContent.includes("Too many"),"correct password still refused while locked");
  const lk=await S7.user("doctor");await S7.saveUser({...lk,lockUntil:Date.now()-1});pwIn(z,"Doctor#2027");await go5(z);await wait(50);ok(shown(z,"doc"),"login works after the lock ends");
  z.$("tl").click();await wait(30);ok(shown(z,"login")&&z.$("lh").textContent.includes("Pathology")&&!shown(z,"doc"),"pathology needs its own password; doctor session ended");
  pwIn(z,"Lab#password1","Lab#password1");await go5(z);await wait(50);ok(shown(z,"lab"),"pathology staff logged in");
  z.$("td").click();await wait(30);ok(shown(z,"login")&&z.$("lh").textContent.includes("Doctor")&&!shown(z,"lab"),"pathology staff cannot open the doctor tab");
  pwIn(z,"Doctor#2027");await go5(z);await wait(50);z.$("chg1").click();ok(z.$("lt").textContent.includes("Change the Doctor"),"change-password screen");
  pwIn(z,"nope","NewDoctor#2028","NewDoctor#2028");await go5(z);ok(z.$("lerr").textContent.includes("Current password is wrong"),"change needs the current password");
  pwIn(z,"Doctor#2027","NewDoctor#2028","NewDoctor#2028");await go5(z);await wait(50);ok(shown(z,"doc"),"password changed");
  z.$("lout1").click();z.$("td").click();await wait(30);pwIn(z,"Doctor#2027");await go5(z);ok(!shown(z,"doc"),"old password no longer works");
  pwIn(z,"NewDoctor#2028");await go5(z);await wait(50);ok(shown(z,"doc"),"new password works");
  const idl=z.T.filter(x=>x[1]===600000).pop();ok(!!idl,"10-minute staff idle timer set");idl[0]();ok(z.vis()==="sc"&&z.$("list").children.length===0,"idle logout clears the dashboard");
  z.$("td").click();await wait(30);ok(shown(z,"login"),"login needed again after idle logout");
  pwIn(z,"NewDoctor#2028");await go5(z);await wait(50);z.$("tp").click();ok(z.vis()==="sc"&&!shown(z,"doc"),"Patient form tab logs staff out");
  z.$("td").click();await wait(30);ok(shown(z,"login"),"patient cannot reopen the dashboard");
  // ---- hardening
  ok(html.includes("Content-Security-Policy")&&html.includes("object-src 'none'")&&!/<script[^>]+src=|<link[^>]+href="https?:/i.test(html),"CSP present; no external scripts or styles");
  for(const [sx,exp] of [["Male",true],["Female",false]]){z=m0();z.$("cons").checked=true;z.$("nc").click();z.$("name").value="P";z.$("age").value=30;z.$("sex").value=sx;z.$("n0").click();z.tick("sym","fever");z.$("n1").click();if(z.vis()==="sf")z.$("nf").click();
    const pc=[...z.$("his").querySelectorAll("input")].find(i=>i.value==="preg");ok(z.vis()==="s2"&&pc.closest("label").hidden===exp,"'Pregnant' option "+(exp?"hidden for":"shown for")+" "+sx)}
  // ---- start screen v2
  z=m0();await wait(5);ok(z.w.document.body.classList.contains("home")&&z.$("tp").classList.contains("on")&&z.$("td").textContent.includes("Staff only")&&z.$("td").querySelector(".lk")&&!!z.$("pn")&&!!z.$("info"),"start screen: tab cards, selected tab, staff locks, privacy notice, info button");
  z.$("lHi").click();ok(z.$("td").textContent.includes("डॉक्टर")&&z.$("pn").textContent.includes("क्या")&&z.$("tp").textContent.includes("मरीज़"),"start screen texts in Hindi");
  z.$("cons").checked=true;z.$("nc").click();await wait(5);ok(!z.w.document.body.classList.contains("home"),"tab cards shrink after the start screen");
  z.td();await wait(30);ok(z.$("td").classList.contains("on")&&!z.$("tp").classList.contains("on"),"open staff tab is highlighted");
  // ---- phase 1: bookings + users in the storage adapter
  const q=mk(),S=q.w.__t.store,rej=async f=>{try{await f();return false}catch(e){return true}};
  const bk={bid:"b1",pid:"p1",name:"Q",age:30,sex:"Male",phone:"",tests:["cbc","glu"],mode:"lab",address:"",date:"2027-01-05",slot:"09:00"};
  let r1=await S.saveBooking(bk);ok(r1.status==="requested"&&r1.history.length===1&&q.ls("pc_bookings").b1,"booking saved as requested");
  ok(await rej(()=>S.saveBooking({...bk,bid:"x",tests:[]}))&&await rej(()=>S.saveBooking({...bk,bid:"x",mode:"van"})),"invalid bookings rejected");
  ok(await rej(()=>S.setStatus("b1","collected"))&&await rej(()=>S.setResults("b1",{cbc:{value:"1"}})),"cannot skip steps or enter results early");
  await S.setStatus("b1","confirmed");await S.setStatus("b1","collected");
  ok(await rej(()=>S.setResults("b1",{xray:{value:"1"}})),"result for a test that was not booked rejected");
  await S.setResults("b1",{cbc:{value:" Hb 13 ",note:""}});
  ok(await rej(()=>S.setStatus("b1","ready"))&&await rej(()=>S.setStatus("b1","cancelled")),"ready needs all results; no cancel after collection");
  await S.setResults("b1",{glu:{value:"90",note:"fasting"}});await S.setStatus("b1","ready");
  const g=await S.booking("b1");ok(g.status==="ready"&&g.results.cbc.value==="Hb 13"&&g.history.map(h=>h.s).join()==="requested,confirmed,collected,ready","full flow to ready, history kept");
  r1=await S.saveBooking({...bk,slot:"10:00"});ok(r1.slot==="10:00"&&r1.status==="ready"&&r1.results.glu&&r1.createdAt===g.createdAt,"editing details keeps status and results");
  await S.saveBooking({...bk,bid:"b2",pid:"p2"});await S.setStatus("b2","cancelled");ok(await rej(()=>S.setStatus("b2","confirmed")),"cancelled is final");
  await S.saveBooking({...bk,bid:"b3",pid:"p1"});await S.save({pid:"p1",name:"Q"});await S.remove("p1");
  const left=(await S.bookings()).map(b=>b.bid);ok(left.join()==="b2","deleting a record removes its bookings only");
  ok(await S.booking("nope")===null&&await S.user("doctor")===null,"missing booking/user -> null");
  await S.saveUser({role:"doctor",salt:"s",hash:"h",iters:1});ok((await S.user("doctor")).hash==="h"&&q.ls("pc_users").doctor,"user saved");
  q.td();await wait(20);q.$("wipe").click();q.$("wipe").click();await wait(20);ok(Object.keys(q.ls("pc_bookings")).length===0&&(await S.user("doctor")),"clear test data removes bookings, keeps staff accounts");
  ok([a,s,c,b,x,q,...P0].every(z=>z.errs.length===0),"no script errors "+JSON.stringify([a.errs,s.errs,c.errs,x.errs]));
  console.log(`\n${P} passed, ${F} failed`);process.exit(F?1:0);
})();
