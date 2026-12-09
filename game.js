(() => {
"use strict";
const D = window.HKDATA;
const $ = id => document.getElementById(id);
const SAVE_KEY = "hk-outbreak-save-v1";
const META_KEY = "hk-outbreak-meta-v1";
let state = null, candidates = [], rerolls = 1, selected = -1, speed = 1, toastTimer;
const screens = ["start","setup","game","ending"];
const clamp = (n,min=0,max=100)=>Math.max(min,Math.min(max,n));
const rand = n => Math.floor(Math.random()*n);
const pick = arr => arr[rand(arr.length)];
const chance = p => Math.random()*100 < p;
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function showScreen(name){screens.forEach(s=> $("screen-"+s).hidden = s!==name);}
function toast(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2400);}
function save(){if(!state)return;try{localStorage.setItem(SAVE_KEY,JSON.stringify(state));$("save-status").textContent="已儲存 · 本機";}catch(e){$("save-status").textContent="儲存失敗";}}
function getSave(){try{return JSON.parse(localStorage.getItem(SAVE_KEY)||"null");}catch{return null;}}
function getMeta(){try{return JSON.parse(localStorage.getItem(META_KEY)||'{"runs":0,"records":[],"legacy":null,"collections":[]}');}catch{return {runs:0,records:[],legacy:null,collections:[]};}}
function setMeta(m){localStorage.setItem(META_KEY,JSON.stringify(m));}
function generateCandidate(){
  const job=pick(D.jobs), district=D.districts.find(x=>x.name===pick(job.home))||pick(D.districts);
  const ageBand=pick(["15–24","25–44","25–44","25–44","45–59","60+"]);
  const age=ageBand==="15–24"?15+rand(10):ageBand==="25–44"?25+rand(20):ageBand==="45–59"?45+rand(15):60+rand(20);
  const home=pick(D.homes), first=pick(D.firstNames), surname=pick(D.surnames);
  let stamina=age<25?88+rand(13):age<45?78+rand(18):age<60?65+rand(18):48+rand(20);
  stamina=clamp(stamina+job.stamina*5);
  const fitness=age<25?pick(["良好","精銳","頂尖"]):age<45?pick(["一般","良好","精銳"]):age<60?pick(["偏弱","一般","良好"]):pick(["偏弱","一般"]);
  const practical=job.skill>=4?"頂尖":job.skill>=3?"精銳":job.skill>=2?"良好":"一般";
  const adapt=job.adapt>=3?"精銳":job.adapt>=2?"良好":"一般";
  const cash=job.cash*1800+rand(7000);
  return {id:Math.random().toString(36).slice(2),name:surname+first,age,ageBand,job:job.name,jobGroup:job.group,tags:[...job.tags],district:district.name,region:district.region,home,fitness,practical,adapt,cash,stamina,skill:job.skill,adaptScore:job.adapt,density:district.density,terrain:district.terrain,services:district.services,driver:chance(job.group==="運輸"?78:job.group==="專業"?22:8),warning:job.group==="醫療"?6:0};
}
function renderCandidates(){
  $("candidates").innerHTML=candidates.map((c,i)=>`<button class="candidate ${selected===i?"selected":""}" data-candidate="${i}">
    <div class="candidate-top"><span class="candidate-index">0${i+1}</span><span class="candidate-age">${c.age} 歲 · ${c.region}</span></div>
    <h3>${esc(c.name)}</h3><div class="candidate-job">${esc(c.job)}</div>
    <div class="candidate-place">⌖ ${esc(c.district)} · ${esc(c.home)}</div>
    <div class="candidate-skills"><span>體能 ${c.fitness}</span><span>實務 ${c.practical}</span><span>應變 ${c.adapt}</span></div>
    <div class="candidate-tags">${c.tags.map(t=>`<i>${esc(t)}</i>`).join("")}${c.driver?'<i>駕駛能力</i>':""}</div>
    <div class="candidate-cash">初始流動資產 <b>HK$${c.cash.toLocaleString("en-HK")}</b></div>
  </button>`).join("");
  $("start-selected").disabled=selected<0;
}
function makeCandidates(){candidates=[generateCandidate(),generateCandidate(),generateCandidate()];selected=-1;renderCandidates();$("reroll-count").textContent=`第 ${rerolls} 組`;}
function newGame(){
  const c=candidates[selected], meta=getMeta(), diff=$("difficulty").value;
  const startItems={water:12,food:8,medicine:2,fuel:2,battery:2,materials:1,tools:c.skill>=3?1:0,cash:Math.floor(c.cash*.25)};
  if(meta.legacy){startItems.food+=meta.legacy.food||0;startItems.materials+=meta.legacy.materials||0;startItems.water+=meta.legacy.water||0;}
  const mult=diff==="nightmare"?1.5:diff==="hard"?1.2:1;
  state={version:1,player:{...c,health:100,sanity:90,stamina:c.stamina,infection:0,injuries:0},day:1,hour:0,minute:0,phase:"first24",district:c.district,homeDistrict:c.district,homeDefense:10,upgrades:[],inventory:startItems,companions:[],community:0,daysSurvived:0,actionsToday:0,focus:"fortify",difficulty:diff,difficultyMult:mult,outbreak:$("outbreak-time").value,alert:"城市多區出現暴力事件，請留在室內。",journal:[],pendingEvent:null,eventsResolved:0,visited:[c.district],milestones:[],mapRisk:{},cashStatus:"電子支付仍可使用",ending:null,runId:Date.now()};
  log(`爆發於${D.outbreakLabels[state.outbreak]}。你身處${c.district}的${c.home}，緊急訊息開始湧入。`,"alert");
  if(meta.legacy)log("你在住所發現上一代留下的物資與手寫筆記。","good");
  save();showScreen("game");render();
}
function log(text,type="normal"){
  if(!state)return;state.journal.unshift({day:state.day,hour:state.hour,text,type});state.journal=state.journal.slice(0,70);
}
function getItem(k){return state.inventory[k]||0;}
function addItem(k,n){state.inventory[k]=Math.max(0,(state.inventory[k]||0)+n);if(k==="cash")state.inventory[k]=Math.max(0,state.inventory[k]);}
function spend(k,n){if(getItem(k)<n)return false;addItem(k,-n);return true;}
function advanceMinutes(n){let total=state.hour*60+state.minute+n;while(total>=1440){total-=1440;state.day++;}state.hour=Math.floor(total/60);state.minute=total%60;state.phase=state.day===1?"first24":"long";if(state.day>1&&state.hour===0&&state.minute===0)dailyTick();}
function timeLabel(){return `Day ${String(state.day).padStart(2,"0")} · ${String(state.hour).padStart(2,"0")}:${String(state.minute).padStart(2,"0")}`;}
function riskAt(district=state.district){const d=D.districts.find(x=>x.name===district);const elapsed=state.day*2+state.hour/12;return clamp((d?.density||3)*12+elapsed*1.6+(state.difficulty==="nightmare"?18:state.difficulty==="hard"?8:0)-(state.community*1.4),5,95);}
function action(id){
  if(!state||state.ending)return;
  const a=D.actions.find(x=>x.id===id);if(!a)return;
  if(state.player.stamina<a.cost){toast("體力不足，先休息或降低行動強度。");return;}
  state.player.stamina-=a.cost;state.actionsToday++;
  if(id==="secure"){state.homeDefense=clamp(state.homeDefense+7+state.player.skill*2,0,100);advanceMinutes(45);log("你檢查住所出入口及公共位置，防禦能力有所提升。","good");}
  if(id==="scavenge"){scavenge();}
  if(id==="water"){const gain=state.day===1?rand(4)+2:rand(2)+1;addItem("water",gain);advanceMinutes(25);log(`你收集並整理食水，增加 ${gain}L。`,"good");}
  if(id==="rest"){state.player.stamina=clamp(state.player.stamina+28);state.player.sanity=clamp(state.player.sanity+7);advanceMinutes(60);log("你短暫休息並整理物資，體力與精神稍有恢復。","good");}
  if(id==="radio"){advanceMinutes(20);state.alert=pick(["部分地區交通已中斷，避免前往人流密集的交通樞紐。","臨時互助網絡仍在運作，建議先確認消息來源。","供水系統暫時維持，但局部地區可能出現壓力下降。"]);log("你從收音機接收到一段斷續的緊急廣播。","info");maybeEvent("radio");}
  if(id==="community"){advanceMinutes(35);if(chance(55+state.player.adaptScore*7)){state.community++;state.companions.push({name:pick(["林太","阿健","陳先生","May","阿明","周姑娘"]),role:pick(["鄰居","急救員","維修員","街坊"]),trust:1});state.player.sanity=clamp(state.player.sanity+5);log("你成功與街坊建立互助關係。","good");}else{state.player.sanity=clamp(state.player.sanity-2);log("你嘗試聯絡鄰里，但未能得到回應。","normal");}}
  if(id==="travel"){travel();}
  if(id==="craft"){if(spend("materials",1)){state.homeDefense=clamp(state.homeDefense+15);advanceMinutes(55);log("你利用手上材料完成簡易防禦改裝。","good");}else toast("需要五金材料 1 份。");}
  checkSurvival();maybeEvent();checkEnding();save();render();
}
function scavenge(){
  const d=D.districts.find(x=>x.name===state.district), risk=riskAt()*state.difficultyMult;
  advanceMinutes(90);
  const skill=state.player.skill*5+state.player.adaptScore*3;
  const success=clamp(72+skill-(d.density*7)-(risk*.25),12,88);
  if(chance(success)){
    const f=1+rand(3),w=rand(3),m=chance(28)?1:0,mat=chance(25+state.player.skill*5)?1:0;
    addItem("food",f);addItem("water",w);addItem("medicine",m);addItem("materials",mat);
    log(`搜刮有收穫：乾糧 ${f} 份、食水 ${w}L${m?",藥物 1 份":""}${mat?",五金材料 1 份":""}。`,"good");
  }else{state.player.health=clamp(state.player.health-(5+rand(13)));state.player.infection=clamp(state.player.infection+(chance(35)?8:0));state.player.sanity=clamp(state.player.sanity-5);log("搜刮途中遇上混亂，你帶傷撤回，沒有取得足夠物資。","bad");}
  if(chance(risk*.35))maybeEvent("out");
}
function travel(){
  const choices=D.districts.filter(d=>d.name!==state.district);
  const next=pick(choices), risk=riskAt(next.name);
  advanceMinutes(150);
  const penalty=state.player.driver?8:0;
  if(chance(clamp(78+state.player.adaptScore*4+penalty-risk*.45,10,90))){
    state.district=next.name;if(!state.visited.includes(next.name))state.visited.push(next.name);
    log(`你抵達${next.name}。地區環境與可用資源有所不同。`,"good");
  }else{state.player.health=clamp(state.player.health-8);state.player.stamina=clamp(state.player.stamina-8);log(`前往${next.name}的路線受阻，你被迫折返並消耗額外體力。`,"bad");}
}
function maybeEvent(tag){
  if(state.pendingEvent||!chance(state.day===1?28:20))return;
  const possible=D.events.filter(e=>e.tags.includes("any")||(tag&&e.tags.includes(tag))||e.tags.includes(state.day===1?"home":"any"));
  if(!possible.length)return;
  state.pendingEvent=JSON.parse(JSON.stringify(pick(possible)));renderEvent();
}
function renderEvent(){
  const e=state.pendingEvent;
  if(!e){$("event-card").innerHTML='<div class="empty-event">暫時沒有需要你決定的突發事件。<br>留意廣播與周邊動靜。</div>';$("event-count").textContent="等待事件";return;}
  $("event-count").textContent="需要作出決定";
  $("event-card").innerHTML=`<div class="event-kicker">UNEXPECTED INCIDENT · ${timeLabel()}</div><h3>${esc(e.title)}</h3><p>${esc(e.text)}</p><div class="event-choices">${e.choices.map((c,i)=>`<button class="choice" data-choice="${i}"><b>${esc(c.label)}</b><span>${esc(c.desc)}</span></button>`).join("")}</div>`;
}
function resolveEvent(i){
  const e=state.pendingEvent,c=e.choices[i];if(!c)return;
  const skillBonus=c.skill&&state.player.jobGroup==="醫療"?15:0;
  let risk=c.risk||0;
  if(chance(risk+state.difficultyMult*3-skillBonus)){
    state.player.health=clamp(state.player.health-(7+rand(10)));state.player.infection=clamp(state.player.infection+(chance(45)?10:0));
    log(`事件「${e.title}」處理不順，你付出健康代價。`,"bad");
  }else{
    Object.entries(c.effect||{}).forEach(([k,v])=>{
      if(k==="community"){state.community=clamp(state.community+v,0,20);return;}
      if(k==="defense"){state.homeDefense=clamp(state.homeDefense+v,0,100);return;}
      if(k in state.player){state.player[k]=clamp(state.player[k]+v);return;}
      if(k in state.inventory){addItem(k,v);return;}
    });
    log(`你選擇「${c.label}」，事件暫時告一段落。`, "good");
  }
  state.pendingEvent=null;state.eventsResolved++;advanceMinutes(10);checkSurvival();checkEnding();save();render();
}
function dailyTick(){
  state.daysSurvived++;
  const waterUse=state.upgrades.includes("water-storage")?.7:1;
  const foodUse=.85;
  if(!spend("water",waterUse)){state.player.health=clamp(state.player.health-13);state.player.sanity=clamp(state.player.sanity-8);log("食水不足：身體狀況明顯轉差。","bad");}
  if(!spend("food",foodUse)){state.player.health=clamp(state.player.health-9);state.player.sanity=clamp(state.player.sanity-6);log("糧食不足：你開始出現飢餓及疲倦。","bad");}
  state.player.stamina=clamp(state.player.stamina+18);
  if(state.day>=2&&state.day<=4)state.cashStatus="網絡不穩，電子支付及提款逐步受限";
  if(state.day>=5)state.cashStatus="現金效力大幅下降，物資交換成為主流";
  if(state.day>=2&&chance(35))state.alert=pick(["部分地區停水，請節約儲備。","公共交通服務大幅縮減。","夜間外出風險上升，建議結伴行動。","部分社區互助點仍然開放，消息有待核實。"]);
  if(state.focus==="fortify"){state.homeDefense=clamp(state.homeDefense+3);state.player.stamina=clamp(state.player.stamina-5);}
  if(state.focus==="scavenge"){scavengeDaily();}
  if(state.focus==="rest"){state.player.health=clamp(state.player.health+5);state.player.sanity=clamp(state.player.sanity+8);state.player.stamina=clamp(state.player.stamina+12);}
  if(state.focus==="community"&&chance(55)){state.community++;state.player.sanity=clamp(state.player.sanity+3);}
  if(state.focus==="radio"&&chance(60)){state.community=clamp(state.community+1,0,20);log("廣播提供一條新的社區線索。","info");}
  if(state.focus==="explore"&&chance(45)){const d=pick(D.districts);if(!state.visited.includes(d.name)){state.visited.push(d.name);log(`你透過遠距線索標記了${d.name}的可能補給區。`,"info");}}
  const nightRisk=riskAt()*.18+(100-state.homeDefense)*.16;
  if(chance(nightRisk*state.difficultyMult)){const loss=5+rand(12);state.player.health=clamp(state.player.health-loss);state.homeDefense=clamp(state.homeDefense-4);log("夜間出現接近住所的異常聲響，你的防禦受到考驗。","bad");}
  if(state.player.infection>0){state.player.health=clamp(state.player.health-(state.player.infection>60?8:state.player.infection>30?4:1));}
  if(state.day===7||state.day===30||state.day===60||state.day===90){state.milestones.push(`Day ${state.day}`);log(`你已經生存至第 ${state.day} 日。這是一個重要里程。`,"good");}
  if(state.day>=90 && !state.ending) endGame("成功生存");
  checkEnding();
}
function scavengeDaily(){const n=chance(65)?1:0;if(n){addItem("food",1+rand(2));if(chance(50))addItem("water",1);log("今日外出搜刮取得少量補給。","good");}else{state.player.stamina=clamp(state.player.stamina-7);log("今日搜刮沒有明顯收穫。","normal");}}
function advanceDay(){
  if(state.day===1&&state.hour<20){const remain=1440-(state.hour*60+state.minute);advanceMinutes(remain);}
  else advanceMinutes(1440);
  if(state.day>1&&state.day%7===0)maybeEvent();
  checkEnding();save();render();toast("時間已推進 · "+timeLabel());
}
function checkSurvival(){if(state.player.health<=0||state.player.sanity<=0||state.player.infection>=100)endGame("死亡");}
function checkEnding(){
  if(state.day>90){endGame("成功生存");return;}
  if(state.player.health<=0||state.player.sanity<=0||state.player.infection>=100)endGame("死亡");
}
function endGame(type){
  if(state.ending)return;state.ending=type;
  const days=Math.min(90,state.day),meta=getMeta();
  const record={name:state.player.name,days,ending:type,district:state.district,job:state.player.job,stamp:new Date().toISOString(),score:Math.round(days*10+state.player.health+state.player.sanity+state.community*8+state.visited.length*3)};
  meta.runs++;meta.records.unshift(record);meta.records=meta.records.slice(0,30);
  meta.collections=[...new Set([...(meta.collections||[]),type, ...state.visited])];
  meta.legacy={food:Math.min(3,Math.floor(getItem("food")*.2)),water:Math.min(3,Math.floor(getItem("water")*.2)),materials:Math.min(2,Math.floor(getItem("materials")*.25)),defense:Math.floor(state.homeDefense*.1)};
  setMeta(meta);state.record=record;save();showEnding();
}
function showEnding(){
  const r=state.record||{},days=r.days||state.day;
  $("ending-icon").textContent=state.ending==="成功生存"?"✦":"✕";
  $("ending-title").textContent=state.ending==="成功生存"?"你撐過了九十日":"生存紀錄終止";
  $("ending-copy").textContent=state.ending==="成功生存"?"城市仍未恢復秩序，但你已證明自己能在混亂中建立新的生活。這段經歷將成為下一位生還者的起點。":`你在第 ${days} 日結束了這段旅程。你的選擇、物資與據點紀錄已保存，下一位生還者仍有機會延續這段故事。`;
  $("final-stats").innerHTML=[["生存日數",days+" 日"],["探索地區",state.visited.length+" 區"],["互助人數",state.companions.length+" 人"],["事件處理",state.eventsResolved+" 件"]].map(x=>`<div><span>${x[0]}</span><b>${x[1]}</b></div>`).join("");
  $("record-name").textContent=state.player.name+" · "+state.player.job;
  $("record-days").textContent=`SURVIVED ${days} DAYS`;
  $("record-rank").textContent=days>=90?"完成 90 日生存挑戰":`探索 ${state.visited.length} 個地區`;
  showScreen("ending");
}
function render(){
  if(!state)return;
  $("phase-label").textContent=`${timeLabel().toUpperCase()} · ${state.day===1?"首 24 小時":"長期生存"}`;
  $("game-location-title").textContent=`${state.district} · ${state.player.home}`;
  $("player-name").textContent=state.player.name;$("player-job").textContent=state.player.job;
  $("player-age").textContent=state.player.age+" 歲";$("player-district").textContent=state.player.district;$("player-home").textContent=state.player.home;
  $("avatar").textContent=state.player.name.slice(1,2);
  [["health","生命"],["stamina","體力"],["sanity","精神"],["infection","感染風險"]].forEach(([k])=>{$(k+"-value").textContent=Math.round(state.player[k]);$(k+"-bar").style.width=state.player[k]+"%";});
  $("inventory").innerHTML=Object.entries(D.items).map(([k,v])=>`<div class="inventory-item"><span>${v.icon} ${v.name}</span><b>${Number(getItem(k)).toFixed(k==="water"?.1:0)} ${v.unit}</b></div>`).join("");
  const weight=Object.entries(D.items).reduce((s,[k,v])=>s+getItem(k)*v.weight,0);
  $("weight-value").textContent=weight.toFixed(1)+" / 30 kg";
  $("survival-lines").innerHTML=`<div><span>食水消耗</span><b>約 1 L / 日</b></div><div><span>糧食消耗</span><b>約 1 份 / 日</b></div><div><span>支付狀態</span><b>${state.cashStatus}</b></div><div><span>據點防禦</span><b>${Math.round(state.homeDefense)} / 100</b></div>`;
  $("alert-text").textContent=state.alert;$("action-time").textContent=`${timeLabel()} · 今日行動 ${state.actionsToday} 次`;
  $("actions").innerHTML=D.actions.map(a=>`<button class="action-card" data-action="${a.id}"><span class="action-icon">${a.icon}</span><span><b>${a.name}</b><small>${a.desc}</small></span><i>${a.cost}⚡</i></button>`).join("");
  $("journal").innerHTML=state.journal.map(j=>`<div class="journal-entry ${j.type}"><div><b>DAY ${String(j.day).padStart(2,"0")}</b><time>${String(j.hour).padStart(2,"0")}:00</time></div><p>${esc(j.text)}</p></div>`).join("");
  $("companions").innerHTML=state.companions.length?state.companions.map(c=>`<div class="companion"><span class="companion-avatar">${c.name.slice(0,1)}</span><div><b>${esc(c.name)}</b><small>${esc(c.role)} · 信任 ${c.trust}/3</small></div><span class="online-dot"></span></div>`).join(""):'<p class="muted">尚未建立互助關係。</p>';
  $("companion-count").textContent=state.companions.length+" 人";
  $("upgrades").innerHTML=D.upgrades.map(u=>{const done=state.upgrades.includes(u.id),can=Object.entries(u.cost).every(([k,v])=>getItem(k)>=v);return `<div class="upgrade"><div><b>${u.name}</b><small>${u.desc}</small></div><button data-upgrade="${u.id}" ${done||!can?"disabled":""}>${done?"已完成":Object.entries(u.cost).map(([k,v])=>`${D.items[k].name} ${v}`).join("、")}</button></div>`}).join("");
  $("milestones").innerHTML=`<div class="milestone"><b>${state.daysSurvived}</b><span>完整生存日</span></div><div class="milestone"><b>${state.visited.length}</b><span>探索地區</span></div><div class="milestone"><b>${state.eventsResolved}</b><span>處理事件</span></div>`;
  renderMap();renderEvent();
  $("advance-day").disabled=state.day>=90;
  document.querySelectorAll(".speed").forEach(b=>b.classList.toggle("active",Number(b.dataset.speed)===speed));
}
function renderMap(){
  const cols=6;
  $("district-map").innerHTML=D.districts.map((d,i)=>{const r=riskAt(d.name),level=r>70?"danger":r>48?"warn":"safe";return `<button class="map-cell ${level} ${state.district===d.name?"current":""} ${state.visited.includes(d.name)?"visited":""}" data-district="${d.name}" title="${d.name} · 風險 ${Math.round(r)}"><span>${d.name}</span><i>${state.district===d.name?"你":state.visited.includes(d.name)?"✓":""}</i></button>`}).join("");
}
function buyUpgrade(id){
  const u=D.upgrades.find(x=>x.id===id);if(!u||state.upgrades.includes(id))return;
  if(!Object.entries(u.cost).every(([k,v])=>getItem(k)>=v)){toast("物資不足，暫時無法完成改裝。");return;}
  Object.entries(u.cost).forEach(([k,v])=>spend(k,v));state.upgrades.push(id);state.homeDefense=clamp(state.homeDefense+u.defense);
  log(`完成據點改裝：${u.name}。`,"good");save();render();
}
function chooseDistrict(name){if(name===state.district)return;const d=D.districts.find(x=>x.name===name);if(!d)return;const r=riskAt(name);if(!confirm(`前往${name}？\n預估風險：${Math.round(r)}/100\n移動將消耗體力與時間。`))return;state.player.stamina=clamp(state.player.stamina-20);advanceMinutes(120);if(chance(75+state.player.adaptScore*4-r*.4)){state.district=name;if(!state.visited.includes(name))state.visited.push(name);log(`你抵達${name}，開始適應新的環境。`,"good");}else{state.player.health=clamp(state.player.health-9);log("路線受阻，你被迫撤退。","bad");}save();render();}
function openHelp(){
  $("modal-title").textContent="生存手冊";
  $("modal-content").innerHTML=`<h3>基本玩法</h3><p>首 24 小時以短時間行動為主；Day 2 起可設定每日重心並推進時間。每次行動會消耗體力及時間，長期生存則每日消耗食水與糧食。</p><h3>三項生存指標</h3><p><b>生命</b>歸零、<b>精神</b>歸零或<b>感染風險</b>達 100，該局便會結束。感染風險會持續影響健康。</p><h3>資源與改裝</h3><p>透過搜刮取得物資，並在「據點改裝」完成防禦升級。每日重心會影響長期狀態；食水不足的懲罰尤其嚴重。</p><h3>跨局繼承</h3><p>每局結束後，少量剩餘物資會成為下一局的遺產。圖鑑及生存紀錄保存在本機瀏覽器。</p><h3>重要說明</h3><p>遊戲地圖及人口風險為娛樂性抽象模型，不是即時政府資料、導航或緊急應變指引。真實緊急情況請依從香港政府及救援部門指示。</p>`;
  $("modal").hidden=false;
}
function bind(){
  $("new-game").onclick=()=>{rerolls=1;makeCandidates();showScreen("setup");};
  $("back-start").onclick=()=>showScreen("start");
  $("reroll").onclick=()=>{rerolls++;makeCandidates();};
  $("candidates").onclick=e=>{const b=e.target.closest("[data-candidate]");if(b){selected=Number(b.dataset.candidate);renderCandidates();}};
  $("start-selected").onclick=()=>{if(selected>=0)newGame();};
  $("continue-game").onclick=()=>{const s=getSave();if(s&&!s.ending){state=s;showScreen("game");render();}};
  $("actions").onclick=e=>{const b=e.target.closest("[data-action]");if(b)action(b.dataset.action);};
  $("event-card").onclick=e=>{const b=e.target.closest("[data-choice]");if(b)resolveEvent(Number(b.dataset.choice));};
  $("upgrades").onclick=e=>{const b=e.target.closest("[data-upgrade]");if(b)buyUpgrade(b.dataset.upgrade);};
  $("district-map").onclick=e=>{const b=e.target.closest("[data-district]");if(b)chooseDistrict(b.dataset.district);};
  $("focus-select").onchange=e=>{state.focus=e.target.value;save();};
  document.querySelectorAll(".speed").forEach(b=>b.onclick=()=>{speed=Number(b.dataset.speed);document.querySelectorAll(".speed").forEach(x=>x.classList.toggle("active",x===b));});
  $("advance-day").onclick=()=>{for(let i=0;i<speed;i++){if(state.ending||state.day>=90)break;advanceDay();}render();};
  $("save-now").onclick=()=>{save();toast("進度已儲存。");};
  $("restart-btn").onclick=()=>{if(confirm("重新開始會放棄目前這局，確定嗎？")){localStorage.removeItem(SAVE_KEY);state=null;showScreen("start");updateContinue();}};
  $("new-run").onclick=()=>{state=null;rerolls=1;makeCandidates();showScreen("setup");};
  $("share-record").onclick=()=>{const r=state.record;const t=`末日香港｜生存履歷\n${state.player.name}（${state.player.job}）\n生存 ${r.days} 日｜探索 ${state.visited.length} 區｜互助 ${state.companions.length} 人\n結局：${state.ending}`;if(navigator.clipboard?.writeText)navigator.clipboard.writeText(t).then(()=>toast("生存履歷已複製。")).catch(()=>toast(t));else toast(t);};
  $("help-btn").onclick=openHelp;$("modal-close").onclick=()=> $("modal").hidden=true;
  $("modal").onclick=e=>{if(e.target===$("modal"))$("modal").hidden=true;};
  $("sound-toggle").onclick=()=>toast("本版本未加入音效。");
}
function updateContinue(){const s=getSave();$("continue-game").hidden=!(s&&!s.ending);}
function init(){bind();updateContinue();if(getSave())$("save-status").textContent="偵測到本機存檔";showScreen("start");}
init();
})();