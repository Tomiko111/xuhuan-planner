"use strict";
const Growth=(base=>{
 const {I,bits,num,core,tag,team}=base;
 const skills=["唱歌","跳舞","游戏","杂谈"],dims=["意志","逻辑","感知"];
 // Each preference has the same total weight so neither member of a dual
 // core gains priority just by selecting more attributes.
 const attributes=["will","logic","sense"];
 const focusModes=[
   ...dims.map((dim,i)=>({id:attributes[i],label:"主练"+dim,order:[i]})),
   ...dims.flatMap((dim,i)=>dims.flatMap((other,j)=>i===j?[]:[{
     id:attributes[i]+"-"+attributes[j],label:"主"+dim+" · 副"+other,order:[i,j]
   }])),
   {id:"all",label:"三项同练",order:[0,1,2]}
 ];
 const modesById=new Map(focusModes.map(m=>[m.id,m]));
 function focusFor(o,i){
   if(!base.isCore(o,i))return modesById.get("sense");
   return modesById.get(o.sim.people[i].focus)||modesById.get("will");
 }
 function focusValue(mode,v){
   const [main,secondary,third]=mode.order;
   if(secondary===undefined)return v[main];
   if(third===undefined)return (2*v[main]+v[secondary])/3;
   return (v[0]+v[1]+v[2])/3;
 }
 function focusLabel(o){
   const modes=base.leaders(o).map(i=>focusFor(o,i));
   return modes[0].order.length===1&&modes.every(m=>m.id===modes[0].id)
     ?"核心"+dims[modes[0].order[0]]:"核心加权增量";
 }
 function setFocus(o,i,id){
   if(!o.sim||o.forming||o.match||o.directMatch||o.complete||!I.includes(i)||!base.isCore(o,i)||
      !modesById.has(id)||focusFor(o,i).id===id)return o;
   const next=copy(o);
   next.sim.people[i].focus=id;
   if(!o.phase)next.lock=null;
   delete next.preview;
   return next;
 }
 const examples=["东爱璃","早稻叽","雪糕","永雏塔菲"];
 const samples=[[1,1,0,3],[2,1,0,1],[0,0,1,1],[0,0,2,0]];
 const rates=()=>[[66,24,22],[23,52,19],[20,18,39]];
 const nil=()=>[null,null,null],zeros=()=>[0,0,0];
 const copy=v=>JSON.parse(JSON.stringify(v));
 const card=(id=0)=>id===1?{title:"弹唱歌会",req:[1,1,0,1],fans:6916,pts:219,common:[0,25,0],extra:[0,38,0],host:-1}:
  id===2?{title:"外卖判官",req:[1,0,1,1],fans:6076,pts:198,common:[0,0,23],extra:[0,0,34],host:-1}:
  {title:"",req:[0,0,0,0],fans:null,pts:null,common:zeros(),extra:zeros(),host:-1};
 const goal=()=>({fans:null,chips:null,type:"person",value:null,count:1,grade:"",met:null,cards:null});
 const exampleGoal=()=>({...goal(),fans:13000,chips:21,grade:"E+"});
 const roundTwo=()=>({...goal(),fans:37600,chips:66,type:"cards",cards:3});
 const roundThree=()=>({...goal(),fans:68300,chips:93,type:"owned",cards:8});
 const goalForRound=r=>r===2?roundTwo():r===3?roundThree():goal();
 const thresholds=[[12,480],[13,560],[14,680]];
 const observed=[[[99,"E"],[113,"E"],[114,"E"],[199,"E+"],[219,"D−"],[222,"D−"],[265,"D"],[296,"D+"],[316,"D+"],[319,"D+"],[326,"D+"],[362,"D+"]],[[155,"E+"],[186,"E+"],[235,"D−"],[265,"D"],[277,"D+"],[295,"D+"],[301,"D+"],[329,"D+"],[374,"D+"],[392,"C−"],[398,"C−"],[426,"C−"]],[[55,"F+"],[152,"E+"],[172,"E+"],[174,"E+"],[229,"D−"],[248,"D"],[251,"D"],[268,"D"],[300,"D+"],[319,"D+"],[322,"D+"],[339,"D+"]]];
 // Fitted from the progress arcs, intentionally separate from manually entered grade gates.
 const tiers=[["E",90],["E+",150],["D−",210],["D",240],["D+",270],["C−",390],["C",450]];
 const estimate=tier=>tiers.find(([k])=>k===String(tier).trim().toUpperCase().replace(/[-－–]/g,"−").replace("＋","+"))?.[1];
 function gradeHint(k,v){
  if(v===null)return "";
   if(v>=90)return v>=450?"≥ C（估）":tiers.filter(a=>a[1]<=v).at(-1)[0]+"（估）";
  const arr=observed[k],low=arr.filter(x=>x[0]<=v).at(-1),high=arr.find(x=>x[0]>=v);
  if(!low)return "≤ "+high[1];
  if(!high)return "≥ "+low[1];
  return low[1]===high[1]?low[1]:low[1]+"～"+high[1];
 }
 function slots(s){
  const v=s.people.map(p=>p.v[2]);
  const total=s.sense??(v.every(x=>x!==null)?sum(v):null);
  const reached=total===null?null:thresholds.filter(([n,p])=>p<=total).at(-1);
  const next=total===null?null:thresholds.find(([n,p])=>p>total);
  return {total,reached:reached?.[0]??null,next:next?.[0]??null,gap:next?next[1]-total:null};
 }
 const person=(name,sim)=>{
  const ix=examples.indexOf(name==="塔菲"?"永雏塔菲":name==="东爱璃Lovely"?"东爱璃":name);
  const profile={focus:"will",star:null,skill:ix<0?[null,null,null,null]:samples[ix].slice(),v:nil(),t:rates(),earned:zeros()};
  // Replacing a teammate must not silently expand a restricted selection.
  if(sim?.people?.some(p=>p.rushAllowed===false))profile.rushAllowed=false;
  return profile;
 };
 const blank=names=>({rounds:5,liveCost:20,trainCost:30,daysPerRound:2,fullRound:false,finalRush:false,considerGroup:false,groupExtra:base.defaultGroupExtra,considerCup:false,limit:3,people:names.map(name=>person(name)),fans:null,pts:null,chips:null,fanAdd:0,ptAdd:0,
   goal:goal(),purchases:0,owned:null,sense:null,slots:null,capacity:36,shows:[],last:[],selected:-1,compact:false,boardSeen:false});
 function initial(){
  const o=base.initial();o.cores=[0,1];o.team=examples.slice();o.sim=blank(o.team);o.logicBonus=0;o.date=false;o.pick=-1;o.before=true;return o;
 }
 // A date correction changes only the time pointer. It never runs an action,
 // advances a match, or substitutes a different round's goals.
 function dates(rounds,len=2){
   return Array.from({length:rounds*(len+1)},(_,i)=>{
     const r=Math.floor(i/(len+1))+1,slot=i%(len+1)+1,match=slot===len+1,day=(r-1)*len+Math.min(slot,len);
     return {r,day,slot,match,calendar:i+1,label:"第 "+(i+1)+" 天 · 第 "+r+" 轮 · "+(match?"比赛日":"养成日 "+day)};
   });
 }
 const currentDate=o=>base.calendar(o).day+Number(!!(o.match||o.directMatch));
 const totalDays=o=>o.sim.rounds*base.span(o);
 function horizon(o){
   if(o.match||o.directMatch||o.complete||o.forming)return 0;
   const {len,j}=base.calendar(o),remaining=len-j+1;
   return o.sim?.fullRound?remaining:Math.min(2,remaining);
 }
 function setLength(o,len){
   if(!Number.isInteger(len)||len<1||len>99||len===base.span(o)||o.complete)return o;
   const {r,j}=base.calendar(o);
   // Preserve the round and position without simulating days or settling a match.
   const day=(r-1)*len+(o.match||o.directMatch?len:Math.min(j,len));
   const next={...o,day,sim:{...o.sim,daysPerRound:len}};
   if(!o.phase)next.lock=null;
   delete next.preview;
   return next;
 }
 function setDate(o,value,initializing=false){
   const d=dates(o.sim.rounds,base.span(o))[value-1];
   if(!d||!Number.isInteger(value)||o.complete||(o.phase&&d.match!==!!o.match))return o;
   const result={...o,day:d.day};
   if(!o.phase&&d.match)result.directMatch=true;
   else delete result.directMatch;
   if(initializing)result.sim={...o.sim,goal:goalForRound(d.r)};
   return result;
 }
 function finishRoster(o){
   delete o.forming;
   for(const i of I)if(!o.team[i]){
     o.forming=true;
     o.p[i]=0;o.ban[i]=0;o.notes[i]="";o.pins[i]=-1;
     o.sim.people[i]={...person(""),t:[zeros(),zeros(),zeros()]};
   }
   return o;
 }
 function clearRoster(o,fromStart=false){
   const fresh=initial(),s=fresh.sim,prior=o.sim;
   fresh.team=["","","",""];
   fresh.talk=o.talk;fresh.nextTalk=fromStart?o.talk:o.nextTalk;
   fresh.before=o.before!==false;
   for(const k of ["rounds","liveCost","trainCost","daysPerRound","fullRound","considerGroup","groupExtra","considerCup","limit","compact"])s[k]=prior[k];
   s.finalRush=!fromStart&&prior.finalRush===true&&prior.people.every(p=>p.rushAllowed!==false);
   s.boardSeen=!!prior.boardSeen;
   if(!fromStart){
     for(const k of ["day","k","s","w","logicBonus","g","nextK"])fresh[k]=o[k];
     if(o.noStream)fresh.noStream=true;
     if(o.directMatch)fresh.directMatch=true;
     for(const k of ["fans","pts","chips","fanAdd","ptAdd","purchases","owned","slots","capacity","selected"])s[k]=prior[k];
     s.goal={...prior.goal,met:null};
     for(const k of ["shows","last"])s[k]=prior[k].map(q=>({...copy(q),host:-1}));
   }
   return finishRoster(fresh);
 }
 function upgrade(o){
  if(o.team)o.team=team(o);
  if(!o.sim)o.sim=blank(team(o));
  if(!o.cores)o.cores=[0,1];
  if(o.before===undefined)o.before=!o.phase;
  const s=o.sim;
  s.liveCost??=20;s.trainCost??=30;
  s.daysPerRound??=2;
  o.logicBonus??=0;
  for(const p of s.people)p.focus??="will";
  s.fullRound??=false;
  s.finalRush??=false;
  s.considerGroup??=o.eve?.mode===1;
  s.groupExtra??=base.defaultGroupExtra;
  s.considerCup??=false;
  if(s.purchases===undefined)s.purchases=null;
  if(s.owned===undefined)s.owned=null;
  if(s.sense===undefined)s.sense=null;
  if(s.slots===undefined)s.slots=null;
  if(s.capacity===undefined)s.capacity=36;
  if(o.phase&&o.eve?.date){
    const z=base.plan(o)?.[0];
    if(z){o.dated=z.dateTarget;o.eve.actual=base.chat(o.eve.actual,o.dated,20);o.eve.date=false;o.eve.pick=-1}
  }
  if(o.day>totalDays(o)){o.day=totalDays(o);o.lock=null;o.phase=0;o.preview=null;delete o.eve;delete o.complete}
  return o;
 }
 const numeric=x=>Number.isFinite(x)&&x>=0&&x<=1e12;
 const signed=x=>Number.isFinite(x)&&Math.abs(x)<=1e12;
 const blankDay=()=>I.map(()=>zeros());
 const adjusted=o=>!!o.daily?.some(row=>row.some(x=>x!==0));
 function withoutDay(o){const next={...o};delete next.daily;delete next.rerank;return next}
 const may=x=>x===null||numeric(x);
 const vec=(x,n,fn=numeric)=>Array.isArray(x)&&x.length===n&&x.every(fn);
 const range=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
 const pressureAmount=v=>v===undefined||range(v,0,100);
 const str=(t,n)=>typeof t==="string"&&t.length<=n;
 const cardOK=c=>!!c&&str(c.title,40)&&vec(c.req,4,v=>range(v,0,9999))&&may(c.fans)&&may(c.pts)&&vec(c.common,3)&&vec(c.extra,3)&&range(c.host,-1,3);
 function simOK(s){
  const g=s?.goal;
  return !!g&&(s.boardSeen===undefined||typeof s.boardSeen==="boolean")&&range(s.rounds,1,5)&&range(s.limit,1,4)&&typeof s.compact==="boolean"&&
    (s.daysPerRound===undefined||range(s.daysPerRound,1,99))&&
    pressureAmount(s.liveCost)&&pressureAmount(s.trainCost)&&
    [s.fullRound,s.finalRush,s.considerGroup,s.considerCup].every(v=>v===undefined||typeof v==="boolean")&&
    (s.groupExtra===undefined||base.groupExtras.includes(s.groupExtra))&&
    vec(s.people,4,p=>p&&(p.rushAllowed===undefined||typeof p.rushAllowed==="boolean")&&
      [p.liveCost,p.trainCost,p.relief].every(pressureAmount)&&(p.focus===undefined||modesById.has(p.focus))&&(p.star===null||range(p.star,1,5))&&vec(p.skill,4,x=>x===null||range(x,0,9999))&&vec(p.v,3,may)&&vec(p.earned,3,signed)&&vec(p.t,3,r=>vec(r,3)))&&
    [s.fans,s.pts,s.chips,g.fans,g.chips,g.value].every(may)&&numeric(s.fanAdd)&&numeric(s.ptAdd)&&
    range(g.count,1,4)&&["person","total","mean","cards","owned"].includes(g.type)&&str(g.grade,16)&&(g.met===null||range(g.met,0,4))&&
    [s.purchases,s.owned,s.sense,s.slots,s.capacity,g.cards].every(x=>x===undefined||may(x))&&
    [s.shows,s.last].every(a=>Array.isArray(a)&&a.length<=20&&a.every(cardOK))&&range(s.selected,-1,s.shows.length-1);
 }
 function valid(o){
  if(!o||typeof o!=="object"||("sim" in o&&!simOK(o.sim))||!vec(o.p,4,v=>range(v,0,100))||!base.valid(applied(o)))return false;
  if(o.logicBonus!==undefined&&(!numeric(o.logicBonus)||o.logicBonus>1e6))return false;
  if(o.daily!==undefined&&!vec(o.daily,4,r=>vec(r,3,x=>Number.isSafeInteger(x)&&Math.abs(x)<=1e9)))return false;
  if(o.rerank!==undefined&&typeof o.rerank!=="boolean")return false;
  if(o.before!==undefined&&typeof o.before!=="boolean")return false;
  if(o.directMatch!==undefined&&(o.directMatch!==true||o.phase||o.match||!base.calendar(o).last||!o.sim))return false;
  if(o.complete&&(!o.sim||(!o.match&&!o.directMatch&&!o.phase)||o.day!==totalDays(o)||typeof o.complete.win!=="boolean"))return false;
  if(o.eve?.mode===1&&o.sim?.considerGroup===false||o.eve?.mode===2&&!o.sim?.considerCup)return false;
  if(o.match&&(!o.phase||!base.calendar(o).last)||(o.match||o.complete)&&base.pendingNight(o.eve))return false;
  if(o.pick!==undefined&&!range(o.pick,-1,3)||o.dated!==undefined&&!range(o.dated,-1,3)||o.date!==undefined&&typeof o.date!=="boolean")return false;
  if(o.sim&&o.day>totalDays(o))return false;
  if(o.phase&&!o.lock.L&&((o.program??-1)!==-1||(o.anchor??-1)!==-1))return false;
  if(o.phase&&o.lock.L&&o.sim?.shows?.length&&(!range(o.program,0,o.sim.shows.length-1)||!I.includes(o.anchor)||!(o.lock.L&bits[o.anchor])))return false;
  return true;
 }
 const plus=(v,w)=>v.map((x,i)=>x+w[i]);
 const sum=a=>a.reduce((s,v)=>s+v,0);
 const has=(m,i)=>!!(m&bits[i]);
 function totalSkills(s,L){return skills.map((_,j)=>I.reduce((r,i)=>r+(has(L,i)?s.people[i].skill[j]||0:0),0))}
 function applied(o){
   return o.phase&&o.before&&o.date&&I.includes(o.dated)?{...o,p:base.chat(o.p,o.dated,20)}:o;
 }
 // A v1.4.5 save can have a second action locked after the stream filled
 // the bar. Keep the stream, its real pressure and every other person's job.
 function recoverActions(o){
   const m=o?.lock;
   if(o?.phase!==1||o.sim?.finalRush!==true||!base.finalRound(o)||!m||
      !range(m.L,0,15)||!range(m.T,0,15)||!range(m.flip,0,15)||
      !vec(o.p,4,v=>range(v,0,100))||
      (o.pins!=null&&!vec(o.pins,4,v=>range(v,-1,7)))||
      (m.train!==undefined&&!vec(m.train,4,v=>range(v,0,3))))return o;
   const p=applied(o).p;
   const blocked=I.filter(i=>has(m.L|m.T,i)&&p[i]>=100);
   const skipped=I.filter(i=>has(m.L&m.T,i)&&p[i]+base.liveCost(o,i)>=100);
   if(!blocked.length&&!skipped.length)return o;
   const fixed={...o,lock:{...m},pins:(o.pins||base.automatic()).slice(),preview:null};
   if(blocked.length){
     // No legal first action: a live host or the show's requirements may
     // also be invalid. Reopen just this day for confirmation.
     for(const i of blocked)fixed.pins[i]=0;
     fixed.phase=0;fixed.lock=null;
     for(const k of ["eve","lockedTalk","lockedRelief","lockedH","dated","program","anchor","match","complete"])delete fixed[k];
   }
   if(fixed.lock&&m.train)fixed.lock.train=m.train.slice();
   for(const i of skipped){
     if(fixed.pins[i]>=4)fixed.pins[i]=4;
     if(!fixed.lock)continue;
     fixed.lock.T&=~bits[i];fixed.lock.flip&=~bits[i];
     if(fixed.lock.train)fixed.lock.train[i]=0;
   }
   return fixed;
 }
 function starts(o){
   if(o.phase)return [applied(o)];
   if(!o.date||o.before===false)return [o];
   return (I.includes(o.pick)?[o.pick]:I).map(i=>({...o,date:false,pre:i,p:base.chat(o.p,i,20)}));
 }
 function actionStart(o,i){
   return o.date&&o.before!==false&&(!I.includes(o.pick)||o.pick===i)?Math.max(0,o.p[i]-20):o.p[i];
 }
 function forecastAction(o,i,code){
   return base.pressure(actionStart(o,i),code,base.canRush(o),o,i);
 }
 // A game event may rule out all streams even when pressure and skills permit one.
 function setNoStream(o,off){
   if(o.phase||o.match||o.directMatch||o.complete)return o;
   const next={...o,lock:null};
   if(off){
     next.noStream=true;
     // Keep pinned training/rest. A stream-only slot is free for the planner.
     next.pins=(o.pins||base.automatic()).map(v=>v<4?v:v===4?-1:v&3);
   }else delete next.noStream;
   return next;
 }
 function options(o){
   const map=new Map();
   for(const v of starts(o))if(!base.rules(v).why)for(const q of optionsFor(v))map.set(q.index+"-"+q.L,q);
   return [...map.values()].sort((a,b)=>a.missing-b.missing||num[a.L]-num[b.L]||a.L-b.L);
 }
 function optionsFor(o){
  const s=o.sim,bound=base.rules(o),items=[];
  const rush=base.canRush(o);
  if(!bound.size)return items;
  for(let L=1;L<16;L++){
    if(num[L]>s.limit||(L&bound.fixed)!==bound.live||I.some(i=>has(L,i)&&!base.canAct(o.p[i],4,rush,o,i)))continue;
    const totals=totalSkills(s,L);
    s.shows.forEach((q,index)=>{
      if(s.selected!==-1&&s.selected!==index||q.host>=0&&!has(L,q.host))return;
      const gap=q.req.map((v,i)=>Math.max(0,v-totals[i]));
      items.push({index,L,totals,gap,missing:sum(gap)});
    });
  }
  return items.sort((a,b)=>a.missing-b.missing||num[a.L]-num[b.L]||a.L-b.L);
 }
 function rules(o){
   const a=starts(o).map(rulesFor);
   return a.find(v=>!v.why&&v.size)||a.find(v=>!v.why)||a.find(v=>!v.unsafe)||a[0];
 }
 function rulesFor(o){
  const a=base.rules(o),s=o.sim;
  if(a.why||o.phase)return a;
  if(!a.size){
    a.offReason=o.noStream?"今天已手动关闭直播，下一养成日恢复自动排班。":a.fixed?"按当前手动安排和压力，没有可参播的队员。" :
     o.p.every(v=>v>=100)?"全员行动前已满压，今天安排休息。":"按当前压力和满压限制，没有能参播的队员。";
    return a;
  }
  if(!s?.shows.length)return a;
  const all=optionsFor(o);
  if(!all.length)a.offReason="当前主持人、参播上限、压力和手动安排下，没有可用的参播组合。";
  else if(all[0].missing){
    const x=all[0],title=s.shows[x.index].title||"直播";
    a.offReason="没有满足要求的场次。"+title+" 最接近的组合为 "+tag(x.L,o)+"，还差 "+skills.map((k,i)=>x.gap[i]?k+" "+x.gap[i]+" 点":"").filter(Boolean).join("、")+"。";
  }
  if(a.offReason){
    if(a.live)a.why=a.offReason+"请调整指定参播者或勾选「今日不开播」。";
    else a.size=0;
  }
  return a;
 }
 function showOf(o,z){return z?.L?o.sim?.shows?.[z.program]||null:null}
 function calc(o,z){
  if(z.projected)o=futureInputs(o);
  const s=o.sim,q=showOf(o,z),jobs=base.actions(z,o,o.pins);
  const rows=I.map(i=>{
    const p=s.people[i],t=jobs[i]&3;
    const tr=t?p.t[base.trainingKind(t)]:zeros(),live=zeros();
    if(has(z.L,i)){
      if(q)for(let j=0;j<3;j++)live[j]=q.common[j]+(z.anchor===i?q.extra[j]:0);
      else if(num[z.L]===o.k&&o.k===1&&o.s!=="?"){
        const coeff=[+o.s[0],2-o.s[0]-o.s[1],+o.s[1]];
        for(let j=0;j<3;j++)live[j]=Math.round(coeff[j]*p.t[j][j]/3);
      }else if(num[z.L]===o.k&&o.k>1){
        live[0]=Math.round(o.w*p.t[0][0]);
        live[1]=Math.round((o.logicBonus??0)*p.t[1][1]);
        live[2]=Math.round(o.g*p.t[2][2]);
      }
    }
    const estimate=plus(tr,live),offset=o.daily?.[i]||zeros();
    // Each offset belongs to a player and this day only. Never change the
    // training matrix or broadcast reward; both can be reused the next day.
    const delta=estimate.map((x,j)=>p.v[j]===null?x+offset[j]:Math.max(-p.v[j],x+offset[j]));
    return {tr,live,estimate,offset,delta,post:p.v.map((v,j)=>v===null?null:v+delta[j])};
  });
  const cores=base.leaders(o);
  const focusGain=sum(cores.map(i=>focusValue(focusFor(o,i),rows[i].delta)));
  return {rows,fans:z.L?q?.fans??null:0,pts:z.L?q?.pts??null:0,focusGain,totalGain:sum(rows.map(r=>sum(r.delta))),
    will:sum(cores.map(i=>rows[i].delta[0])),per:sum(rows.map(a=>a.delta[2])),count:num[z.T]};
 }
 const bestValue=(p,j)=>Math.max(...p.t.map(a=>a[j]));
 function portions(o,rows,key){
   return sum(rows.map((r,i)=>{
     const points=bestValue(o.sim.people[i],2);
     return points?r[key][2]/points:0;
   }));
 }
 function gain(z,o,f=o){
   if(!o?.sim)return base.gain(z,o,f);
   const r=calc(o,z);
   return [r.focusGain,portions(o,r.rows,"estimate")];
 }
 function changeUnits(o,z){
  if(!adjusted(o))return 0;
  const rows=z?calc(o,z).rows:null;
  return sum(o.sim.people.map((p,i)=>{
   const points=rows?rows[i].delta[2]-rows[i].estimate[2]:o.daily[i][2];
   const amount=bestValue(p,2);
   return amount>0?points/amount:0;
  }));
 }
 function progress(g,v,sense=null){
  if(g.value===null||g.type==="cards"||g.type==="owned")return null;
  const vals=v.filter(x=>x!==null).sort((a,b)=>b-a);
  if(g.type!=="person"){
    if(sense===null&&vals.length!==4)return null;
    const x=(sense??sum(vals))/(g.type==="mean"?4:1);
    return {x,goal:g.value,done:x>=g.value,score:Math.min(g.value,x),known:true};
  }
  const x=vals.filter(x=>x>=g.value).length;
  return {x,goal:g.count,done:x>=g.count,score:sum(vals.slice(0,g.count).map(x=>Math.min(g.value,x))),known:vals.length===4||x>=g.count};
 }
 const better=(u,v)=>{if(!v)return true;for(let i=0;i<u.length;i++)if(Math.abs(u[i]-v[i])>1e-6)return u[i]>v[i];return false};
 const val=(s,x)=>x===null?null:s+x;
 const board=(s,o)=>s.people.map(p=>p.v[2]);
 // Don't assume a free pressure cap at the edge of a short preview.
 // Tomorrow's ban depends on today's peak, even after a night of relief.
 function future(o,p,hit){
  const rush=base.canRush(o,1)&&base.lastTraining(o,1);
  const k=base.allowed(p,o.nextK,rush,o);
  const trainMask=I.reduce((m,i)=>m|(base.canAct(p[i],1,rush,o,i)&&!has(hit,i)&&(o.ban?.[i]||0)<=1?bits[i]:0),0);
  const seen=new Map();
  for(let L=0;L<16;L++){
    if(num[L]!==k||I.some(i=>has(L,i)&&!base.canAct(p[i],4,rush,o,i)))continue;
    const T=I.reduce((m,i)=>m|(has(trainMask,i)&&(!has(L,i)||base.canAct(p[i],5,rush,o,i))?bits[i]:0),0);
    const z=base.act(p,L,T,0,0,0,rush,o);if(!z)continue;
    // Highest pressure need not mean the greatest actual benefit.
    const preferred=base.leaders(o)[1]??base.leaders(o)[0],peak=Math.max(...z.day);
    for(const h of I){
      if(!z.day[h]&&peak)continue;
      const end=base.chat(z.day,h,base.relief(o,h,true));
      const cost=(rush?num[base.fullMask(z.day)]*1000:0)+sum(end)+Math.max(...end)+sum(end.map(x=>x*x))*.0001;
      const prev=seen.get(T);
      if(!prev||cost<prev.cost||cost===prev.cost&&has(L,preferred)&&!has(prev.L,preferred))seen.set(T,{...z,h,end,cost});
    }
  }
  return [...seen.values()];
 }
 // Saved action codes are 1=physical, 3=strategy, 2=performance.
 // Compare training vectors against the active preference. Preserve alternate
 // projects that gain more perception when a match requirement could bind.
 function trainingChoices(o,i,threshold=false){
   const p=o.sim.people[i],mode=focusFor(o,i);
   const choices=[1,3,2].map(code=>{
     const row=p.t[base.trainingKind(code)];
     const tie=mode.order.length===3?Math.min(...row):row[mode.order[0]];
     return {code,row,score:focusValue(mode,row),tie};
   });
   choices.sort((a,b)=>b.score-a.score||b.tie-a.tie||b.row[2]-a.row[2]||b.row[0]-a.row[0]||b.row[1]-a.row[1]);
   if(!threshold||!base.isCore(o,i))return [choices[0].code];
   let high=-1;
   return choices.filter(({row})=>{if(row[2]<=high)return false;high=row[2];return true}).map(v=>v.code);
 }
 function trainingPlans(o,threshold){
   const pins=o.pins||base.automatic();
   const possible=I.map(i=>pins[i]>=0?[pins[i]&3]:trainingChoices(o,i,threshold));
   const cache=[];
   return T=>{
     if(cache[T])return cache[T];
     let arr=[[]];
     for(const i of I){
       const options=has(T,i)?possible[i]:[0];
       arr=arr.flatMap(row=>options.map(code=>[...row,code]));
     }
     return cache[T]=arr;
   };
 }
 // The two modes share the exact same first-day candidates, including
 // restrictions, dates before/after actions and every legal broadcast host.
 function optimize(o,collect){
  const s=o.sim,a=rulesFor(o),g=s.goal,cal=base.calendar(o),first=!cal.last;
  const finalRound=cal.r===s.rounds&&cal.len-cal.j<=1;
  const rush=base.canRush(o);
  const personal=g.value!==null&&!["cards","owned"].includes(g.type);
  const need=!personal&&!s.shows.length?o.need:0;
  if(a.why)return null;
  const C=core(o),dayCards=s.shows.length>0;
  const opt=!a.size?[{L:0,index:-1}]:dayCards?optionsFor(o).filter(x=>!x.missing):
    Array.from({length:16},(_,L)=>({L,index:-1})).filter(x=>num[x.L]===a.size&&(x.L&a.fixed)===a.live);
  const fresh=board(s,o),cache=new Map(),tom=futureInputs(o);
  const currentJobs=trainingPlans(o,personal||need>0),nextJobs=trainingPlans(tom,personal||need>0);
  const leads=base.leaders(o),isFirst=i=>has(i,leads[0])?1:0;
  let best=null,score=null;
  const nextStates=(p,hit)=>{
    const id=p.join("/")+"|"+hit;
    if(cache.has(id))return cache.get(id);
    const out=[];
    for(const z of future(o,p,hit)){
      for(const train of nextJobs(z.T)){
        const zz={...z,train},r=calc(tom,zz);
        out.push({z:zz,score:r.focusGain,totalGain:r.totalGain,full:num[base.fullMask(z.day)],per:r.per,v:r.rows.map(x=>x.delta[2]),units:need?portions(tom,r.rows,"delta"):0});
      }
    }
    cache.set(id,out);return out;
  };
  for(const entry of opt){
    const {L,index}=entry,show=s.shows[index];
    const hosts=show?(show.host===-1?I.filter(i=>has(L,i)):[show.host]):[-1];
    const fans=show?.fans??0,fanTarget=g.fans!==null&&s.fans!==null?Math.max(0,g.fans-s.fans):0;
    const fanCoverage=Math.min(fanTarget,fans);
    for(let T=15;T>=0;T--){
      if((a.fixed&T)!==a.training||I.some(i=>o.ban?.[i]&&has(T,i)))continue;
      const z=base.act(o.p,L,T,0,0,0,rush,o);if(!z)continue;
      const hit=base.fullMask(z.day);
      const candidates=[];
      for(const anchor of hosts)for(const train of currentJobs(T)){
        const move={...z,train,program:index,anchor};
        const r=calc(o,move);
        candidates.push({move,r,units:need?portions(o,r.rows,"delta"):0,eff:sum(r.rows.map(row=>sum(row.live)))});
      }
      for(const dated of (!o.date?[-1]:o.pick>=0?[o.pick]:I))for(const h of I){
        const adjusted=dated<0?z.day:base.chat(z.day,dated,20);
        if(adjusted[h]===0&&Math.max(...adjusted)>0)continue;
        const end=base.chat(adjusted,h,base.relief(o,h)),next=first&&!collect?nextStates(end,hit):[null];
        for(const {move,r,units,eff} of candidates){
          if(collect){
            collect({...move,h,end,adjusted,dated:o.pre??dated},r,units,eff);
            continue;
          }
          for(const v of next){
            const final=v?v.z.end:end,train=r.count+(v?num[v.z.T]:0),focused=r.focusGain+(v?.score||0),P=r.per+(v?.per||0);
            const pc=personal?progress(g,fresh.map((x,i)=>val(r.rows[i].delta[2]+(v?.v[i]||0),x)),
              s.sense==null?null:Math.max(0,s.sense+r.per)+(v?.per||0)):null;
            const pending=g.type==="person"&&g.grade&&!personal&&!(g.met!==null&&g.met>=g.count);
            const total=pc?.score??Math.min(need,units+(v?.units||0));
            const conditions=+(pc?.done||need>0&&total>=need)+(fanTarget>0&&fanCoverage===fanTarget?1:0);
            const nextCount=v?num[v.z.L]:0;
            const room=finalRound?0:Math.min(3,base.allowed(final,3,false,o));
            const ready=finalRound?0:I.filter(i=>(bits[i]&C)&&base.canAct(final[i],1,false,o,i)).length;
            const support=finalRound?0:+final.some((v,i)=>base.canAct(v,5,false,o,i));
            // Compare feasible streams and known goals before choosing among
            // equal-cost actions. Resolve genuine ties deterministically.
            const priority=[dayCards?Number(L!==0):num[L],conditions,fanCoverage,total,nextCount,s.compact?-num[L]:0,focused,
              ready,room,support,rush?0:train,pending?P:0,fans,show?.pts??0,P,eff,
              rush?r.totalGain+(v?.totalGain||0):0,first?-num[hit]:0,-num[hit]-(v?.full||0),train,
              -sum(final),-Math.max(...final),-sum(final.map(x=>x*x)),r.focusGain,r.count,-Math.max(...z.day),isFirst(L),+(h===leads[0])];
            if(better(priority,score)){
              score=priority;
              const current={...move,h,end,adjusted,dated:o.pre??dated};
              best=v?[current,v.z]:[current];
            }
          }
        }
      }
    }
  }
  if(best)best[0].priority=score;
  return best;
 }
 // Keep a bounded set of whole paths. Two paths with identical pressure
 // can differ in their progress towards a perception goal. Preserve both
 // goal-focused and preference-focused candidates instead of picking a day in isolation.
 function roundPlan(o,days,locked=null){
   const s=o.sim,g=s.goal,cal=base.calendar(o),lastRound=cal.r===s.rounds;
   const numeric=g.value!==null&&!["cards","owned"].includes(g.type);
   const need=!numeric&&!s.shows.length?o.need:0;
   const fanGoal=s.fans!==null&&g.fans!==null?Math.max(0,g.fans-s.fans):0;
   const startSense=board(s,o),leads=base.leaders(o),coreMask=core(o);
   const rush=base.canRush(o);
   const futureState=futureInputs(o),jobs=trainingPlans(futureState,numeric||need>0);
   // Future cards and events are unknown. Training gains depend only on the
   // training mask and chosen projects. Precompute those once for all days.
   const patterns=Array.from({length:16},(_,T)=>jobs(T).map(train=>{
     const gain=calc(futureState,{L:0,T,train});
     return {train,gain,units:need?portions(o,gain.rows,"delta"):0};
   }));
   const cap=days<=4?96:days<=8?48:days<=20?28:14;
   const byPressure=new Map(),byReserve=new Map();
   const compare=(a,b)=>better(a.rank,b.rank)?-1:better(b.rank,a.rank)?1:0;
   const potential=(a,b)=>better(a.reserve,b.reserve)?-1:better(b.reserve,a.reserve)?1:0;
   const peakGain=leads.map(i=>Math.max(...s.people[i].t.map(row=>focusValue(focusFor(o,i),row))));
   let winner=null;
   function offer(prev,z,gain,units,eff,depth){
     const root=prev?.root||z,card=showOf(o,root),fans=card?.fans??0;
     const focused=(prev?.focused||0)+gain.focusGain,per=(prev?.per||0)+gain.per;
     const trainings=(prev?.trainings||0)+num[z.T];
     const liveDays=(prev?.liveDays||0)+Number(!!z.L),slots=(prev?.slots||0)+(prev?num[z.L]:0);
     const portionsDone=(prev?.portionsDone||0)+units;
     const sense=numeric?(prev?.sense||startSense).map((x,i)=>val(gain.rows[i].delta[2],x)):null;
     const sumSense=s.sense==null?null:Math.max(0,(prev?.sumSense??s.sense)+gain.per);
     const pc=numeric?progress(g,sense,sumSense):null;
     const coverage=pc?.score??Math.min(need,portionsDone),fanCoverage=Math.min(fanGoal,fans);
     const met=Number(!!pc?.done||need>0&&coverage>=need)+Number(fanGoal>0&&fanCoverage===fanGoal);
     const p=z.end,remaining=days-depth,carry=remaining||!lastRound;
     const blocked=prev?base.banAfter(prev.blocked,z.day):locked?.ban||base.banAfter(o.ban,z.day);
     const full=num[base.fullMask(z.day)],early=(prev?.early||0)+(remaining?full:0);
     const totalGain=(prev?.totalGain||0)+gain.totalGain;
     let canTrain=0,ready=0,room=0,load=0,square=0;
     for(const i of I){
       load+=p[i];square+=p[i]*p[i];
       if(base.canAct(p[i],4,rush,o,i))room++;
       if(!blocked[i]&&base.canAct(p[i],1,rush,o,i)){canTrain++;if(has(coreMask,i))ready++}
     }
     const liveNow=s.shows.length?Number(!!root.L):num[root.L];
     const primary=[liveNow,met,fanCoverage,coverage,liveDays,slots,s.compact?-num[root.L]:0,focused,
       carry?ready:0,carry?Math.min(3,room):0,carry?Number(p.some((x,i)=>base.canAct(x,5,rush,o,i))):0,rush?0:trainings,
       g.type==="person"&&g.grade&&!numeric&&!(g.met!==null&&g.met>=g.count)?per:0,
       fans,card?.pts??0,per,prev?.eff??eff,rush?totalGain:0,-early,-full,trainings,-load,-Math.max(...p),-square,
       prev?.firstGain??gain.focusGain,num[root.T],-Math.max(...root.day),Number(has(root.L,leads[0])),Number(root.h===leads[0])];
     if(!remaining&&winner&&!better(primary,winner.rank))return;
     const path={prev,z,root,blocked,early,totalGain,focused,per,trainings,liveDays,slots,portionsDone,sense,sumSense,
       eff:prev?.eff??eff,firstGain:prev?.firstGain??gain.focusGain,rank:primary};
     if(!remaining){winner=path;return}
     // Same night pressure can hide different training bans after relief.
     const pressureKey=((p[0]*101+p[1])*101+p[2])*101+p[3];
     const key=pressureKey*81+blocked[0]*27+blocked[1]*9+blocked[2]*3+blocked[3];
     const best=byPressure.get(key);
     if(!best||better(primary,best.rank))byPressure.set(key,path);
     // Do not prune all options that trade an early training for later capacity.
     let potentialGain=focused;
     for(let j=0;j<leads.length;j++){
       const i=leads[j];
       if(!blocked[i]&&base.canAct(p[i],1,rush,o,i))potentialGain+=peakGain[j];
     }
     path.reserve=[liveNow,fanCoverage,liveDays+Number(!!room),slots+Math.min(room,futureState.k),
       s.compact?-num[root.L]:0,potentialGain,trainings+canTrain,focused,coverage,-early,-load,-square];
     const alt=byReserve.get(key);
     if(!alt||better(path.reserve,alt.reserve))byReserve.set(key,path);
   }
   function prune(){
     const leaders=[...byPressure.values()].sort(compare);
     const keep=new Set(leaders.slice(0,Math.ceil(cap*.6)));
     for(const path of [...byReserve.values()].sort(potential)){
       if(keep.size>=cap)break;
       keep.add(path);
     }
     for(const path of leaders){
       if(keep.size>=cap)break;
       keep.add(path);
     }
     byPressure.clear();byReserve.clear();
     return keep;
   }
   if(locked){
     // Daytime has already happened. Only branch on an automatic management
     // target. A manually selected activity and its reported outcome are final.
     const r=calc(o,locked),units=need?portions(o,r.rows,"delta"):0;
     const automatic=o.eve?.mode===0&&o.eve.target<0&&!o.eve.date;
     const targets=automatic?[locked.h,...I.filter(i=>i!==locked.h)]:[locked.h];
     for(const h of targets){
       if(automatic&&!locked.actual[h]&&locked.actual.some(Boolean))continue;
       const alt=h===locked.h?locked:{...base.plan(applied(o),h)[0],program:locked.program,anchor:locked.anchor,dated:locked.dated};
       offer(null,alt,r,units,0,1);
     }
   }else{
     for(const v of uniqueStarts(o))optimize(v,(z,gain,units,eff)=>offer(null,z,gain,units,eff,1));
   }
   for(let offset=1;offset<days;offset++){
     const beam=prune();
     if(!beam.size)return null;
     for(const path of beam){
       const p=path.z.end,limit=base.allowed(p,futureState.k,rush,o);
       for(let L=0;L<16;L++){
         if(num[L]!==limit||I.some(i=>has(L,i)&&!base.canAct(p[i],4,rush,o,i)))continue;
         const safe=I.reduce((mask,i)=>mask|(!path.blocked[i]&&base.canAct(p[i],has(L,i)?5:1,rush,o,i)?bits[i]:0),0);
         // Every subset is legal. Rest may be preferable even for a safe trainee.
         for(let T=safe;;T=(T-1)&safe){
           const move=base.act(p,L,T,0,0,0,rush,o);
           if(move){
             const max=Math.max(...move.day);
             for(const h of I){
               if(!move.day[h]&&max)continue;
               const end=base.chat(move.day,h,base.relief(o,h,true));
               for(const {train,gain,units} of patterns[T]){
                 offer(path,{L,T,h,train,day:move.day,end,flip:0,projected:true,program:-1,anchor:-1,dated:-1},gain,units,0,offset+1);
               }
               if(!max)break;
             }
           }
           if(!T)break;
         }
       }
     }
   }
   if(!winner)return null;
   const result=[];
   for(let path=winner;path;path=path.prev)result.push(path.z);
   return result.reverse();
 }

 // Summaries are derived from the chosen path, never committed as game progress.
 function projection(o,plans){
   if(!plans?.length||!horizon(o))return null;
   const cal=base.calendar(o),s=o.sim;
   let count=0,streams=0,will=0,focusGain=0,per=0,units=0,peak=0;
   const rows=plans.slice(0,horizon(o)).map((z,i)=>{
     const gain=calc(o,z),pre=i?plans[i-1].end:o.p;
     const actual=z.actual||z.adjusted||z.day;
     const high=Math.max(...z.day,...actual);
     count+=gain.count;streams+=Number(!!z.L);will+=gain.will;focusGain+=gain.focusGain;per+=gain.per;
     peak=Math.max(peak,high);units+=portions(o,gain.rows,"delta");
     return {z,hit:base.fullMask(z.day)|base.fullMask(actual),day:o.day+i,calendar:cal.day+i,pre,actual,high,gain,jobs:base.actions(z,o,i?null:o.pins)};
   });
   return {rows,count,streams,will,focusGain,per,peak,units,matchDay:cal.r*(cal.len+1)};
 }
 function futureInputs(o){
   return {...withoutDay(o),k:Math.min(o.nextK,o.sim.limit),s:"?",w:0,logicBonus:0,g:0,pins:base.automatic()};
 }
 function uniqueStarts(o){
   const list=new Map();
   for(const v of starts(o)){
     const key=v.p.join(",");
     if(!list.has(key))list.set(key,v);
   }
   return list.values();
 }
 function plan(o){
   if(o.forming||o.directMatch)return null;
   if(!o.sim)return base.plan(o);
   if(o.phase){
     const arr=base.plan(applied(o));
     if(arr)Object.assign(arr[0],{program:o.program??-1,anchor:o.anchor??-1,dated:o.dated??-1});
     return arr&&o.sim.fullRound&&horizon(o)>1?roundPlan(o,horizon(o),arr[0]):arr;
   }
   // Event corrections can update later days without changing today's actions.
   if(adjusted(o)&&!o.rerank)return extendLocked(o,plan(withoutDay(o)));
   const count=horizon(o);
   if(o.sim.fullRound&&count>2)return roundPlan(o,count);
   let best=null;
   for(const v of uniqueStarts(o)){
     const result=optimize(v);
     if(result&&(!best||better(result[0].priority,best[0].priority)))best=result;
   }
   if(best?.[1])best[1].projected=true;
   return best;
 }
 function extendLocked(o,arr){
   if(!arr||!o.sim.fullRound||horizon(o)<2)return arr;
   // Simulate exactly one settlement on a copy. The user's day remains locked.
   const later=plan(next(o,arr[0]))||[];
   return [arr[0],...later.map(z=>({...z,projected:true}))];
 }
 function lock(o,arr){
  const v=base.lock(o,arr),z=arr[0];
  v.eve.actual=(z.adjusted||z.day).slice();
  return {...v,program:z.program??-1,anchor:z.anchor??-1,dated:z.dated??-1};
 }
 function apply(o,z){
  const s=copy(o.sim),res=calc(o,z);
  for(const [i,p] of s.people.entries()){p.v=res.rows[i].post;p.earned=plus(p.earned,res.rows[i].delta)}
  if(res.fans!==null){s.fans=val(res.fans,s.fans);s.fanAdd+=res.fans}
  if(res.pts!==null){s.pts=val(res.pts,s.pts);s.ptAdd+=res.pts}
  if(s.sense!=null)s.sense=Math.max(0,s.sense+res.per);
  return s;
 }
 function next(o,z,won=false){
  const a=base.forecast(o,z,won);if(!o.sim)return a;
  a.before=o.before!==false;
  const cal=base.calendar(o);
  a.logicBonus=0;
  if(!cal.last&&o.need)a.need=Math.max(0,Math.round((o.need-portions(o,calc(o,z).rows,"delta"))*1e8)/1e8);
  const s=apply(o,z);if(s.shows.length)s.last=s.shows;
  s.shows=[];s.selected=-1;
  if(cal.last)s.goal=goalForRound(cal.r+1);
  a.sim=s;
  a.lock=null;
  a.k=Math.min(a.k,s.limit);
  if(s.fullRound&&!cal.last)a.nextK=a.k;
  return a;
 }
 function advance(o,z,win=false){
  if(o.complete)return o;
  if(o.directMatch){
    if(o.forming)return o;
    if(o.day>=totalDays(o))return {...o,complete:{win}};
    // A competition entered from the calendar starts at the actual match-day
    // totals. Only the reported match result may change them.
    const a=base.forecast(o,{end:o.p,ban:(o.ban||[0,0,0,0]).map(v=>Math.max(0,v-1))},win);
    const s=copy(o.sim);
    if(s.shows.length)s.last=s.shows;
    s.shows=[];s.selected=-1;s.goal=goalForRound(base.calendar(o).r+1);
    a.sim=s;a.before=o.before!==false;
    return a;
  }
  if(z.pending)throw Error("先填完今晚活动的结算结果");
  if(o.sim&&o.day>=totalDays(o))return {...o,complete:{win}};
  return next(o,z,win);
 }
  return {...base,initial,focusModes,focusFor,focusValue,focusLabel,setFocus,dates,currentDate,totalDays,horizon,projection,setLength,setDate,gain,trainingChoices,setNoStream,clearRoster,finishRoster,upgrade,recoverActions,examples,samples,skills,dims,rates,card,goal,exampleGoal,roundTwo,roundThree,goalForRound,tiers,estimate,thresholds,gradeHint,slots,observed,person,blank,copy,valid,totalSkills,options,rules,actionStart,forecastAction,showOf,calc,progress,plan,lock,apply,forecast:next,advance,adjusted,withoutDay,blankDay,changeUnits};
})(typeof module!=="undefined"?require("./engine.js"):Engine);
if(typeof module!=="undefined")module.exports=Growth;
