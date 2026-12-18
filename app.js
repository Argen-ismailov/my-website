(function(){
"use strict";
const CATS={plumb:"Сантехника",elec:"Электрика",finish:"Отделка",tile:"Плитка",furn:"Сборка мебели",appl:"Бытовая техника"};
const MASTERS=[
 {id:"m1",name:"Азамат Токтогулов",cat:"plumb",reg:"bishkek",dist:"Октябрьский район",rating:4.9,reviews:132,exp:11,from:800,plan:"biz",verified:true,skills:"Смесители, бойлеры, разводка"},
 {id:"m2",name:"Сергей Ким",cat:"elec",reg:"bishkek",dist:"Ленинский район",rating:4.8,reviews:97,exp:14,from:500,plan:"pro",verified:true,skills:"Проводка, щиты, розетки"},
 {id:"m3",name:"Нурлан Абдыкадыров",cat:"tile",reg:"osh-city",dist:"г. Ош",rating:4.9,reviews:61,exp:9,from:900,plan:"pro",verified:true,skills:"Плитка, санузлы под ключ"},
 {id:"m4",name:"Айгерим Садыкова",cat:"finish",reg:"bishkek",dist:"Первомайский район",rating:4.7,reviews:44,exp:6,from:200,plan:"free",verified:true,skills:"Шпаклёвка, покраска, обои"},
 {id:"m5",name:"Бекзат Жумабаев",cat:"furn",reg:"chuy",dist:"Аламединский район (с. Лебединовка)",rating:4.6,reviews:38,exp:5,from:600,plan:"free",verified:false,skills:"Кухни, шкафы-купе"},
 {id:"m6",name:"Игорь Шевченко",cat:"appl",reg:"jalal-abad",dist:"г. Манас (бывш. Джалал-Абад)",rating:4.8,reviews:120,exp:17,from:700,plan:"pro",verified:true,skills:"Стиральные машины, холодильники"},
 {id:"m7",name:"Эрлан Осмонов",cat:"finish",reg:"chuy",dist:"г. Кант",rating:4.5,reviews:22,exp:4,from:250,plan:"free",verified:false,skills:"Ламинат, гипсокартон"},
 {id:"m8",name:"Руслан Исаков",cat:"elec",reg:"issyk-kul",dist:"г. Каракол",rating:4.7,reviews:29,exp:8,from:450,plan:"free",verified:true,skills:"Освещение, тёплый пол"}
];
const PLAN_RANK={biz:2,pro:1,free:0};
const EX_JOBS=[
 {title:"Течёт смеситель на кухне, нужна замена",cat:"plumb",reg:"bishkek",dist:"Октябрьский район",budget:1500,desc:"Смеситель куплен, нужно снять старый и поставить новый. Удобно вечером после 18:00.",phone:"+996 700 00 00 01",highlight:true,ago:"2 ч назад"},
 {title:"Положить плитку в ванной, 6 м²",cat:"tile",reg:"osh-city",dist:"г. Ош",budget:9000,desc:"Стены и пол, плитка 30×60 уже есть. Старую плитку снимать не нужно.",phone:"+996 700 00 00 02",highlight:false,ago:"вчера"},
 {title:"Собрать шкаф-купе из ИКЕА",cat:"furn",reg:"chuy",dist:"Сокулукский район (с. Сокулук)",budget:2500,desc:"Шкаф 2 м, инструкция есть. Желательно в субботу.",phone:"+996 700 00 00 03",highlight:false,ago:"2 дня назад"}
];
const WORKS=[
 {k:"demo",name:"Демонтаж старого покрытия",unit:"м²",base:"floor",price:120,mat:0,speed:30},
 {k:"screed",name:"Стяжка пола",unit:"м²",base:"floor",price:400,mat:350,speed:15},
 {k:"lam",name:"Укладка ламината",unit:"м²",base:"floor",price:300,mat:650,speed:20},
 {k:"tile",name:"Плитка на пол",unit:"м²",base:"floor",price:1000,mat:900,speed:6},
 {k:"putty",name:"Шпаклёвка стен",unit:"м²",base:"walls",price:220,mat:90,speed:25},
 {k:"paint",name:"Покраска стен в 2 слоя",unit:"м²",base:"walls",price:180,mat:110,speed:35},
 {k:"ceil",name:"Натяжной потолок",unit:"м²",base:"floor",price:0,mat:650,speed:40,turnkey:true},
 {k:"socket",name:"Электроточки (розетка, выключатель)",unit:"шт",base:"count",price:500,mat:250,speed:8,def:6},
 {k:"plumbpt",name:"Сантехточки",unit:"шт",base:"count",price:1500,mat:900,speed:3,def:0}
];
const CLASS_K={eco:.75,std:1,prem:1.8};
const TIMES=["09:00","10:30","12:00","14:00","15:30","17:00"];

let jobs=[],jobCat="all",jobsLoaded=false,uid=null,canWrite=false,isAdmin=false,db=null;
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// Административное деление КР: 7 областей, 40 районов, 33 города (вкл. Бишкек и Ош).
// Джалал-Абад переименован в Манас (2025), Гульча получила статус города (2025).
const REGIONS=[
 {id:"bishkek",name:"г. Бишкек",short:"Бишкек",cities:[],districts:["Ленинский район","Октябрьский район","Первомайский район","Свердловский район"]},
 {id:"osh-city",name:"г. Ош",short:"Ош",cities:["г. Ош"],districts:[]},
 {id:"chuy",name:"Чуйская область",short:"Чуйская обл.",cities:["г. Токмок","г. Кара-Балта","г. Кант","г. Кемин","г. Каинды","г. Орловка","г. Шопоков"],
  districts:["Аламединский район (с. Лебединовка)","Жайылский район (г. Кара-Балта)","Кеминский район (г. Кемин)","Московский район (с. Беловодское)","Панфиловский район (г. Каинды)","Сокулукский район (с. Сокулук)","Чуйский район (с. Чуй)","Ысык-Атинский район (г. Кант)"]},
 {id:"issyk-kul",name:"Иссык-Кульская область",short:"Иссык-Кульская обл.",cities:["г. Каракол","г. Балыкчы","г. Чолпон-Ата"],
  districts:["Ак-Суйский район (с. Теплоключенка)","Джети-Огузский район (с. Кызыл-Суу)","Иссык-Кульский район (г. Чолпон-Ата)","Тонский район (с. Боконбаево)","Тюпский район (с. Тюп)"]},
 {id:"naryn",name:"Нарынская область",short:"Нарынская обл.",cities:["г. Нарын"],
  districts:["Ак-Талинский район (с. Баетов)","Ат-Башинский район (с. Ат-Баши)","Джумгальский район (с. Чаек)","Кочкорский район (с. Кочкор)","Нарынский район (г. Нарын)"]},
 {id:"talas",name:"Таласская область",short:"Таласская обл.",cities:["г. Талас"],
  districts:["Бакай-Атинский район (с. Бакай-Ата)","Кара-Бууринский район (с. Кызыл-Адыр)","Манасский район (с. Покровка)","Таласский район (г. Талас)"]},
 {id:"jalal-abad",name:"Джалал-Абадская область",short:"Джалал-Абадская обл.",cities:["г. Манас (бывш. Джалал-Абад)","г. Базар-Коргон","г. Кара-Куль","г. Кербен","г. Кок-Жангак","г. Кочкор-Ата","г. Майлуу-Суу","г. Таш-Кумыр","г. Токтогул"],
  districts:["Аксыйский район (г. Кербен)","Ала-Букинский район (с. Ала-Бука)","Базар-Коргонский район (г. Базар-Коргон)","Ноокенский район (с. Масы)","Сузакский район (с. Сузак)","Тогуз-Тороуский район (с. Казарман)","Токтогульский район (г. Токтогул)","Чаткальский район (с. Каныш-Кыя)"]},
 {id:"osh",name:"Ошская область",short:"Ошская обл.",cities:["г. Кара-Суу","г. Ноокат","г. Узген","г. Гульча"],
  districts:["Алайский район (г. Гульча)","Араванский район (с. Араван)","Кара-Кульджинский район (с. Кара-Кульджа)","Кара-Суйский район (г. Кара-Суу)","Ноокатский район (г. Ноокат)","Узгенский район (г. Узген)","Чон-Алайский район (с. Дароот-Коргон)"]},
 {id:"batken",name:"Баткенская область",short:"Баткенская обл.",cities:["г. Баткен","г. Кызыл-Кия","г. Сулюкта","г. Кадамжай","г. Айдаркен","г. Раззаков (бывш. Исфана)"],
  districts:["Баткенский район (г. Баткен)","Кадамжайский район (с. Пульгон)","Лейлекский район (г. Раззаков)"]}
];
const REG_BY_ID=Object.fromEntries(REGIONS.map(r=>[r.id,r]));
const placeName=p=>p.replace(/\s*\(.*\)$/,"");
const placeLabel=(reg,place)=>{const r=REG_BY_ID[reg];if(!r)return place||"";const p=placeName(place||"");return reg==="osh-city"?"г. Ош":(p?r.short+" · "+p:r.short);};
const placeOptions=reg=>{const r=REG_BY_ID[reg];if(!r)return"";const g=(l,a)=>a.length?`<optgroup label="${l}">${a.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join("")}</optgroup>`:"";return g("Города",r.cities)+g("Районы",r.districts);};
const regionOptions=(all)=>(all?`<option value="all">${all}</option>`:"")+REGIONS.map(r=>`<option value="${r.id}">${esc(r.name)}</option>`).join("");
const som=n=>Math.round(n).toLocaleString("ru-RU")+" сом";
const initials=n=>n.split(" ").map(w=>w[0]).slice(0,2).join("");
function show(el,text,kind){el.hidden=!text;el.textContent=text||"";el.className="msg "+(kind||"ok");}

/* ---------- Router ---------- */
const VIEWS=["home","catalog","board","booking","calc","pricing","admin"];
function route(){
  let v=(location.hash||"#home").slice(1);
  if(!VIEWS.includes(v)) v="home";
  if(v==="admin" && $("#navAdmin").hidden) v="home";
  VIEWS.forEach(x=>{$("#v-"+x).hidden=x!==v;});
  document.querySelectorAll("#nav a").forEach(a=>{if(a.getAttribute("href")==="#"+v)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");});
}
window.addEventListener("hashchange",()=>{route();window.scrollTo(0,0);});

/* ---------- Catalog ---------- */
let catFilter="all";
function masterCard(m){
  const badge=m.plan==="biz"?'<span class="badge pro">Бизнес</span>':m.plan==="pro"?'<span class="badge pro">Про</span>':"";
  return `<article class="card">
    <div class="m-top"><div class="ava" aria-hidden="true">${esc(initials(m.name))}</div>
      <div><h3>${esc(m.name)}</h3><p class="muted" style="font-size:13px">${esc(CATS[m.cat])} · ${esc(placeLabel(m.reg,m.dist))}</p></div></div>
    <div class="badges">${badge}${m.verified?'<span class="badge ok">Документы проверены</span>':""}<span class="badge">Пример</span></div>
    <p style="font-size:14px">${esc(m.skills)}</p>
    <dl class="kv"><dt>Рейтинг</dt><dd><span class="stars">★ ${m.rating.toFixed(1)}</span> <span class="muted">· ${m.reviews} отзывов</span></dd><dt>Стаж</dt><dd class="mono">${m.exp} лет</dd></dl>
    <div class="card-foot"><span class="price">от ${som(m.from)}</span><a class="btn sm" href="#booking" data-book="${m.id}">Записаться</a></div>
  </article>`;
}
function renderCatalog(){
  const q=$("#q").value.trim().toLowerCase(), s=$("#sort").value;
  const rf=$("#regF").value;
  let list=MASTERS.filter(m=>(catFilter==="all"||m.cat===catFilter)&&(rf==="all"||m.reg===rf)&&(!q||(m.name+" "+placeLabel(m.reg,m.dist)+" "+m.skills+" "+CATS[m.cat]).toLowerCase().includes(q)));
  list.sort((a,b)=>s==="price"?a.from-b.from:s==="rating"?b.rating-a.rating:(PLAN_RANK[b.plan]-PLAN_RANK[a.plan])||b.rating-a.rating);
  $("#masters").innerHTML=list.length?list.map(masterCard).join(""):'<p class="note">Никого не нашлось. Сбросьте фильтр или измените запрос.</p>';
}
function chips(el,cur,onPick){
  const all=[["all","Все"],...Object.entries(CATS)];
  el.innerHTML=all.map(([k,v])=>`<button type="button" class="chip" data-k="${k}" aria-pressed="${k===cur}">${v}</button>`).join("");
  el.onclick=e=>{const b=e.target.closest(".chip");if(!b)return;el.querySelectorAll(".chip").forEach(c=>c.setAttribute("aria-pressed",c===b));onPick(b.dataset.k);};
}
chips($("#catChips"),"all",k=>{catFilter=k;renderCatalog();});
$("#q").addEventListener("input",renderCatalog);
$("#sort").addEventListener("change",renderCatalog);
$("#regF").innerHTML=regionOptions("Весь Кыргызстан");
$("#regF").addEventListener("change",renderCatalog);
$("#homeMasters").innerHTML=[...MASTERS].sort((a,b)=>PLAN_RANK[b.plan]-PLAN_RANK[a.plan]||b.rating-a.rating).slice(0,4).map(masterCard).join("");
renderCatalog();
document.addEventListener("click",e=>{const a=e.target.closest("[data-book]");if(a){$("#bMaster").value=a.dataset.book;onMaster();}});

/* ---------- Selects ---------- */
const catOpts=Object.entries(CATS).map(([k,v])=>`<option value="${k}">${v}</option>`).join("");
$("#jCat").innerHTML=catOpts; $("#aCat").innerHTML=catOpts;
$("#jReg").innerHTML=regionOptions();
const fillDist=()=>{$("#jDist").innerHTML=placeOptions($("#jReg").value);};
$("#jReg").addEventListener("change",fillDist);fillDist();
$("#jobReg").innerHTML=regionOptions("Весь Кыргызстан");
$("#bMaster").innerHTML=MASTERS.map(m=>`<option value="${m.id}">${esc(m.name)} — ${esc(CATS[m.cat])}</option>`).join("");

/* ---------- Calculator ---------- */
let cls="std";
$("#works").innerHTML=WORKS.map(w=>`<label class="work"><input type="checkbox" id="w-${w.k}" ${["lam","putty","paint","socket"].includes(w.k)?"checked":""}>
  <span>${esc(w.name)}<small>${w.turnkey?"под ключ, ":""}${w.price?som(w.price)+" / "+w.unit+" работа":som(w.mat)+" / "+w.unit}</small></span>
  ${w.base==="count"?`<input type="number" id="q-${w.k}" min="0" max="200" value="${w.def}" aria-label="Количество, ${w.unit}">`:`<span class="mono muted" id="q-${w.k}" style="text-align:right;font-size:13px"></span>`}</label>`).join("");
function compute(inp){
  const floor=Math.max(0,+inp.area||0), h=Math.max(0,+inp.h||0);
  const walls=floor>0?4*Math.sqrt(floor)*h*0.85:0; // минус ~15% на окна и двери
  const k=CLASS_K[inp.cls]||1; let work=0,mat=0,days=0; const lines=[];
  WORKS.forEach(w=>{
    if(!inp.on[w.k]) return;
    const qty=w.base==="floor"?floor:w.base==="walls"?walls:Math.max(0,+inp.count[w.k]||0);
    if(!qty) return;
    const wc=w.price*qty, mc=w.mat*qty*(w.turnkey?1:k);
    work+=w.turnkey?mc:wc; mat+=w.turnkey?0:mc; days+=qty/w.speed;
    lines.push({name:w.name,qty,unit:w.unit,sum:wc+mc});
  });
  return {floor,walls,work,mat,total:work+mat,days:Math.max(lines.length?1:0,Math.ceil(days)),lines};
}
let lastCalc=null;
function renderCalc(){
  const on={},count={};
  WORKS.forEach(w=>{on[w.k]=$("#w-"+w.k).checked; if(w.base==="count")count[w.k]=$("#q-"+w.k).value;});
  const r=compute({area:$("#cArea").value,h:$("#cH").value,cls,on,count}); lastCalc=r;
  WORKS.forEach(w=>{if(w.base!=="count")$("#q-"+w.k).textContent=(w.base==="floor"?r.floor:r.walls).toFixed(1)+" м²";});
  $("#cTotal").innerHTML=r.total?esc(Math.round(r.total).toLocaleString("ru-RU"))+" <small>сом</small>":"0 <small>сом</small>";
  $("#cWork").textContent=som(r.work); $("#cMat").textContent=som(r.mat);
  $("#cDays").textContent=r.days?r.days+" "+(r.days%10===1&&r.days%100!==11?"день":(r.days%10>=2&&r.days%10<=4&&(r.days%100<10||r.days%100>=20))?"дня":"дней"):"—";
  $("#cLines").innerHTML=r.lines.map(l=>`<tr><td>${esc(l.name)} · ${l.unit==="шт"?l.qty:l.qty.toFixed(1)} ${l.unit}</td><td>${som(l.sum)}</td></tr>`).join("")||'<tr><td>Отметьте работы слева</td><td></td></tr>';
}
$("#v-calc").addEventListener("input",renderCalc);
$("#cClass").onclick=e=>{const b=e.target.closest("button");if(!b)return;cls=b.dataset.v;$("#cClass").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b));renderCalc();};
$("#cToBoard").onclick=()=>{
  if(!lastCalc||!lastCalc.lines.length)return;
  $("#jTitle").value=`Ремонт комнаты ${lastCalc.floor} м²`;
  $("#jCat").value="finish";
  $("#jDesc").value="Работы: "+lastCalc.lines.map(l=>l.name.toLowerCase()).join(", ")+". Смета калькулятора: "+som(lastCalc.total)+".";
  $("#jBudget").value=Math.round(lastCalc.work/100)*100;
  location.hash="#board";
};
renderCalc();

/* ---------- Booking UI ---------- */
let bDate=null,bTime=null,slotsTaken=new Set();
const days=[];{const d=new Date();for(let i=1;days.length<7;i++){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate()+i);days.push(x);}}
const iso=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const slotId=(m,d,t)=>`${m}_${d}_${t.replace(":","")}`;
function renderDays(){
  $("#days").innerHTML=days.map(d=>{const sun=d.getDay()===0;return `<button type="button" class="day" data-d="${iso(d)}" ${sun?"disabled":""} aria-pressed="${bDate===iso(d)}">${d.toLocaleDateString("ru-RU",{weekday:"short"})}<b>${d.getDate()}</b></button>`;}).join("");
}
function renderSlots(){
  const m=$("#bMaster").value;
  if(!bDate){$("#slots").innerHTML="";$("#slotNote").textContent="Сначала выберите день. Воскресенье — выходной.";return;}
  $("#slots").innerHTML=TIMES.map(t=>{const taken=slotsTaken.has(slotId(m,bDate,t));return `<button type="button" class="slot" data-t="${t}" ${taken?"disabled":""} aria-pressed="${bTime===t&&!taken}">${t}</button>`;}).join("");
  const free=TIMES.filter(t=>!slotsTaken.has(slotId(m,bDate,t))).length;
  $("#slotNote").textContent=free?`Свободно ${free} из ${TIMES.length} окон, каждое — 1,5 часа.`:"На этот день всё занято, выберите другой.";
}
function renderSummary(){
  const m=MASTERS.find(x=>x.id===$("#bMaster").value);
  const ok=bDate&&bTime&&!slotsTaken.has(slotId(m.id,bDate,bTime));
  $("#bSummary").textContent=ok?`${m.name}, ${new Date(bDate+"T00:00").toLocaleDateString("ru-RU",{weekday:"long",day:"numeric",month:"long"})}, ${bTime}`:"Выберите день и время слева.";
  $("#bSubmit").disabled=!ok||!canWrite;
}
function onMaster(){
  const m=MASTERS.find(x=>x.id===$("#bMaster").value);
  $("#bMasterInfo").textContent=`${CATS[m.cat]} · ${placeLabel(m.reg,m.dist)} · ★ ${m.rating.toFixed(1)} · выезд от ${som(m.from)}`;
  bTime=null;renderSlots();renderSummary();
}
$("#bMaster").addEventListener("change",onMaster);
$("#days").onclick=e=>{const b=e.target.closest(".day");if(!b||b.disabled)return;bDate=b.dataset.d;bTime=null;renderDays();renderSlots();renderSummary();};
$("#slots").onclick=e=>{const b=e.target.closest(".slot");if(!b||b.disabled)return;bTime=b.dataset.t;renderSlots();renderSummary();};
renderDays();onMaster();

/* ---------- Board UI ---------- */
function ago(ts){const m=Math.round((Date.now()-ts)/60000);if(m<1)return"только что";if(m<60)return m+" мин назад";const h=Math.round(m/60);if(h<24)return h+" ч назад";const d=Math.round(h/24);return d===1?"вчера":d+" дн. назад";}
function jobCard(j,ex,id){
  return `<article class="card job ${j.highlight?"hl":""} ${ex?"ex":""}">
    <div class="badges"><span class="badge">${esc(CATS[j.cat]||"Другое")}</span>${j.highlight?'<span class="badge pro">Выделено</span>':""}${ex?'<span class="badge">Пример</span>':""}</div>
    <h3>${esc(j.title)}</h3>
    ${j.desc?`<p style="font-size:14px">${esc(j.desc)}</p>`:""}
    <div class="meta"><span>${esc(placeLabel(j.reg,j.dist))}</span><span>${ex?esc(j.ago):esc(ago(j.createdAt))}</span></div>
    <div class="card-foot"><span class="price">${j.budget?"до "+som(j.budget):"бюджет по договорённости"}</span>
      <span class="phone"><code>${esc(j.phone)}</code><button type="button" class="btn ghost sm" data-copy="${esc(j.phone)}">Копировать</button>
      ${!ex&&id&&(isAdmin||myKeys[id])?`<button type="button" class="btn ghost sm" data-del="${esc(id)}">Удалить</button>`:""}</span></div>
  </article>`;
}
function renderJobs(){
  const jr=$("#jobReg").value;
  const list=jobs.filter(d=>(jobCat==="all"||d.data.cat===jobCat)&&(jr==="all"||d.data.reg===jr)).sort((a,b)=>(b.data.highlight?1:0)-(a.data.highlight?1:0)||b.data.createdAt-a.data.createdAt);
  $("#jobs").innerHTML=list.map(d=>jobCard(d.data,false,d.id)).join("");
  const showEx=jobsLoaded&&jobs.length===0||!db;
  $("#exWrap").hidden=!showEx;
  $("#exJobs").innerHTML=EX_JOBS.filter(j=>(jobCat==="all"||j.cat===jobCat)&&(jr==="all"||j.reg===jr)).map(j=>jobCard(j,true)).join("");
  if(jobsLoaded&&jobs.length&&!list.length) $("#jobs").innerHTML='<p class="note">По этому фильтру заявок пока нет.</p>';
  if(isAdmin){$("#sJobs").textContent=jobs.length;$("#sHl").textContent=jobs.filter(d=>d.data.highlight).length;}
}
chips($("#jobChips"),"all",k=>{jobCat=k;renderJobs();});
$("#jobReg").addEventListener("change",renderJobs);

/* ---------- Локальный API ---------- */
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d;}catch(_){return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}}};
let adminToken=null; try{adminToken=sessionStorage.getItem("adminToken");}catch(_){}
let myKeys=store.get("myJobKeys",{});      // id заявки → ключ удаления
let myBookings=store.get("myBookings",[]);  // мои записи на этом устройстве
async function apiCall(method,url,body,extra){
  const h={"Content-Type":"application/json",...(extra||{})};
  if(adminToken)h["X-Admin-Token"]=adminToken;
  const r=await fetch(url,{method,headers:h,body:body?JSON.stringify(body):undefined});
  const data=await r.json().catch(()=>({}));
  if(!r.ok)throw {status:r.status,message:data.error||"Ошибка сервера"};
  return data;
}

document.addEventListener("click",async e=>{
  const c=e.target.closest("[data-copy]");
  if(c){try{await navigator.clipboard.writeText(c.dataset.copy);c.textContent="Скопировано";}catch(_){const code=c.previousElementSibling;const r=document.createRange();r.selectNodeContents(code);const s=getSelection();s.removeAllRanges();s.addRange(r);c.textContent="Выделено";}setTimeout(()=>c.textContent="Копировать",1600);}
  const d=e.target.closest("[data-del]");
  if(d){if(d.dataset.armed){d.disabled=true;try{await apiCall("DELETE","/api/jobs/"+d.dataset.del,null,{"X-Delete-Key":myKeys[d.dataset.del]||""});delete myKeys[d.dataset.del];store.set("myJobKeys",myKeys);loadJobs();}catch(_){d.disabled=false;d.textContent="Не удалось";}}else{d.dataset.armed="1";d.textContent="Точно удалить?";setTimeout(()=>{if(d.isConnected){delete d.dataset.armed;d.textContent="Удалить";}},3000);}}
  const f=e.target.closest("[data-free]");
  if(f){f.disabled=true;try{await apiCall("DELETE","/api/admin/bookings/"+f.dataset.free);loadSlots();loadAdmin();}catch(_){f.disabled=false;f.textContent="Не удалось";}}
});

function setFormsWritable(ok,reason){
  canWrite=ok;
  ["#jSubmit","#aSubmit"].forEach(s=>$(s).disabled=!ok);
  renderSummary();
  if(!ok){["#jMsg","#bMsg","#aMsg"].forEach(m=>show($(m),reason,"bad"));}
  else{["#jMsg","#bMsg","#aMsg"].forEach(m=>{if($(m).classList.contains("bad"))$(m).hidden=true;});}
}
const validPhone=p=>/^[+\d][\d\s()-]{8,}$/.test(p.trim());

$("#jobForm").addEventListener("submit",async e=>{
  e.preventDefault(); if(!canWrite) return;
  const t=$("#jTitle").value.trim(),p=$("#jPhone").value.trim();
  if(t.length<5) return show($("#jMsg"),"Опишите задачу хотя бы в нескольких словах.","bad");
  if(!validPhone(p)) return show($("#jMsg"),"Укажите телефон полностью, например +996 555 12 34 56.","bad");
  $("#jSubmit").disabled=true;
  try{
    const r=await apiCall("POST","/api/jobs",{title:t,cat:$("#jCat").value,reg:$("#jReg").value,dist:$("#jDist").value,desc:$("#jDesc").value,budget:$("#jBudget").value,phone:p,highlight:$("#jHl").checked});
    myKeys[r.id]=r.deleteKey; store.set("myJobKeys",myKeys);
    $("#jobForm").reset(); show($("#jMsg"),"Заявка опубликована. Мастера увидят её на доске.","ok");
    loadJobs();
  }catch(err){show($("#jMsg"),err.message||"Не удалось опубликовать. Проверьте, что сервер запущен.","bad");}
  $("#jSubmit").disabled=false;
});

$("#bookForm").addEventListener("submit",async e=>{
  e.preventDefault(); if(!canWrite) return;
  const name=$("#bName").value.trim(),phone=$("#bPhone").value.trim(),m=$("#bMaster").value;
  if(!name) return show($("#bMsg"),"Укажите имя, чтобы мастер знал, к кому ехать.","bad");
  if(!validPhone(phone)) return show($("#bMsg"),"Укажите телефон полностью.","bad");
  $("#bSubmit").disabled=true;
  try{
    await apiCall("POST","/api/bookings",{master:m,date:bDate,time:bTime,name,phone,addr:$("#bAddr").value,task:$("#bTask").value});
    myBookings.push({master:m,date:bDate,time:bTime}); myBookings=myBookings.slice(-50); store.set("myBookings",myBookings);
    show($("#bMsg"),"Время закреплено за вами. Мастер перезвонит для подтверждения.","ok");
    $("#bTask").value=""; bTime=null; renderMine();
  }catch(err){show($("#bMsg"),err.message||"Не удалось записаться. Попробуйте ещё раз.","bad");}
  await loadSlots(); renderSummary();
});

$("#appForm").addEventListener("submit",async e=>{
  e.preventDefault(); if(!canWrite) return;
  const n=$("#aName").value.trim(),p=$("#aPhone").value.trim();
  if(!n) return show($("#aMsg"),"Укажите имя.","bad");
  if(!validPhone(p)) return show($("#aMsg"),"Укажите телефон полностью.","bad");
  $("#aSubmit").disabled=true;
  try{await apiCall("POST","/api/applications",{name:n,phone:p,cat:$("#aCat").value,plan:$("#aPlan").value,about:$("#aAbout").value});
    $("#appForm").reset(); show($("#aMsg"),"Анкета отправлена. Владелец сервиса свяжется с вами для подключения тарифа.","ok");}
  catch(err){show($("#aMsg"),err.message||"Не удалось отправить анкету.","bad");}
  $("#aSubmit").disabled=false;
});

/* ---------- Загрузка данных ---------- */
async function loadJobs(){
  try{
    const list=await apiCall("GET","/api/jobs");
    jobs=list.map(j=>({id:j.id,data:j})); db="server"; jobsLoaded=true; $("#jobsStatus").hidden=true;
    if(!canWrite)setFormsWritable(true);
  }catch(_){
    jobsLoaded=true; $("#jobsStatus").hidden=false;
    $("#jobsStatus").textContent="Сервер не отвечает. Запустите его командой npm start и обновите страницу.";
    setFormsWritable(false,"Сервер не запущен — отправка недоступна.");
  }
  renderJobs();
}
async function loadSlots(){
  try{slotsTaken=new Set(await apiCall("GET","/api/slots"));}catch(_){}
  renderSlots();renderSummary();
}
function renderMine(){
  $("#mineWrap").hidden=!myBookings.length;
  $("#mine").innerHTML=myBookings.slice().reverse().map(i=>{const m=MASTERS.find(x=>x.id===i.master);return `<li><span>${esc(m?m.name:i.master)}</span><span class="mono">${esc(i.date.split("-").reverse().join("."))} · ${esc(i.time)}</span></li>`;}).join("");
}

/* ---------- Кабинет владельца ---------- */
async function loadAdmin(){
  if(!adminToken)return;
  try{
    const [bk,apps]=await Promise.all([apiCall("GET","/api/admin/bookings"),apiCall("GET","/api/admin/applications")]);
    isAdmin=true; $("#navAdmin").hidden=false; $("#adminLogin").hidden=true; $("#adminOut").hidden=false;
    $("#sBook").textContent=bk.length; $("#sApp").textContent=apps.length;
    $("#admBook").innerHTML=bk.length?bk.map(i=>{const m=MASTERS.find(x=>x.id===i.master);return `<div class="item"><div><b>${esc(i.name)}</b> → ${esc(m?m.name:i.master)}<br><span class="muted">${esc(i.addr||"адрес не указан")}${i.task?" · "+esc(i.task):""}</span></div><div style="text-align:right"><span class="mono">${esc(i.date.split("-").reverse().join("."))} ${esc(i.time)}</span><br><code class="mono">${esc(i.phone)}</code><br><button type="button" class="btn ghost sm" data-free="${esc(i.id)}">Освободить время</button></div></div>`;}).join(""):'<p class="note">Записей пока нет. Они появятся, когда клиенты выберут время в «Онлайн-записи».</p>';
    $("#admApp").innerHTML=apps.length?apps.map(a=>`<div class="item"><div><b>${esc(a.name)}</b> · ${esc(CATS[a.cat]||"")}<br><span class="muted">${esc(a.about||"")}</span></div><div style="text-align:right"><span class="badge pro">${esc(a.plan)}</span><br><code class="mono">${esc(a.phone)}</code></div></div>`).join(""):'<p class="note">Анкет пока нет. Мастера отправляют их в разделе «Тарифы».</p>';
    renderJobs(); route();
  }catch(err){
    if(err.status===401){adminToken=null;try{sessionStorage.removeItem("adminToken");}catch(_){}isAdmin=false;$("#navAdmin").hidden=true;$("#adminLogin").hidden=false;$("#adminOut").hidden=true;renderJobs();}
  }
}
$("#adminForm").addEventListener("submit",async e=>{
  e.preventDefault();
  try{const r=await apiCall("POST","/api/admin/login",{password:$("#adminPass").value});
    adminToken=r.token;try{sessionStorage.setItem("adminToken",r.token);}catch(_){}
    $("#adminPass").value="";$("#adminErr").hidden=true;await loadAdmin();location.hash="#admin";}
  catch(err){show($("#adminErr"),err.message||"Не удалось войти.","bad");}
});
$("#adminOut").onclick=()=>{adminToken=null;try{sessionStorage.removeItem("adminToken");}catch(_){}isAdmin=false;$("#navAdmin").hidden=true;$("#adminLogin").hidden=false;$("#adminOut").hidden=true;renderJobs();location.hash="#home";};

/* ---------- Старт ---------- */
route(); renderMine();
loadJobs(); loadSlots(); loadAdmin();
setInterval(()=>{if(document.visibilityState==="visible"){loadJobs();loadSlots();if(isAdmin)loadAdmin();}},15000);
})();
