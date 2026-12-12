{
const CATS=[
 {id:"office",n:"Office supplies, software, subscriptions",d:100,v:100,t:"Fully deductible."},
 {id:"it",n:"Computer, phone, equipment",d:100,v:100,t:"Over ~€1,000: depreciate over 3–5 years."},
 {id:"telecom",n:"Phone & internet bill",d:100,v:100,pro:75,t:"Only your professional share (often 50–75%)."},
 {id:"resto",n:"Restaurant — business meal",d:69,v:0,t:"69% deductible; VAT on restaurant meals is not recoverable."},
 {id:"recep",n:"Reception, drinks, events for clients",d:50,v:0,t:"50% deductible; VAT not recoverable."},
 {id:"gift",n:"Business gift",d:50,v:100,t:"50% deductible; VAT back only if the gift is ≤ €50 excl. VAT."},
 {id:"car",n:"Car: fuel, charging, repairs, parking, leasing",d:"car",v:50,t:"% depends on your car (setting above); VAT back max 50%."},
 {id:"travel",n:"Train, bus, taxi, plane",d:100,v:100,t:"Fully deductible."},
 {id:"hotel",n:"Hotel — business trip",d:100,v:100,t:"Fully deductible."},
 {id:"train",n:"Training, books, courses",d:100,v:100,t:"Fully deductible."},
 {id:"fees",n:"Accountant, bank, insurance, memberships",d:100,v:100,t:"Fully deductible."},
 {id:"workwear",n:"Specific work clothing",d:100,v:100,t:"Only clothing you can't wear privately (safety gear, uniform)."},
 {id:"home",n:"Home office: energy, rent, water",d:100,v:100,pro:20,t:"Only your office share of the home (e.g. by surface)."},
 {id:"private",n:"Private / not deductible",d:0,v:0,t:"Groceries, normal clothes, fines, private meals: 0%."}
];
const $=id=>document.getElementById(id);
const eur=x=>"€"+(Math.round(x*100)/100).toLocaleString("nl-BE",{minimumFractionDigits:2,maximumFractionDigits:2});
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const KEY="acontable.v1";
const SET_KEYS=["vatStatus","carType","carCustom","rate","apiKey","model","engine"];
let st={set:{vatStatus:"reg",carType:"100",carCustom:75,rate:"0.50",apiKey:"",model:"claude-sonnet-5-5",engine:"auto"},items:[]};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.items)st={set:{...st.set,...s.set},items:s.items}}catch(e){}
st.items.forEach((x,i)=>{if(!x.id)x.id=Date.now()-i});
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};

$("cat").innerHTML=CATS.map(c=>`<option value="${c.id}">${esc(c.n)}</option>`).join("");
for(const k of SET_KEYS)$(k).value=st.set[k];
if(!st.set.apiKey)$("cfg").open=false;

function carPct(){return st.set.carType==="custom"?Math.max(0,Math.min(120,+st.set.carCustom||0)):+st.set.carType}
function calc(it){
 const c=CATS.find(x=>x.id===it.cat)||CATS[0];
 const total=+it.total||0,vat=Math.min(+it.vat||0,total),pro=Math.max(0,Math.min(100,+it.pro||0))/100;
 const ded=(c.d==="car"?carPct():c.d)/100;
 let vatPct=c.v/100;
 if(c.id==="gift"&&(total-vat)>50)vatPct=0;
 let vatBack=0,base=total;
 if(st.set.vatStatus==="reg"){
  vatBack=c.id==="car"?vat*Math.min(vatPct,pro):vat*vatPct*pro;
  base=total-vatBack;
 }
 const dedAmt=base*pro*ded;
 return{dedAmt,vatBack,save:dedAmt*(+st.set.rate),ded:ded*100,c};
}
function rulesTable(){
 $("rulesBody").innerHTML=CATS.map(c=>`<tr><td>${esc(c.n)}</td><td class="n">${c.d==="car"?carPct()+"%":c.d+"%"}</td><td class="n">${c.v===50?"max 50%":c.v+"%"}</td><td>${esc(c.t)}</td></tr>`).join("");
}
function cur(){return{inv:$("inv").value.trim(),vendor:$("vendor").value.trim(),date:$("date").value,total:$("total").value,vat:$("vat").value||0,pro:$("pro").value,cat:$("cat").value,desc:$("desc").value.trim()}}
function preview(){
 const it=cur();
 if(!it.total){for(const k of["oDed","oVat","oSave"])$(k).textContent="–";$("rule").textContent=(CATS.find(x=>x.id===it.cat)||{}).t||"";return}
 const r=calc(it);
 $("oDed").textContent=eur(r.dedAmt);$("oVat").textContent=eur(r.vatBack);$("oSave").textContent=eur(r.save);
 $("rule").textContent=`${r.c.n}: ${Math.round(r.ded)}% deductible × ${it.pro||0}% professional use. ${r.c.t}`+(st.set.vatStatus==="exempt"?" You are VAT-exempt, so the price incl. VAT counts.":"");
}
function ledger(){
 const L=st.items;let sp=0,de=0,va=0,sa=0;
 const rows=L.map((it,i)=>{const r=calc(it);sp+=+it.total||0;de+=r.dedAmt;va+=r.vatBack;sa+=r.save;
  const twin=L.some((x,j)=>j!==i&&isDup(it,x));
  return`<tr data-id="${esc(it.id)}"><td>${esc(it.date)}</td><td>${esc(it.vendor)}<br><small>${esc(it.desc)}${it.inv?" · nr. "+esc(it.inv):""}</small>${twin?'<br><span class="tag">Duplicate?</span>':""}</td><td>${esc(r.c.n)}</td><td class="n">${eur(+it.total)}</td><td class="n">${Math.round(r.ded)}% × ${esc(it.pro)}%</td><td class="n">${eur(r.dedAmt)}</td><td class="n">${eur(r.vatBack)}</td><td><button class="del" data-i="${i}" aria-label="Remove">Remove</button></td></tr>`}).join("");
 $("ledger").innerHTML=L.length?`<div class="scroll"><table class="stack"><thead><tr><th>Date</th><th>Vendor</th><th>Category</th><th class="n">Total</th><th class="n">Rule</th><th class="n">Deductible</th><th class="n">VAT back</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:`<div class="empty">No expenses yet. Scan your first bill above.</div>`;
 $("tSpent").textContent=eur(sp);$("tDed").textContent=eur(de);$("tVat").textContent=eur(va);$("tSave").textContent=eur(sa);
}
function refresh(){$("carCustomWrap").hidden=st.set.carType!=="custom";rulesTable();preview();ledger()}

for(const k of SET_KEYS)$(k).addEventListener("input",()=>{st.set[k]=$(k).value.trim();save();refresh()});
for(const k of ["vendor","date","total","vat","pro","desc"])$(k).addEventListener("input",preview);
for(const k of ["inv","vendor","date","total"])$(k).addEventListener("change",()=>checkDup());

/* ---------- duplicate check ---------- */
const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g,"");
const sameVendor=(a,b)=>{a=norm(a);b=norm(b);return !a||!b||a.slice(0,4)===b.slice(0,4)};
function isDup(a,b){
 if(norm(a.inv)&&norm(a.inv)===norm(b.inv)&&sameVendor(a.vendor,b.vendor))return true;
 return !!(a.date&&a.date===b.date&&Math.abs((+a.total||0)-(+b.total||0))<0.005&&+a.total>0&&norm(a.vendor)&&norm(a.vendor)===norm(b.vendor));
}
let dupOf=null;
function checkDup(){
 const it=cur();
 dupOf=it.total||it.inv?st.items.find(x=>isDup(it,x))||null:null;
 $("dup").hidden=!dupOf;
 if(dupOf){
  const why=norm(it.inv)&&norm(it.inv)===norm(dupOf.inv)?`invoice number ${dupOf.inv}`:`same shop, date and amount`;
  $("dupMsg").textContent=`This bill is already in your list (${why}): ${dupOf.vendor||"?"}, ${dupOf.date||"no date"}, ${eur(+dupOf.total)}.`;
 }
 return dupOf;
}
function showRow(id){
 for(const r of document.querySelectorAll("tr.hit"))r.classList.remove("hit");
 const tr=document.querySelector(`tr[data-id="${id}"]`);
 if(!tr)return;
 tr.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth",block:"center"});
 tr.classList.add("hit");
}
$("dupShow").addEventListener("click",()=>{if(dupOf)showRow(dupOf.id)});
$("dupAdd").addEventListener("click",()=>addItem(true));
$("cat").addEventListener("change",()=>{const c=CATS.find(x=>x.id===$("cat").value);$("pro").value=c.pro||100;preview()});
$("ledger").addEventListener("click",e=>{const b=e.target.closest(".del");if(!b)return;st.items.splice(+b.dataset.i,1);save();ledger()});
function addItem(force){
 const it=cur();
 if(!it.total){$("status").textContent="Enter or scan a total first.";return}
 if(!force&&checkDup()){$("status").textContent="Not added — this bill looks like one already in your list.";$("dup").scrollIntoView({block:"nearest"});return}
 st.items.unshift({...it,id:Date.now()});save();ledger();clearForm();$("status").textContent="Added. Scan the next bill.";
}
$("form").addEventListener("submit",e=>{e.preventDefault();addItem(false)});
function clearForm(){$("form").reset();dupOf=null;$("dup").hidden=true;$("pro").value=100;$("dropInner").innerHTML="<b>Drop a bill here</b><small>or choose a file (JPG, PNG, PDF)</small>";preview()}
$("clear").addEventListener("click",()=>{clearForm();$("status").textContent=""});

/* ---------- export ---------- */
function toCSV(){
 const h=["date","invoice_number","vendor","description","category","total_incl_vat","vat","professional_use_pct","deduction_pct","deductible_cost","vat_recoverable"];
 const q=v=>{v=String(v??"");return /[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
 return [h.join(";")].concat(st.items.map(it=>{const r=calc(it);return[it.date,it.inv||"",it.vendor,it.desc,r.c.n,(+it.total).toFixed(2),(+it.vat||0).toFixed(2),it.pro,Math.round(r.ded),r.dedAmt.toFixed(2),r.vatBack.toFixed(2)].map(q).join(";")})).join("\n");
}
const native=()=>window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform();
$("csv").addEventListener("click",async()=>{
 if(!st.items.length){$("ledStatus").textContent="Nothing to export yet.";return}
 const name=`acontable-expenses-${new Date().toLocaleDateString("sv-SE")}.csv`,data="﻿"+toCSV();
 if(native()){
  try{
   const {Filesystem,Share}=window.Capacitor.Plugins;
   const w=await Filesystem.writeFile({path:name,data,directory:"CACHE",encoding:"utf8"});
   await Share.share({title:"Expenses",url:w.uri,dialogTitle:"Save or send the CSV"});
   $("ledStatus").textContent="CSV ready.";
  }catch(e){$("ledStatus").textContent="Couldn't share the file — use Copy table instead."}
  return;
 }
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data],{type:"text/csv"}));a.download=name;
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 $("ledStatus").textContent="CSV saved to your Downloads.";
});
$("copy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(toCSV().replace(/;/g,"\t"));$("ledStatus").textContent="Copied — paste into Excel or Sheets."}catch(e){$("ledStatus").textContent="Copy was blocked."}});

/* ---------- scanning ---------- */
const drop=$("drop");
drop.addEventListener("dragover",e=>{e.preventDefault();drop.classList.add("on")});
drop.addEventListener("dragleave",()=>drop.classList.remove("on"));
drop.addEventListener("drop",e=>{e.preventDefault();drop.classList.remove("on");const f=e.dataTransfer.files[0];if(f)scan(f)});
for(const id of ["file","cam"])$(id).addEventListener("change",e=>{const f=e.target.files[0];if(f)scan(f);e.target.value=""});

async function shrink(src){
 const m=1800,s=Math.min(1,m/Math.max(src.width,src.height));
 const c=document.createElement("canvas");c.width=Math.round(src.width*s);c.height=Math.round(src.height*s);
 c.getContext("2d").drawImage(src,0,0,c.width,c.height);
 return{blob:await new Promise(r=>c.toBlob(r,"image/jpeg",.85)),url:c.toDataURL("image/jpeg",.7)};
}
const KW=/(montant total|total|totaal|te betalen|à payer|a payer|tva|btw|mwst|vat|facture|factuur|rechnung|invoice|ticket|bon|reçu|kassabon|excl|incl|htva|€)/gi;
async function toInput(file){
 if(file.type!=="application/pdf"){const x=await shrink(await createImageBitmap(file));return{blobs:[x.blob],url:x.url,text:"",pages:1,used:[1]}}
 if(!window.pdfjsLib)throw new Error("PDF reader missing");
 pdfjsLib.GlobalWorkerOptions.workerSrc="vendor/pdf.worker.min.js";
 const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
 const n=Math.min(pdf.numPages,20),pg=[];
 for(let i=1;i<=n;i++){
  $("status").textContent=`Looking through page ${i} of ${n}…`;
  const p=await pdf.getPage(i),tc=await p.getTextContent();
  const t=tc.items.map(x=>x.str+(x.hasEOL?"\n":"")).join("");
  pg.push({i,p,t,score:(t.match(KW)||[]).length+(/\d+[.,]\d{2}/.test(t)?3:0)});
 }
 const hasText=pg.some(x=>x.t.replace(/\s/g,"").length>40);
 /* skip advert pages: pick the pages that look like the bill; scanned PDFs: first pages */
 const pick=(hasText?[...pg].filter(x=>x.score>0).sort((a,b)=>b.score-a.score):pg).slice(0,3).sort((a,b)=>a.i-b.i);
 if(!pick.length)pick.push(pg[0]);
 const out=[];
 for(const x of pick){
  const vp=x.p.getViewport({scale:2}),c=document.createElement("canvas");c.width=vp.width;c.height=vp.height;
  await x.p.render({canvasContext:c.getContext("2d"),viewport:vp}).promise;
  out.push({...(await shrink(c)),score:x.score});
 }
 const best=out.reduce((a,b)=>b.score>a.score?b:a,out[0]);
 const text=hasText?pg.map(x=>`--- page ${x.i} ---\n${x.t}`).join("\n"):"";
 return{blobs:out.map(x=>x.blob),url:best.url,text,pages:pdf.numPages,used:pick.map(x=>x.i)};
}

const PROMPT=`You read a receipt or invoice for a self-employed person in Belgium. It may be in Dutch, French, German or English.
Return ONLY a JSON object with these keys:
"vendor" (shop or company name), "date" (YYYY-MM-DD or ""), "total" (number, total paid incl. VAT, in euro),
"vat" (number, total VAT amount; if only rates are shown compute it from the lines: 21%, 12%, 6% or 0%; 0 if none),
"invoice_number" (invoice, ticket or receipt number as printed, "" if none; not the customer number or VAT number),
"description" (max 8 words, what was bought),
"category" (one id from this list: ${CATS.map(c=>c.id+" = "+c.n).join("; ")}),
"confidence" ("high","medium" or "low").
Hints: restaurants, cafés, brasseries -> resto; fuel stations, EV charging, garages, parking -> car; supermarket food -> private unless clearly office supplies; Proximus, Telenet, Orange, Base -> telecom; SNCB/NMBS, De Lijn, STIB/MIVB, TEC -> travel.
Use dot decimals. If the image is not a receipt, return {"error":"not a receipt"}.`;

const b64=blob=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(",")[1]);r.onerror=rej;r.readAsDataURL(blob)});
async function readClaude(img){
 let ask=PROMPT;
 if(img.pages>1)ask+=`\nThe document has ${img.pages} pages; some may be advertising, terms or call details. Find the page with the invoice totals and use the final amount to pay ("Montant total", "Totaal te betalen", "Total TVA incl."). The images are pages ${img.used.join(", ")}.`;
 if(img.text)ask+=`\nText layer of the PDF (more exact than the images for numbers):\n${img.text.slice(0,15000)}`;
 const content=[];
 for(const b of img.blobs)content.push({type:"image",source:{type:"base64",media_type:"image/jpeg",data:await b64(b)}});
 content.push({type:"text",text:ask});
 const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),60000);
 let r;
 try{
  r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",signal:ctl.signal,headers:{
   "content-type":"application/json","x-api-key":st.set.apiKey,"anthropic-version":"2023-06-01",
   "anthropic-dangerous-direct-browser-access":"true"},
   body:JSON.stringify({model:st.set.model||"claude-sonnet-5-5",max_tokens:800,messages:[{role:"user",content}]})});
 }finally{clearTimeout(tm)}
 if(!r.ok){
  const e=new Error("api");e.status=r.status;
  try{e.detail=(await r.json()).error.message}catch(_){}
  throw e;
 }
 const j=await r.json();
 const t=(j.content||[]).filter(x=>x.type==="text").map(x=>x.text).join("");
 return JSON.parse(t.slice(t.indexOf("{"),t.lastIndexOf("}")+1));
}

let ocrWorker=null;
async function readOffline(img){
 let text=img.text;
 if(!text||text.replace(/\s/g,"").length<40){
  if(!window.Tesseract)throw new Error("OCR missing");
  if(!ocrWorker){
   $("status").textContent="Starting the offline reader (first time takes a few seconds)…";
   ocrWorker=await Tesseract.createWorker(["fra","nld","eng"],1,{
    workerPath:"vendor/tesseract/worker.min.js",corePath:"vendor/tesseract-core",langPath:"vendor/tessdata",gzip:false,
    logger:m=>{if(m.status==="recognizing text")$("status").textContent=`Reading offline… ${Math.round(m.progress*100)}%`}});
  }
  text="";
  for(const b of img.blobs){const r=await ocrWorker.recognize(b);text+=r.data.text+"\n"}
 }
 return AcParse.parse(text);
}

function fill(v){
 $("vendor").value=v.vendor||"";
 $("date").value=/^\d{4}-\d{2}-\d{2}$/.test(v.date||"")?v.date:"";
 $("total").value=v.total&&isFinite(+v.total)?(+v.total).toFixed(2):"";
 $("vat").value=isFinite(+v.vat)?(+v.vat).toFixed(2):"0.00";
 $("desc").value=v.description||"";
 $("inv").value=v.invoice_number||"";
 const c=CATS.find(x=>x.id===v.category)||CATS[0];
 $("cat").value=c.id;$("pro").value=c.pro||100;
 preview();
 checkDup();
}

async function scan(file){
 $("status").textContent="Preparing…";
 let img;
 try{img=await toInput(file)}catch(e){$("status").textContent="Couldn't open that file. Try a JPG or PNG photo.";return}
 $("dropInner").innerHTML=`<img alt="Your bill" src="${img.url}">`;
 const useClaude=st.set.engine!=="offline"&&st.set.apiKey&&navigator.onLine!==false;
 let note="";
 if(useClaude){
  try{
   $("status").textContent=img.pages>1?`Reading the bill with Claude (pages ${img.used.join(", ")} of ${img.pages})…`:"Reading the bill with Claude…";
   const v=await readClaude(img);
   if(!v||v.error){$("status").textContent="That doesn't look like a receipt. Fill in the form by hand if it is one.";return}
   fill(v);
   $("status").textContent=v.confidence==="low"?"Read, but not sure — please check the amounts.":"Done. Check the fields, then add it.";
   if(dupOf)$("status").textContent="Careful: this bill is already in your list.";
   return;
  }catch(e){
   note=e.status===401?"Your API key was refused — check it in settings. ":e.status===429||e.status===529?"Claude is busy right now. ":e.status===400&&e.detail?`Claude said: ${e.detail}. `:"Couldn't reach Claude. ";
  }
 }
 try{
  const v=await readOffline(img);
  if(!v.total){$("status").textContent=note+"Couldn't find a total — type the amounts in the form.";fill(v);return}
  fill(v);
  $("status").textContent=note+"Read offline — please check the amounts and category.";
  if(dupOf)$("status").textContent=note+"Careful: this bill is already in your list.";
 }catch(e){$("status").textContent=note+"Couldn't read this bill — type the amounts in the form."}
}
refresh();
}
