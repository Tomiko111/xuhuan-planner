"use strict";
function makeDataUI({E,$,esc,readState,commit,go,reset,note}){
 const number=x=>x===null||x===undefined?"未填":E.clean(x).toLocaleString("zh-CN",{maximumFractionDigits:3});
 const fmt=x=>x===null?"—":number(x);
 const signed=x=>(x>0?"+":"")+number(x);
 const editDaily=makeDailyEditor({E,$,esc,readState,commit,note});
 const people=()=>E.team(readState()),dname=i=>esc(people()[i]),goalLabel=["意志","逻辑","感知"];
 const opt=(v,t)=>`<option value="${v}">${esc(t)}</option>`;
 const btn=(id,t)=>`<button type="button" class="textbtn" id="${id}">${esc(t)}</button>`;
 const input=(id,v,max=999999999,placeholder="未填")=>`<input id="${id}" type="number" min="0" max="${max}" step="1" inputmode="numeric" value="${v??""}" placeholder="${placeholder}">`;
 const field=(id,label,v,max,ph)=>`<label>${esc(label)}${input(id,v,max,ph)}</label>`;
 const cols=(html,n=3)=>`<div class="numGrid cols${n}">${html}</div>`;
 const vector=(prefix,terms,a,max,ph)=>cols(terms.map((k,i)=>field(prefix+i,k,a[i],max,ph)).join(""),a.length);
 const read=(id,unknown=null)=>$(id).value===""?unknown:$(id).valueAsNumber;
 const vals=(p,n,no=null)=>Array.from({length:n},(_,i)=>read(p+i,no));
 const sum=(a)=>a.reduce((x,y)=>x+y,0);
 const save=()=>{if(!$("edForm").reportValidity())return false;$("edError").textContent="";return true};
 const msg=s=>$("edError").textContent=s;
 let draft,index,kind,seat,op;
 function open(k,slot=0){
   const o=readState();kind=k;draft=E.copy(o);index=k==="profile"?slot:0;seat=0;
   $("edTitle").textContent={profile:"专长、属性与训练",goal:"本轮比赛条件",stream:"今日可选直播"}[kind];
   $("edError").textContent="";$("edSave").textContent=kind==="stream"?"保存直播并排班":"保存设置";
   if(k==="profile")profile();else if(k==="goal")goals();else{
    if(!draft.sim.shows.length)draft.sim.shows.push(E.card());streamEditor();
   }
   $("editor").showModal();$("editor").scrollTop=0;
 }
 function tabs(arr,on){
   $("edTabs").innerHTML=arr.map((v,i)=>`<button class="tabdata" type="button" aria-pressed="${i===index}" data-idx="${i}">${esc(v)}</button>`).join("");
   $("edTabs").querySelectorAll("button").forEach(b=>b.onclick=()=>{if(save()){on();index=+b.dataset.idx;kind==="profile"?profile():streamEditor()}});
 }
 function profile(){
   const s=draft.sim,p=s.people[index],slot=E.team(draft)[index],isEast=slot.startsWith("东爱璃");
   $("edBody").innerHTML=`<div class="miniLine"><span>按角色录入，空白属性保留为未知。</span>${btn("loadTeam","套用示例队伍")}</div>
   <div id="edTabs"></div>
   <div class="profileTitle"><b>${esc(slot)} · ${E.isCore(draft,index)?"核心":"辅助"}</b>
    <label>星级<select id="star">${opt(0,"未填")+[1,2,3,4,5].map(v=>opt(v,v+" 星")).join("")}</select></label></div>
   <div class="blockLabel">直播专长</div>${vector("ability",E.skills,p.skill,9999)}
   <p class="helper">每次升星只给某一项加 1，具体加在哪项以游戏为准。改星级不会自动改点数。空白专长不贡献点数。</p>
   <div class="miniLine"><b>当前属性 · ${draft.phase?"今日行动前":"晨间"}</b>${isEast?btn("east","填入示例属性"):""}</div>
   ${vector("base",E.dims,p.v)}
   <p class="helper" id="levelNote">${isEast?"示例属性为意志 E 113、逻辑 D− 235、感知 F+ 55，压力 40。这里只填属性。":"只填写已知数值。压力可在白天安排中修改。"}</p>
   <div class="miniLine rateHeading"><b>单次训练增量</b><div>${btn("importRates","识别训练截图")} ${btn("restoreRates","恢复参考值")}</div></div>
   <p class="helper rateTip">可直接粘贴或拖入 ${esc(slot)} 的训练截图。请保留每行的训练名称和三个属性格，多个绿色格也能识别。</p>
   <div class="rates"><span>项目</span>${E.dims.map(v=>"<span>"+v+"</span>").join("")}
   ${E.kinds.map((k,r)=>`<b>${k}</b>`+p.t[r].map((v,j)=>`<div class="${r===j?'keycell':''}">${input("rate"+r+j,v,999999,"0")}</div>`).join("")).join("")}</div>
   <p class="helper" id="rateInfo" role="status">默认增量仅供参考。可逐格修改，留空记 0。</p>
   ${btn("copyRates","将本人的训练增量复制给全队")}`;
   $("star").value=p.star??0;
   const sync=()=>{
     p.star=+$("star").value||null;p.skill=vals("ability",4);p.t=[0,1,2].map(v=>vals("rate"+v,3,0));
     const v=vals("base",3);p.earned=p.earned.map((x,i)=>v[i]!==p.v[i]?0:x);p.v=v;
   };
   tabs(E.team(draft),sync);
   $("importRates").onclick=()=>scanner.start("training");
   if(isEast)$("east").onclick=()=>[113,235,55].forEach((v,i)=>$("base"+i).value=v);
   $("restoreRates").onclick=()=>E.rates().forEach((r,i)=>r.forEach((v,j)=>$("rate"+i+j).value=v));
   $("copyRates").onclick=()=>{if(!save())return;sync();for(const q of s.people)q.t=E.copy(p.t);msg("已在草稿中更新四人的训练增量。")};
   $("loadTeam").onclick=()=>{
     sync();
     const sequence=E.examples.map(v=>E.team(draft).indexOf(v));
     const missing=E.I.filter(i=>!sequence.includes(i));
     E.remap(draft,sequence.map(i=>i<0?missing.shift():i));
     const old=E.team(draft);
     s.people=E.examples.map((nm,i)=>{const j=old.indexOf(nm);const row=j<0?E.person(nm,s):E.copy(s.people[j]);row.skill=E.samples[i].slice();return row});
     draft.notes=E.examples.map(v=>draft.notes?.[old.indexOf(v)]||"");draft.team=E.examples.slice();index=0;profile();
     msg("已载入东爱璃、早稻叽、雪糕、塔菲及示例点数。已在队的角色保留各自数据，保存后生效。");
   };
   op=()=>{sync();return true};
 }
 function goals(){
   const s=draft.sim,g=s.goal,when=draft.phase?"本日行动前":"当前";
   $("edBody").innerHTML=`<div class="miniLine"><span>目标可按关卡修改</span><div>${btn("goalDemo","第一轮示例")} ${btn("roundTwo","第二轮示例")} ${btn("roundThree","第三轮示例")}</div></div>
   <div class="blockLabel">团队数据</div>
   ${cols(field("fans",when+"粉丝",s.fans)+field("pts",when+"积分",s.pts)+field("chips","芯盒总星数",s.chips))}
   ${draft.phase?'<p class="helper">请填今天直播前的数值，结算表会自动加上今天的直播收益。</p>':""}
   <div class="blockLabel">粉丝与芯盒目标</div>
   ${cols(field("fanGoal","团队粉丝至少",g.fans)+field("chipGoal","芯盒星数至少",g.chips),2)}
   <p class="helper">13.0k 填 13000。芯盒总星数与队员的星级各自独立。</p>
   <div class="blockLabel">第三项条件</div>
   ${cols(`<label>考核方式<select id="targetKind">${opt("owned","持有心得卡")+opt("cards","累计购买心得卡")+opt("person","感知达标人数") +opt("total","感知总和")+opt("mean","感知平均值")}</select></label><div id="senseGoal">${field("threshold","感知数值门槛",g.value,9999999,"分界未知时留空")}</div><div id="purchaseGoal">${field("cardCount","目标购买次数",g.cards,99999)}</div>`,2)}
   <div id="personOnly">${cols(`<label>需要几人<select id="headcount">${[1,2,3,4].map(v=>opt(v,v+" 人")).join("")}</select></label>
   <label>目标评级<input type="text" id="tier" maxlength="16" placeholder="如 E+"></label>`+field("already","实际达标人数",g.met,4),3)}</div>
   <div class="row topwrap" id="estimateLine"><p class="helper" id="tierSuggest"></p>${btn("takeEstimate","采用推算值")}</div>
   <p class="helper" id="gradeHelp">数值门槛按队员属性估算。只有评级时，根据实际达标人数核对，不把参考值当作门槛。</p>
   <div class="blockLabel">本关心得卡</div>
   ${cols(field("bought","累计购买次数",s.purchases,99999,"未记录")+field("owned","当前持有张数",s.owned,99999,"未记录")+'<div class="countBtn">'+btn("buyPlus","购买次数 +1")+'</div>',3)}
   <p class="helper">购买次数从开局累计，持有张数按当前背包填写。两者分开记录，不会把购买次数当成持有张数。</p>
   <div class="miniLine"><b>芯盒格数与团队感知</b>${btn("gridDemo","填入 11/36 和 647")}</div>
   ${cols(field("gridNow","当前格数",s.slots,9999)+field("gridMax","总格数",s.capacity,9999)+field("senseNow",when+"团队感知",s.sense,99999999,"自动求和"))}
   <div id="gridHint" class="helper"></div>
   <p class="helper">团队感知留空时按四人已录属性相加。手填的团队感知优先，后续按每天的实际排班增量累加。格数和芯盒星数分开记录。</p>
   ${btn("clearGoals","清空本轮目标")}`;
   $("targetKind").value=g.type;$("tier").value=g.grade;$("headcount").value=g.count;
   $("targetKind").onchange=()=>{
    const v=$("targetKind").value;
    const cards=v==="cards"||v==="owned";
    $("personOnly").hidden=$("estimateLine").hidden=v!=="person";$("senseGoal").hidden=$("gradeHelp").hidden=cards;$("purchaseGoal").hidden=!cards;
    $("cardCount").parentElement.firstChild.textContent=v==="owned"?"目标持有张数":"目标购买次数";
   };$("targetKind").onchange();
   function tierPreview(){
     const hint=E.estimate($("tier").value);
     $("takeEstimate").hidden=hint==null;
     $("tierSuggest").textContent=hint==null?"评级分界可手动填入。":"根据圆环进度，起点约为 "+hint+"。采用后可继续修改。";
   }
   $("tier").oninput=()=>{tierPreview();$("threshold").value=""};tierPreview();
   $("takeEstimate").onclick=()=>{$("threshold").value=E.estimate($("tier").value)};
   $("buyPlus").onclick=()=>$("bought").value=Math.min(99999,read("bought",0)+1);
   const updateGrid=()=>{$("gridHint").textContent=gridText({...s,sense:read("senseNow"),slots:read("gridNow"),capacity:read("gridMax")})};
   for(const id of ["senseNow","gridNow","gridMax"])$(id).oninput=updateGrid;
   $("gridDemo").onclick=()=>{$("gridNow").value=11;$("gridMax").value=36;$("senseNow").value=647;updateGrid()};
   updateGrid();
   function totals(){
     if(s.fans!==read("fans"))s.fanAdd=0;if(s.pts!==read("pts"))s.ptAdd=0;
     s.fans=read("fans");s.pts=read("pts");s.chips=read("chips");
     s.purchases=read("bought");s.owned=read("owned");s.sense=read("senseNow");s.slots=read("gridNow");s.capacity=read("gridMax");
   }
   $("goalDemo").onclick=()=>{if(save()){totals();s.goal=E.exampleGoal();goals()}};
   $("roundThree").onclick=()=>{if(save()){totals();s.goal=E.roundThree();goals()}};
   $("roundTwo").onclick=()=>{if(save()){totals();s.goal=E.roundTwo();goals()}};
   $("clearGoals").onclick=()=>{if(save()){totals();s.goal=E.goal();goals()}};
   op=()=>{totals();if(s.capacity!==null&&s.slots!==null&&s.slots>s.capacity){msg("当前格数不能超过总格数。");return false}
    const type=$("targetKind").value;
    s.goal={fans:read("fanGoal"),chips:read("chipGoal"),type,count:+$("headcount").value,grade:type==="person"?$("tier").value.trim():"",value:["cards","owned"].includes(type)?null:read("threshold"),met:read("already"),cards:["cards","owned"].includes(type)?read("cardCount"):null};return true};
 }
 function abbr(s,L,req){
   const got=E.totalSkills(s,L);
   return E.skills.map((name,j)=>`<span class="spec ${!req[j]?"idle":got[j]>=req[j]?"ok":"low"}">${name} <b>${got[j]}/${req[j]}</b></span>`).join("");
 }
 function streamEditor(){
   const s=draft.sim,item=s.shows[index];
   $("edBody").innerHTML=`${cols(`<label>参播人数上限<select id="maxSize">${[1,2,3,4].map(v=>opt(v,v+" 人")).join("")}</select></label>
   <label>组队偏好<select id="light">${opt(0,"兼顾收益与压力")+opt(1,"尽量少上人")}</select></label>`,2)}
   <div class="miniLine"><b>今日候选</b><div>${btn("importCards","粘贴截图")} ${btn("newCard","新增直播")} ${s.last.length?btn("lastCards","复用上次"):""}</div></div>
   <div id="edTabs"></div>
   <div id="showSelect"><label>排班范围<select id="compare">${opt(-1,"比较所有候选，只开一场")+s.shows.map((q,i)=>opt(i,"仅选 "+Programs.fallback(q.title))).join("")}</select></label></div>
   <div id="templatePanel"></div>
   ${cols(`<label>直播名称<input type="text" id="showName" maxlength="40" placeholder="自定义直播"></label><label>主持人<select id="host">${opt(-1,"自动选择")+people().map((v,i)=>opt(i,v)).join("")}</select></label>`,2)}
   <div class="blockLabel">专长最低点数</div>${vector("req",E.skills,item.req,9999,"0")}
   <p class="helper">没有要求的项目填 0。主持人也提供四项专长。满足门槛后可加人，最多不超过所选上限。</p>
   <div id="eligibility" class="livecheck"></div>
   <div class="blockLabel">团队奖励 · 每场只计一次</div>
   ${cols(field("liveFans","新增粉丝",item.fans)+field("livePts","新增积分",item.pts),2)}
   <div class="blockLabel">每名参与者增加（含主持人）</div>${vector("all",E.dims,item.common,999999,"0")}
   <div class="blockLabel">主持人额外增加</div>${vector("extra",E.dims,item.extra,999999,"0")}
   <div class="helper" id="hostSum"></div>
   <div class="miniLine">${btn("discard","移除此场")}${btn("goFast","清空候选，切换快捷模式")}</div>`;
   $("maxSize").value=s.limit;$("light").value=+s.compact;$("compare").value=s.selected;
   $("showName").value=item.title;$("host").value=item.host;
   function sync(){
     s.limit=+$("maxSize").value;s.selected=+$("compare").value;s.compact=!!+$("light").value;
     Object.assign(item,{title:$("showName").value.trim(),req:vals("req",4,0),host:+$("host").value,fans:read("liveFans"),pts:read("livePts"),common:vals("all",3,0),extra:vals("extra",3,0)});
   }
   function live(){
     if(!$("edForm").checkValidity())return;sync();
     const a=E.options({...draft,sim:{...s,selected:index}}),first=a[0],ok=a.filter(v=>v.missing===0);
     $("eligibility").innerHTML=draft.noStream?"已勾选「今日不开播」。候选场次仍会保留，取消勾选后可重新排班。":first?`<div>${ok.length?"可用 "+ok.length+" 种组合 · 最少":"最接近要求"}　${esc(E.tag(first.L,draft))}</div><div class="specs">${abbr(s,first.L,item.req)}</div>`:"当前晨压、人数或手动安排没有可用组合。";
     $("hostSum").textContent="主持人合计　"+E.dims.map((x,j)=>x+" +"+(item.common[j]+item.extra[j])).join("　");
     const name=Programs.fallback(item.title);
     $("edTabs").children[index].textContent=name;$("compare").options[index+1].textContent="仅选 "+name;
   }
   tabs(s.shows.map((c,i)=>Programs.fallback(c.title)),sync);
   $("edBody").querySelectorAll("input,select").forEach(q=>q.addEventListener("input",live));live();
   $("importCards").onclick=()=>scanner.start();
   Programs.draw({pane:$("templatePanel"),E,source:()=>{if(!save())return null;sync();return item},apply:q=>{
      s.shows[index]=q;streamEditor();$("templatePanel").scrollIntoView({block:"nearest"});
    },notify:note});
   $("newCard").onclick=()=>{if(!save())return;sync();if(s.shows.length>=20)return msg("最多保留 20 个候选，请先移除不用的场次。");index=s.shows.length;s.shows.push(E.card());streamEditor()};
   if($("lastCards"))$("lastCards").onclick=()=>{s.shows=E.copy(s.last);s.selected=-1;index=0;streamEditor()};
   $("discard").onclick=()=>{s.shows.splice(index,1);s.selected=-1;if(!s.shows.length)s.shows=[E.card()];index=Math.min(index,s.shows.length-1);streamEditor()};
   $("goFast").onclick=()=>{s.shows=[];s.selected=-1;finish()};
   op=()=>{sync();s.shows=s.shows.map((v,i)=>({...v,title:Programs.fallback(v.title)}));draft.k=Math.min(s.limit,draft.k);draft.nextK=Math.min(s.limit,draft.nextK);return true};
 }
 function finish(){
   if(!draft.phase){
     draft.lock=null;
     draft.k=Math.min(draft.k,draft.sim.limit);draft.nextK=Math.min(draft.nextK,draft.sim.limit);
   }
   if(!E.valid(draft))return msg("请检查输入的数值和队员名字。");
   $("editor").close();commit(draft);
 }
 $("edForm").onsubmit=ev=>{ev.preventDefault();if(save()&&op())finish()};
 $("edClose").onclick=$("edCancel").onclick=()=>$("editor").close();
 $("profileEdit").onclick=()=>open("profile");$("editGoals").onclick=()=>open("goal");$("editStreams").onclick=()=>open("stream");
 function trainingTarget(){
   if(kind!=="profile")return null;
   const name=E.team(draft)[index];
   return {name,previous:E.kinds.map((_,i)=>vals("rate"+i,3,0)),
     fill(rows){
       for(const {kind,values} of rows)values.forEach((v,j)=>$("rate"+kind+j).value=v);
       $("rateInfo").textContent=`已填入 ${name} 的 ${rows.length} 项训练。点击「保存设置」后生效。`;
       $("rateInfo").classList.add("green");
       $("rateInfo").scrollIntoView({block:"nearest"});
     }};
 }
 const scanner=screenshotInput({E,$,readState,commit,open,note,trainingTarget,fromEditor:(o,i)=>{
   if(kind!=="stream"){note("请在今日直播面板里粘贴截图");return null}
   if(o){draft=o;index=i;streamEditor();$("editor").scrollTop=0;return}
   if(!save())return null;
   const s=E.copy(draft);
   s.sim.shows=s.sim.shows.filter(q=>q.title||q.fans!==null||q.pts!==null||[...q.req,...q.common,...q.extra].some(Boolean));
   return s;
 }});
 function gridText(s){
   const {total,reached,next,gap}=E.slots(s);
   const part=total===null?"团队感知未填":`团队感知 ${number(total)}${reached?" · 已满足 "+reached+" 格门槛":""}`;
   return part+(next?" · 距 "+next+" 格差 "+number(gap):reached?" · 更高门槛未知":"");
 }
 function gridRow(o,z){
  const s=o.sim,calc=z?E.apply(o,z):s;
  return `<div class="boxGrid"><b>芯盒格数　${fmt(s.slots)} / ${fmt(s.capacity)}</b><p>${gridText(s)}</p>${z&&E.slots(s).total!==null?"<p>今日预计 · "+gridText(calc)+"</p>":""}<small>12 格 480　13 格 560　14 格 680</small></div>`;
 }
function rowCheck(name,desc,known,done){
   return `<div class="checkLine"><div class="row"><b>${name}</b><span class="${!known?"muted":done?"green":"yellow"}">${!known?"待核对":done?"达标":"未达标"}</span></div><span>${desc}</span></div>`;
 }
 function targets(o,z){
   const s=z?E.apply(o,z):o.sim,g=s.goal;
   const ratio=(now,goal,suffix,inc=0)=>`${now===null?(inc?"基数未知，累计 +"+number(inc):"未填"):number(now)} / ${goal===null?"未设目标":number(goal)+suffix}${now!==null&&goal!==null&&now<goal?" · 还差 "+number(goal-now)+suffix:""}`;
   let html=rowCheck("团队粉丝",ratio(s.fans,g.fans,"",s.fanAdd),s.fans!==null&&g.fans!==null,s.fans>=g.fans);
   html+=rowCheck("芯盒总星数",ratio(s.chips,g.chips," 星"),s.chips!==null&&g.chips!==null,s.chips>=g.chips);
   const v=E.progress(g,s.people.map(p=>p.v[2]),s.sense);
   if(g.type==="owned")html+=rowCheck("当前持有心得卡",ratio(s.owned,g.cards," 张"),s.owned!=null&&g.cards!=null,s.owned>=g.cards);
   else if(g.type==="cards")html+=rowCheck("本关购买心得卡",ratio(s.purchases,g.cards," 次"),s.purchases!==null&&g.cards!=null,s.purchases>=g.cards);
   else if(v){
     const name=g.type==="person"?"感知 ≥ "+number(g.value):g.type==="mean"?"人均感知":"感知合计";
     html+=rowCheck(name,(v.known?ratio(v.x,v.goal,g.type==="person"?" 人":""):"资料未齐 · 已知 "+number(v.x)+" / "+number(v.goal)),v.known,v.done);
   }else if(g.type==="person"&&g.grade){
     html+=rowCheck("感知 "+esc(g.grade)+" · 手动",ratio(g.met,g.count," 人")+" · 等级分界未填",g.met!==null,g.met>=g.count);
   }else html+=rowCheck("感知目标","未设置数值或评级",false,false);
   return html;
 }
 function rows(o,z){
   const stats=E.calc(o,z);
   return `<div class="attrTable"><div class="attrRow label"><span>队员</span>${E.dims.map(x=>"<span>"+x+"</span>").join("")}</div>`+
     stats.rows.map((r,i)=>`<div class="attrRow"><span>${dname(i)}${z.anchor===i?"<small>主持人</small>":""}</span>${r.delta.map((x,j)=>`<button type="button" data-cell="${i},${j}" class="dayCell ${r.offset[j]?"amended":""}" aria-label="修改${dname(i)}的${E.dims[j]}变化 ${signed(x)}"><b class="${x<0?"down":""}">${signed(x)}</b>
     ${r.offset[j]?'<small class="manualMark">修正 '+signed(r.offset[j])+(x!==r.estimate[j]+r.offset[j]?" · 最低 0":"")+'</small>':""}
     <small>${r.post[j]!==null?number(o.sim.people[i].v[j])+" → "+number(r.post[j]):"累计 "+signed(o.sim.people[i].earned[j]+x)}</small>${r.post[j]!==null?'<small class="sampleGrade">参考 '+E.gradeHint(j,r.post[j])+'</small>':""}</button>`).join("")}</div>`).join("")+"</div>";
 }
 function basis(o,z,jobs){
   const card=E.showOf(o,z),s=o.sim;
   const stream=!z.L?"今天没有安排直播。":card?`${esc(card.title)} · ${dname(z.anchor)} 主持。${s.selected>=0?"只比较指定场次。":"已比较符合专长和人数要求的组合。"}${s.compact?"达标后优先少上人。":""}本场粉丝 ${card.fans===null?"未填":"+"+number(card.fans)}，积分 ${card.pts===null?"未填":"+"+number(card.pts)}。`:"快捷模式按档位估算。填入候选直播后可比较门槛、主持人和实际收益。";
   const reasons=jobs.map((job,i)=>{
     const row=E.trainingKind(job),p=s.people[i],mode=E.focusFor(o,i);
     const pinned=o.pins?.[i]>=0,role=E.isCore(o,i)?mode.label:"辅助 · 感知";
     if(row<0){
       const reason=job===4&&z.day[i]>=100?"直播后满压，不能加练":
         o.p[i]===100&&!(o.before&&z.dated===i)?"行动前已满压":pinned?"手动安排":o.ban?.[i]?"禁训中":"保留压力余量";
       return `<div class="whyRow"><b>${dname(i)} · ${E.labels[job]}</b>　${reason}<span>${role}</span></div>`;
     }
     const values=p.t.map(t=>E.focusValue(mode,t)),single=mode.order.length===1;
     const best=Math.max(...values),goal=single?E.dims[mode.order[0]]:"加权增量";
     const why=pinned?"手动安排":o.phase?"已锁定白天安排":values[row]===best?(single?goal+"增量最高":"加权增量最高"):"优先补感知缺口";
     const compare=values.map((v,j)=>{
       const text=E.kinds[j].slice(0,2)+" +"+number(v);
       return j===row?"<strong>"+text+"</strong>":text;
     }).join("　");
     const rule=single?goal:mode.label+"（"+(mode.order.length===2?"2∶1":"等权")+"）";
     return `<div class="whyRow"><b>${dname(i)} · ${E.kinds[row]}</b>　${why}<span>${rule}　${compare}</span></div>`;
   }).join("");
   return `<details class="basis"><summary>为什么这样排 · 查看三种训练的收益</summary><p>${stream}</p>
     <p>手动安排、压力限制和比赛门槛优先。核心按各自倾向比较，双项取主次 2∶1 的加权平均，三项取平均。辅助比较感知。下表只比较训练，不含直播与事件。</p>${reasons}</details>`;
 }
 function detail(o,z){
   const card=E.showOf(o,z),jobs=E.actions(z,o,o.pins);
   return `<div class="row topwrap"><h2>今日属性变化</h2>${btn("editDelta","修改今日变化")}</div>${rows(o,z)}
     ${basis(o,z,jobs)}
     <details class="decomp"><summary>逐人查看训练、直播与事件修正</summary>
     <div class="helper">按意志 / 逻辑 / 感知排列</div>
     ${E.calc(o,z).rows.map((r,i)=>`<div class="split"><b>${dname(i)}</b><span>${E.kinds[E.trainingKind(jobs[i])]||"未训练"} ${r.tr.map(number).join(" / ")}</span><span>直播 ${r.live.map(number).join(" / ")}</span>${r.offset.some(x=>x!==0)?`<span class="manualMark">修正 ${r.offset.map(signed).join(" / ")}</span>`:""}</div>`).join("")}</details>
     <p class="helper">点任一数值即可修正今天的增减，明天恢复自动估算。${!z.L?"今天只计训练和事件修正。":card?"主持人同时拿参与者和主持人两份加成。":"快捷模式按主训练比例估算直播加成，未知收益未计入。"}等级由圆环进度推算，仅供参考。未录入起点时仅显示累计增量。</p>`;
 }
 function render(o,z,limits){
  const s=o.sim,live=s.shows.length>0,night=!!o.phase,direct=!!o.directMatch,m=!!o.match||direct;
  document.querySelector(".workspace").hidden=m;
  $("finish").hidden=!m;
  $("profileEdit").hidden=$("teamEdit").hidden=night||!!o.complete;
  $("rounds").value=s.rounds;$("rounds").disabled=night;$("day").max=E.totalDays(o);
  for(const f of ["k","nextK"])for(const b of $(f).children)b.disabled=night||(+b.value>s.limit);
  $("fast").hidden=live;$("oldNeed").hidden=s.goal.value!==null;
  $("editStreams").textContent=live?"编辑直播":"填写点数";
  $("showInfo").innerHTML=live?`<div class="programlist">${s.shows.map((r,i)=>`<div class="${z?.program===i?"chosenShow":""}"><b>${esc(r.title)}</b><span>${r.req.map((x,j)=>x?E.skills[j]+x:"").filter(Boolean).join(" · ")||"专长不限"}</span></div>`).join("")}</div><div class="helper">${s.selected<0?"候选择优":"仅选指定场次"}，最多 ${s.limit} 人。下一天需按新场次填写。</div>`:'<p class="helper">目前按档位估算。可填写门槛、展开模板，或直接粘贴截图。</p>';
  $("goalInfo").innerHTML='<div class="helper">'+(z?"含今日预计收益，按实际结果核对。":"按当前已录数据核对。")+'</div>'+targets(o,z)+gridRow(o,z);
  $("noStream").checked=!!o.noStream;
  $("dateArea").hidden=night;$("date").checked=!!o.date;$("goDate").hidden=!o.date;
  if(!night&&o.date){
    const box=$("dateWho");
    box.replaceChildren(new Option(o.pick>=0||!z?"自动安排":"自动 · "+people()[z.dated],"-1"));people().forEach((v,i)=>box.add(new Option(v,String(i))));box.value=o.pick??-1;
    $("dateWhen").value=o.before?"before":"after";
    $("dateInfo").textContent=!z?"请核对约会人选或白天安排。":o.before?`${people()[z.dated]}　晨压 ${o.p[z.dated]} → 约会后 ${Math.max(0,o.p[z.dated]-20)} → 行动后 ${z.day[z.dated]}`:`${people()[z.dated]} 行动后 ${z.day[z.dated]} → 约会后 ${z.adjusted[z.dated]}。`;
  }
  $("showResult").hidden=!z||(!live&&!!z.L);
  $("showResult").replaceChildren();
  $("todayNumbers").hidden=!z;
  if(!z&&!direct)return;
  if(!direct){
  const gain=E.calc(o,z),card=E.showOf(o,z);
  if(!z.L){
    const title=night?"今日未开播":o.noStream?"今日不开播":"自动跳过直播";
    $("showResult").innerHTML=`<div class="row topwrap"><strong>${title}</strong><span class="noStreamTotal">直播收益为 0</span></div>${!night&&limits.offReason?`<p class="noStreamInfo">${esc(limits.offReason)}</p>`:""}`;
  }else if(card)$("showResult").innerHTML=`<div class="row topwrap"><strong>${esc(card.title)} · ${dname(z.anchor)} 主持</strong><span>${E.num[z.L]} / ${s.limit} 人</span></div>
    <div class="specs">${abbr(s,z.L,card.req)}</div>
    <div class="programBonus">粉丝 ${card.fans===null?"未知":"+"+number(card.fans)}　积分 ${card.pts===null?"未知":"+"+number(card.pts)}<br>主持人总加成　${E.dims.map((d,j)=>d+" +"+(card.common[j]+card.extra[j])).join("　")}</div>`;
  $("todayNumbers").innerHTML=detail(o,z);
  const edited=E.adjusted(o),n=edited?o.daily.flat().filter(x=>x!==0).length:0;
  $("editDelta").onclick=$("quickDelta").onclick=()=>editDaily(o,z);
  $("todayNumbers").querySelectorAll("[data-cell]").forEach(b=>b.onclick=()=>editDaily(o,z,...b.dataset.cell.split(",").map(Number)));
  $("dayEdits").textContent=edited?"今日已修正 "+n+" 项 · 仅当天有效":night?"遇到事件？可按实际结果修正":"自动估算 · 可按事件修正";
  $("dayEdits").classList.toggle("green",edited);
  $("gain").innerHTML=[["训练人次",gain.count,"人次"],[E.focusLabel(o),signed(gain.focusGain),"点"],["全队感知",signed(gain.per),"点"]].map(([n,v,u])=>`<div><small>${n}</small><b>${v}</b><span>${u}</span></div>`).join("");
  }
  if(!m)return;
  const win=o.complete?.win,done=!!o.complete,last=o.day===E.totalDays(o),cur=direct?s:E.apply(o,z),end=E.after(direct?o.p:z.end,!!win);
  const total=(a,b)=>a===null?"累计 "+signed(b):number(a);
  $("finish").innerHTML=`<div class="row topwrap"><div><div class="eyebrow">关卡第 ${E.calendar(o).day+1} 天　·　第 ${E.calendar(o).r} / ${s.rounds} 轮</div><h2>${done?"本关养成结束":"比赛日 · 白天"}</h2></div><span class="statuschip">${done?(win?"达标获胜 · 已减压":"已结算 · 无减压"):"今日无训练、直播或晚间活动"}</span></div>
   ${direct?'<div class="tip matchJump">直接接入比赛日。未补算此前的直播、训练和晚间活动，当前压力及属性按已录数据结算。</div>':""}
   <div class="matchTotals">团队粉丝　<b>${total(cur.fans,cur.fanAdd)}</b>　　 积分　<b>${total(cur.pts,cur.ptAdd)}</b></div>
   <div class="matchChecks">${targets(o,z)}</div>
   ${gridRow(o,z)}
   <div class="attrTable finalTable"><div class="attrRow label"><span>队员</span><span>意志</span><span>逻辑</span><span>感知</span><span>压力</span></div>
   ${cur.people.map((v,i)=>`<div class="attrRow"><span>${dname(i)}</span>${v.v.map((x,j)=>`<span>${total(x,v.earned[j])}</span>`).join("")}<b>${end[i]}</b></div>`).join("")}</div>
   <p class="helper">数值为当前估算，未知基数时只显示已记录的增量。${done?"本关已到最后一轮，不会继续生成下一天。":"请以游戏内的达标情况和比赛结果为准，三项齐全且获胜才全员减 10。"}</p>
   <div class="row topwrap"><div class="row topwrap">${done?"":btn("reviseGoal","核对比赛条件")}${direct?(done?"":btn("matchImport","导入队员总览")+btn("matchPressure","修改压力")):btn("reviseDelta","修正第 "+o.day+" 养成日增减")}</div><div class="row actions" id="resultActions"></div></div>`;
  const add=(id,t,fn,primary)=>{const b=document.createElement("button");b.type="button";b.className="btn "+(primary?"primary":"soft");b.id=id;b.textContent=t;b.onclick=fn;$("resultActions").append(b)};
  if(!direct)$("reviseDelta").onclick=()=>editDaily(o,z);
  if(direct&&!done){
    $("matchImport").onclick=()=>scanner.start("player");
    $("matchPressure").onclick=()=>{
      draft=E.copy(o);kind="matchPressure";
      $("edTitle").textContent="比赛日压力";$("edError").textContent="";$("edSave").textContent="保存压力";
      $("edBody").innerHTML=cols(E.I.map(i=>field("matchP"+i,people()[i],o.p[i],100)).join(""),2);
      for(const i of E.I)$("matchP"+i).required=true;
      op=()=>{draft.p=vals("matchP",4);return true};
      $("editor").showModal();
    };
  }
  if(done)add("again","开始新关卡",reset,true);
  else{
    $("reviseGoal").onclick=()=>open("goal");
    add("noReward","未减压"+(last?" · 结束":" · 下一轮"),()=>go(false));
    add("reward","达标获胜 −10"+(last?" · 结束":" · 下一轮"),()=>go(true),true);
  }
 }
 return {render,open};
}
function reference(esc){
 const E=Growth;
 document.getElementById("snapshots").innerHTML=`<div class="row topwrap"><h2>截图参考值</h2><span class="meta">因角色和局外养成而异，可在实时排班修改</span></div>
 <div class="refGrid"><div><h3>训练增量</h3><table><thead><tr><th>项目</th>${E.dims.map(x=>"<th>"+x+"</th>").join("")}</tr></thead><tbody>${E.rates().map((v,i)=>`<tr><td>${E.kinds[i]}</td>${v.map((x,j)=>`<td class="${i===j?"green":""}">+${x}</td>`).join("")}</tr>`).join("")}</tbody></table><p class="helper">东爱璃示例压力 40 / 100，意志 113（E），逻辑 235（D−），感知 55（F+）。</p></div>
 <div><h3>直播专长</h3><table><thead><tr><th>队员</th>${E.skills.map(x=>"<th>"+x+"</th>").join("")}</tr></thead><tbody>${E.samples.map((v,i)=>`<tr><td>${E.examples[i]}</td>${v.map(x=>"<td>"+x+"</td>").join("")}</tr>`).join("")}</tbody></table></div></div>
 <p class="helper">每个参播者同时贡献四项专长。东爱璃单人参加「外卖判官」时，游戏 0/1 表示还缺 1 点，雪糕或塔菲可以补足。在实时排班页按 Ctrl + V 粘贴完整直播卡片，同名直播按当次截图核对收益。</p>
 <div class="refGrid refsMore"><div><h3>团队感知与最大格数</h3><table><thead><tr><th>已知门槛</th><th>12 格</th><th>13 格</th><th>14 格</th></tr></thead><tbody><tr><td>团队感知</td><td>480</td><td>560</td><td>680</td></tr></tbody></table>
 <p class="helper">示例当前 11 / 36 格，团队感知 647 已满足 13 格门槛，离 14 格还差 33 点。不直接把当前格数改为 13。</p></div>
 <div><h3>属性与评级样本</h3><table><tbody>${E.observed.map((a,i)=>`<tr><td>${E.dims[i]}</td><td>${a.map(([n,t])=>n+" "+t).join("　")}</td></tr>`).join("")}</tbody></table></div></div>
 <p class="helper">按本档内圆环进度随点数线性增加推算。以 D+ 为例，296 约占 78°，300 占 90°，374 约占 313°，都与起点 270、跨度 120 吻合。C− 的 392、398、426 分别约占 12°、48°、216°，推算起点 390、跨度 60。</p>
 <div class="tierStrip">${E.tiers.map(([label,lo],i)=>`<span><b>${label}</b>${lo}${i<E.tiers.length-1?"～"+(E.tiers[i+1][1]-1):" 起"}</span>`).join("")}</div>
 <p class="helper">上表是估计区间。C 的起点由 C− 外推，未直接观察。低于 E 的信息不足。感知条件的「采用推算值」会填入相应的门槛，确认后才参与排班。</p>`;
}
