{
const CATS=[
 {id:"office",n:"Office supplies, software, subscriptions",d:100,v:100,t:"Fully deductible."},
 {id:"it",n:"Computer, phone, equipment",d:100,v:100,t:"Over ~€1,000: depreciate over 3–5 years."},
 {id:"telecom",n:"Phone & internet bill",d:100,v:100,pro:75,t:"Only your professional share (often 50–75%)."},
 {id:"resto",n:"Restaurant — business meal",d:69,v:0,t:"69% deductible; VAT on restaurant meals is not recoverable."},
 {id:"recep",n:"Reception, drinks, events for clients",d:50,v:0,t:"50% deductible; VAT not recoverable."},
 {id:"gift",n:"Business gift",d:50,v:100,t:"50% deductible; VAT back only if the gift is ≤ €50 excl. VAT."},
 {id:"car",n:"Car: fuel, charging, repairs, parking, leasing",d:"car",v:50,t:"% depends on your car (Settings); VAT back max 50%."},
 {id:"travel",n:"Train, bus, taxi, plane",d:100,v:100,t:"Fully deductible."},
 {id:"hotel",n:"Hotel — business trip",d:100,v:100,t:"Fully deductible."},
 {id:"train",n:"Training, books, courses",d:100,v:100,t:"Fully deductible."},
 {id:"fees",n:"Accountant, bank, insurance, memberships",d:100,v:100,t:"Fully deductible."},
 {id:"workwear",n:"Specific work clothing",d:100,v:100,t:"Only clothing you can't wear privately (safety gear, uniform)."},
 {id:"home",n:"Home office: energy, rent, water",d:100,v:100,pro:20,t:"Only your office share of the home (e.g. by surface)."},
 {id:"private",n:"Private / not deductible",d:0,v:0,t:"Groceries, normal clothes, fines, private meals: 0%."}
];
const SHORT={office:"Office",it:"IT",telecom:"Phone & internet",resto:"Restaurant",recep:"Reception",gift:"Gifts",car:"Car",travel:"Transport",hotel:"Hotel",train:"Training",fees:"Fees & insurance",workwear:"Work clothing",home:"Home office",private:"Private"};
const MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const $=id=>document.getElementById(id);
const eur=x=>"€"+(Math.round((x||0)*100)/100).toLocaleString("nl-BE",{minimumFractionDigits:2,maximumFractionDigits:2});
const eur0=x=>"€"+Math.round(x||0).toLocaleString("nl-BE");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const today=()=>new Date().toLocaleDateString("sv-SE");
const KEY="acontable.v1";
const SET_KEYS=["vatStatus","carType","carCustom","rate","apiKey","model","engine"];
let st={set:{vatStatus:"reg",carType:"100",carCustom:75,rate:"0.50",apiKey:"",model:"claude-sonnet-5-5",engine:"auto",year:String(new Date().getFullYear())},items:[],income:[]};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.items)st={set:{...st.set,...s.set},items:s.items,income:s.income||[]}}catch(e){}
st.items.forEach((x,i)=>{if(!x.id)x.id=Date.now()-i});
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};

/* ---------- rules ---------- */
function carPct(){return st.set.carType==="custom"?Math.max(0,Math.min(120,+st.set.carCustom||0)):+st.set.carType}
function calc(it){
 const c=CATS.find(x=>x.id===it.cat)||CATS[0];
 const total=+it.total||0,vat=Math.min(+it.vat||0,total),pro=Math.max(0,Math.min(100,+it.pro||0))/100;
 const ded=(c.d==="car"?carPct():c.d)/100;
 let vatPct=c.v/100;
 if(c.id==="gift"&&(total-vat)>50)vatPct=0;
 let vatBack=0,base=total;
 if(st.set.vatStatus==="reg"){vatBack=c.id==="car"?vat*Math.min(vatPct,pro):vat*vatPct*pro;base=total-vatBack}
 const dedAmt=base*pro*ded;
 return{dedAmt,vatBack,save:dedAmt*(+st.set.rate),ded:ded*100,c};
}
const net=x=>(+x.total||0)-(+x.vat||0);

/* ---------- year + routing ---------- */
const inYear=d=>st.set.year==="all"||String(d||"").slice(0,4)===st.set.year;
function years(){
 const ys=new Set([String(new Date().getFullYear())]);
 for(const x of [...st.items,...st.income])if(/^\d{4}/.test(x.date||""))ys.add(x.date.slice(0,4));
 return [...ys].sort().reverse();
}
function fillYears(){
 $("year").innerHTML=years().map(y=>`<option>${y}</option>`).join("")+`<option value="all">All years</option>`;
 if(![...$("year").options].some(o=>o.value===st.set.year))st.set.year=years()[0];
 $("year").value=st.set.year;
}
$("year").addEventListener("change",()=>{st.set.year=$("year").value;save();render()});
const VIEWS=["home","scan","expenses","income","settings"];
let view="home";
function route(){
 const h=location.hash.slice(1);view=VIEWS.includes(h)?h:"home";
 for(const v of VIEWS)$("v-"+v).hidden=v!==view;
 for(const a of document.querySelectorAll("nav.side a"))a.classList.toggle("on",a.dataset.v===view);
 $("title").textContent=$("v-"+view).dataset.title;
 $("year").parentElement.hidden=view==="scan"||view==="settings";
 render();window.scrollTo(0,0);
}
addEventListener("hashchange",route);
function render(){if(view==="home")home();if(view==="expenses")expTable();if(view==="income")incTable();if(view==="settings")rulesTable()}

/* ---------- home ---------- */
function home(){
 const E=st.items.filter(x=>inYear(x.date)),I=st.income.filter(x=>inYear(x.date));
 let paid=0,ded=0,vb=0;for(const x of E){const r=calc(x);paid+=+x.total||0;ded+=r.dedAmt;vb+=r.vatBack}
 const inc=I.reduce((a,x)=>a+net(x),0),col=I.reduce((a,x)=>a+(+x.vat||0),0);
 $("kInc").textContent=eur0(inc);$("kIncN").textContent=`${I.length} invoice${I.length===1?"":"s"}`;
 $("kExp").textContent=eur0(paid);$("kExpN").textContent=`${E.length} bill${E.length===1?"":"s"}`;
 $("kDed").textContent=eur0(ded);$("kProf").textContent=eur0(inc-ded);
 if(st.set.vatStatus==="reg"){$("kVat").textContent=eur0(col-vb);$("kVatN").textContent=`${eur0(col)} collected − ${eur0(vb)} recovered`}
 else{$("kVat").textContent="—";$("kVatN").textContent="VAT-exempt"}
 $("kSave").textContent=eur0(ded*(+st.set.rate));$("kSaveN").textContent=`at your ${Math.round(st.set.rate*100)}% bracket`;
 let labels,key;
 if(st.set.year==="all"){labels=years().slice().reverse();key=d=>labels.indexOf(String(d).slice(0,4))}
 else{labels=MONTHS;key=d=>+String(d).slice(5,7)-1}
 const S=[labels.map(()=>0),labels.map(()=>0),labels.map(()=>0)];
 for(const x of I){const k=key(x.date);if(k>=0)S[0][k]+=net(x)}
 for(const x of E){const k=key(x.date);if(k>=0){S[1][k]+=calc(x).dedAmt;S[2][k]+=+x.total||0}}
 chartData={labels,S};drawChart();
 const cat={};for(const x of E){const r=calc(x);cat[x.cat]=cat[x.cat]||{p:0,d:0};cat[x.cat].p+=+x.total||0;cat[x.cat].d+=r.dedAmt}
 const rows=Object.entries(cat).sort((a,b)=>b[1].p-a[1].p),mx=Math.max(1,...rows.map(r=>r[1].p));
 $("catBars").innerHTML=rows.length?rows.map(([k,v])=>`<div><p><span>${esc(SHORT[k]||k)}</span><span>${eur0(v.p)} <span class="mute">· ${eur0(v.d)} deductible</span></span></p><em><b style="width:${Math.max(2,v.p/mx*100)}%"></b></em></div>`).join(""):`<p class="empty">No expenses in this period yet.</p>`;
 const R=[...E.map(x=>({...x,k:"Expense",name:x.vendor,amt:-(+x.total||0)})),...I.map(x=>({...x,k:"Income",name:x.client,amt:+x.total||0}))].sort((a,b)=>String(b.date).localeCompare(a.date)||b.id-a.id).slice(0,6);
 $("recent").innerHTML=R.length?`<table class="stack"><thead><tr><th>Date</th><th>Name</th><th>Type</th><th class="n">Amount</th></tr></thead><tbody>${R.map(x=>`<tr><td>${esc(x.date)}</td><td>${esc(x.name)}</td><td><span class="chip">${x.k}</span></td><td class="n" style="color:${x.amt<0?"var(--ink)":"var(--green)"}">${x.amt<0?"−":"+"}${eur(Math.abs(x.amt))}</td></tr>`).join("")}</tbody></table>`:`<p class="empty">Nothing yet — scan your first bill or add an invoice you sent.</p>`;
}
let chartData=null;
function drawChart(){
 const svg=$("chart");if(!chartData||svg.closest("[hidden]"))return;
 const W=svg.clientWidth||600,H=svg.clientHeight||280,pl=56,pb=26,pt=10,pr=6;
 const {labels,S}=chartData,mx=Math.max(1,...S.flat());
 const step=10**Math.floor(Math.log10(mx)),nice=[0.25,0.5,1,2,2.5,5,10].map(m=>m*step).find(v=>v*4>=mx)||mx,top=nice*4;
 const y=v=>pt+(H-pt-pb)*(1-v/top),gw=(W-pl-pr)/labels.length,bw=Math.max(2,Math.min(16,(gw-6)/3));
 let g="";
 for(let i=0;i<=4;i++){const v=nice*i,yy=y(v);g+=`<line x1="${pl}" x2="${W-pr}" y1="${yy}" y2="${yy}" stroke="var(--line)"/><text x="${pl-8}" y="${yy+4}" text-anchor="end" font-size="12" fill="var(--mute)">${esc(eur0(v))}</text>`}
 const col=["var(--green)","var(--pink)","var(--sky)"];
 labels.forEach((l,i)=>{
  const x0=pl+i*gw+(gw-bw*3)/2;
  S.forEach((s,j)=>{const h=H-pb-y(s[i]);if(h>0)g+=`<rect x="${x0+j*bw}" y="${y(s[i])}" width="${bw-1}" height="${h}" rx="2" fill="${col[j]}"><title>${esc(l)}: ${esc(eur(s[i]))}</title></rect>`});
  if(gw>22||i%2===0)g+=`<text x="${pl+i*gw+gw/2}" y="${H-8}" text-anchor="middle" font-size="12" fill="var(--mute)">${esc(l)}</text>`;
 });
 svg.setAttribute("viewBox",`0 0 ${W} ${H}`);svg.innerHTML=g;
}
const chartRO=new ResizeObserver(drawChart);chartRO.observe($("chart"));

/* ---------- duplicate check ---------- */
const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g,"");
const sameName=(a,b)=>{a=norm(a);b=norm(b);return !a||!b||a.slice(0,4)===b.slice(0,4)};
function isDup(a,b){
 if(norm(a.inv)&&norm(a.inv)===norm(b.inv)&&sameName(a.vendor||a.client,b.vendor||b.client))return true;
 const na=norm(a.vendor||a.client);
 return !!(a.date&&a.date===b.date&&Math.abs((+a.total||0)-(+b.total||0))<0.005&&+a.total>0&&na&&na===norm(b.vendor||b.client));
}

/* ---------- scan / edit form ---------- */
let mode="exp",editing=null,dupOf=null;
$("cat").innerHTML=CATS.map(c=>`<option value="${c.id}">${esc(c.n)}</option>`).join("");
function setMode(m){
 mode=m;$("tExp").classList.toggle("on",m==="exp");$("tInc").classList.toggle("on",m==="inc");
 for(const e of document.querySelectorAll(".xo"))e.hidden=m!=="exp";
 for(const e of document.querySelectorAll(".xi"))e.hidden=m!=="inc";
 $("lVendor").textContent=m==="exp"?"Vendor":"Client";
 formLabels();preview();checkDup();
}
function formLabels(){
 const w=mode==="exp"?"expense":"income";
 $("formTitle").textContent=(editing?"Edit ":"New ")+w;
 $("saveBtn").textContent=editing?"Save changes":mode==="exp"?"Add to my expenses":"Add to my income";
}
$("tExp").addEventListener("click",()=>{if(!editing)setMode("exp")});
$("tInc").addEventListener("click",()=>{if(!editing)setMode("inc")});
function cur(){
 const o={inv:$("inv").value.trim(),date:$("date").value,total:$("total").value,vat:$("vat").value||0,desc:$("desc").value.trim()};
 if(mode==="exp")return{...o,vendor:$("vendor").value.trim(),pro:$("pro").value,cat:$("cat").value};
 return{...o,client:$("vendor").value.trim()};
}
function preview(){
 const it=cur();
 if(mode==="inc"){
  $("oNet").textContent=it.total?eur(net(it)):"–";$("oCol").textContent=it.total?eur(+it.vat||0):"–";
  $("rule").textContent="Income counts excl. VAT. The VAT you charged is paid to the state.";return;
 }
 if(!it.total){for(const k of["oDed","oVat","oSave"])$(k).textContent="–";$("rule").textContent=(CATS.find(x=>x.id===it.cat)||{}).t||"";return}
 const r=calc(it);
 $("oDed").textContent=eur(r.dedAmt);$("oVat").textContent=eur(r.vatBack);$("oSave").textContent=eur(r.save);
 $("rule").textContent=`${r.c.n}: ${Math.round(r.ded)}% deductible × ${it.pro||0}% professional use. ${r.c.t}`+(st.set.vatStatus==="exempt"?" You are VAT-exempt, so the price incl. VAT counts.":"");
}
const list=()=>mode==="exp"?st.items:st.income;
function checkDup(){
 const it=cur();
 dupOf=it.total||it.inv?list().find(x=>x.id!==editing&&isDup(it,x))||null:null;
 $("dup").hidden=!dupOf;
 if(dupOf){
  const why=norm(it.inv)&&norm(it.inv)===norm(dupOf.inv)?`invoice number ${dupOf.inv}`:"same name, date and amount";
  $("dupMsg").textContent=`Already in your ${mode==="exp"?"expenses":"income"} (${why}): ${dupOf.vendor||dupOf.client||"?"}, ${dupOf.date||"no date"}, ${eur(+dupOf.total)}.`;
 }
 return dupOf;
}
for(const k of ["vendor","date","total","vat","pro","desc","inv"])$(k).addEventListener("input",preview);
for(const k of ["inv","vendor","date","total"])$(k).addEventListener("change",()=>checkDup());
$("cat").addEventListener("change",()=>{const c=CATS.find(x=>x.id===$("cat").value);$("pro").value=c.pro||100;preview()});
let pendingHit=null;
function showRow(m,id){pendingHit=id;const h=m==="exp"?"expenses":"income";if(location.hash.slice(1)===h)route();else location.hash=h}
function hitRow(){
 if(!pendingHit)return;const id=pendingHit;pendingHit=null;
 const tr=document.querySelector(`tr[data-id="${id}"]`);
 if(!tr)return;tr.scrollIntoView({block:"center"});tr.classList.add("hit");
}
$("dupShow").addEventListener("click",()=>{if(dupOf)showRow(mode,dupOf.id)});
$("dupAdd").addEventListener("click",()=>saveItem(true));
function saveItem(force){
 const it=cur();
 if(!it.total){$("status").textContent="Enter or scan a total first.";return}
 if(!force&&checkDup()){$("status").textContent="Not saved — this looks like one already in your list.";$("dup").scrollIntoView({block:"nearest"});return}
 const L=list();
 if(editing){const i=L.findIndex(x=>x.id===editing);if(i>=0)L[i]={...L[i],...it}}
 else L.unshift({...it,id:Date.now()});
 const m=mode,id=editing;save();clearForm();fillYears();
 $("status").textContent=id?"Saved.":m==="exp"?"Added to your expenses. Scan the next bill.":"Added to your income.";
 if(id)showRow(m,id);
}
$("form").addEventListener("submit",e=>{e.preventDefault();saveItem(false)});
function clearForm(){
 $("form").reset();$("pro").value=100;editing=null;dupOf=null;$("dup").hidden=true;
 $("dropInner").innerHTML=`<b>Drop a bill here</b><span class="mute">or choose a file (JPG, PNG, PDF)</span>`;
 formLabels();preview();
}
$("clear").addEventListener("click",()=>{clearForm();$("status").textContent=""});
function edit(m,id){
 const x=(m==="exp"?st.items:st.income).find(x=>x.id===id);if(!x)return;
 clearForm();editing=id;setMode(m);
 $("vendor").value=x.vendor||x.client||"";$("date").value=x.date||"";$("total").value=x.total;$("vat").value=x.vat||0;
 $("inv").value=x.inv||"";$("desc").value=x.desc||"";
 if(m==="exp"){$("cat").value=x.cat;$("pro").value=x.pro}
 formLabels();preview();checkDup();$("status").textContent="";
 location.hash="scan";
}
$("eNew").addEventListener("click",()=>{clearForm();setMode("exp")});
$("iNew").addEventListener("click",()=>{clearForm();setMode("inc")});

/* ---------- tables ---------- */
const monthOpts='<option value="">All months</option>'+MONTHS.map((m,i)=>`<option value="${String(i+1).padStart(2,"0")}">${m}</option>`).join("");
$("eMonth").innerHTML=monthOpts;$("iMonth").innerHTML=monthOpts;
$("eCat").innerHTML+=CATS.map(c=>`<option value="${c.id}">${esc(SHORT[c.id])}</option>`).join("");
let sortE={k:"date",d:-1},sortI={k:"date",d:-1};
const match=(x,q,fields)=>!q||fields.some(f=>norm(x[f]).includes(q));
function sorter(s){return (a,b)=>{const va=s.k==="total"?+a.total||0:String(a[s.k]||""),vb=s.k==="total"?+b.total||0:String(b[s.k]||"");return(va<vb?-1:va>vb?1:b.id-a.id)*s.d}}
const sortBtn=(s,k,label,t)=>`<button type="button" data-sort="${k}" data-t="${t}">${label}${s.k===k?(s.d<0?" ↓":" ↑"):""}</button>`;
function expRows(){
 const q=norm($("eQ").value),c=$("eCat").value,m=$("eMonth").value;
 return st.items.filter(x=>inYear(x.date)&&(!c||x.cat===c)&&(!m||String(x.date).slice(5,7)===m)&&match(x,q,["vendor","desc","inv"])).sort(sorter(sortE));
}
function expTable(){
 const L=expRows();let p=0,d=0,v=0;
 const rows=L.map(x=>{const r=calc(x);p+=+x.total||0;d+=r.dedAmt;v+=r.vatBack;const twin=st.items.some(y=>y.id!==x.id&&isDup(x,y));
  return`<tr data-id="${x.id}"><td>${esc(x.date)}</td><td>${esc(x.vendor)}<br><small class="mute">${esc(x.desc)}${x.inv?" · nr. "+esc(x.inv):""}</small>${twin?'<br><span class="tag">Duplicate?</span>':""}</td><td><span class="chip">${esc(SHORT[x.cat]||x.cat)}</span></td><td class="n">${eur(+x.total)}</td><td class="n">${Math.round(r.ded)}% × ${esc(x.pro)}%</td><td class="n">${eur(r.dedAmt)}</td><td class="n">${eur(r.vatBack)}</td><td class="a"><button class="mini" data-edit="exp" data-id="${x.id}">Edit</button> <button class="mini" data-del="exp" data-id="${x.id}">Delete</button></td></tr>`}).join("");
 $("eSpent").textContent=eur(p);$("eDed").textContent=eur(d);$("eVat").textContent=eur(v);$("eN").textContent=L.length;
 $("eTable").innerHTML=L.length?`<div class="scroll"><table class="stack"><thead><tr><th>${sortBtn(sortE,"date","Date","e")}</th><th>${sortBtn(sortE,"vendor","Vendor","e")}</th><th>Category</th><th class="n">${sortBtn(sortE,"total","Total","e")}</th><th class="n">Rule</th><th class="n">Deductible</th><th class="n">VAT back</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:`<p class="empty">No expenses here yet. <a href="#scan">Scan a bill</a>.</p>`;
 hitRow();
}
function incTable(){
 const q=norm($("iQ").value),m=$("iMonth").value;
 const L=st.income.filter(x=>inYear(x.date)&&(!m||String(x.date).slice(5,7)===m)&&match(x,q,["client","desc","inv"])).sort(sorter(sortI));
 let n=0,v=0;
 const rows=L.map(x=>{n+=net(x);v+=+x.vat||0;const twin=st.income.some(y=>y.id!==x.id&&isDup(x,y));
  return`<tr data-id="${x.id}"><td>${esc(x.date)}</td><td>${esc(x.client)}<br><small class="mute">${esc(x.desc)}${x.inv?" · nr. "+esc(x.inv):""}</small>${twin?'<br><span class="tag">Duplicate?</span>':""}</td><td class="n">${eur(net(x))}</td><td class="n">${eur(+x.vat||0)}</td><td class="n">${eur(+x.total)}</td><td class="a"><button class="mini" data-edit="inc" data-id="${x.id}">Edit</button> <button class="mini" data-del="inc" data-id="${x.id}">Delete</button></td></tr>`}).join("");
 $("iNet").textContent=eur(n);$("iVat").textContent=eur(v);$("iN").textContent=L.length;
 $("iTable").innerHTML=L.length?`<div class="scroll"><table class="stack"><thead><tr><th>${sortBtn(sortI,"date","Date","i")}</th><th>${sortBtn(sortI,"client","Client","i")}</th><th class="n">Excl. VAT</th><th class="n">VAT</th><th class="n">${sortBtn(sortI,"total","Total","i")}</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:`<p class="empty">No income yet. Add the invoices you send to clients to see your profit.</p>`;
 hitRow();
}
for(const id of ["eQ","eCat","eMonth"])$(id).addEventListener("input",expTable);
for(const id of ["iQ","iMonth"])$(id).addEventListener("input",incTable);
document.addEventListener("click",e=>{
 const s=e.target.closest("[data-sort]");
 if(s){const o=s.dataset.t==="e"?sortE:sortI;if(o.k===s.dataset.sort)o.d*=-1;else{o.k=s.dataset.sort;o.d=s.dataset.sort==="date"||s.dataset.sort==="total"?-1:1}render();return}
 const ed=e.target.closest("[data-edit]");if(ed){edit(ed.dataset.edit,+ed.dataset.id);return}
 const del=e.target.closest("[data-del]");
 if(del){const L=del.dataset.del==="exp"?st.items:st.income,i=L.findIndex(x=>x.id===+del.dataset.id);
  if(i>=0&&confirm(`Delete ${L[i].vendor||L[i].client||"this item"} (${eur(+L[i].total)})?`)){L.splice(i,1);save();render()}}
});

/* ---------- files out ---------- */
const native=()=>!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
async function saveFile(name,data,type,statusEl){
 if(native()){
  try{const {Filesystem,Share}=window.Capacitor.Plugins;
   const w=await Filesystem.writeFile({path:name,data,directory:"CACHE",encoding:"utf8"});
   await Share.share({title:name,url:w.uri,dialogTitle:"Save or send the file"});statusEl.textContent="File ready.";
  }catch(e){statusEl.textContent="Couldn't share the file."}
  return;
 }
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 statusEl.textContent="Saved to your Downloads.";
}
function toCSV(){
 const h=["date","invoice_number","vendor","description","category","total_incl_vat","vat","professional_use_pct","deduction_pct","deductible_cost","vat_recoverable"];
 const q=v=>{v=String(v??"");return /[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
 return [h.join(";")].concat(expRows().map(it=>{const r=calc(it);return[it.date,it.inv||"",it.vendor,it.desc,r.c.n,(+it.total).toFixed(2),(+it.vat||0).toFixed(2),it.pro,Math.round(r.ded),r.dedAmt.toFixed(2),r.vatBack.toFixed(2)].map(q).join(";")})).join("\n");
}
$("csv").addEventListener("click",()=>{if(!expRows().length){$("eStatus").textContent="Nothing to export.";return}saveFile(`acontable-expenses-${today()}.csv`,"﻿"+toCSV(),"text/csv",$("eStatus"))});
$("copy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(toCSV().replace(/;/g,"\t"));$("eStatus").textContent="Copied — paste into Excel or Sheets."}catch(e){$("eStatus").textContent="Copy was blocked."}});
$("bak").addEventListener("click",()=>saveFile(`acontable-backup-${today()}.json`,JSON.stringify({app:"acontable",saved:new Date().toISOString(),...st,set:{...st.set,apiKey:""}},null,1),"application/json",$("sStatus")));
$("restore").addEventListener("change",async e=>{
 const f=e.target.files[0];e.target.value="";if(!f)return;
 try{const d=JSON.parse(await f.text());
  if(d.app!=="acontable"||!Array.isArray(d.items))throw 0;
  if(!confirm(`Replace the data on this device with the backup (${d.items.length} expenses, ${(d.income||[]).length} income)?`))return;
  st={set:{...st.set,...d.set,apiKey:st.set.apiKey},items:d.items,income:d.income||[]};save();fillYears();loadSettings();$("sStatus").textContent="Backup restored.";
 }catch(_){$("sStatus").textContent="That file isn't an Acontable backup."}
});

/* ---------- settings ---------- */
function loadSettings(){for(const k of SET_KEYS)$(k).value=st.set[k];$("carCustomWrap").hidden=st.set.carType!=="custom"}
for(const k of SET_KEYS)$(k).addEventListener("input",()=>{st.set[k]=$(k).value.trim();save();$("carCustomWrap").hidden=st.set.carType!=="custom";rulesTable();preview()});
function rulesTable(){$("rulesBody").innerHTML=CATS.map(c=>`<tr><td>${esc(c.n)}</td><td class="n">${c.d==="car"?carPct()+"%":c.d+"%"}</td><td class="n">${c.v===50?"max 50%":c.v+"%"}</td><td>${esc(c.t)}</td></tr>`).join("")}

/* ---------- reading bills ---------- */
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
const PROMPT=m=>`You read a ${m==="exp"?"receipt or invoice the user PAID":"sales invoice the user SENT to a client"}; the user is self-employed in Belgium. It may be in Dutch, French, German or English.
Return ONLY a JSON object with these keys:
"vendor" (${m==="exp"?"shop or company name":"the CLIENT the invoice is addressed to, not the issuer"}), "date" (YYYY-MM-DD or ""), "total" (number, total incl. VAT, in euro),
"vat" (number, total VAT amount; if only rates are shown compute it from the lines: 21%, 12%, 6% or 0%; 0 if none),
"invoice_number" (invoice, ticket or receipt number as printed, "" if none; not the customer number or VAT number),
"description" (max 8 words, what was ${m==="exp"?"bought":"sold"}),
"category" (one id from this list: ${CATS.map(c=>c.id+" = "+c.n).join("; ")}),
"confidence" ("high","medium" or "low").
Hints: restaurants, cafés, brasseries -> resto; fuel stations, EV charging, garages, parking -> car; supermarket food -> private unless clearly office supplies; Proximus, Telenet, Orange, Base -> telecom; SNCB/NMBS, De Lijn, STIB/MIVB, TEC -> travel.
Use dot decimals. If the image is not a receipt or invoice, return {"error":"not a receipt"}.`;
const b64=blob=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(",")[1]);r.onerror=rej;r.readAsDataURL(blob)});
async function readClaude(img){
 let ask=PROMPT(mode);
 if(img.pages>1)ask+=`\nThe document has ${img.pages} pages; some may be advertising, terms or call details. Find the page with the invoice totals and use the final amount ("Montant total", "Totaal te betalen", "Total TVA incl."). The images are pages ${img.used.join(", ")}.`;
 if(img.text)ask+=`\nText layer of the PDF (more exact than the images for numbers):\n${img.text.slice(0,15000)}`;
 const content=[];
 for(const b of img.blobs)content.push({type:"image",source:{type:"base64",media_type:"image/jpeg",data:await b64(b)}});
 content.push({type:"text",text:ask});
 const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),60000);
 let r;
 try{r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",signal:ctl.signal,headers:{"content-type":"application/json","x-api-key":st.set.apiKey,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},
  body:JSON.stringify({model:st.set.model||"claude-sonnet-5-5",max_tokens:800,messages:[{role:"user",content}]})})}finally{clearTimeout(tm)}
 if(!r.ok){const e=new Error("api");e.status=r.status;try{e.detail=(await r.json()).error.message}catch(_){}throw e}
 const j=await r.json(),t=(j.content||[]).filter(x=>x.type==="text").map(x=>x.text).join("");
 return JSON.parse(t.slice(t.indexOf("{"),t.lastIndexOf("}")+1));
}
let ocrWorker=null;
async function readOffline(img){
 let text=img.text;
 if(!text||text.replace(/\s/g,"").length<40){
  if(!window.Tesseract)throw new Error("OCR missing");
  if(!ocrWorker){
   $("status").textContent="Starting the offline reader (first time takes a few seconds)…";
   ocrWorker=await Tesseract.createWorker(["fra","nld","eng"],1,{workerPath:"vendor/tesseract/worker.min.js",corePath:"vendor/tesseract-core",langPath:"vendor/tessdata",gzip:false,
    logger:m=>{if(m.status==="recognizing text")$("status").textContent=`Reading offline… ${Math.round(m.progress*100)}%`}});
  }
  text="";for(const b of img.blobs){const r=await ocrWorker.recognize(b);text+=r.data.text+"\n"}
 }
 return AcParse.parse(text);
}
function fill(v){
 $("vendor").value=v.vendor||"";
 $("date").value=/^\d{4}-\d{2}-\d{2}$/.test(v.date||"")?v.date:"";
 $("total").value=v.total&&isFinite(+v.total)?(+v.total).toFixed(2):"";
 $("vat").value=isFinite(+v.vat)?(+v.vat).toFixed(2):"0.00";
 $("desc").value=v.description||"";$("inv").value=v.invoice_number||"";
 const c=CATS.find(x=>x.id===v.category)||CATS[0];$("cat").value=c.id;$("pro").value=c.pro||100;
 preview();checkDup();
}
async function scan(file){
 editing=null;formLabels();
 $("status").textContent="Preparing…";
 let img;
 try{img=await toInput(file)}catch(e){$("status").textContent="Couldn't open that file. Try a JPG or PNG photo.";return}
 $("dropInner").innerHTML=`<img alt="Your bill" src="${img.url}">`;
 const useClaude=st.set.engine!=="offline"&&st.set.apiKey&&navigator.onLine!==false;
 let note="";
 if(useClaude){
  try{
   $("status").textContent=img.pages>1?`Reading with Claude (pages ${img.used.join(", ")} of ${img.pages})…`:"Reading with Claude…";
   const v=await readClaude(img);
   if(!v||v.error){$("status").textContent="That doesn't look like a bill. Fill in the form by hand if it is one.";return}
   fill(v);
   $("status").textContent=dupOf?"Careful: this one is already in your list.":v.confidence==="low"?"Read, but not sure — please check the amounts.":"Done. Check the fields, then save.";
   return;
  }catch(e){note=e.status===401?"Your API key was refused — check it in Settings. ":e.status===429||e.status===529?"Claude is busy right now. ":e.status===400&&e.detail?`Claude said: ${e.detail}. `:"Couldn't reach Claude. "}
 }
 try{
  const v=await readOffline(img);fill(v);
  $("status").textContent=note+(dupOf?"Careful: this one is already in your list.":v.total?"Read offline — please check the amounts and category.":"Couldn't find a total — type the amounts in the form.");
 }catch(e){$("status").textContent=note+"Couldn't read this bill — type the amounts in the form."}
}

/* ---------- shared with update.js ---------- */
window.AcUI={
 banner(msg,btn,fn){$("updMsg").textContent=msg;$("updBtn").textContent=btn;$("updBtn").onclick=fn;$("upd").hidden=false},
 info(t){$("updInfo").textContent=t},
 onCheck(fn){$("updCheck").onclick=fn}
};
$("ver").textContent="Version "+(window.APP_VERSION||"dev");

loadSettings();fillYears();setMode("exp");route();
}
