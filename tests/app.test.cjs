"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const E=require("../web/growth.js");
const Share=require("../web/transfer.js");
const Programs=require("../web/catalog.js");

test("夜聊大会三档额外减压只给抽中者，开奖前只算全员减 10，结果最低为零",()=>{
  const o=E.initial(),night=E.lock(o,E.plan(o));
  assert.equal(night.sim.groupExtra,15);
  night.sim.considerGroup=true;night.eve.mode=1;night.eve.actual=[80,55,12,5];
  for(const extra of [10,15,20]){
    night.sim.groupExtra=extra;night.eve.lucky=-1;
    const pending=E.plan(night)[0];
    assert(pending.pending);assert.deepEqual(pending.end,[70,45,2,0]);assert.throws(()=>E.advance(night,pending));
    for(const i of E.I){
      night.eve.lucky=i;
      const row=E.plan(night)[0];
      const goal=night.eve.actual.map((p,j)=>Math.max(0,p-10-(i===j?extra:0)));
      assert(!row.pending);assert.deepEqual(row.end,goal);assert.deepEqual(row.advice.group.end,goal);
      assert.deepEqual(pending.possibilities[i],goal);assert.deepEqual(E.forecast(night,row).p,goal);
      assert.deepEqual(night.eve.actual,[80,55,12,5]);
    }
  }
});
test("夜聊档位影响活动推荐和本轮预排，换档、转移、跨日时按实际结果结算一次",()=>{
  const day=E.setDate(E.initial(),14),final=E.lock(day,E.plan(day));
  final.sim.considerGroup=true;Object.assign(final.eve,{mode:1,lucky:0,actual:[90,90,90,90]});
  final.sim.groupExtra=10;assert.equal(E.plan(final)[0].advice.bestMode,0);
  final.sim.groupExtra=20;assert.equal(E.plan(final)[0].advice.bestMode,1);
  const o=E.initial();o.sim.fullRound=true;
  const n=E.lock(o,E.plan(o));n.sim.considerGroup=true;
  Object.assign(n.eve,{mode:1,lucky:0,actual:[95,75,73,75]});
  for(const extra of [20,10,15]){
    n.sim.groupExtra=extra;
    const s=Share.decode(Share.encode(n,E),E),p=E.plan(s);
    assert.equal(s.eve.lucky,0);assert.equal(p[0].end[0],85-extra);
    assert.deepEqual(E.projection(s,p).rows[1].pre,[85-extra,65,63,65]);
    const next=E.advance(s,p[0]);assert.equal(next.sim.groupExtra,extra);
    assert.deepEqual(next.p,p[0].end);assert.equal(E.lock(next,E.plan(next)).eve.lucky,-1);
    assert.equal(E.clearRoster(s,true).sim.groupExtra,extra);
    s.eve.mode=0;s.eve.target=0;assert.deepEqual(E.plan(s)[0].end,[39,75,73,75]);
    s.sim.considerCup=true;Object.assign(s.eve,{mode:2,cupWin:true,cupWho:0});
    assert.deepEqual(E.plan(s)[0].end,[25,75,73,75]);
  }
});
test("旧存档的夜聊大会沿用额外减 15，其他档位或伪造输入不可导入",()=>{
  const o=E.initial(),n=E.lock(o,E.plan(o));
  delete n.sim.groupExtra;n.sim.considerGroup=true;Object.assign(n.eve,{mode:1,actual:[56,47,40,50],lucky:2});
  const r=Share.decode(Buffer.from(JSON.stringify(n)).toString("base64url"),E);
  assert.deepEqual(E.plan(r)[0].end,[46,37,15,40]);E.upgrade(r);assert.equal(r.sim.groupExtra,15);
  for(const v of [0,-10,5,12,25,100,"15",false,null]){
    r.sim.groupExtra=v;assert(!E.valid(r));assert.throws(()=>Share.encode(r,E));
  }
});

test("末轮冲刺可选任意队员，四人共 16 种组合都只允许勾选者满压",()=>{
  for(let mask=0;mask<16;mask++){
    const o=E.setDate(E.initial(),14);o.sim.finalRush=true;o.p=[81,81,81,81];
    for(const i of E.I)o.sim.people[i].rushAllowed=!!(mask&E.bits[i]);
    const plan=E.plan(o),z=plan[0];
    assert.equal(E.canRush(o),mask!==0);
    assert.equal(E.fullMask(z.day),mask);assert.equal(z.L|z.T,mask);assert.equal(z.L&z.T,0);
    assert.equal(E.allowed(o.p,4,E.canRush(o),o),E.num[mask]);
    assert(E.valid(E.lock(o,plan)));
    for(const i of E.I){
      assert.equal(E.canRushFor(o,i),!!(mask&E.bits[i]));
      assert.equal(z.day[i],E.canRushFor(o,i)?100:51);
      assert.equal(E.canAct(100,4,true,o,i),false);
    }
    o.sim.finalRush=false;assert.deepEqual(E.plan(o)[0].day,[51,51,51,51]);
    o.sim.finalRush=true;o.day=8;assert.deepEqual(E.plan(o)[0].day,[51,51,51,51]);
  }
});
test("个人满压许可校验手动安排、直播主持人、个人压力和行动前约会",()=>{
  const o=E.setDate(E.initial(),14);o.sim.finalRush=true;o.p=[81,81,81,81];
  o.sim.people[0].rushAllowed=false;o.sim.limit=1;o.sim.shows=[{...E.card(1),host:0}];
  assert.equal(E.options(o).length,0);assert.equal(E.plan(o)[0].L,0);
  o.sim.people[0].rushAllowed=true;
  assert.equal(E.options(o).length,1);assert.equal(E.plan(o)[0].L,1);
  Object.assign(o.sim.people[0],{liveCost:15,trainCost:25});
  o.pins[0]=5;o.p[0]=84;assert.equal(E.plan(o)[0].day[0],100);
  o.p[0]=85;assert.equal(E.plan(o),null);assert.equal(E.forecastAction(o,0,5),null);
  o.p[0]=60;o.sim.people[0].rushAllowed=false;
  assert.equal(E.plan(o),null);assert.match(E.rules(o).why,/未勾选允许满压/);
  assert.equal(o.pins[0],5);o.date=true;o.pick=0;o.before=false;
  assert.equal(E.plan(o),null);o.before=true;assert.equal(E.plan(o)[0].day[0],80);
  o.ban[0]=1;assert.equal(E.plan(o),null);
});
test("两种预排都尊重个人许可，未获准者因事件满压仍记录实压和禁训",()=>{
  for(const fullRound of [false,true]){
    const o=E.setLength(E.initial(),4);
    Object.assign(o.sim,{rounds:1,finalRush:true,fullRound});o.k=o.nextK=3;o.p=[81,81,81,81];
    o.sim.people.forEach((p,i)=>p.rushAllowed=i===1);
    const plans=E.plan(o);assert.equal(plans.length,fullRound?4:2);
    assert.deepEqual(plans[0].day,[51,100,51,51]);
    for(const z of plans)assert.equal(E.fullMask(z.day)&13,0);
    const night=E.lock(o,plans);night.eve.actual[0]=100;
    const restored=Share.decode(Share.encode(night,E),E),after=E.plan(restored);
    assert.deepEqual(after[0].ban,[2,2,0,0]);
    for(const z of after)assert.equal(E.fullMask(z.day)&13,0);
    const next=E.advance(restored,after[0]);
    assert.deepEqual(E.I.map(i=>E.canRushFor(next,i)),[false,true,false,false]);
    assert.equal(E.plan(next)[0].T&3,0);
  }
});
test("旧进度沿用全员许可，个人选择跟随队员换位和转移，错误权限不能导入",()=>{
  const o=E.setDate(E.initial(),14);o.sim.finalRush=true;
  const old=Share.decode(Buffer.from(JSON.stringify(o)).toString("base64url"),E);
  assert(E.I.every(i=>E.canRushFor(old,i)));
  old.sim.people[1].rushAllowed=false;E.remap(old,[1,3,2,0]);E.setLeader(old,0,2);
  const s=Share.decode(Share.encode(old,E),E);
  assert.deepEqual(E.I.map(i=>E.canRushFor(s,i)),[false,true,true,true]);
  assert.equal(E.person("新队员",s.sim).rushAllowed,false);
  assert.equal(E.clearRoster(s,false).sim.finalRush,false);
  s.sim.people[0].rushAllowed="false";assert(!E.valid(s));
});

test("直播、训练和情绪管理按人取值，沿用旧进度并支持零值、换位和进度转移",()=>{
  const o=E.initial();
  assert.deepEqual([E.liveCost(o,0),E.trainCost(o,0),E.relief(o,0)],[20,30,56]);
  delete o.sim.liveCost;delete o.sim.trainCost;o.talk=51;o.nextTalk=49;
  const restored=Share.decode(Buffer.from(JSON.stringify(o)).toString("base64url"),E);
  assert.equal(E.liveCost(restored,2),20);assert.equal(E.trainCost(restored,3),30);
  E.upgrade(restored);
  assert.deepEqual([restored.sim.liveCost,restored.sim.trainCost,E.relief(restored,0),E.relief(restored,1,true)],[20,30,51,49]);
  restored.sim.liveCost=18;restored.sim.trainCost=36;
  Object.assign(restored.sim.people[2],{liveCost:0,trainCost:23,relief:0});
  E.remap(restored,[2,0,1,3]);
  const moved=Share.decode(Share.encode(restored,E),E);
  assert.deepEqual([E.liveCost(moved,0),E.trainCost(moved,0),E.relief(moved,0,true)],[0,23,0]);
  assert.deepEqual([E.liveCost(moved,1),E.trainCost(moved,1),E.relief(moved,1)],[18,36,51]);
  const clear=E.clearRoster(moved,false);
  assert.deepEqual([E.liveCost(clear,0),E.trainCost(clear,0),E.relief(clear,0)],[18,36,51]);
  for(const obj of [moved.sim,moved.sim.people[0]])for(const key of obj===moved.sim?["liveCost","trainCost"]:["liveCost","trainCost","relief"]){
    for(const bad of [-1,1.5,101,"20",null]){obj[key]=bad;assert(!E.valid(moved))}
    obj[key]=100;assert(E.valid(moved));
  }
});
test("自定义行动压力同步影响手动排班、直播筛选、约会与末轮满压边界",()=>{
  const o=E.initial();o.sim.liveCost=15;o.sim.trainCost=25;o.p=[59,85,76,20];o.pins=[5,0,0,1];
  assert.deepEqual(E.plan(o)[0].day,[99,55,46,45]);
  o.sim.people[0].liveCost=16;assert.equal(E.plan(o),null);assert(E.rules(o).why);
  o.date=true;o.pick=0;o.before=true;assert.equal(E.plan(o)[0].day[0],80);
  o.before=false;assert.equal(E.plan(o),null);
  const day=E.initial();day.sim.liveCost=15;day.sim.limit=1;day.sim.shows=[{...E.card(1),host:0}];day.p=[84,100,100,100];
  assert.equal(E.options(day).length,1);assert.equal(E.plan(day)[0].day[0],99);
  day.p[0]=85;assert.equal(E.options(day).length,0);assert.equal(E.plan(day)[0].L,0);
  const final=E.setDate(day,14);final.sim.finalRush=true;final.pins[0]=5;
  assert.equal(E.plan(final),null);assert.equal(E.forecastAction(final,0,5),null);
  final.p[0]=84;assert.equal(E.plan(final)[0].day[0],100);
  const night=E.lock(final,E.plan(final));
  const saved=Share.decode(Share.encode(night,E),E);
  assert.equal(E.recoverActions(saved).lock.T&1,1);assert.equal(E.plan(saved)[0].day[0],100);
  final.sim.people[0].liveCost=0;final.sim.people[0].trainCost=0;final.p[0]=99;
  assert.equal(E.plan(final)[0].day[0],99);final.p[0]=100;assert.equal(E.plan(final),null);
});
test("调整个人情绪管理会重选对象，保留已执行的白天、手动人选及其他活动效果",()=>{
  const o=E.initial();o.pins=[5,5,0,0];o.k=2;o.p=[40,40,40,40];
  o.sim.people[0].relief=60;o.sim.people[1].relief=10;
  const n=E.lock(o,E.plan(o));assert.equal(n.lock.h,0);assert.deepEqual(n.eve.actual,[90,90,10,10]);
  n.sim.people[0].relief=10;n.sim.people[1].relief=75;
  const saved=Share.decode(Share.encode(n,E),E),r=E.plan(saved)[0];
  assert.equal(r.advice.normal.h,1);assert.deepEqual(r.end,[90,15,10,10]);
  assert.deepEqual(r.day,n.eve.actual);assert.equal(r.T,n.lock.T);assert.equal(r.L,n.lock.L);
  saved.eve.target=0;assert.deepEqual(E.plan(saved)[0].end,[80,90,10,10]);
  saved.eve.actual[0]=8;assert.equal(E.plan(saved)[0].end[0],0);
  saved.sim.considerGroup=true;Object.assign(saved.eve,{mode:1,lucky:1});
  assert.deepEqual(E.plan(saved)[0].end,[0,65,0,0]);
  saved.sim.considerCup=true;Object.assign(saved.eve,{mode:2,cupWho:1,cupWin:true});
  assert.equal(E.plan(saved)[0].end[1],20);saved.eve.cupWin=false;assert.equal(E.plan(saved)[0].end[1],40);
});
test("今明两天和本轮剩余逐日按队员各自的行动压力与减压量计算",()=>{
  for(const fullRound of [false,true]){
    const o=E.setLength(E.initial(),4);o.sim.fullRound=fullRound;
    o.p=[20,31,35,42];o.k=2;o.nextK=2;
    const costs=[[16,20,12],[9,36,73],[40,10,59],[18,37,30]];
    costs.forEach(([liveCost,trainCost,relief],i)=>Object.assign(o.sim.people[i],{liveCost,trainCost,relief}));
    const plans=E.plan(o);assert.equal(plans.length,fullRound?4:2);
    for(const {pre,jobs,z} of E.projection(o,plans).rows){
      const day=jobs.map((v,i)=>v?pre[i]+(v&4?costs[i][0]:0)+(v&3?costs[i][1]:0):Math.max(0,pre[i]-30));
      assert(Math.max(...day)<100);assert.deepEqual(z.day,day);
      assert.deepEqual(z.end,day.map((p,i)=>Math.max(0,p-(i===z.h?costs[i][2]:0))));
    }
    const n=E.lock(o,plans);n.eve.actual[2]=91;n.sim.people[2].relief=90;
    const night=E.plan(n)[0],next=E.advance(n,night,false);
    assert.deepEqual(next.p,night.end);assert.equal(E.relief(next,2),90);assert.equal(E.liveCost(next,2),40);
  }
});

test("每次开工前都必须低于 100，直播在前，最后一项才能封顶",()=>{
  for(const rush of [false,true])for(let p=0;p<=100;p++)for(let code=0;code<=7;code++){
    const live=!!(code&4),train=!!(code&3),afterLive=p+(live?20:0);
    const final=code?afterLive+(train?30:0):Math.max(0,p-30);
    const ok=!code||(p<100&&(!train||afterLive<100)&&(rush||final<100));
    assert.equal(E.canAct(p,code,rush),ok);
    const z=E.act([p,0,0,0],Number(live),Number(train),0,56,0,rush);
    assert.equal(!!z,ok);
    if(ok)assert.equal(z.day[0],Math.min(final,100));
  }
});
test("冲刺 79 能加练，80、81 和 99 只能选一项，100 只能休息",()=>{
  for(const p of [79,80,81,99,100]){
    const o=E.setDate(E.initial(),14);o.sim.finalRush=true;o.p=[p,0,0,0];
    for(const code of [1,2,3,4,5,6,7]){
      o.pins[0]=code;
      const ok=p<(code>=5?80:100);
      assert.equal(!!E.plan(o),ok);assert.equal(!E.rules(o).why,ok);
      assert.equal(E.forecastAction(o,0,code)!==null,ok);
      if(!ok)assert.match(E.rules(o).why,/100/);
    }
    o.pins[0]=0;assert.equal(E.plan(o)[0].day[0],p-30);
  }
  const o=E.setDate(E.initial(),14);o.sim.finalRush=true;o.p=[100,100,100,100];
  o.sim.shows=[E.card(1)];assert.equal(E.options(o).length,0);
  const z=E.plan(o)[0];assert.equal(z.L|z.T,0);assert.deepEqual(z.day,[70,70,70,70]);
});
test("行动前约会可解锁同日两项，行动后约会与夜间减压均不能提前解锁",()=>{
  const o=E.setDate(E.initial(),14);o.sim.finalRush=true;o.date=true;o.pins[0]=5;o.p=[81,44,63,70];
  for(const pick of [0,-1,1]){
    o.pick=pick;o.before=false;assert.equal(E.plan(o),null);
    o.before=true;const plans=E.plan(o);
    if(pick===1){assert.equal(plans,null);continue}
    assert.equal(plans[0].dated,0);assert.equal(plans[0].day[0],100);
    const l=E.lock(o,plans);assert(E.valid(l));assert.deepEqual(E.plan(l)[0].day,plans[0].day);
    assert.deepEqual(E.calc(l,E.plan(l)[0]).rows[0].tr,E.rates()[0]);
  }
  o.pick=0;o.p[0]=100;assert.equal(E.plan(o),null);
  o.p[0]=99;assert(E.plan(o));o.ban[0]=1;assert.equal(E.plan(o),null);
});
test("今明与整轮预排不会给满压者派工作，也不会在直播满压后再加练",()=>{
  for(const fullRound of [false,true])for(const len of [2,3,5]){
    const o=E.setLength(E.initial(),len);o.sim.rounds=1;o.sim.fullRound=fullRound;
    o.sim.finalRush=true;o.p=[81,79,100,89];o.talk=0;o.nextTalk=0;
    o.pins=[4,5,0,3];o.k=2;
    const plans=E.plan(o);assert.equal(plans.length,fullRound?len:2);
    assert.deepEqual(plans[0].day,[100,100,70,100]);
    assert.equal(plans[1].L&11,0);assert.equal(plans[1].T&11,0);
    for(const row of E.projection(o,plans).rows){
      row.jobs.forEach((v,i)=>{
        if(row.pre[i]>=100)assert.equal(v,0);
        if(v>=5)assert(row.pre[i]<80);
        if(v===4)assert.deepEqual(row.gain.rows[i].tr,[0,0,0]);
      });
    }
  }
});
test("旧版已锁定的非法加练只去除训练，原直播与夜晚实压、其他队员保持不变",()=>{
  const o=E.setDate(E.initial(),14);o.sim.finalRush=true;o.p=[79,55,32,45];o.pins[0]=5;
  o.sim.shows=[{...E.card(1),host:0}];o.sim.limit=1;
  const old=E.lock(o,E.plan(o));old.p[0]=81;old.eve.actual[0]=88;
  const fixed=E.recoverActions(old);assert(E.valid(fixed));assert.equal(fixed.phase,1);
  assert.equal(fixed.lock.T,old.lock.T&~1);assert.equal(fixed.lock.L,old.lock.L);
  assert.equal(fixed.pins[0],4);assert.deepEqual(fixed.eve,old.eve);
  const z=E.plan(fixed)[0];assert.deepEqual(E.calc(fixed,z).rows[0].delta,[0,63,0]);
  const restored=Share.decode(Buffer.from(JSON.stringify(old)).toString("base64url"),E);
  assert.equal(restored.lock.T,fixed.lock.T);assert.equal(restored.eve.actual[0],88);
  old.p[0]=100;const day=E.recoverActions(old);assert(E.valid(day));assert.equal(day.phase,0);
  assert.equal(day.day,old.day);assert.equal(day.pins[0],0);
});

test("末轮冲刺默认关闭，旧进度缺少开关也须主动开启，重新开局不继承本局选择",()=>{
  for(const len of [1,2,3,5,99])for(const fullRound of [false,true]){
    const o=E.setLength(E.initial(),len);o.day=E.totalDays(o);
    o.sim.fullRound=fullRound;o.p=[90,89,80,70];
    assert.equal(o.sim.finalRush,false);assert(!E.canRush(o));
    assert.deepEqual(E.plan(o)[0].day,[60,59,50,90]);
    delete o.sim.finalRush;
    assert(!E.canRush(o));assert.equal(E.forecastAction(o,0,5),null);
    E.upgrade(o);assert.equal(o.sim.finalRush,false);
    o.sim.finalRush=true;
    assert(E.canRush(o));assert.equal(E.forecastAction(o,0,5),null);
    assert(Share.decode(Share.encode(o,E),E).sim.finalRush);
    assert(E.clearRoster(o,false).sim.finalRush);assert(!E.clearRoster(o,true).sim.finalRush);
  }
});
test("末轮晨压 81 直播后已满，不能再训练，主持人收益和粉丝只结算一次",()=>{
  const o=E.setDate(E.initial(),14);o.p=[81,89,80,70];o.sim.limit=1;
  o.sim.finalRush=true;
  o.sim.shows=[{...E.card(1),host:0}];o.sim.fans=8000;o.sim.pts=50;
  assert(E.lastTraining(o)&&E.canRush(o));assert.equal(E.rules(o).why,"");
  const plan=E.plan(o),z=plan[0];
  assert.equal(z.L,1);assert.equal(z.T,14);assert.equal(z.anchor,0);
  assert.deepEqual(z.day,[100,100,100,100]);assert.equal(E.forecastAction(o,0,5),null);
  const r=E.calc(o,z);
  assert.deepEqual(r.rows[0].tr,[0,0,0]);assert.deepEqual(r.rows[0].live,[0,63,0]);
  assert.deepEqual(r.rows[0].delta,[0,63,0]);
  const locked=E.lock(o,plan);assert(E.valid(locked));assert.deepEqual(locked.eve.actual,z.day);
  const transferred=Share.decode(Share.encode(locked,E),E);
  const night=E.plan(transferred)[0];assert.deepEqual(night.ban,[0,0,0,0]);
  transferred.match=true;
  for(const win of [true,false]){
    const end=E.advance(transferred,night,win);
    assert(E.valid(end));assert.deepEqual(end.complete,{win});
    assert.equal(E.currentDate(end),15);assert.equal(E.horizon(end),0);
    const totals=E.apply(end,E.plan(end)[0]);
    assert.equal(totals.fans,14916);assert.equal(totals.pts,269);
    assert.deepEqual(totals.people[0].earned,[0,63,0]);
    assert.equal(E.advance(end,null,win),end);
  }
});
test("按轮数和轮长判断收官，手动满压、关闭冲刺、禁训与停播均可正确处理",()=>{
  for(const len of [1,2,3,5,99])for(const rounds of [1,2,5]){
    const o=E.setLength(E.initial(),len);o.sim.rounds=rounds;o.day=E.totalDays(o);
    assert.equal(E.currentDate(o),rounds*(len+1)-1);
    o.sim.finalRush=true;
    o.p=[50,70,79,99];o.pins=[5,2,0,1];const plans=E.plan(o);
    assert.deepEqual(plans[0].day,[100,100,49,100]);assert(E.valid(E.lock(o,plans)));
    assert.equal(E.plan({...o,ban:[1,0,0,0]}),null);
    const off=E.setNoStream(o,true);assert.equal(E.plan(off)[0].L,0);
    const safe=E.copy(o);safe.sim.finalRush=false;assert.equal(E.plan(safe),null);
    safe.pins=E.automatic();assert(Math.max(...E.plan(safe)[0].day)<100);
    assert.equal(Share.decode(Share.encode(safe,E),E).sim.finalRush,false);
    if(rounds>1){
      const prior={...o,day:o.day-len};assert(!E.canRush(prior));assert.equal(E.plan(prior),null);
      assert.match(E.rules(prior).why,/100/);
    }
  }
});
test("提前满压后两天禁训，行动后的约会和情绪管理不会清除禁训",()=>{
  const o=E.setLength(E.initial(),4);o.sim.rounds=1;o.sim.fullRound=true;
  o.sim.finalRush=true;
  o.p=[79,0,0,0];o.pins[0]=5;o.date=true;o.before=false;o.pick=0;
  const plan=E.plan(o),z=plan[0];assert.equal(z.day[0],100);assert.equal(z.adjusted[0],80);
  assert(!(plan[1].T&1));assert(!(plan[2].T&1));
  const l=E.lock(o,plan);l.eve.target=0;
  const nights=E.plan(l);assert.equal(nights[0].end[0],24);assert.equal(nights[0].ban[0],2);
  assert(!(nights[1].T&1));assert(!(nights[2].T&1));
  let current=E.advance(l,nights[0]);
  for(const remaining of [2,1]){
    assert.equal(current.ban[0],remaining);
    const p=E.plan(current);assert(!(p[0].T&1));
    const evening=E.lock(current,p);current=E.advance(evening,E.plan(evening)[0]);
  }
  assert(E.lastTraining(current));assert.equal(current.ban[0],0);assert(E.plan(current)[0].T&1);
  const before=E.copy(o);before.before=true;before.p[0]=65;
  const early=E.lock(before,E.plan(before));assert.equal(early.eve.actual[0],95);
  assert.equal(E.plan(early)[0].ban[0],0);
});
test("冲刺只在末轮生效，预排对提前满压和最后一天采用不同取舍",()=>{
  for(const full of [false,true]){
    const o=E.initial();o.day=9;o.sim.fullRound=full;o.p=[90,0,0,0];o.noStream=true;
    o.sim.finalRush=true;
    const a=E.plan(o);assert.equal(a[0].T&1,0);assert(a[1].T&1);
    o.pins[0]=1;const pinned=E.plan(o);assert.equal(pinned[0].day[0],100);assert(!(pinned[1].T&1));
    const old=E.initial();old.day=10;old.p=[90,89,95,96];old.sim.finalRush=false;
    const night=E.lock(old,E.plan(old));delete night.sim.finalRush;
    assert(E.valid(night));E.upgrade(night);assert.equal(night.sim.finalRush,false);
    assert.equal(E.plan(night)[0].L,0);assert.equal(E.plan(night)[0].T,0);
  }
  const x=E.initial();x.sim.finalRush="true";assert(!E.valid(x));
});

test("十种训练属性倾向均按实际增量比较，主副项互换会改变选择",()=>{
  const weights={will:[3,0,0],logic:[0,3,0],sense:[0,0,3],
    "will-logic":[2,1,0],"will-sense":[2,0,1],"logic-will":[1,2,0],
    "logic-sense":[0,2,1],"sense-will":[1,0,2],"sense-logic":[0,1,2],all:[1,1,1]};
  assert.deepEqual(E.focusModes.map(m=>m.id),Object.keys(weights));
  for(const [id,w] of Object.entries(weights)){
    const score=v=>v.reduce((total,value,j)=>total+value*w[j],0)/3;
    for(const matrix of [E.rates(),[[68,10,15],[56,61,35],[25,41,55]]]){
      let o=E.setLength(E.initial(),1);o.n=1;o.sim.people[0].t=matrix;o.noStream=true;
      o=E.setFocus(o,0,id);const z=E.plan(o)[0],gain=E.calc(o,z);
      const best=Math.max(...matrix.map(score));
      assert.equal(gain.focusGain,best);
      assert.equal(score(gain.rows[0].tr),best);
      assert.equal(gain.will,gain.rows[0].tr[0]);
      assert.deepEqual(E.apply(o,z).people[0].earned,gain.rows[0].tr);
    }
  }
  const o=E.initial();o.n=1;
  assert.equal(E.plan(E.setFocus(o,0,"will-logic"))[0].train[0],1);
  assert.equal(E.plan(E.setFocus(o,0,"logic-will"))[0].train[0],3);
});
test("双核分别计算倾向，实际直播和主持人收益只结算一次，快捷模式也支持逻辑",()=>{
  let o=E.setLength(E.initial(),1);o.sim.limit=2;
  o.sim.shows=[{...E.card(),extra:[1,50,0],common:[0,3,2],fans:200,pts:60}];
  o.pins=[5,5,0,0];o=E.setFocus(o,1,"logic");
  const first=E.plan(o)[0],r=E.calc(o,first);
  assert.equal(first.anchor,1);assert.equal(r.focusGain,66+24+53);
  assert.equal(r.will,133);assert.deepEqual(r.rows[1].live,[1,53,2]);assert.equal(r.fans,200);
  o=E.setFocus(E.setFocus(o,0,"logic"),1,"will");
  assert.equal(E.plan(o)[0].anchor,0);
  o=E.setLength(o,2);o.sim.shows=[];o.k=2;o.nextK=2;o.logicBonus=1;
  const plans=E.plan(o);assert.deepEqual(E.calc(o,plans[0]).rows[0].live,[0,52,0]);
  assert.equal(E.num[plans[1].L],2);
  assert(E.calc(o,plans[1]).rows.every(row=>row.live[1]===0));
});
test("调换核心和队伍顺序时倾向跟随本人，辅助仍先练感知，转移进度保留设置",()=>{
  let o=E.setFocus(E.setFocus(E.initial(),0,"logic"),1,"sense-will");
  o.n=1;assert.equal(E.focusFor(o,1).id,"sense");
  assert.equal(E.plan(o)[0].train[1],2);
  E.setLeader(o,0,1);assert.equal(E.focusFor(o,1).id,"sense-will");assert.equal(E.focusFor(o,0).id,"sense");
  o.n=2;E.remap(o,[2,3,1,0]);assert.deepEqual(o.cores,[2,3]);
  assert.equal(E.focusFor(o,3).id,"logic");assert.equal(E.focusFor(o,2).id,"sense-will");
  const copy=Share.decode(Share.encode(o,E),E);
  assert.equal(E.focusFor(copy,2).id,"sense-will");assert.equal(E.focusFor(copy,3).id,"logic");
  const cleared=E.clearRoster(copy,true);assert(cleared.sim.people.every(p=>p.focus==="will"));
  const old=E.initial();old.sim.people.forEach(p=>delete p.focus);delete old.logicBonus;
  assert(E.valid(old));assert.deepEqual(E.plan(old),E.plan(E.initial()));E.upgrade(old);
  assert(old.sim.people.every(p=>p.focus==="will"));assert.equal(old.logicBonus,0);
  for(const bad of ["not-a-focus",null,["logic"],{},12]){
    const malformed=E.copy(o);malformed.sim.people[0].focus=bad;
    assert(!E.valid(malformed));assert.equal(E.setFocus(o,2,bad),o);
  }
});
test("两种预排都按个人倾向计算，夜间调整不改变已锁定的动作，门槛与手动指定优先",()=>{
  for(const full of [false,true]){
    let o=E.setLength(E.initial(),4);o.sim.fullRound=full;
    o=E.setFocus(E.setFocus(o,0,"logic"),1,"sense");const plans=E.plan(o);
    assert.equal(plans.length,full?4:2);
    const report=E.projection(o,plans);
    assert.equal(report.focusGain,report.rows.reduce((a,b)=>a+b.gain.rows[0].delta[1]+b.gain.rows[1].delta[2],0));
    for(const day of plans){if(day.T&1)assert.equal(day.train[0],3);if(day.T&2)assert.equal(day.train[1],2)}
    const n=E.lock(o,plans),changed=E.setFocus(n,0,"will");
    assert.deepEqual(changed.lock,n.lock);
    const night=E.plan(changed)[0];
    assert.equal(night.train[0],3);assert.deepEqual(E.calc(changed,night).rows[0].tr,E.rates()[1]);
    const tomorrow=E.advance(changed,night);
    assert.equal(E.focusFor(tomorrow,0).id,"will");assert.equal(E.plan(tomorrow)[0].train[0],1);
  }
  let o=E.setLength(E.initial(),1);o.n=1;o=E.setFocus(o,0,"logic");o.pins=[-1,0,0,0];
  o.sim.goal.value=38;o.sim.people[0].v=[0,0,0];
  assert.equal(E.plan(o)[0].train[0],2);
  o.pins[0]=1;assert.equal(E.plan(o)[0].train[0],1);
  o.p[0]=70;assert.equal(E.plan(o),null);
});

test("整轮模式会把第三天能取得的感知计入今天的训练取舍",()=>{
  const o=E.setLength(E.initial(),3);o.n=1;o.sim.rounds=1;
  o.sim.goal={...E.goal(),type:"total",value:300};
  o.sim.people.forEach(p=>p.v=[0,0,0]);
  const short=E.plan(o);assert.equal(E.actions(short[0],o)[0]&3,2);
  o.sim.fullRound=true;
  const full=E.plan(o);assert.equal(E.actions(full[0],o)[0]&3,1);
  assert(E.projection(o,full).per>=300);
  assert.deepEqual(o.sim.people[0].v,[0,0,0]);
});

test("整轮夜间按实压重选情绪管理，手选人选与白天动作保持不变",()=>{
  const day=E.setLength(E.initial(),4),night=E.lock(day,E.plan(day));
  night.eve.actual=[60,60,90,70];
  const local=E.plan(night)[0];night.sim.fullRound=true;
  const full=E.plan(night);assert.equal(full.length,4);
  assert.notEqual(full[0].h,local.h);assert.equal(full[0].advice.normal.h,full[0].h);
  assert.deepEqual(E.actions(full[0],night),E.actions(local,night));
  night.eve.target=3;
  const manual=E.plan(night);assert.equal(manual[0].h,3);
  assert.deepEqual(E.projection(night,manual).rows[1].pre,[60,60,90,14]);
  assert.deepEqual(E.advance(night,manual[0]).p,[60,60,90,14]);
});

test("保持控压时整轮预排会改变今天的分工，能为第三天保留一次核心训练",()=>{
  const original=E.setLength(E.initial(),3);
  original.p=[20,55,70,65];original.sim.rounds=1;original.sim.finalRush=false;
  const full=E.copy(original);full.sim.fullRound=true;
  const before=E.copy(full),short=E.plan(original),all=E.plan(full);
  assert.equal(short.length,2);assert.equal(all.length,3);
  assert.notEqual(all[0].T,short[0].T);
  assert.deepEqual(full,before);
  function play(o){
    let will=0;
    for(let day=1;day<=3;day++){
      const plans=E.plan(o),l=E.lock(o,plans),z=E.plan(l)[0];
      assert(z.L);assert(E.valid(l));
      will+=E.calc(l,z).will;
      if(day===3)l.match=true;
      o=E.advance(l,z,false);
    }
    return will;
  }
  assert.equal(play(original),330);
  assert.equal(play(full),396);
  assert.equal(E.projection(full,all).will,396);
});
test("本轮剩余预排逐日接续压力和禁训，不跨比赛，不把今天的直播、约会或修正复制到未来",()=>{
  const o=E.setLength(E.initial(),5);
  o.sim.fullRound=true;o.day=7;o.p=[60,85,70,40];o.ban=[0,2,0,0];
  o.sim.shows=[{...E.card(1),host:0,common:[100,20,10]}];
  o.date=true;o.before=true;o.pick=0;o.pins=[5,0,0,1];o.nextK=2;o.nextTalk=47;
  o.daily=E.blankDay();o.daily[0][0]=10;
  const snapshot=E.copy(o),plan=E.plan(o),summary=E.projection(o,plan);
  assert.deepEqual(o,snapshot);assert.equal(plan.length,4);
  assert.deepEqual(summary.rows.map(r=>r.calendar),[8,9,10,11]);assert.equal(summary.matchDay,12);
  assert.deepEqual(summary.rows[0].jobs,o.pins);assert.equal(plan[0].day[0],90);
  assert.equal(summary.rows[0].gain.rows[0].delta[0],176);
  assert.equal(summary.rows[0].gain.fans,6916);
  assert(!(plan[1].T&2));assert.equal(E.num[plan[1].L],2);
  for(let d=1;d<plan.length;d++){
    const z=plan[d],row=summary.rows[d];
    assert.deepEqual(row.pre,plan[d-1].end);
    assert.deepEqual(z.day,row.jobs.map((code,i)=>E.pressure(row.pre[i],code)));
    assert(Math.max(...z.day)<100);assert.deepEqual(z.end,E.chat(z.day,z.h,47));
    assert(!row.gain.rows.some(v=>v.live.some(Boolean)||v.offset.some(Boolean)));
    assert(!row.gain.fans&&!row.gain.pts);
  }
  const locked=E.lock(o,plan);locked.eve.actual=[100,81,75,64];
  locked.sim.considerCup=true;locked.eve.mode=2;locked.eve.cupWin=true;locked.eve.cupWho=1;
  const recovered=Share.decode(Share.encode(locked,E),E),night=E.plan(recovered);
  assert.equal(night.length,4);assert.deepEqual(night[0].end,[100,11,75,64]);
  assert.equal(night[1].day[0],70);assert(!(night[2].T&1));
  const next=E.advance(recovered,night[0]);assert.equal(next.day,8);
  assert(next.sim.fullRound);assert.deepEqual(next.p,night[0].end);
  assert.equal(next.sim.fanAdd,6916);assert.equal(next.sim.people[0].earned[0],176);
  assert(!next.noStream&&!next.date&&!next.daily);assert.deepEqual(next.pins,E.automatic());
  assert.equal(E.plan(next).length,3);
});
test("预排范围兼容旧进度并随轮长缩放，最后一天只排一次，长轮次保留全部日期",()=>{
  const o=E.setLength(E.initial(),6);
  delete o.sim.fullRound;
  assert(E.valid(o));assert.equal(E.plan(o).length,2);E.upgrade(o);assert.equal(o.sim.fullRound,false);
  o.sim.fullRound=true;assert(E.clearRoster(o,true).sim.fullRound);
  assert.equal(E.plan(E.setDate(o,4)).length,3);
  assert.equal(E.plan(E.setDate(o,6)).length,1);
  const match=E.setDate(o,7);assert.equal(E.horizon(match),0);assert.equal(E.plan(match),null);
  const next=E.advance(match,null,true);assert.equal(E.plan(next).length,6);
  assert.equal(E.projection(next,E.plan(next)).matchDay,14);
  const one=E.setLength(o,1);assert.equal(E.plan(one).length,1);
  const long=E.setLength(o,99);long.noStream=true;long.nextTalk=0;
  const plan=E.plan(long);assert.equal(plan.length,99);assert.equal(plan[0].L,0);
  assert(plan[1].L);assert(plan.every(d=>Math.max(...d.day)<100));
  assert.equal(E.projection(long,plan).matchDay,100);
  const copy=Share.decode(Share.encode(long,E),E);
  assert(copy.sim.fullRound);copy.sim.fullRound="yes";assert(!E.valid(copy));
});
test("本轮模式沿用实测训练增量，今日手动动作和随机结果不预先结算",()=>{
  const o=E.setLength(E.initial(),4);o.sim.fullRound=true;
  o.sim.people[2].t=[[45,45,18],[15,37,37],[30,12,30]];
  o.sim.people.forEach(p=>p.v=[0,0,0]);o.sim.goal={...E.goal(),type:"total",value:300};
  const plans=E.plan(o),r=E.projection(o,plans);assert(r.per>=300);
  for(const row of r.rows)if(row.z.T&4)assert.equal(row.jobs[2]&3,3);
  const l=E.lock(o,plans);l.sim.considerGroup=true;l.eve.mode=1;l.eve.actual=[65,62,50,73];
  const pending=E.plan(l);assert.equal(pending.length,4);assert(pending[0].pending);
  assert.deepEqual(pending[0].end,[55,52,40,63]);assert.throws(()=>E.advance(l,pending[0]));
  l.eve.lucky=1;const settled=E.plan(l);assert.deepEqual(settled[0].end,[55,37,40,63]);
  assert.deepEqual(E.projection(l,settled).rows[1].pre,settled[0].end);
  assert.deepEqual(l.sim.people[2].v,[0,0,0]);
});

test("辅助比较个人三种训练的真实感知，快捷、指定直播、锁定和跨设备一致",()=>{
  const examples=[[[50,51,18],[17,45,39],[37,16,33]],[[45,45,18],[15,37,37],[30,12,30]]];
  for(const t of examples)for(const detailed of [false,true]){
    const o=E.initial();o.sim.people[2].t=t;o.sim.daysPerRound=3;
    if(detailed)o.sim.shows=[E.card(1)];
    const plan=E.plan(o),z=plan[0];
    assert.equal(E.actions(z,o)[2]&3,3);assert.deepEqual(E.calc(o,z).rows[2].tr,t[1]);
    assert.equal(E.actions(plan[1],o)[2]&3,3);
    const locked=Share.decode(Share.encode(E.lock(o,plan),E),E);
    const recovered=E.plan(locked)[0];
    assert.deepEqual(E.calc(locked,recovered).rows[2].tr,t[1]);
    const tomorrow=E.advance(locked,recovered);
    assert.deepEqual(tomorrow.sim.people[2].earned,E.calc(locked,recovered).rows[2].delta);
    assert.deepEqual(tomorrow.sim.people[2].t,t);
    o.pins[2]=2;
    assert.deepEqual(E.calc(o,E.plan(o)[0]).rows[2].tr,t[2]);
  }
});
test("核心按意志选项目，门槛可使中间收益最优，三种项目均可推荐",()=>{
  const o=E.initial();o.n=1;o.sim.daysPerRound=1;o.pins=[-1,0,0,0];
  o.sim.people[0].t=[[50,51,18],[17,45,39],[37,16,33]];o.sim.people[0].v=[0,0,0];
  const choice=()=>E.actions(E.plan(o)[0],o)[0]&3;
  assert.equal(choice(),1);
  o.sim.goal.value=30;assert.equal(choice(),2);
  o.sim.goal.value=38;assert.equal(choice(),3);
  o.sim.goal.type="total";o.sim.sense=400;o.sim.goal.value=433;
  assert.equal(choice(),2);
  o.sim.goal=E.goal();o.sim.people[0].t[1][0]=77;assert.equal(choice(),3);
  o.sim.people[0].t[2][0]=81;assert.equal(choice(),2);
  o.sim.people[1].t[0][2]=55;o.pins[1]=-1;
  assert.equal(E.actions(E.plan(o)[0],o)[1]&3,1);
});
test("奇迹杯须选胜负和本人，只扣一次，失败并不触发轮末全员减压",()=>{
  for(const win of [true,false])for(const who of E.I){
    const o=E.initial(),l=E.lock(o,E.plan(o));
    l.eve.actual=[95,92,90,91];l.sim.considerCup=true;l.eve.mode=2;
    let z=E.plan(l)[0];
    assert(z.pending);assert.deepEqual(z.end,l.eve.actual);assert.throws(()=>E.advance(l,z));
    l.eve.cupWin=win;z=E.plan(l)[0];assert(z.pending);
    l.eve.cupWho=who;
    const n=Share.decode(Share.encode(l,E),E),settled=E.plan(n)[0];
    const end=l.eve.actual.map((p,i)=>i===who?p-(win?70:50):p);
    assert(!settled.pending);assert.deepEqual(settled.end,end);
    const next=E.advance(n,settled);
    assert.deepEqual(next.p,end);assert.equal(next.sim.considerCup,true);
    const night2=E.lock(next,E.plan(next));assert.equal(night2.eve.cupWin,null);
    assert.equal(night2.eve.cupWho,-1);assert.equal(night2.eve.mode,0);
    night2.eve.actual=[20,80,90,95];night2.eve.mode=2;night2.eve.cupWin=win;night2.eve.cupWho=0;
    const final=E.plan(night2)[0];assert.deepEqual(final.end,[0,80,90,95]);
    night2.match=true;assert.deepEqual(E.advance(night2,final,true).p,[0,70,80,85]);
    assert.deepEqual(E.advance(night2,final,false).p,final.end);
  }
});
test("夜间活动默认不参与比较，勾选后保留，旧的夜聊存档仍能继续",()=>{
  const o=E.initial(),l=E.lock(o,E.plan(o));l.eve.actual=[92,10,0,5];
  assert.equal(l.sim.considerGroup,false);assert.equal(l.sim.considerCup,false);
  let z=E.plan(l)[0];assert.equal(z.advice.group,null);assert.equal(z.advice.cup,null);
  assert.equal(z.advice.bestMode,0);assert.deepEqual(z.advice.cupCases,[]);
  l.sim.considerGroup=l.sim.considerCup=true;
  z=E.plan(l)[0];assert(z.advice.group);assert(z.advice.cupCases[0].includes(0));
  l.eve.cupWin=true;l.eve.cupWho=0;l.eve.mode=2;z=E.plan(l)[0];assert.equal(z.advice.bestMode,2);
  const fresh=E.clearRoster(l,true);assert(fresh.sim.considerGroup&&fresh.sim.considerCup);
  const old=E.copy(l);delete old.sim.daysPerRound;delete old.sim.considerGroup;delete old.sim.considerCup;
  delete old.lock.train;delete old.eve.cupWho;delete old.eve.cupWin;old.eve.mode=1;old.eve.lucky=0;
  assert(E.valid(old));E.upgrade(old);
  assert.equal(old.sim.daysPerRound,2);assert(old.sim.considerGroup&&!old.sim.considerCup);
  assert.deepEqual(E.plan(old)[0].end,[67,0,0,0]);
});
test("每轮养成日可改，跳转和比赛日都使用同一日历，禁训按自然日消耗",()=>{
  for(const len of [1,2,3,4,7,99]){
    let o=E.setLength(E.initial(),len);assert(E.valid(o));
    const days=E.dates(5,len);assert.equal(days.length,5*(len+1));
    for(const d of days){
      const at=E.setDate(o,d.calendar,true);
      assert(E.valid(at));assert.equal(E.currentDate(at),d.calendar);
      assert.equal(!!at.directMatch,d.calendar%(len+1)===0);
      assert.equal(at.day,d.calendar-Math.floor(d.calendar/(len+1)));
      assert.equal(E.calendar(at).r,d.r);assert.deepEqual(at.sim.goal,E.goalForRound(d.r));
    }
    const match=E.setDate(o,len+1);assert.deepEqual(E.advance(match,null,false).day,len+1);
    assert.equal(E.currentDate(E.advance(match,null,false)),len+2);
    assert.equal(E.clearRoster(o,true).sim.daysPerRound,len);
    if(len>7)continue;
    o.sim.rounds=2;
    for(let d=1;d<=len*2;d++){
      const plan=E.plan(o);assert.equal(plan.length,d%len===0?1:2);
      const night=E.lock(o,plan);night.eve.actual[0]=100;
      const z=E.plan(night)[0];assert.equal(z.ban[0],d===len*2?0:d%len===0?1:2);
      if(d%len===0)night.match=true;
      assert(E.valid(night));o=E.advance(night,z,true);assert(E.valid(o));
      assert.equal(!!o.complete,d===len*2);
      if(d===len)assert.equal(o.sim.goal.type,"cards");
    }
  }
  const current=E.setDate(E.initial(),5);current.p=[7,12,40,88];current.sim.fans=333;
  const resized=E.setLength(current,3);
  assert.equal(E.currentDate(resized),6);assert.deepEqual(resized.p,current.p);assert.equal(resized.sim.fans,333);
  for(const bad of [0,1.1,100])assert.equal(E.setLength(current,bad),current);
  assert.equal(E.currentDate(E.setLength(E.setDate(E.initial(),6),3)),8);
});

test("雫るる与旧名 Lulu 共用队员位置和数值，其他自定义姓名保持原样",()=>{
  const o=E.initial();o.team[2]="Lulu";o.p[2]=54;o.cores=[2,0];o.sim.people[2].t[1]=[25,52,19];
  assert(E.roster.includes("雫るる")&&!E.roster.includes("Lulu"));
  for(const name of ["lulu","LULU","Ｌｕｌｕ","雫るる","雫るるLulu"])assert.equal(E.playerName(name),"雫るる");
  for(const name of ["折原露露","Lulu的猫","露露"])assert.equal(E.playerName(name),name);
  for(const custom of [true,false])assert.equal(Share.decode(Share.encode(o,E,custom),E).team[2],"雫るる");
  const expected=E.copy(o);expected.team[2]="雫るる";
  assert.deepEqual(E.upgrade(o),expected);
  const both=E.copy(o);both.team[1]="Lulu";
  assert.deepEqual(E.team(both),both.team);
  assert(!E.validTeam(both.team.map(E.playerName)));
  const features=require("../web/player-features.js");
  assert(features.names3.some(([key,hex])=>key==="雫るる"&&hex.length===48*17));
});

// Synthetic fields and optional heading. No game screenshot is needed in CI.
function trainingFields(kind,values,title=-1){
  const marks=Array.isArray(kind)?kind:[kind],offset=title<0?0:64;
  const data=require("../web/player-features.js"),width=524,height=146+offset;
  const img={width,height,data:new Uint8ClampedArray(width*height*4)};
  const pixel=(x,y,c)=>img.data.set([...c,255],4*((y+offset)*width+x));
  function stamp(hex,n,m,cx,cy,w,h,color=[60,60,60]){
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const v=hex[Math.floor(y*m/h)*n+Math.floor(x*n/w)];
      if(parseInt(v,16)>=7)pixel(Math.round(cx-w/2+x),Math.round(cy-h/2+y),color);
    }
  }
  if(title>=0){
    const hex=data.trainingTitles.find(([k])=>+k===title)[1];
    for(let y=-offset;y<0;y++)for(let x=0;x<width;x++)pixel(x,y,[102,193,241]);
    stamp(hex,28,14,126,-24,69,35,[255,255,255]);
  }
  for(let j=0;j<3;j++){
    const cx=93+j*169;
    for(let x=cx-80;x<cx+80;x++)for(let y=16;y<130;y++)pixel(x,y,marks.includes(j)?[226,254,157]:[254,254,254]);
    stamp(data.tags.find(([k])=>+k===j)[1],20,10,cx,102,54,27);
    if(values[j]===null)continue;
    const digits=String(values[j]),plus=cx-1-11*digits.length;
    for(let y=-8;y<=8;y++)for(let x=-8;x<=8;x++)
      if(Math.abs(x)<3||Math.abs(y)<3)pixel(plus+x,60+y,[60,60,60]);
    [...digits].forEach((d,i)=>stamp(data.numeric.find(([k])=>k===d)[1],12,15,plus+22*(i+1),56.5,22,26));
  }
  return img;
}

test("多个绿色格按标题识别，裁掉标题后保留数字并等待选择，不按最大值猜测",()=>{
  const training=require("../web/training.js"),scan=require("../web/scan.js");
  const model=scan.unpack(require("../web/player-features.js"));
  const gains=[[40,43,17],[13,36,36],[27,12,30]];
  for(const kind of [2,0,1]){
    const marks=[[0,1],[1,2],[0,2]][kind],values=gains[kind];
    for(const title of [kind,-1]){
      const hits=training.recognize(trainingFields(marks,values,title),model);
      assert.equal(hits.length,1);assert.deepEqual(hits[0].values,values);
      assert.equal(hits[0].kind,title);
    }
  }
  assert.equal(training.recognize(trainingFields(1,gains[0],0),model)[0].kind,0);
});

test("既有手动安排使用游戏训练名，单练、直播加练和跨设备进度沿用对应增量",()=>{
  assert.deepEqual(E.kinds,["体能训练","策略训练","表演训练"]);
  assert.deepEqual(E.dims,["意志","逻辑","感知"]);
  const matrix=[[40,43,17],[13,36,36],[27,12,30]];
  for(const [i,code] of [1,3,2].entries())for(const live of [0,4]){
    const o=E.initial();o.sim.people[0].t=matrix;o.pins[0]=code+live;
    const state=Share.decode(Share.encode(o,E),E);
    const plan=E.plan(state),day=plan[0],action=E.actions(day,state,state.pins)[0];
    assert.equal(action,code+live);assert.equal(E.labels[action],(live?"直播＋":"")+E.kinds[i]);
    assert.deepEqual(E.calc(state,day).rows[0].tr,matrix[i]);
    const night=E.lock(state,plan);
    assert.deepEqual(E.calc(night,E.plan(night)[0]).rows[0].tr,matrix[i]);
  }
});

test("无标题的单行训练按单个绿色格区分项目，识别不同位数，缺失值不当作零",()=>{
  const training=require("../web/training.js"),scan=require("../web/scan.js");
  const model=scan.unpack(require("../web/player-features.js"));
  const rows=[[71,24,23],[25,52,19],[22,18,40],[103,0,9],[7,null,106]];
  for(const [index,values] of rows.entries()){
    const kind=index%3,hits=training.recognize(trainingFields(kind,values),model);
    assert.equal(hits.length,1);assert.equal(hits[0].kind,kind);
    assert.deepEqual(hits[0].values,values);
    if(values.includes(null))assert(hits[0].check[values.indexOf(null)]);
  }
  assert.deepEqual(training.recognize(trainingFields(-1,rows[0]),model),[]);
  assert.deepEqual(training.recognize(trainingFields(0,[null,null,null]),model),[]);
});

test("关卡日历覆盖 1 至 5 轮，比赛日与养成日一一对应",()=>{
  for(let rounds=1;rounds<=5;rounds++){
    const o=E.initial();o.sim.rounds=rounds;
    const dates=E.dates(rounds);
    assert.equal(dates.length,3*rounds);
    for(let cal=1;cal<=3*rounds;cal++){
      const d=E.setDate(o,cal,true);
      assert(E.valid(d));assert.equal(E.currentDate(d),cal);
      assert.equal(d.day,cal-Math.floor(cal/3));
      assert.equal(!!d.directMatch,cal%3===0);
      assert.deepEqual(d.sim.goal,E.goalForRound(Math.ceil(cal/3)));
    }
    for(const n of [0,-1,1.5,3*rounds+1])assert.equal(E.setDate(o,n),o);
  }
});
test("仅修改天数保留队员、压力、直播、手动安排、每日调整和原条件",()=>{
  const o=E.initial();o.p=[42,61,20,7];o.pins[1]=1;o.sim.shows=[E.card(2)];
  o.sim.fans=9100;o.sim.goal=E.roundTwo();o.sim.goal.fans=23456;
  o.daily=E.blankDay();o.daily[0][0]=18;o.sim.people[0].v=[81,97,113];
  const original=E.copy(o),onSeven=E.setDate(o,7),onNine=E.setDate(onSeven,9);
  assert.deepEqual(onSeven,{...original,day:5});
  assert.deepEqual(onNine,{...original,day:6,directMatch:true});
  assert.deepEqual(E.setDate(onNine,1),original);assert.deepEqual(o,original);
  assert.deepEqual(E.setDate(o,7,true).sim.goal,E.roundThree());
  const night=E.lock(E.initial(),E.plan(E.initial()));
  assert.equal(E.setDate(night,3),night);
  assert.deepEqual(E.setDate(night,7),{...night,day:5});
});
test("直接进入比赛日可转移进度，结算不重复计入训练、直播和夜间减压",()=>{
  const o=E.initial();o.p=[63,5,0,51];o.sim.fans=9000;o.sim.shows=[E.card(1)];
  const match=E.setDate(o,9),saved=Share.decode(Share.encode(match,E,true),E);
  assert(E.valid(saved));assert.equal(E.currentDate(saved),9);
  assert.equal(E.plan(saved),null);
  for(const win of [false,true]){
    const next=E.advance(saved,null,win);
    assert(E.valid(next));assert.equal(E.currentDate(next),10);
    assert.deepEqual(next.p,win?[53,0,0,41]:o.p);
    assert.equal(next.sim.fans,9000);assert.deepEqual(next.sim.people,saved.sim.people);
    assert.equal(next.sim.shows.length,0);
  }
  const last=E.advance(E.setDate(o,15),null,true);
  assert(E.valid(last));assert.deepEqual(last.complete,{win:true});
  assert.equal(E.advance(last,null,true),last);assert.equal(E.setDate(last,1),last);
});

test("清空队员可保留关卡，空位通过分享恢复，四人到齐后重新排班",()=>{
  const o=E.initial();o.day=5;o.p=[62,18,31,40];o.sim.fans=32000;o.sim.shows=[{...E.card(1),host:2}];
  const s=E.clearRoster(o,false);
  assert(E.valid(s));assert.equal(s.day,5);assert(s.forming);assert.equal(E.plan(s),null);
  assert.equal(s.sim.fans,32000);assert.equal(s.sim.shows[0].host,-1);
  assert.deepEqual(s.p,[0,0,0,0]);assert.deepEqual(o.p,[62,18,31,40]);
  const fresh=E.clearRoster(o,true);
  assert.equal(fresh.day,1);assert.equal(fresh.sim.fans,null);assert(!fresh.sim.shows.length);
  fresh.team[1]="星瞳";fresh.sim.people[1]=E.person("星瞳");E.finishRoster(fresh);
  const restored=Share.decode(Share.encode(fresh,E),E);
  assert.deepEqual(restored.team,["","星瞳","",""]);assert.equal(E.plan(restored),null);
  for(const i of [0,2,3]){restored.team[i]=E.examples[i];restored.sim.people[i]=E.person(restored.team[i])}
  E.finishRoster(restored);assert(E.valid(restored));assert(E.plan(restored));
});

test("四个单核位置及双核切换均会影响实际收益",()=>{
  for(const i of E.I){
    const o=E.initial();o.n=1;E.setLeader(o,0,i);
    const a=E.plan(o)[0];
    assert.equal(a.L,1<<i);
    assert.equal(E.actions(a,o)[i],5);
    assert.equal(E.calc(o,a).will,66);
    o.n=2;E.setLeader(o,1,(i+2)%4);
    const p=E.plan(o);
    assert.deepEqual(E.leaders(o),[i,(i+2)%4]);
    assert.equal(E.calc(o,p[0]).will,132);
    assert.equal(p[1].L,1<<((i+2)%4));
  }
});
test("压力达到 100 前阻止排班，约会提前减压只结算一次",()=>{
  for(const v of [0,10,39,49,50,60,69,70,80,99]){
    const o=E.initial();o.date=true;o.before=true;o.pick=0;o.p[0]=v;o.pins[0]=5;
    const a=E.plan(o);
    if(v>=70){assert.equal(a,null);continue}
    const day=Math.max(0,v-20)+50;
    assert.equal(a[0].day[0],day);
    const l=E.lock(o,a);assert.equal(E.plan(l)[0].actual[0],day);
    o.before=false;
    if(v>=50)assert.equal(E.plan(o),null);
  }
});
test("专长只按参播者相加，团队奖励一次，主持人另拿额外加成",()=>{
  const o=E.initial();o.sim.shows=[E.card(2)];o.sim.limit=1;
  const skipped=E.plan(o)[0];assert.equal(skipped.L,0);
  assert.equal(E.calc(o,skipped).fans,0);assert.match(E.rules(o).offReason,/还差/);
  o.sim.limit=2;o.sim.shows[0].host=2;
  const z=E.plan(o)[0],r=E.calc(o,z);
  assert.equal(z.anchor,2);assert.equal(r.rows[2].live[2],57);
  assert.equal(r.rows.filter(v=>v.live[2]===23).length,1);
  assert.equal(r.fans,6076);assert.equal(r.pts,198);
  assert.equal(Programs.presets.filter(c=>c.title==="外卖判官").length,2);
});
test("手动指定三人休息一人做表演训练，零直播仍能锁定、转移、结算和重排",()=>{
  for(const detailed of [false,true])for(const day of [1,2,9,10]){
    const o=E.initial();o.cores=[1,2];o.p=[90,89,43,70];o.pins=[0,0,2,0];o.day=day;
    o.sim.fans=8500;o.sim.pts=220;o.sim.fanAdd=50;o.sim.ptAdd=17;o.sim.sense=480;
    if(detailed)o.sim.shows=[E.card(1),E.card(2)];
    else o.s="20";
    const plans=E.plan(o),z=plans[0],gain=E.calc(o,z);
    assert.equal(E.rules(o).why,"");assert.equal(z.L,0);assert.equal(z.T,4);
    assert.deepEqual(z.day,[60,59,73,40]);assert.deepEqual(E.actions(z,o,o.pins),o.pins);
    assert.deepEqual(gain.rows[2].tr,[20,18,39]);assert(!gain.rows.some(r=>r.live.some(Boolean)));
    assert.equal(gain.fans,0);assert.equal(gain.pts,0);
    const night=Share.decode(Share.encode(E.lock(o,plans),E),E);
    assert(E.valid(night));assert.equal(night.program,-1);assert.equal(night.anchor,-1);
    const recovered=E.plan(night)[0];assert.equal(recovered.L,0);assert.deepEqual(recovered.actual,z.day);
    const s=E.apply(night,recovered);
    assert.deepEqual([s.fans,s.pts,s.fanAdd,s.ptAdd,s.sense],[8500,220,50,17,519]);
    if(!(day%2))night.match=true;
    const next=E.advance(night,recovered,true);assert(E.valid(next));
    if(day===10){assert(next.complete);continue}
    assert.deepEqual(next.p,E.after(recovered.end,day%2===0));
    assert.deepEqual(next.sim.people[2].earned,[20,18,39]);assert(E.plan(next)[0].L);
  }
});
test("晨压、专长、主持人限制可以停播，提前约会能解锁场次时优先开播",()=>{
  for(const detailed of [false,true]){
    const o=E.initial();o.p=[95,83,80,99];
    if(detailed)o.sim.shows=[{...E.card(1),host:0}];
    const idle=E.plan(o)[0];assert.equal(idle.L,0);assert.deepEqual(idle.day,[65,53,50,69]);
    o.date=true;o.before=false;assert.equal(E.plan(o)[0].L,0);
    o.before=true;const plan=E.plan(o);assert(plan[0].L);assert(!E.rules(o).offReason);
    if(detailed){assert.equal(plan[0].dated,0);assert.equal(plan[0].L,1)}
    assert(E.valid(E.lock(o,plan)));
  }
  const o=E.initial();o.p=[80,0,0,0];o.sim.shows=[{...E.card(1),host:0},E.card(2)];o.sim.selected=0;
  assert.equal(E.plan(o)[0].L,0);o.sim.selected=-1;assert.equal(E.plan(o)[0].program,1);
  o.sim.selected=0;o.pins[1]=4;assert.equal(E.plan(o),null);assert(E.rules(o).why);
  assert.equal(E.plan(E.setNoStream(o,true))[0].L,0);
});
test("今日不开播不沿用参播预排，不丢候选和手动训练，次日恢复自动",()=>{
  for(const detailed of [false,true]){
    const o=E.initial();o.pins=[5,4,0,2];o.k=2;
    if(detailed)o.sim.shows=[E.card(1)];
    const off=E.setNoStream(o,true);
    assert.deepEqual(off.pins,[1,-1,0,2]);assert.deepEqual(o.pins,[5,4,0,2]);
    const decoded=Share.decode(Share.encode(off,E),E);
    const plans=E.plan(decoded);assert.equal(plans[0].L,0);assert.equal(plans[0].T&13,9);
    assert(E.plan(E.setNoStream(decoded,false))[0].L);assert.deepEqual(off.sim.shows,o.sim.shows);
    const night=E.lock(decoded,plans);night.eve.actual=[45,12,3,22];night.sim.considerGroup=true;night.eve.mode=1;night.eve.lucky=0;
    const shifted=E.advance(night,E.plan(night)[0]);
    assert.deepEqual(shifted.p,[20,2,0,12]);assert(!shifted.noStream);assert(E.plan(shifted)[0].L);
    assert.equal(E.plan(E.setNoStream(shifted,true))[0].L,0);
    assert(!E.valid({...night,program:0,anchor:1}));
    assert(!E.valid({...off,noStream:1}));
    off.p[0]=70;assert.equal(E.plan(off),null);assert.match(E.rules(off).why,/100/);
    off.p[0]=0;off.ban[0]=1;assert.equal(E.plan(off),null);assert.match(E.rules(off).why,/禁训/);
  }
});
test("手动指定、额外属性、位置和主持人随角色移动",()=>{
  const o=E.initial();o.sim.shows=[E.card(1)];o.sim.shows[0].host=0;
  o.daily=E.blankDay();o.daily[0]=[4,0,-1];o.pins[0]=5;o.p[0]=25;
  E.remap(o,[1,2,3,0]);
  assert.deepEqual(o.cores,[3,0]);assert.equal(o.pins[3],5);assert.equal(o.p[3],25);
  assert.equal(o.sim.shows[0].host,3);
  const z=E.plan(o)[0];assert.deepEqual(E.calc(o,z).rows[3].delta,[70,87,21]);
});
test("事件实压、夜聊大会与次日属性结算",()=>{
  const o=E.initial();o.sim.people[0].v=[100,120,130];
  o.daily=E.blankDay();o.daily[0]=[5,-5,12];
  const l=E.lock(o,E.plan(o));l.eve.actual=[75,42,37,5];l.sim.considerGroup=true;l.eve.mode=1;
  assert.throws(()=>E.advance(l,E.plan(l)[0]));
  l.eve.lucky=1;
  const next=E.advance(l,E.plan(l)[0]);
  assert.deepEqual(next.p,[65,17,27,0]);
  assert.deepEqual(next.sim.people[0].v,[171,139,164]);
  assert.equal(next.daily,undefined);assert(E.valid(next));
});
test("1 到 5 轮会正常结束，跨轮保留持有量及购买次数",()=>{
  for(let r=1;r<=5;r++){
    let o=E.initial();o.sim.rounds=r;o.sim.owned=7;o.sim.purchases=3;
    for(let d=1;d<=2*r;d++){
      const l=E.lock(o,E.plan(o));if(!(d%2))l.match=true;
      const z=E.plan(l)[0];
      assert(Math.max(...z.day)<100);
      if(d===2*r)assert.deepEqual(z.ban,[0,0,0,0]);
      o=E.advance(l,z,true);assert(E.valid(o));assert.equal(o.sim.purchases,3);assert.equal(o.sim.owned,7);
      if(d===2&&r>1)assert.equal(o.sim.goal.type,"cards");
      if(d===4&&r>2)assert.equal(o.sim.goal.type,"owned");
    }
    assert(o.complete);assert.equal(o.day,2*r);
  }
});
test("跨设备进度默认去除自由文本，手动选名也不包含备注和历史",()=>{
  const o=E.initial();o.notes[1]="SYNTHETIC_PRIVATE_NOTE";o.team[3]="测试昵称";
  o.sim.shows=[{...E.card(1),title:"测试自定义场次"}];o.sim.last=[E.card(2)];o.unused="SYNTHETIC_EXTRA";
  const stage=E.lock(o,E.plan(o));stage.eve.actual[0]=42;
  for(const custom of [false,true]){
    const p=Share.decode(Share.encode(stage,E,custom),E),text=JSON.stringify(p);
    assert(!text.includes("SYNTHETIC"));assert.equal(p.sim.last.length,0);
    assert.equal(p.eve.actual[0],42);assert(E.plan(p));
    assert.equal(text.includes("测试昵称"),custom);assert.equal(text.includes("测试自定义场次"),custom);
  }
  assert.throws(()=>Share.decode("not a valid progress code",E));
  assert.throws(()=>Share.decode("x".repeat(50000),E));
});
