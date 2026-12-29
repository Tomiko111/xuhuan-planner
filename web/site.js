"use strict";
(()=>{
const E=Growth,$=id=>document.getElementById(id),page=document.body.dataset.page;
const icons={
 repo:'<circle cx="6" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M6 7.5v9M18 7.5v1c0 6-12 2-12 8"/>',
 feedback:'<path d="M5 3.5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-6.5 4v-16a2 2 0 0 1 1.5-2zM8 8.5h8M8 12.5h5"/>',
 video:'<rect x="2.5" y="6" width="19" height="15" rx="3.5"/><path d="m7 2 4 4m6-4-4 4m-3 4v7l6-3.5z"/>',
 edit:'<path d="M15.2 5.1 19 9m-15.7 12 4.9-1.3L21 6.9a2 2 0 0 0 0-2.8L19.9 3a2 2 0 0 0-2.8 0L4.3 15.8z"/>',
 book:'<path d="M3 4.5Q8 3 12 6q4-3 9-1.5V20q-5-1.5-9 1-4-2.5-9-1zM12 6v15"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4m8-4v4M3 10h18m-13 5h2m4 0h2m-8 3h2"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M4 16H3V6q0-3 3-3h10v2"/>',
 stack:'<path d="m12 3 10 5-10 5L2 8zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
 live:'<circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M7.5 7.5a6.3 6.3 0 0 0 0 9m9 0a6.3 6.3 0 0 0 0-9M4.5 4.5a10.6 10.6 0 0 0 0 15m15 0a10.6 10.6 0 0 0 0-15"/>',
 gym:'<g transform="rotate(-40 12 12)"><path d="M7 10h10v4H7zM3 6h4v12H3zm14 0h4v12h-4zM1 10v4m22-4v4"/></g>',
 moon:'<path d="M21 14A9 9 0 1 1 10 3a8.7 8.7 0 0 0 11 11Z"/><path d="M17 3v6m-3-3h6"/>',
 cycle:'<path d="M4 10a8 8 0 0 1 14-4l2 3m0-5v5h-5m5 5A8 8 0 0 1 6 18l-2-3m0 5v-5h5"/>',
 spark:'<path d="M9 4c0 5-3 8-7 8 4 0 7 3 7 8 0-5 3-8 7-8-4 0-7-3-7-8Zm9-2v6m-3-3h6m-2 10v5m-2.5-2.5h5"/>',
 reset:'<path d="M4 10a8.5 8.5 0 1 1 .6 6M4 4v6h6"/>',
 undo:'<path d="m9 4-5 5 5 5M5 9h9c8 0 8 11 0 11H9"/>',
 group:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a7 6 0 0 1 14 0v2m0-18a4 4 0 0 1 0 8m2 3q4 1 4 7"/>',
 shield:'<path d="M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6"/>'
};
const icon=name=>`<svg class="ico" aria-hidden="true" viewBox="0 0 24 24">${icons[name]}</svg>`;
const nav=(key,title,i)=>`<a href="${key==="guide"?"index.html":"plan.html"}" ${key===page?'aria-current="page"':''}>${icon(i)}${title}</a>`;
$("top").innerHTML=`<div class="topinner"><a class="brand" href="index.html"><img src="logo.svg" alt=""><strong>虚环</strong><span>养成助手</span></a>
<nav aria-label="主导航">${nav("guide","养成速查","book")}${nav("plan","实时排班","calendar")}</nav>
<div class="projectLinks" role="group" aria-label="项目与帮助">
  <a href="https://github.com/Tomiko111/xuhuan-planner" target="_blank" rel="noopener noreferrer">${icon("repo")}GitHub 项目</a>
  <a href="https://github.com/Tomiko111/xuhuan-planner/issues" target="_blank" rel="noopener noreferrer">${icon("feedback")}问题反馈</a>
  <a href="https://www.bilibili.com/video/BV1bNSJzLE3j" target="_blank" rel="noopener noreferrer">${icon("video")}B 站视频</a>
</div>
${page==="plan"?'<button type="button" id="share" class="btn soft end">'+icon("copy")+'进度与隐私</button>':'<a class="end ghost btn" href="plan.html" id="resume"></a>'}</div>`;
document.querySelectorAll("[data-icon]").forEach(q=>q.insertAdjacentHTML("afterbegin",icon(q.dataset.icon)));
document.querySelector("footer").innerHTML=page==="plan"?'<span id="disk">v1.4.8 · 进度保存在当前浏览器。用「进度与隐私」转移或清除。</span><a href="index.html">查看速查</a>':'<span>虚环 · 非官方养成工具　v1.4.8</span><a href="plan.html">进入实时排班</a>';
const key="xh.plan.v2",prefs="xh.guide.v1",names=["无","小播","中播","大播"],C=[[1,"单核"],[2,"双核"]],K=[[1,"小播"],[2,"中播"],[3,"大播"]];
const esc=v=>String(v).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
let teamNames=E.examples.slice();
const num=i=>teamNames[i],raw=p=>p.join(" / "),who=x=>E.tag(x,{team:teamNames});
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
function group(id,opts,click){
  const box=$(id);
  box.innerHTML=opts.map(([v,s])=>`<button type="button" value="${v}" aria-pressed="false">${esc(s)}</button>`).join("");
  box.querySelectorAll("button").forEach(b=>b.onclick=()=>click(+b.value));
}
const select=(id,value,disabled=false)=>$(id).querySelectorAll("button").forEach(b=>{b.setAttribute("aria-pressed",String(+b.value===value));b.disabled=disabled});
let timer;
function note(s){$("toast").textContent=s;clearTimeout(timer);timer=setTimeout(()=>$("toast").textContent="",3600)}
function readProgress(){
  const saved=read(key);
  // Earlier builds persisted an automatic true even before the final round.
  // Keep the old pressure setting for confirmed days, then verify action order.
  if(saved&&!saved.usesRushOptIn){
    for(const item of [saved.state,...(Array.isArray(saved.past)?saved.past:[])]){
      if(item?.sim?.finalRush===true&&!item.phase){
        item.sim.finalRush=false;
        item.lock=null;
      }
    }
  }
  if(saved?.state){
    const fixed=E.recoverActions(saved.state);
    if(fixed!==saved.state&&page==="plan")note(recoveryNote(fixed));
    saved.state=fixed;
  }
  if(Array.isArray(saved?.past))saved.past=saved.past.map(E.recoverActions);
  return saved;
}
function recoveryNote(o){
  return o.phase?"已移除旧进度中直播满压后的训练，请核对属性。":"旧进度含满压后安排的工作，已回到当天白天，请重新确认。";
}
const storage=readProgress();
if(E.valid(storage?.state)&&!storage.state.forming)teamNames=E.team(storage.state);
if(page==="guide"){
  reference(esc);const r=read(prefs);
  let n=E.valid(storage?.state)?storage.state.n:r?.n===1?1:2;
  const resume=()=>{const o=readProgress()?.state;$("resume").textContent=!E.valid(o)?"打开排班":o.forming?"继续组队":o.complete?"查看本关结果":o.match||o.directMatch?"继续第 "+E.calendar(o).r+" 轮比赛":`继续第 ${o.day} 养成日`};
  resume();window.addEventListener("pageshow",resume);
  function art(){
    const paths=Array.from({length:50},(_,i)=>`<ellipse rx="${172+i*.86}" ry="${52+i*.96}" transform="rotate(${-25+i*.26})" opacity="${.1+.10*Math.sin(i/15)}" stroke="url(#sweep)" stroke-width="1.3"/>`).join("");
    const ticks=Array.from({length:90},(_,i)=>`<path transform="rotate(${i*4})" d="M0 -166v${i%5?3:8}" stroke="#9bc4ff" opacity=".45"/>`).join("");
    $("orbit").innerHTML=`<svg viewBox="0 0 700 300" preserveAspectRatio="xMidYMid slice" fill="none">
    <defs><linearGradient id="sweep" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#5677ec"/><stop offset=".48" stop-color="#8c7fff"/><stop offset=".8" stop-color="#65ffce"/><stop offset="1" stop-color="#0cbcbc"/></linearGradient>
    <radialGradient id="bloom"><stop stop-color="#3a97cb" stop-opacity=".44"/><stop offset=".7" stop-color="#084c75" stop-opacity=".22"/><stop offset="1" stop-color="#1e374a" stop-opacity="0"/></radialGradient>
    <radialGradient id="orb" cx="35%" cy="12%" r="90%"><stop stop-color="#eafffe"/><stop offset=".14" stop-color="#72e7ee"/><stop offset=".47" stop-color="#3b74df"/><stop offset=".78" stop-color="#32386c"/><stop offset="1" stop-color="#15162f"/></radialGradient>
    <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#a5d3ff" opacity=".20"/></pattern>
    <filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="5"/></filter>
    </defs><path d="M0 0H700V300H0z" fill="url(#dots)"/><g transform="translate(441 155)">
    <circle r="300" fill="url(#bloom)"/><circle r="204" stroke="#5589b6" opacity=".25"/><circle r="184" stroke="#77c9de" opacity=".24" stroke-dasharray="2 9"/>
    ${ticks}<circle r="128" stroke="#6ba7d3" opacity=".43"/><circle r="122" stroke="#53d2bd" stroke-width="4" stroke-dasharray="92 181 73 460" opacity=".75"/>
    <g transform="rotate(-23)"><ellipse rx="286" ry="75" stroke="#92b0e3" stroke-dasharray="4 7" opacity=".45"/><ellipse rx="265" ry="67" stroke="url(#sweep)" stroke-width="1.5"/></g>
    ${paths}<circle r="84" fill="#6897ff" opacity=".13" filter="url(#glow)"/><circle r="77" stroke="#b2ffed" stroke-width="1.5" fill="url(#orb)"/>
    <g transform="rotate(-23)"><path d="M-223 0A223 74 0 0 0 223 0" stroke="url(#sweep)" stroke-width="13" opacity=".5" filter="url(#glow)"/><path d="M-223 0A223 74 0 0 0 223 0" stroke="url(#sweep)" stroke-width="5"/><path d="M-198 0A198 59 0 0 0 198 0" stroke="#dcffff" opacity=".92" stroke-width="1.6"/><path d="M-260 0A260 42 0 0 0 260 0" stroke="#8fffea" opacity=".68" stroke-width="1.2"/></g>
    ${[[-188,97,"#99f4e4"],[180,-82,"#aab5ff"],[85,95,"#7ce5ce"],[-107,-68,"#bc9cff"]].map(([x,y,f])=>`<g transform="translate(${x} ${y})"><circle r="7" fill="${f}" filter="url(#glow)"/><circle r="4.5" fill="${f}"/><circle r="10" stroke="${f}" opacity=".6"/></g>`).join("")}
    <path d="M137-99v35m-17-17h34m-294 138h16m-8-8v16M-202-69v14m-7-7h14" stroke="#cefff8" opacity=".9"/></g></svg>`;
  }
  function safeGuide(sample){
    const box=$("guideActor"),slot=+box.value||0;
    box.replaceChildren(...teamNames.map((name,i)=>new Option(name,i)));box.value=slot;
    function show(){
      const i=+box.value,live=E.liveCost(sample,i),train=E.trainCost(sample,i);
      $("guideRates").textContent=`直播 +${live}　训练 +${train}　情绪管理 −${E.relief(sample,i)}。按行动前约会减压后的数值判断。`;
      const bands=[];
      for(let p=0;p<100;p++){
        const key=E.canAct(p,5,false,sample,i)?"both":E.canAct(p,4,false,sample,i)?(E.canAct(p,1,false,sample,i)?"one":"live"):E.canAct(p,1,false,sample,i)?"train":"rest";
        if(key===bands.at(-1)?.key)bands.at(-1).end=p;else bands.push({key,start:p,end:p});
      }
      const labels={both:["safe","stack","可直播＋训练","两项合计增加 "+(live+train)],one:["cool","gym","训练或直播","二选一，也可休息"],live:["amber","live","只直播或休息","训练会达到压力上限"],train:["amber","gym","只训练或休息","直播会达到压力上限"],rest:["hot","moon","安排休息","白天减 30，晚上仍可减压"]};
      $("safeRanges").innerHTML=bands.map(({key,start,end})=>{
        const [cls,ico,title,tip]=labels[key];
        return `<article class="${cls}"><div><strong>${start===end?start:start+" – "+end}</strong>${icon(ico)}</div><b>${title}</b><small>${tip}</small></article>`;
      }).join("");
      const limit=99-live;
      const rule=limit<0?"直播就会满压，不能加练。":`行动前压力不超过 ${limit} 时可以直播后加练。`;
      $("rushGuide").textContent=(sample.sim.finalRush?
        E.rushAllowed(sample,i)?"末轮已允许该队员满压。"+rule:"该队员未勾选允许满压，末轮也按上方安全范围安排。":
        "末轮冲刺默认关闭。开启后可逐人勾选。允许满压的队员先直播、再训练。"+rule)+
        "已满 100 只能休息，已有禁训仍然有效。";
    }
    box.onchange=show;show();
  }
  function guide(){
    select("gn",n);write(prefs,{n});
    const previous=readProgress()?.state,cores=E.valid(previous)?(previous.cores||[0,1]):[0,1];
    teamNames=E.valid(previous)&&!previous.forming?E.team(previous):E.examples.slice();
    const old=E.valid(previous)?previous:null,len=E.span(old),rounds=old?.sim?.rounds||5;
    const sample=E.initial(),rows=[],counts=[0,0,0];
    const t=old?.talk??56;
    Object.assign(sample,{n,cores,talk:t,nextTalk:t});
    Object.assign(sample.sim,{rounds,daysPerRound:len,finalRush:old?.sim?.finalRush===true,liveCost:old?.sim?.liveCost??20,trainCost:old?.sim?.trainCost??30});
    if(old?.sim&&!old.forming)sample.sim.people.forEach((p,i)=>{
      const person=old.sim.people[i];
      Object.assign(p,{t:person.t,focus:person.focus??"will",rushAllowed:person.rushAllowed,liveCost:person.liveCost,trainCost:person.trainCost,relief:E.relief(old,i)});
    });
    safeGuide(sample);
    const byMask=m=>E.I.filter(i=>m&E.bits[i]).map(i=>esc(num(i))).join("<br>")||"—";
    for(let d=1;d<=Math.min(20,rounds*len);d++){
      sample.day=d;
      const z=E.plan(sample)[0],groups=trainingGroups(z,sample);
      groups.forEach((m,k)=>counts[k]+=E.num[m]);
      rows.push({d,z,groups});sample.p=E.after(z.end,E.calendar(sample).last);
      sample.ban=E.nextBan(sample,z.day);
    }
    const used=[0,1,2].filter(k=>counts[k]);
    $("sumbase").innerHTML=`<strong>${rows.length} 个养成日示例 · ${used.map(k=>E.kinds[k]+" "+counts[k]+" 次").join("、")}</strong><br>每轮养成 ${len} 天，随后比赛一天。示例按当前训练增量、零晨压开局和每日小播计算。<br>${E.leaders(sample).map(i=>esc(num(i))+" · "+E.focusFor(sample,i).label).join("　")}`;
    const cols=["养成日","直播",...used.map(k=>E.kinds[k]),"休息","情绪管理"];
    $("routine").classList.toggle("threeTrain",used.length===3);
    $("routine").innerHTML='<div class="rrow header">'+cols.map(v=>"<span>"+v+"</span>").join("")+"</div>"+
      rows.map(({d,z,groups})=>`<div class="rrow ${(d-1)%len?"":"first"}">`+
      ["第 "+d+" 天",byMask(z.L),...used.map(k=>byMask(groups[k])),byMask(15&~(z.L|z.T)),esc(num(z.h))].map((v,l)=>`<span data-col="${cols[l]}" class="${l===0?"topic":l===1?"l":""}">${v}</span>`).join("")+"</div>").join("");
    if(previous?.forming)$("sumbase").prepend("队伍未满，以下使用示例角色。",document.createElement("br"));
    $("guideTip").textContent=(len*rounds>20?"仅示例前 20 个养成日。":"")+"表中不含比赛日。示例按情绪管理和赛后全员减 10 计算，末轮遵循当前的冲刺设置。";
  }
  art();group("gn",C,v=>{n=v;guide()});guide();
  window.addEventListener("pageshow",()=>{const cur=read(key)?.state;if(E.valid(cur)){teamNames=E.team(cur);n=cur.n;guide()}});
  return;
}
function trainingGroups(z,o){
  const groups=[0,0,0];
  E.actions(z,o).forEach((job,i)=>{if(job&3)groups[E.trainingKind(job)]|=E.bits[i]});
  return groups;
}
let state=E.valid(storage?.state)?storage.state:E.initial(),past=Array.isArray(storage?.past)?storage.past.filter(E.valid).slice(-30):[],days;
function loadProgress(raw){
  let recovered=false;
  const value=Transfer.decode(raw,E,()=>{recovered=true});
  if(JSON.stringify(state)!==JSON.stringify(value))push();
  state=value;
  note(recovered?recoveryNote(value):"进度已载入 · 关卡第 "+E.currentDate(value)+" 天");
}
function restoreLink(){
  if(!location.hash.startsWith("#p="))return;
  const h=location.hash;
  try{history.replaceState(null,"",location.pathname+location.search)}catch{}
  try{loadProgress(h)}catch{note("进度不完整，已保留本机进度")}
}
function save(){
  past=past.slice(-30);
  if(!write(key,{state,past,usesRushOptIn:true}))$("disk").textContent="浏览器未能保存。可复制进度链接继续使用。";
}
function push(){past.push(JSON.parse(JSON.stringify(state)))}
function modal(title,msg,ok,callback,url){
  $("mtitle").textContent=title;$("mtext").textContent=msg;
  $("address").hidden=!url;$("address").value=url||"";
  $("cancel").hidden=!!url;$("cancel").onclick=()=>$("modal").close();
  $("confirm").textContent=ok;$("confirm").onclick=()=>{$("modal").close();callback()};
  $("modal").showModal();if(url)$("address").select();
}
function chooseStart(el){
  el.replaceChildren(...E.dates(state.sim.rounds,E.span(state)).map(d=>new Option(d.label,String(d.calendar))));
  el.value="1";
}
let dateChoice=1,typingDay=false;
function pickDate(value){
  dateChoice=value;
  const d=E.dates(state.sim.rounds,E.span(state))[value-1];
  for(const button of $("dateChoices").querySelectorAll("button"))button.setAttribute("aria-pressed",String(+button.value===value));
  $("dateSelection").textContent=d.label+" · "+(state.phase&&!d.match?"夜晚":"白天");
  $("applyDay").disabled=value===E.currentDate(state);
}
function showCalendar(){
  if(state.complete)return;
  const now=E.currentDate(state),grid=$("dateChoices");grid.replaceChildren();
  const len=E.span(state);
  grid.classList.toggle("variableDates",len!==2);
  grid.classList.toggle("fourDayDates",len===3);
  $("dateHelp").textContent=state.phase?(state.match?"比赛已开始，可改到其他轮的比赛日，结算结果由你确认。":"已锁定白天安排。切换养成日时，保留夜晚的实际压力和活动。"):`每轮有 ${len} 个养成日和 1 个比赛日，每 ${len+1} 天比赛一次。`;
  for(const d of E.dates(state.sim.rounds,len)){
    if(d.slot===1){
      const head=document.createElement("span");head.textContent="第 "+d.r+" 轮";grid.append(head);
    }
    const button=document.createElement("button");
    button.type="button";button.value=d.calendar;button.className=d.match?"pickMatch":"pickGrow";
    button.disabled=!!state.phase&&(d.match!==!!state.match);
    button.setAttribute("aria-label",d.label);
    if(d.calendar===now)button.setAttribute("aria-current","date");
    const label=document.createElement("b"),hint=document.createElement("small");
    label.textContent="第 "+d.calendar+" 天";hint.textContent=d.match?"比赛日":"养成日 "+d.day;
    button.append(label,hint);button.onclick=()=>pickDate(d.calendar);grid.append(button);
  }
  pickDate(now);$("calendarDialog").showModal();
}
$("setDay").onclick=$("midStart").onclick=showCalendar;
$("closeDates").onclick=$("cancelDates").onclick=()=>$("calendarDialog").close();
$("applyDay").onclick=()=>{
  const next=E.setDate(state,dateChoice);
  if(next===state)return;
  if(!E.valid(next)){$("dateHelp").textContent="该日期无法沿用已锁定的行动，请先撤回到白天再调整日期。";return}
  push();state=next;$("calendarDialog").close();refresh();bring();
  note("已切换到关卡第 "+dateChoice+" 天，其他数据已保留");
};
function change(k,v){
  if(state[k]===v)return;
  if(state.phase)return;
  if(k==="n")push();
  state.lock=null;
  state[k]=v;
  if(k==="k"){state.s="?";state.w=state.logicBonus=state.g=0}
  refresh();
}
function editableNumber(id,value,blank=false){
  const q=$(id);
  if(blank&&value===0&&document.activeElement!==q){q.value="";return}
  if(q.valueAsNumber!==value&&!(blank&&value===0&&!q.value))q.value=value;
}
function renderRates(o,skip){
  const night=!!o.phase,s=o.sim;
  $("pressureSettings").hidden=night;
  const names={liveCost:"直播压力",trainCost:"训练压力",relief:"情绪管理减压"};
  let individual=0;
  for(const i of E.I){
    $("costName"+i).textContent=num(i);
    if(s.people[i].liveCost!==undefined||s.people[i].trainCost!==undefined)individual++;
  }
  for(const q of document.querySelectorAll("[data-rate]")){
    const {rate,actor}=q.dataset,personal=actor!==undefined;
    const i=Number(actor),isNight=q.classList.contains("nightRate");
    q.disabled=night!==isNight;
    const v=rate==="relief"?E.relief(o,i):personal?s.people[i][rate]:s[rate];
    if(personal){
      q.setAttribute("aria-label",num(i)+" "+names[rate]);
      if(rate!=="relief"){
        q.placeholder=String(s[rate]);q.classList.toggle("specific",v!==undefined);
      }
    }
    if(!skip||document.activeElement!==q){
      if(v===undefined)q.value="";
      else editableNumber(q.id,v);
    }
    for(const b of q.parentElement.querySelectorAll("[data-inc]")){
      const up=+b.dataset.inc>0;
      b.disabled=q.disabled||(up?v>=100:v<=0);
      if(personal)b.setAttribute("aria-label",num(i)+" "+names[rate]+(up?"加一":"减一"));
    }
  }
  const expanded=!$("rateDetails").hidden;
  $("rateToggle").textContent=(expanded?"收起":"按队员调整")+(individual?" · "+individual+" 人":"");
  $("rateToggle").setAttribute("aria-expanded",String(expanded));
  $("costCount").textContent=individual?individual+" 人单独设置了行动压力":"四人均跟随全队";
  $("inheritCosts").disabled=!individual;
}
function rateLabel(o){
  const values=E.I.map(i=>E.relief(o,i,true));
  return values.every(v=>v===values[0])?"情绪管理 −"+values[0]:"情绪管理按个人设置";
}
let editingRate=null;
function changeRate(q){
  const {rate,actor}=q.dataset,person=actor!==undefined;
  const target=person?state.sim.people[Number(actor)]:state.sim;
  const amount=q.value===""?undefined:q.valueAsNumber;
  if(target[rate]!==amount){
    if(editingRate!==q)push();
    editingRate=document.activeElement===q?q:null;
    if(amount===undefined)delete target[rate];else target[rate]=amount;
    if(!state.phase)state.lock=null;
  }
  refresh(true);
}
function inputError(){
  const q=[$("daysPerRound"),$("day"),...document.querySelectorAll("[data-rate]"),...E.I.flatMap(i=>[$("p"+i),$("actual"+i)]),...["w","logicBonus","g","need"].map($)].find(v=>!v.disabled&&!v.validity.valid);
  if(q?.id==="daysPerRound")return "每轮养成日请填 1～99 的整数。";
  if(q?.dataset.rate)return "压力和减压量请填 0～100 的整数。";
  return !q?"":q.id==="day"?`请输入 1 至 ${E.totalDays(state)} 的养成日。`:q.id.startsWith("p")||q.id.startsWith("actual")?"压力须为 0～100 的整数。":"属性份数必须为非负数。";
}
function alertText(value){
  $("status").textContent=value;$("status").hidden=!value;
}
function enable(z){
  $("buttons").querySelectorAll("button").forEach(b=>b.disabled=!z);
  $("share").disabled=!z;
}
function receive(q){
  if(q.disabled)return;
  if(!q.validity.valid){
    alertText(inputError());enable(false);$("recommend").hidden=$("preview").hidden=true;
    $("squad").querySelectorAll(".do,.press,.nightval").forEach(x=>x.textContent="—");
    $("safety").textContent="等待输入";
    return;
  }
  const v=q.value===""?0:q.valueAsNumber;
  if(q.id==="daysPerRound"){
    const next=E.setLength(state,v);
    if(next!==state){
      push();const prev=E.calendar(state);state=next;
      if(prev.j>v)note("本轮天数缩短，已定位到本轮最后一个养成日，其他数值不变");
    }
    refresh();return;
  }
  if(q.dataset.rate){changeRate(q);return}
  if(q.id.startsWith("actual")){state.eve.actual[Number(q.id.slice(-1))]=v;state.eve.target=-1;refresh(true)}
  else if(q.id.startsWith("p")){state.lock=null;state.p[Number(q.id[1])]=v;refresh(true)}
  else if(q.id==="day"){
    if(v!==state.day){
      const typing=document.activeElement===q;
      if(!typing||!typingDay)push();
      typingDay=typing;
      state=E.setDate(state,E.calendar(v,E.span(state)).day);
    }
    refresh(true);
  }
  else {state.lock=null;state[q.id]=v;refresh(true)}
}
function button(title,type,fn){
  const b=document.createElement("button");b.className="btn "+type;b.textContent=title;b.onclick=fn;$("buttons").append(b);
}
function stage(){
  if(inputError()||!days)return;
  push();state=E.lock(state,days);refresh();bring();
}
function bring(){
  if(innerWidth<921)document.querySelector(state.phase&&!state.match?".result":".plantop").scrollIntoView({block:"start"});
}
function go(won){
  if(state.complete||state.forming||(!state.directMatch&&(inputError()||!days||days[0].pending)))return;
  const played=!!(state.match||state.directMatch);
  push();state=E.advance(state,days?.[0],won);refresh();bring();
  note(state.complete?"本关养成已结束":"已进入第 "+state.day+" 养成日"+(played?(won?" · 全员减 10":" · 未减压"):""));
}
const chip=(s,k)=>`<span class="chip ${k}">${s}</span>`;
const actionText=label=>esc(label).replace("＋","＋<wbr>");
function pick(i){
  if(state.phase||inputError())return;
  const p=state.p[i],pins=(state.pins||E.automatic()).slice(),old=pins[i];
  pins[i]=-1;
  const auto=E.plan({...state,pins});
  const suggested=auto?E.actions(auto[0],state,pins)[i]:-1;
  $("editTitle").textContent=num(i)+" 的白天安排";
  const cap=state.noStream?"已勾选「今日不开播」":(state.sim.shows.length?"本场":names[state.k])+"最多 "+(state.sim.shows.length?state.sim.limit:state.k)+" 人";
  $("editNote").textContent=`${E.isCore(state,i)?"核心":"辅助"}　晨压 ${p}　·　直播 +${E.liveCost(state,i)}　训练 +${E.trainCost(state,i)}　·　${cap}`;
  const rush=E.canRushFor(state,i),start=E.actionStart(state,i);
  const caution=start>=100?"已满压，只能休息。":start+E.liveCost(state,i)>=100?"直播后压力会达到 100，不能再训练。":
    "先直播再训练，直播后须低于 100 才能加练。";
  $("editHelp").textContent=(state.date&&state.before&&(state.pick===-1||state.pick===i)?`按行动前约会减压后 ${start} 计算，自动约会仅一人抵扣。`:"")+
    caution+(rush?"该队员可在最后一项行动满压。":E.finalRound(state)&&state.sim.finalRush?"该队员未勾选允许满压，白天须低于 100。":"白天压力须低于 100。");
  const box=$("editChoices");box.replaceChildren();
  const options=[-1,0,4,1,5,3,7,2,6];
  for(const code of options){
    const action=code===-1?suggested:code,forecast=action<0?null:code===-1?auto[0].day[i]:E.forecastAction(state,i,action);
    const btn=document.createElement("button");
    btn.type="button";btn.dataset.action=String(code);btn.setAttribute("aria-pressed",String(old===code));
    const main=code===-1?(old===-1?"自动推荐":"恢复自动") : E.labels[code];
    const hint=code===-1?(suggested<0?"等待其他队员调整":E.labels[suggested]):"";
    const noTrain=code>0&&(code&3)&&state.ban?.[i]>0;
    const noLive=state.noStream&&code>=4;
    const stopped=code>0&&forecast===null;
    btn.disabled=code>=0&&(stopped||!rush&&forecast>=100||noTrain||noLive);
    btn.innerHTML=`<span class="optiontext"><b>${actionText(main)}</b>${hint?"<span>"+actionText(hint)+"</span>":""}</span><span class="optionvalue">${forecast===null?"—":forecast}</span>`;
    if(stopped){
      btn.querySelector(".optionvalue").textContent="满压";
      btn.title=start>=100?"已满压，不能安排工作":"先直播会满压，不能接着训练";
    }
    if(noTrain)btn.querySelector(".optionvalue").textContent="禁训";
    if(noLive)btn.querySelector(".optionvalue").textContent="停播";
    if(forecast>=80)btn.querySelector(".optionvalue").classList.add("high");
    if(rush&&forecast===100&&!btn.disabled)btn.querySelector(".optionvalue").title="末轮冲刺 · 压力封顶 100";
    btn.onclick=()=>{
      $("picker").close();
      if(code!==old){
        push();pins[i]=code;state.pins=pins;state.lock=null;refresh();
      }
      $("edit"+i)?.focus({preventScroll:true});
    };
    box.append(btn);
  }
  $("picker").showModal();
}
$("closePicker").onclick=()=>$("picker").close();
$("picker").addEventListener("click",e=>{
  const q=$("picker").getBoundingClientRect();
  if(e.target===$("picker")&&(e.clientX<q.left||e.clientX>q.right||e.clientY<q.top||e.clientY>q.bottom))$("picker").close();
});
$("clearPins").onclick=()=>{push();state.pins=E.automatic();state.lock=null;refresh();note("已恢复今日自动推荐")};
function drawTable(z){
  const C=E.core(state),pins=state.pins||E.automatic(),codes=z?E.actions(z,state,pins):pins;
  for(const i of E.I){
    const b=E.bits[i],ix=num(i),x=$("row"+i);
    const night=state.phase===1,core=!!(C&b);
    x.querySelector(".member").className="member"+(core?" core":"");
    x.querySelector(".member b").textContent=ix;
    x.querySelector(".role").textContent=(core?"核心":"辅助")+(state.ban?.[i]?" · 禁训"+state.ban[i]+"天":"");
    x.querySelector(".member").title=state.notes?.[i]||"";
    $("p"+i).disabled=night;$("actual"+i).disabled=!night;
    $("p"+i).setAttribute("aria-label",ix+" 晨压");
    $("actual"+i).setAttribute("aria-label",ix+" 实际压力");
    const aPress=night?state.eve.actual[i]:0;
    x.querySelectorAll(".morning [data-inc],.actualBox [data-inc]").forEach(q=>{
      const isAfter=q.parentElement.classList.contains("actualBox"),v=isAfter?aPress:state.p[i];
      q.disabled=isAfter!==night||(+q.dataset.inc>0?v>=100:v===0);
      q.setAttribute("aria-label",ix+(isAfter?"实际压力":"晨压")+(+q.dataset.inc>0?"增加":"减少")+Math.abs(q.dataset.inc));
    });
    const diff=night?aPress-(z.adjusted||z.day)[i]:0;
    x.querySelector(".actualBox").classList.toggle("changed",!!diff);
    const code=codes[i],v=code<0?null:night&&z?.adjusted?z.adjusted[i]:z?z.day[i]:E.forecastAction(state,i,code),manual=pins[i]>=0;
    const display=code<0?"自动补位":E.labels[code];
    const cell=x.querySelector(".do");
    cell.replaceChildren();
    if(night){
      if(code&4)cell.insertAdjacentHTML("beforeend",chip("直播","live"));
      if(code&3)cell.insertAdjacentHTML("beforeend",chip(E.labels[code&3],["","will","per","logic"][code&3]));
      if(!code)cell.insertAdjacentHTML("beforeend",chip("休息","rest"));
    }else{
      const edit=document.createElement("button");
      const invalid=code>=0&&(v===null||v>=100&&!E.canRushFor(state,i));
      edit.className="editday"+(manual?" pinned":"")+(invalid?" invalid":"");
      edit.id="edit"+i;edit.type="button";edit.setAttribute("aria-haspopup","dialog");
      edit.setAttribute("aria-label",`修改 ${ix} 白天安排，${manual?"手动指定":"自动推荐"}，${display}`);
      edit.innerHTML=`<span class="edittitle">${actionText(display)}</span><small>${manual?"手动":"自动"}</small>${icon("edit")}`;
      edit.onclick=()=>pick(i);cell.append(edit);
    }
    const c=v>=90?"hot":v>=70?"amber":v>40?"cool":"safe";
    x.querySelector(".press").innerHTML=v===null?"—":`<div class="meter ${c}"><i style="width:${Math.min(100,v)}%"></i></div><b class="${c}">${v}</b>`;
    const a=x.querySelector(".nightval");
    a.textContent=z?z.end[i]:"—";a.classList.toggle("talked",!!z&&z.end[i]<(z.actual||z.day)[i]);
  }
}
function initNight(){
  $("rateToggle").onclick=()=>{$("rateDetails").hidden=!$("rateDetails").hidden;renderRates(state,true)};
  $("inheritCosts").onclick=()=>{
    push();
    for(const p of state.sim.people){delete p.liveCost;delete p.trainCost}
    state.lock=null;refresh();
  };
  group("method",[[0,"情绪管理"],[1,"夜聊大会"],[2,"奇迹杯"]],v=>{
    if(!state.phase||v===state.eve.mode||v===1&&!state.sim.considerGroup||v===2&&!state.sim.considerCup)return;
    state.eve.mode=v;state.eve.lucky=-1;refresh();
  });
  for(const [key,mode] of [["considerGroup",1],["considerCup",2]]){
    $(key).onchange=()=>{
      if(!state.phase)return;
      const enabled=$(key).checked;state.sim[key]=enabled;
      if(!enabled){
        if(state.eve.mode===mode)state.eve.mode=0;
        if(mode===1)state.eve.lucky=-1;
        else{state.eve.cupWin=null;state.eve.cupWho=-1}
      }
      refresh();
    };
  }
  group("groupExtra",E.groupExtras.map(v=>[v,"−"+v]),v=>{
    if(!state.phase||state.eve.mode!==1||state.sim.groupExtra===v)return;
    push();state.sim.groupExtra=v;refresh();
  });
  group("cupResult",[[1,"胜利 · MVP −70"],[0,"失败 · SVP −50"]],v=>{
    if(state.eve.cupWin!==!!v){state.eve.cupWin=!!v;state.eve.cupWho=-1;refresh()}
  });
  for(const [id,k] of [["manager","target"],["lucky","lucky"],["cupWho","cupWho"]]){
    $(id).onchange=()=>{
      state.eve[k]=+$(id).value;
      refresh();
    };
  }
  $("noStream").onchange=()=>{
    const off=$("noStream").checked,hasLive=state.pins?.some(v=>v>=4);
    push();state=E.setNoStream(state,off);refresh();
    if(off&&hasLive)note("已取消指定直播，原有训练保留，只直播的队员恢复自动。");
  };
  $("finalRush").onchange=()=>{
    if(state.phase||!E.finalRound(state))return;
    push();state.sim.finalRush=$("finalRush").checked;state.lock=null;refresh();
  };
  function selectRushMembers(indices,allowed){
    if(state.phase||!state.sim.finalRush||!E.finalRound(state))return;
    push();
    for(const i of indices)state.sim.people[i].rushAllowed=allowed;
    state.lock=null;refresh();
  }
  $("rushAll").onclick=()=>selectRushMembers(E.I,true);
  $("rushNone").onclick=()=>selectRushMembers(E.I,false);
  for(const i of E.I){
    const label=document.createElement("label"),box=document.createElement("input");
    box.id="rushMember"+i;box.type="checkbox";
    box.onchange=()=>selectRushMembers([i],box.checked);
    label.append(box,document.createElement("span"));
    $("rushChoices").append(label);
  }
  $("date").onchange=()=>{push();state.date=$("date").checked;state.pick=-1;state.lock=null;refresh()};
  $("dateWhen").onchange=()=>{state.before=$("dateWhen").value==="before";state.lock=null;refresh()};
  $("dateWho").onchange=()=>{state.pick=+$("dateWho").value;state.lock=null;refresh()};
  group("planRange",[[0,"今明两天"],[1,"本轮剩余"]],value=>{
    if(!!value===!!state.sim.fullRound||inputError())return;
    push();state.sim.fullRound=!!value;
    if(!state.phase)state.lock=null;
    refresh();
  });
  $("viewPlan").onclick=()=>{
    $("preview").focus({preventScroll:true});
    $("preview").scrollIntoView({block:"start"});
  };
  $("rounds").onchange=()=>{
    const r=+$("rounds").value;
    if(r*E.span(state)<state.day){$("rounds").value=state.sim.rounds;note("请先将养成日调到第 "+r*E.span(state)+" 天以内");return}
    push();state.sim.rounds=r;state.lock=null;refresh()
  };
  $("noEvent").onclick=()=>{
    state.eve.actual=(days[0].adjusted||days[0].day).slice();state.eve.target=-1;refresh();
  };
  $("teamEdit").onclick=openTeam;
  $("teamClose").onclick=$("cancelTeam").onclick=()=>$("roster").close();
  $("saveTeam").onclick=()=>{
    const order=Array.from($("teamFields").children,node=>+node.dataset.slot);
    const team=order.map(i=>E.playerName($("name"+i).value.trim())),notes=order.map(i=>$("note"+i).value.trim());
    if(!E.validTeam(team,!!state.forming)){$("teamError").textContent=state.forming?"已选队员的名字不能重复，每个名字最多 20 个字符。":"请为四名队员填写不同的名字，每个名字最多 20 个字符。";return}
    push();
    E.remap(state,order);
    const old=E.team(state).slice(),profiles=state.sim.people;
    state.sim.people=team.map((v,i)=>{
      if(!v)return E.person("");
      const j=old.indexOf(v);
      if(j>=0)return E.copy(profiles[j]);
      if(!old[i])return E.person(v,state.sim);
      if(!E.roster.includes(v)&&v!=="塔菲")return E.copy(profiles[i]);
      return E.person(v,state.sim);
    });
    if(state.daily){
      const prior=state.daily;
      state.daily=team.map((v,i)=>old.includes(v)?prior[old.indexOf(v)].slice():E.roster.includes(v)||v==="塔菲"?[0,0,0]:prior[i].slice());
    }
    state.team=team;state.notes=notes;state.lock=null;
    const ban=order.map(i=>Number($("ban"+i).value));
    if(!state.phase&&ban.some((v,i)=>v!==(state.ban?.[i]||0)))state.lock=null;
    state.ban=ban;
    E.finishRoster(state);
    $("roster").close();refresh();note("已保存队员设置");
  };
}
function openTeam(focusSlot){
  $("teamError").textContent="";
  $("teamInfo").textContent="用上移、下移调整顺序。核心身份、属性、压力和当天安排会跟随队员。若只想更换核心，可直接在「当前进度」中选择。";
  if(state.forming)$("teamInfo").textContent="可选择内置角色或输入自定义名字。暂时不填的位置保留为空位，四人到齐后自动排班。";
  $("teamFields").innerHTML=E.I.map(i=>`<div class="teamRow" data-slot="${i}"><div class="teamTitle"><span></span><div class="moveButtons"><button type="button" class="textbtn" data-shift="-1">上移</button><button type="button" class="textbtn" data-shift="1">下移</button></div></div>
  <div class="both"><label>候选角色<select id="candidate${i}"></select></label>
  <label>显示名字<input id="name${i}" type="text" maxlength="20" autocomplete="off"></label></div>
  <div class="teamNote"><label>特性备注<input id="note${i}" type="text" maxlength="60" autocomplete="off" placeholder="可留空"></label>
  <label>剩余禁训<select id="ban${i}"><option value="0">无</option><option value="1">1 天</option><option value="2">2 天</option></select></label></div></div>`).join("");
  for(const i of E.I){
    const list=$("candidate"+i),input=$("name"+i);
    list.add(new Option(state.forming?"请选择或自定义":"自定义",""));E.roster.forEach(v=>list.add(new Option(v,v)));
    input.placeholder="可自定义名字";
    input.value=num(i);list.value=E.roster.includes(num(i))?num(i):"";
    list.onchange=()=>{if(list.value)input.value=list.value;else{input.focus();input.select()}};
    input.oninput=()=>{const name=E.playerName(input.value);list.value=E.roster.includes(name)?name:""};
    $("note"+i).value=state.notes?.[i]||"";
    $("ban"+i).value=state.ban?.[i]||0;$("ban"+i).disabled=!!state.phase;
  }
  const list=$("teamFields");
  const paint=()=>Array.from(list.children).forEach((row,j)=>{
    const i=+row.dataset.slot;
    row.querySelector(".teamTitle>span").textContent="位置 "+(j+1)+" · "+(E.isCore(state,i)?"核心":"辅助");
    row.querySelectorAll("[data-shift]").forEach(b=>{
      const offset=+b.dataset.shift;
      b.disabled=j+offset<0||j+offset>=4;
      b.setAttribute("aria-label",num(i)+(offset<0?"上移":"下移"));
      b.onclick=()=>{
        if(offset<0)list.insertBefore(row,row.previousElementSibling);
        else list.insertBefore(row.nextElementSibling,row);
        paint();row.scrollIntoView({block:"nearest"});
      };
    });
  });
  paint();$("roster").showModal();$("roster").scrollTop=0;
  if(Number.isInteger(focusSlot))$("candidate"+focusSlot).focus();
}
function describeClear(){
  $("clearStart").hidden=!$("clearRun").checked;
  $("clearSummary").textContent=$("clearRun").checked?
    "同时清空本关粉丝、积分、芯盒、心得卡、比赛目标和直播候选。保留关卡长度、人数上限与减压参数。":
    "保留本关进度、比赛目标和直播候选。与原队员关联的感知总值、达标人数和主持人会重置。";
}
function requestClear(){
  $("clearRun").checked=false;
  chooseStart($("clearDay"));
  $("keepProgress").textContent=state.directMatch?"默认保留第 "+E.calendar(state).r+" 轮比赛日进度。":state.phase?
    "当前已确认的安排及结算将取消，返回第 "+state.day+" 养成日白天。":"默认保留第 "+state.day+" 养成日的进度。";
  describeClear();$("clearTeamDialog").showModal();
}
$("clearRoster").onclick=$("clearInTeam").onclick=requestClear;
$("clearRun").onchange=describeClear;
$("cancelClear").onclick=()=>$("clearTeamDialog").close();
$("confirmClear").onclick=()=>{
  let fresh=E.clearRoster(state,$("clearRun").checked);
  if($("clearRun").checked)fresh=E.setDate(fresh,+$("clearDay").value,true);
  if(!E.valid(fresh)){note("暂时无法清空，已保留原队伍");return}
  push();state=fresh;
  $("clearTeamDialog").close();
  if($("roster").open)$("roster").close();
  $("teamFields").replaceChildren();
  $("edBody").replaceChildren();
  $("deltaGrid").replaceChildren();
  $("forecastSettings").open=false;
  refresh();note("已清空队员设置，可撤回上一步");
  document.querySelector(".plantop").scrollIntoView({block:"start"});
};
$("emptyImport").onclick=()=>$("playersOpen").click();
$("emptyEdit").onclick=()=>openTeam();
function showVacancies(){
  days=null;
  document.querySelector(".workspace").hidden=true;
  $("finish").hidden=true;$("finish").replaceChildren();
  $("teamEdit").hidden=false;$("profileEdit").hidden=true;
  $("undo").disabled=!past.length;$("share").disabled=false;
  for(const id of ["status","actiontext","preview","todayNumbers","showResult","talkbox","traits","goalInfo","gain","buttons","showInfo","pinSummary","eventdelta","primary","secondary","focusName0","focusName1","manager","lucky","cupWho","dateWho"])$(id).replaceChildren();
  $("rateDetails").hidden=true;
  $("rushPanel").hidden=true;
  for(const name of $("rushChoices").querySelectorAll("span"))name.textContent="";
  for(const name of $("personalCosts").querySelectorAll(".costName"))name.textContent="";
  for(const cell of $("squad").querySelectorAll(".member b,.role,.do,.nightval,.press"))cell.replaceChildren();
  const n=teamNames.filter(Boolean).length,c=E.calendar(state);
  $("emptyProgress").textContent="已设置 "+n+" / 4 人";
  $("emptyWhen").textContent=E.dates(state.sim.rounds,E.span(state))[E.currentDate(state)-1].label+"　还需添加 "+(4-n)+" 名队员";
  const places=$("emptyPlaces");places.replaceChildren();
  for(const i of E.I){
    const b=document.createElement("button"),who=document.createElement("b"),slot=document.createElement("small"),meta=document.createElement("span");
    b.type="button";b.className="emptyPlace"+(num(i)?" filled":"");
    slot.textContent="位置 "+(i+1);who.textContent=num(i)||"＋ 添加队员";
    meta.textContent=num(i)?"晨压 "+state.p[i]:"空位";
    b.append(slot,who,meta);b.onclick=()=>openTeam(i);places.append(b);
  }
}
function nightSelect(id,blank,v){
  const s=$(id);s.replaceChildren();s.add(new Option(blank,"-1"));
  E.I.forEach(i=>s.add(new Option(num(i)+(id==="manager"?" · 减 "+E.relief(state,i):""),String(i))));s.value=v;
}
function renderNight(z){
  const e=state.eve,{normal,bestMode,cup}=z.advice,sim=state.sim;
  const prev=z.adjusted||z.day,delta=E.I.filter(i=>e.actual[i]!==prev[i]).map(i=>num(i)+" "+(e.actual[i]>prev[i]?"+":"")+(e.actual[i]-prev[i]));
  $("eventdelta").textContent=delta.length?delta.join("　"):"实际压力与预计一致";
  $("noEvent").disabled=!delta.length;
  $("considerGroup").checked=!!sim.considerGroup;$("considerCup").checked=!!sim.considerCup;
  $("method").children[1].hidden=!sim.considerGroup;
  $("method").children[2].hidden=!sim.considerCup;
  select("method",e.mode);
  $("individual").hidden=e.mode!==0;$("together").hidden=e.mode!==1;$("cupPanel").hidden=e.mode!==2;
  const awarded=E.cupKnown(e),chosen=typeof e.cupWin==="boolean",role=e.cupWin?"MVP":"SVP";
  const explain=bestMode===2?"奇迹杯 · "+role+" "+num(e.cupWho):bestMode===1?"夜聊大会":"情绪管理 · "+num(normal.h);
  $("talkbox").innerHTML=`${icon("moon")}<strong>推荐 · ${esc(explain)}</strong><span>${bestMode?"情绪管理首选 "+esc(num(normal.h)):"单人可减 "+Math.min(e.actual[normal.h],E.relief(state,normal.h))}</span>`;
  nightSelect("manager","自动推荐 · "+num(normal.h),e.target);
  nightSelect("lucky","等待游戏结算，选择实际队员",e.lucky);
  select("groupExtra",sim.groupExtra);
  const total=10+sim.groupExtra;
  $("drawInfo").textContent=e.lucky<0?
    `当前只计全员 −10。选中实际队员后，该队员合计减 ${total}。`:
    `${num(e.lucky)}　压力 ${e.actual[e.lucky]} → ${z.end[e.lucky]}，实际减 ${e.actual[e.lucky]-z.end[e.lucky]}。`;
  select("cupResult",chosen?Number(e.cupWin):-1);
  $("cupLabel").textContent=chosen?"本场 "+role:"获奖队员";
  nightSelect("cupWho",chosen?"选择实际 "+role:"请先选择胜负",e.cupWho??-1);
  $("cupWho").disabled=!chosen;
  $("cupInfo").textContent=awarded?`${role} · ${num(e.cupWho)}　${e.actual[e.cupWho]} → ${cup.end[e.cupWho]}，实减 ${e.actual[e.cupWho]-cup.end[e.cupWho]}。`:"按游戏结果选择胜负和队员，填完才计入减压。";
  $("cupAdvice").hidden=!sim.considerCup||e.mode===2;
  const tips=z.advice.cupCases.map((ids,i)=>ids.length?(i?"失败时 SVP":"胜利时 MVP")+" 为 "+ids.map(num).join("、"):"").filter(Boolean);
  $("cupAdvice").textContent=cup?`奇迹杯按已填结果比较，${role} ${num(e.cupWho)} 可减 ${e.actual[e.cupWho]-cup.end[e.cupWho]}。`:
    tips.length?"奇迹杯可能更有利的情况包括"+tips.join("，或")+"。未填实际结果前不扣压力。":"按当前压力，奇迹杯各结果都不会优于上方推荐。仍可选择并按实结算。";
  const amount=e.actual.reduce((a,v,i)=>a+v-z.end[i],0);
  $("nightTotal").textContent=z.pending&&e.mode===2?"待填写胜负和获奖队员":`${z.pending?"保底":"实际"}共减 ${amount}　·　夜后最高 ${Math.max(...z.end)}`;
}
function renderRound(o,plans,notices){
  const box=$("preview"),s=o.sim,report=E.projection(o,plans),rows=report.rows;
  const opened=new Set([...box.querySelectorAll("details[open]")].map(q=>Number(q.dataset.day)));
  const sameDay=box.querySelector(".roundList")?.dataset.start===String(o.day);
  const signed=v=>(v>0?"+":"")+E.clean(v);
  const stats=[["开播",report.streams+" / "+rows.length+" 天"],["训练",report.count+" 人次"],[E.focusLabel(o),signed(report.focusGain)],["全队感知",signed(report.per)]];
  const lower=rows.filter((r,i)=>i&&E.num[r.z.L]<o.nextK);
  if(lower.length)notices.push(`后续有 ${lower.length} 天因压力需降低直播档位或停播。`);
  if(!s.shows.length&&s.goal.value===null&&o.need-report.units>1e-6)
    notices.push("比赛前感知预计还差 "+E.clean(o.need-report.units)+" 份。");
  const projected=s.people.map((p,i)=>p.v[2]===null?null:p.v[2]+rows.reduce((sum,row)=>sum+row.gain.rows[i].delta[2],0));
  const goal=E.progress(s.goal,projected,s.sense==null?null:Math.max(0,s.sense+report.per));
  let check="";
  if(goal){
    const metric={person:"感知达标人数",total:"感知总和",mean:"平均感知"}[s.goal.type];
    check=`<p class="roundCheck">赛前${metric}　${E.clean(goal.x)} / ${E.clean(goal.goal)}　${goal.known?(goal.done?"预计达标":"预计未达标"):"资料不全"}</p>`;
  }
  const event=(z,i)=>{
    if(!i&&o.phase&&o.eve.mode===1)return "夜聊大会"+(z.pending?" · 待抽取":" · "+esc(num(o.eve.lucky))+" 额外 −"+s.groupExtra);
    if(!i&&o.phase&&o.eve.mode===2)return z.pending?"奇迹杯 · 待结算":"奇迹杯 · "+(o.eve.cupWin?"MVP ":"SVP ")+esc(num(o.eve.cupWho));
    return "情绪管理 · "+esc(num(z.h))+" −"+E.relief(o,z.h,i>0);
  };
  const schedule=rows.map(({z,day,calendar,pre,actual,hit,high,gain,jobs},i)=>{
    const detail=E.I.map(j=>`<div class="roundPlayer"><b>${esc(num(j))}</b><span>${E.labels[jobs[j]]}</span>
      <span>${pre[j]} → ${actual[j]} → <strong>${z.end[j]}</strong></span></div>`).join("");
    const stream=z.L?`${E.showOf(o,z)?.title?esc(E.showOf(o,z).title):names[E.num[z.L]]} · ${esc(who(z.L))}`:"不开播";
    return `<details class="roundDay" data-day="${day}" ${(sameDay?opened.has(day):i===1)?"open":""}>
      <summary><span class="roundDate"><b>第 ${calendar} 天</b><small>${i?"养成日 "+day:o.phase?"今晚":"今天"}</small></span>
        <span class="roundLive">${stream}</span><span class="roundLoad">${gain.count} 人训练 · 最高压 ${high}${hit?day===E.totalDays(o)?" · 收官满压":" · 触发禁训":""}</span></summary>
      <div class="roundBody"><div class="roundPlayer roundKey"><span>队员</span><span>白天</span><span>晨压 → 日终 → 夜后</span></div>
      ${detail}${hit?`<p class="roundCap">${esc(who(hit))} 满压，${day===E.totalDays(o)?"不影响收官比赛":"随后两个自然日禁训"}。</p>`:""}<div class="roundFoot"><span>${event(z,i)}</span><span>${E.focusLabel(o)} ${signed(gain.focusGain)}　感知 ${signed(gain.per)}</span></div></div>
    </details>`;
  }).join("");
  box.innerHTML=`<div class="row"><h2>${icon("calendar")}本轮剩余预排</h2><span>含今天 ${rows.length} 天 · 第 ${report.matchDay} 天比赛</span></div>
    <div class="roundStats">${stats.map(([name,value])=>`<div><small>${name}</small><b>${value}</b></div>`).join("")}</div>
    ${check}<p class="roundAssume">后续每天按${names[o.nextK]}、${rateLabel(o)} 预估，未知直播收益和随机事件暂不计入。展开日期查看每人的安排和压力。</p>
    <div class="roundList" data-start="${o.day}">${schedule}</div>`;
}
function renderRush(o,z){
  const visible=E.finalRound(o)&&!o.match&&!o.directMatch&&!o.complete;
  $("rushPanel").hidden=!visible;
  if(!visible)return;
  const last=E.lastTraining(o),active=o.sim.finalRush,locked=!!o.phase;
  const hit=z?(E.fullMask(z.day)|E.fullMask(z.actual||z.day)):0;
  $("finalRush").checked=active;$("finalRush").disabled=locked;
  $("rushStage").textContent=last?"最后一个养成日":"距收官赛还有 "+(E.totalDays(o)-o.day+1)+" 个养成日";
  $("rushPanel").classList.toggle("active",active);
  $("rushMembers").hidden=!active;
  const count=E.I.filter(i=>E.rushAllowed(o,i)).length;
  $("rushCount").textContent=count+" / 4";
  $("rushAll").hidden=$("rushNone").hidden=locked;
  $("rushAll").disabled=count===4;$("rushNone").disabled=count===0;
  for(const i of E.I){
    const box=$("rushMember"+i),label=box.parentElement;
    box.checked=E.rushAllowed(o,i);box.disabled=locked||!active;
    label.classList.toggle("chosen",box.checked);label.classList.toggle("locked",locked);
    label.querySelector("span").textContent=num(i);
  }
  const names=hit?who(hit)+(locked?"已满压。":"预计满压。"):"";
  const risk=last?"满压不影响明天的比赛。":"提前满压后两个自然日不能训练。";
  $("rushHint").textContent=!active?"默认关闭，白天压力须低于 100。"+(locked?"白天安排已锁定。":"开启后可选择允许满压的队员。"):
    names+(count?"仅勾选者的最后一项行动可满压。直播后满压不能再训练。":"未选择队员，全队白天压力须低于 100。")+
    (count||hit?risk:"")+(locked?"白天安排已锁定。":"");
}
function render(){
  const o=state,night=o.phase===1,c=E.calendar(o);
  editableNumber("daysPerRound",c.len);
  for(const b of $("daysPerRound").parentElement.querySelectorAll("button"))b.disabled=+b.dataset.inc<0?c.len<=1:c.len>=99;
  if($("rounds").dataset.length!==String(c.len)){
    $("rounds").dataset.length=c.len;
    $("rounds").replaceChildren(...[1,2,3,4,5].map(r=>new Option(`${r} 轮 · ${r*(c.len+1)} 天`,r)));
  }
  select("n",o.n,night);select("k",o.k,night);select("nextK",o.nextK,night);
  $("importHub").hidden=night;
  $("firstLabel").textContent=o.n===1?"核心队员":"核心一";
  $("secondLabel").hidden=o.n===1;
  $("secondFocus").hidden=o.n===1;
  $("focusHint").textContent="双项主次按 2∶1 比较，三项等权。"+(night?"今天的动作已锁定，修改只影响后续推荐。":"");
  for(const [i,id] of ["primary","secondary"].entries()){
    const select=$(id);
    if(select.options.length!==4||teamNames.some((nm,j)=>select.options[j].text!==nm))
      select.replaceChildren(...teamNames.map((nm,j)=>new Option(nm,String(j))));
    select.value=String(o.cores[i]);select.disabled=night;
    const actor=o.cores[i],nm=num(actor),focus=$("focus"+i),label=$("focusName"+i);
    label.textContent=nm;label.title=nm;
    focus.setAttribute("aria-label",nm+" 的训练属性倾向");
    focus.value=o.sim.people[actor].focus;
    focus.disabled=i>=o.n||!!o.match||!!o.directMatch||!!o.complete;
  }
  $("day").disabled=night;
  document.querySelectorAll(".daystep button").forEach(b=>b.disabled=night||(b.dataset.inc==="-1"?o.day===1:o.day>=E.totalDays(o)));
  $("undo").disabled=!past.length;
  $("calendar").textContent="关卡第 "+c.day+" 天";
  $("lineup").innerHTML=`<strong>第 ${c.r} 轮</strong><span>轮内第 ${c.j} 养成日 · ${night?"夜晚":"白天"}</span>`;
  const track=c.len<=4?Array.from({length:c.len},(_,i)=>"养成"+("一二三四"[i])):["养成 "+c.j+" / "+c.len,"剩 "+(c.len-c.j)+" 天"];
  $("timeline").innerHTML=[...track,"比赛"].map((v,i)=>`<span class="${i===(c.len>4?0:c.j-1)?"active":""}">${v}</span>`).join("");
  $("roundHint").textContent=`每 ${c.len+1} 天比赛一次，本轮比赛在关卡第 ${c.r*(c.len+1)} 天。养成日计数不含比赛。`;
  const span=E.horizon(o),all=o.sim.fullRound;
  select("planRange",Number(!!all));
  $("viewPlan").disabled=!days;
  $("viewPlan").textContent=c.last?"查看赛后压力":"查看预排";
  $("rangeInfo").textContent=c.last?"本轮仅剩今天，明天比赛。":`含今天共 ${span} 天，排到关卡第 ${c.day+span-1} 天。`+
    (all?"只结算当天，明天再按实际情况更新。":c.len-c.j>=2?"切换到「本轮剩余」可排到赛前。":"");
  $("nextKTitle").textContent=all?"后续每天最高可开":"下一养成日最高可开";
  $("nextK").setAttribute("aria-label",$("nextKTitle").textContent);
  $("setup").hidden=night;$("small").hidden=o.k!==1;$("large").hidden=o.k===1;
  $("forecastSettings").hidden=c.last;
  $("estimate").textContent=`${all?"后续每日":"明日"}预估 · ${names[o.nextK]} · ${rateLabel(o)}`;
  $("dayhead").querySelector("span").textContent=night?"核对压力与晚间活动":"今日安排";
  $("entry").textContent=night?(o.dated>=0?`${num(o.dated)} 白天约会已结算，预计压力已减 20（最低 0）。请核对实际压力。`:"按游戏里的日终数值修改实际压力，系统会重新推荐减压对象。白天行动已锁定。"):"点击白天安排即可修改。手动选择只在今天生效，其他人自动补位。";
  $("dayTable").classList.toggle("night",night);
  $("dayTable").querySelector(".predicted").textContent=night?"预计":"白天压力";
  $("eventbar").hidden=!night;
  $("nightControls").hidden=!night;
  $("traits").replaceChildren();
  E.I.forEach(i=>{if(o.notes?.[i]){const v=document.createElement("p");v.textContent=num(i)+" · "+o.notes[i];$("traits").append(v)}});
  $("traits").hidden=!$("traits").childElementCount;
  const limits=E.rules(o);
  metrics.render(o,days?.[0],limits);
  renderRush(o,days?.[0]);
  if(o.match||o.directMatch){enable(true);return}
  const count=E.num[limits.fixed];
  $("editbar").hidden=night;
  $("pinSummary").textContent=count?`已指定 ${who(limits.fixed)}${count<4?"　·　其余 "+(4-count)+" 人自动":"　·　全员手动"}`:"全员自动推荐";
  $("clearPins").hidden=!count;
  if(!days){
    drawTable(null);
    $("preview").hidden=$("recommend").hidden=true;
    $("safety").innerHTML='<span class="statuschip warn">请调整白天安排</span>';
    $("actiontext").textContent="调整后可继续";
    $("buttons").replaceChildren();button("确认白天，进入夜晚","primary",stage);
    alertText(limits.why||"暂时没有可用的排班，请检查设置。");enable(false);return;
  }
  const z=days[0],bs=E.num[z.L],peak=Math.max(...z.day,...(z.actual||z.day)),h=z.h,covered=E.gain(z,o,o);
  $("safety").innerHTML=`<span class="statuschip ${peak>=90&&!E.lastTraining(o)?"warn":""}">${icon("shield")}白天最高 ${peak} / 100</span>`;
  drawTable(z);
  $("recommend").hidden=$("preview").hidden=false;
  if(night)renderNight(z);
  else $("talkbox").innerHTML=`${icon("moon")}<strong>情绪管理建议 · ${esc(num(h))}（−${E.relief(o,h)}）</strong><span>${(z.adjusted||z.day)[h]} → ${z.end[h]}　实减 ${(z.adjusted||z.day)[h]-z.end[h]}</span>`;

  $("actiontext").textContent=night?(z.pending?(o.eve.mode===2?"请填奇迹杯结果":"先填写随机减压结果"):["情绪管理","夜聊大会","奇迹杯"][o.eve.mode]):bs?`${E.showOf(o,z)?.title||names[bs]} · ${who(z.L)} 参播`:`训练 ${E.num[z.T]} 人 · 休息 ${4-E.num[z.T]} 人`;
  $("buttons").replaceChildren();
  if(!night)button("确认白天，进入夜晚","primary",stage);
  else if(!c.last)button("进入第 "+(o.day+1)+" 养成日","primary",()=>go(false));
  else{
    button("进入比赛日 · 白天","primary",()=>{if(z.pending)return;push();state.match=true;refresh();document.querySelector(".plantop").scrollIntoView({block:"start"})});
  }
  const notices=[];
  if(bs&&!o.sim.shows.length&&bs<o.k)notices.push("按当前安排只能开"+names[bs]+"，原档位加成未计入。请确认该档开放，或调整参播人选。");
  if(night&&peak>=100&&!E.lastTraining(o)&&z.actual?.some((v,i)=>v>=100&&!E.canRushFor(o,i)))notices.push("实际压力已满，晚间减压不能撤销惩罚。按之后两个自然日禁训计算，可在队员设置中调整。");
  if(o.sim.shows.length&&o.sim.people.some((q,i)=>(z.L&E.bits[i])&&q.skill.some(v=>v===null)))notices.push("有参播者未填写全部专长，空白项按 0 点校验。");
  const longView=o.sim.fullRound&&!c.last;
  const second=!longView&&!c.last?(night||E.adjusted(o)?E.plan(E.forecast(o,z))?.[0]:days[1]):null;
  const left=o.sim.shows.length||o.sim.goal.value!==null?0:o.need-covered[1]-E.changeUnits(o,z);
  if(longView){
    renderRound(o,days,notices);
  }else if(second){
    const y=second,groups=trainingGroups(y,o),tom={...E.withoutDay(o),pins:E.automatic(),k:o.nextK,s:"?",w:0,logicBonus:0,g:0};
    const extra=E.gain(y,tom)[1],secondGain=E.calc(tom,y);
    const moves=[["直播",y.L,"live"],...groups.map((m,i)=>[E.kinds[i],m,["will","logic","per"][i]]).filter(v=>v[1]),["休息",15&~(y.T|y.L),"rest"]];
    $("preview").innerHTML=`<div class="row"><h2>${icon("calendar")}第 ${o.day+1} 养成日预排</h2><span>${names[E.num[y.L]]} · 明晚 −${E.relief(o,y.h,true)}</span></div>
    <div class="row moves">${moves.map(([name,m,k])=>`<span>${chip(name,k)}${esc(who(m))}</span>`).join("")}<span>情绪管理 · ${esc(num(y.h))}</span></div>
    <p>两天共练 ${E.num[z.T]+E.num[y.T]} 人次，${E.focusLabel(o)} ${E.clean(E.calc(o,z).focusGain+secondGain.focusGain)}，预计感知变化 ${E.clean(E.calc(o,z).per+secondGain.per)} 点。次日直播加成暂未计入。</p>`;
    if(E.num[y.L]<o.nextK)notices.push("下一养成日按压力降档预排。");
    if(E.fullMask(y.day))notices.push(who(E.fullMask(y.day))+" 明天预计满压。"+(E.lastTraining(o,1)?"随后是收官比赛，不再有训练。":"后续两个自然日禁训。"));
    if(left-extra>1e-6)notices.push("两天后感知预计还差 "+E.clean(left-extra)+" 份。");
  }else{
    $("preview").innerHTML=`<div class="row"><h2>${icon("cycle")}${E.lastTraining(o)?"收官比赛":"赛后压力预览"}</h2><span>${esc(raw(teamNames))}</span></div>
    <div class="outcomes"><div><span>三项达标且获胜</span><b>${raw(E.after(z.end,true))}</b></div><div><span>未减压</span><b>${raw(z.end)}</b></div></div>
    <p>关卡第 ${c.day+1} 天是${E.lastTraining(o)?"最后一场比赛。满压不影响比赛表现，结算后本关结束。":"比赛日。按实际结果进入下一轮。"}</p>`;
    if(left>1e-6)notices.push("比赛前感知还差 "+E.clean(left)+" 份。");
  }
  if(z.pending)$("preview").insertAdjacentHTML("afterbegin",'<div class="pendingText">'+(o.eve.mode===2?"奇迹杯待结算，预览暂未扣减。":"仅按全队减 10 预览，随机减压尚未结算。")+'</div>');
  alertText(notices.join(" "));enable(true);
  if(z.pending)$("buttons").querySelectorAll("button").forEach(b=>b.disabled=true);
}
function refresh(skip=false){
  E.upgrade(state);$("day").max=E.totalDays(state);teamNames=E.team(state);
  $("setDay").hidden=!!state.complete;
  $("emptyTeam").hidden=!state.forming;
  if(state.phase&&!state.eve)state.eve=E.evening(state);
  E.I.forEach(i=>{$("actual"+i).disabled=!state.phase;$("p"+i).disabled=!!state.phase});
  renderRates(state,skip);
  if(!skip){
    editableNumber("day",state.day);
    E.I.forEach(i=>editableNumber("p"+i,state.p[i]));
    if(state.phase)E.I.forEach(i=>editableNumber("actual"+i,state.eve.actual[i]));
    for(const q of ["w","logicBonus","g","need"])editableNumber(q,state[q],true);
    $("s").value=state.s;
  }
  if(state.forming){showVacancies();save();return}
  if(inputError()){alertText(inputError());enable(false);return}
  days=E.plan(state);render();save();
}
$("personalCosts").innerHTML=E.I.map(i=>`<div class="costRow"><span class="costName" id="costName${i}"></span>
  <input type="number" id="liveCost${i}" min="0" max="100" inputmode="numeric" data-rate="liveCost" data-actor="${i}">
  <input type="number" id="trainCost${i}" min="0" max="100" inputmode="numeric" data-rate="trainCost" data-actor="${i}">
  <input type="number" id="dayRelief${i}" min="0" max="100" inputmode="numeric" data-rate="relief" data-actor="${i}" required>
</div>`).join("");
$("squad").innerHTML=E.I.map(i=>`<div class="rline" id="row${i}"><div class="member"><b></b><span class="role"></span></div>
<div class="step morning"><button data-inc="-10">−</button><input id="p${i}" type="number" min="0" max="100" step="1" inputmode="numeric" required><button data-inc="10">＋</button></div>
<div class="do"></div><div class="press"></div><div class="step actualBox evcell"><button data-inc="-5">−</button><input id="actual${i}" type="number" min="0" max="100" step="1" inputmode="numeric" required disabled><button data-inc="5">＋</button></div><div class="evcell reliefCell">
  <span>情绪管理减压</span><div class="step"><button type="button" data-inc="-1">−</button><input id="relief${i}" class="nightRate" data-rate="relief" data-actor="${i}" type="number" min="0" max="100" inputmode="numeric" required disabled><button type="button" data-inc="1">＋</button></div>
</div><strong class="nightval"></strong></div>`).join("");
for(const [k,opts] of [["n",C],["k",K],["nextK",K]])group(k,opts,v=>change(k,v));
initNight();
["primary","secondary"].forEach((id,j)=>$(id).onchange=()=>{
 if(state.phase)return;
 push();E.setLeader(state,j,+$(id).value);refresh();
 note("核心已切换为 "+who(E.core(state))+(E.rules(state).fixed?"，保留手动安排":""));
});
for(const slot of [0,1]){
  const control=$("focus"+slot);
  for(const [index,label] of ["单项主练","双项主次 · 2∶1","三项等权"].entries()){
    const group=document.createElement("optgroup");group.label=label;
    for(const m of E.focusModes)if(m.order.length===index+1)group.append(new Option(m.label,m.id));
    control.append(group);
  }
  control.onchange=()=>{
    const i=state.cores[slot],next=E.setFocus(state,i,control.value);
    if(next===state)return;
    push();state=next;refresh();
    note(num(i)+" · "+E.focusFor(state,i).label+(state.phase?"，后续推荐已更新":""));
  };
}
$("s").onchange=e=>change("s",e.target.value);
document.querySelectorAll('.workspace input[type="number"]').forEach(q=>{
  q.oninput=()=>receive(q);
  q.onfocus=()=>q.select();
  q.onkeydown=e=>{if(e.key==="Enter")q.blur()};
  q.onblur=()=>{editingRate=null;if(q.id==="day")typingDay=false;if(!q.validity.valid)refresh()};
});
document.querySelectorAll("[data-inc]").forEach(b=>b.onclick=()=>{
  const q=b.parentElement.querySelector("input"),inc=+b.dataset.inc;
  q.value=Math.min(+q.max,Math.max(+q.min,(q.valueAsNumber||0)+inc));
  receive(q);
});
$("undo").onclick=()=>{if(past.length){state=past.pop();refresh();note("已回到上一步")}};
$("reset").onclick=()=>{
 chooseStart($("startDay"));$("restartAt").hidden=false;
 modal("重新开局","可从指定天数开始。保留队员、专长、训练增量与倾向、行动压力和减压设置、人数上限和关卡长度，清空属性进度、压力、禁训及本轮数据。只想改日期请用「设置天数」。","重新开局",()=>{
 push();const old=state.sim;state={...E.initial(),n:state.n,cores:state.cores.slice(),talk:state.talk,nextTalk:state.talk,team:teamNames.slice(),notes:state.notes?.slice()||["","","",""]};
 Object.assign(state.sim,{liveCost:old.liveCost,trainCost:old.trainCost,daysPerRound:E.span({sim:old}),fullRound:!!old.fullRound,considerGroup:!!old.considerGroup,groupExtra:old.groupExtra,considerCup:!!old.considerCup,limit:old.limit,rounds:old.rounds,compact:old.compact,boardSeen:!!old.boardSeen,people:old.people.map(p=>({...E.copy(p),v:[null,null,null],earned:[0,0,0]}))});E.finishRoster(state);state=E.setDate(state,+$("startDay").value,true);refresh()
 });
};
$("modal").addEventListener("close",()=>{$("restartAt").hidden=true});
const metrics=makeDataUI({E,$,esc,readState:()=>state,commit:o=>{push();state=o;refresh()},go,reset:()=>$("reset").click(),note});
const offline=location.protocol==="file:";
function exchangeMessage(text){$("exInfo").textContent=text}
$("share").onclick=()=>{
  $("exNames").checked=false;$("exText").value="";$("exFallback").hidden=true;
  $("exCopy").textContent=offline?"复制进度码":"复制进度链接";
  exchangeMessage(offline?"离线版使用进度码。可在另一台设备的「进度与隐私」中载入。":"请只向信任的人发送进度。");
  $("exchange").showModal()
};
$("exClose").onclick=()=>$("exchange").close();
$("exchange").onclose=()=>{$("exText").value=$("exFallback").value="";$("exFallback").hidden=true};
$("exNames").onchange=()=>{$("exFallback").hidden=true;$("exFallback").value=""};
$("exCopy").onclick=async()=>{
  let packed;
  try{
    const token=Transfer.encode(state,E,$("exNames").checked);
    if(offline)packed=token;
    else{
      const url=new URL("plan.html",location.href);
      url.hash="p="+token;packed=url.href;
    }
  }catch{exchangeMessage("当前数据过长或无效，请检查输入。");return}
  try{
    await navigator.clipboard.writeText(packed);
    exchangeMessage(offline?"已复制进度码。":"已复制进度链接。请勿公开发布。");
  }catch{
    $("exFallback").value=packed;$("exFallback").hidden=false;$("exFallback").select();
    exchangeMessage("浏览器限制了自动复制，请复制上面选中的内容。");
  }
};
$("exLoad").onclick=()=>{
  try{loadProgress($("exText").value)}
  catch{exchangeMessage("无法识别该进度，请核对内容。");return}
  $("exchange").close();refresh()
};
$("wipe").onclick=()=>{
  $("exchange").close();
  modal("清除本机数据","清除本浏览器中本工具的排班、历史、自定义模板和识别纠正记录。已分享的链接无法撤回。", "确认清除",()=>{
    try{
      for(const k of [key,prefs,"xh.broadcast.templates.v1","xh.card-name-hints.v1"])localStorage.removeItem(k);
      location.reload();
    }catch{note("浏览器未允许清除，请在网站设置中手动删除本网站的数据。")}
  })
};
restoreLink();refresh();
window.addEventListener("hashchange",()=>{restoreLink();refresh()});
window.addEventListener("pageshow",ev=>{if(ev.persisted){const data=readProgress();if(E.valid(data?.state)){state=data.state;past=data.past||[];refresh()}}});
})();
