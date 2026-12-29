"use strict";
const Engine=(()=>{
  const letters="ABCD",bits=[1,2,4,8],I=[0,1,2,3],num=Array.from({length:16},(_,x)=>bits.filter(b=>b&x).length);
  const roster=["星瞳","永雏塔菲","七海","恬豆发芽了","白神遥","东爱璃","雫るる","扇宝","宣小纸不怕火","雪糕","伊万酱哒油","早稻叽","折原露露"];
  const playerName=v=>/^(?:lulu|雫るる(?:[ _-]?lulu)?)$/i.test(v.normalize("NFKC").trim())?"雫るる":v;
  function team(o){
    if(!o?.team)return roster.slice(0,4);
    const names=o.team.map(playerName);
    // Keep both slots intact if a legacy save already used both spellings.
    return new Set(names).size===new Set(o.team).size?names:o.team;
  }
  const tag=(x,o)=>I.filter(i=>bits[i]&x).map(i=>team(o)[i]).join("、")||"—";
  const zeros=()=>[0,0,0,0];
  const banned=ban=>I.reduce((mask,i)=>mask|(ban?.[i]>0?bits[i]:0),0);
  // Keep role order separate from the roster's physical order. The second selection
  // is remembered even in single-core mode so toggling back is reversible.
  const leaders=o=>(o?.cores||[0,1]).slice(0,typeof o==="number"?o:o.n);
  const core=o=>typeof o==="number"?(o===1?1:3):leaders(o).reduce((m,i)=>m|bits[i],0);
  const isCore=(o,i)=>!!(core(o)&bits[i]);
  function setLeader(o,slot,i){
    if(o.phase||!I.includes(i)||slot<0||slot>=o.n)return;
    const picks=[...(o.cores||[0,1])],j=picks.indexOf(i);
    if(j>=0)picks[j]=picks[slot];
    picks[slot]=i;o.cores=picks;o.lock=null;
  }
  function remap(o,order){
    if(o.phase||order.length!==4||new Set(order).size!==4||!order.every(i=>I.includes(i)))return false;
    const at=i=>I.includes(i)?order.indexOf(i):i,move=a=>order.map(i=>a[i]);
    for(const key of ["team","notes","p","pins","ban","daily"])if(o[key])o[key]=move(o[key]);
    o.cores=(o.cores||[0,1]).map(at);
    if(o.pick!==undefined)o.pick=at(o.pick);
    if(o.sim){
      o.sim.people=move(o.sim.people);
      for(const show of [...o.sim.shows,...o.sim.last])show.host=at(show.host);
    }
    o.lock=null;delete o.preview;return true;
  }
  const masks=[0,1,2,3].map(k=>num.map((v,i)=>v===k?i:-1).filter(i=>i>=0));
  // Optional member values override the team's day costs. Old saves keep
  // their current and projected talk amounts until a member is edited.
  const liveCost=(o,i)=>o?.sim?.people?.[i]?.liveCost??o?.sim?.liveCost??20;
  const trainCost=(o,i)=>o?.sim?.people?.[i]?.trainCost??o?.sim?.trainCost??30;
  const relief=(o,i,future=false)=>o?.sim?.people?.[i]?.relief??(future?o?.nextTalk:o?.talk)??56;
  const allowed=(p,k,rush=false,o)=>Math.min(k,p.filter((v,i)=>canAct(v,4,rush,o,i)).length);
  const automatic=()=>[-1,-1,-1,-1];
  const initial=()=>({day:1,n:2,p:zeros(),k:1,s:"?",w:0,g:0,need:0,talk:56,nextTalk:56,nextK:1,phase:0,lock:null,pins:automatic(),team:team(),notes:["","","",""],ban:zeros()});
  // -1 is automatic. A manual action uses bit 2 for streaming and the two low bits for training.
  // Keep the action codes in existing saves. Their order differs from the
  // game's training rows, so names and gains must use the same mapping.
  const kinds=["体能训练","策略训练","表演训练"];
  const trainingRows=[-1,0,2,1],trainingKind=code=>trainingRows[code&3];
  const labels=Array.from({length:8},(_,code)=>{
    if(!(code&3))return code?"只直播":"休息";
    return (code&4?"直播＋":"")+kinds[trainingKind(code)];
  });
  // Use the configured calendar, not an absolute day number. A completed
  // or locked day must be replayable under the same pressure rule.
  function finalRound(o,offset=0){
    if(!o?.sim)return false;
    const last=o.sim.rounds*span(o),d=o.day+offset;
    return d>last-span(o)&&d<=last;
  }
  const lastTraining=(o,offset=0)=>!!o?.sim&&o.day+offset===o.sim.rounds*span(o);
  // A missing permission preserves the all-member behavior of older saves.
  const rushAllowed=(o,i)=>o?.sim?.people?.[i]?.rushAllowed!==false;
  const canRush=(o,offset=0)=>finalRound(o,offset)&&o.sim.finalRush===true&&I.some(i=>rushAllowed(o,i));
  const canRushFor=(o,i,offset=0)=>canRush(o,offset)&&rushAllowed(o,i);
  const fitsLimit=(value,rush,o,i)=>value!==null&&(value<100||rush&&rushAllowed(o,i));
  const fullMask=day=>I.reduce((m,i)=>day[i]>=100?m|bits[i]:m,0);
  // Live always happens first. Rush permits a final action to fill the bar,
  // but a full bar cannot start another action (including a training session).
  function pressure(p,v,rush=false,o,i){
    if(v===0)return Math.max(0,p-30);
    if(p>=100)return null;
    if(v&4)p+=liveCost(o,i);
    if(v&3){
      if(p>=100)return null;
      p+=trainCost(o,i);
    }
    return rush&&rushAllowed(o,i)?Math.min(100,p):p;
  }
  function canAct(p,v,rush=false,o,i){
    return fitsLimit(pressure(p,v,rush,o,i),rush,o,i);
  }
  function rules(o){
    const rush=canRush(o),pins=o.pins||automatic();
    let fixed=0,live=0,training=0,unsafe=0,alreadyFull=0,afterLive=0,available=0;
    for(const i of I){
      const v=pins[i],b=bits[i];
      if(v<0){if(canAct(o.p[i],4,rush,o,i))available++;continue}
      fixed|=b;
      if(v&4)live|=b;
      if(v&3)training|=b;
      if(!canAct(o.p[i],v,rush,o,i)){
        unsafe|=b;
        if(o.p[i]>=100)alreadyFull|=b;
        else if(pressure(o.p[i],v,rush,o,i)===null)afterLive|=b;
      }
    }
    const limit=o.sim?.shows?.length?o.sim.limit:o.k;
    const size=o.noStream?0:Math.min(limit,num[live]+available);
    let why="";
    if(alreadyFull)why=tag(alreadyFull,o)+" 行动前压力已达 100，无法直播或训练，请安排休息。";
    else if(afterLive)why=tag(afterLive,o)+" 直播后压力已达 100，不能接着训练，请修改白天安排。";
    else if(unsafe&&finalRound(o)&&o.sim.finalRush)why=tag(unsafe,o)+" 未勾选允许满压，白天压力须低于 100。请调整指定行动或勾选该队员。";
    else if(unsafe)why=tag(unsafe,o)+" 白天压力会达到或超过 100，请减轻安排。晚间减压不能提前抵扣。";
    else if(training&banned(o.ban))why=tag(training&banned(o.ban),o)+" 仍在禁训期，请取消训练。";
    else if(num[live]>limit)why=tag(live,o)+" 都指定了直播，超过今天的 "+limit+" 个名额。请调整参播者或直播规模。";
    else if(live&&o.noStream)why="已选择今日不开播，请取消指定的直播安排。";
    return {fixed,live,training,unsafe,size,why};
  }
  function actions(z,n,pins){
    return I.map(i=>{
      if(!z.projected&&pins&&pins[i]>=0)return pins[i];
      const b=bits[i];
      const train=z.train?.[i]??((core(n)&b)&&!(z.flip&b)?1:2);
      return (z.L&b?4:0)+(z.T&b?train:0);
    });
  }
  function aligns(z,n,pins){
    if(!pins)return true;
    const base=actions(z,n);
    return pins.every((v,i)=>v<0||(v===base[i]&&!(z.flip&bits[i])));
  }
  const span=o=>o?.sim?.daysPerRound??2;
  function calendar(value,len=span(value)){
    const d=typeof value==="number"?value:value.day,r=Math.ceil(d/len),j=d-(r-1)*len;
    return {r,j,day:d+r-1,last:j===len,len};
  }
  function daytime(p,l,t,rush=false,o){
    const x=p.map((v,i)=>pressure(v,(bits[i]&l?4:0)+(bits[i]&t?1:0),rush,o,i));
    return x.every((value,i)=>fitsLimit(value,rush,o,i))?x:null;
  }
  function chat(pre,h,amount){return pre.map((v,i)=>i===h?Math.max(0,v-amount):v)}
  function act(p,L,T,h,amount,flip=0,rush=false,o){
    const day=daytime(p,L,T,rush,o);
    if(!day)return null;
    return {L,T,h,day,end:chat(day,h,amount),flip};
  }
  function gain(z,n,f){
    const C=core(typeof n==="number"&&f.cores?{n,cores:f.cores}:n),wi=num[C&z.T],alt=num[z.flip||0],lb=num[z.L];
    let w=0,g=0;
    if(lb===f.k){
      if(lb===1&&f.s!=="?"){w=+f.s[0]/3;g=+f.s[1]/3}
      if(lb>1){w=f.w;g=f.g}
    }
    let will=wi-.75*alt,per=num[z.T]-.75*(wi-alt);
    if(f.pins)for(const i of I){
      const code=f.pins[i],b=bits[i];
      if(code<0||!(code&3))continue;
      if(C&b){
        if((code&3)!==1)will-=.75;
        if((code&3)===2)per+=.75;
      }else if((code&3)!==2)per-=.75;
    }
    return [will+num[C&z.L]*w,per+lb*g];
  }
  const after=(p,won)=>p.map(v=>Math.max(0,v-(won?10:0)));
  const cmp=(a,b)=>{if(!b)return true;for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>1e-7)return a[i]>b[i];return false};
  const equal=(a,b)=>a.every((v,i)=>v===b[i]);
  // Small stream templates. For other starting states or requested gains, enumerate the remaining days.
  function pair(n,p,t,u){
    if(n===1&&p[0]<=40){
      const train=bits.reduce((m,b,i)=>m|(p[i]<=30?b:0),1);
      const a=act(p,1,train,0,t);
      const b=act(a.end,1,15,0,u);
      if(!b)return null;
      const h=[1,2,3].reduce((a,i)=>b.day[a]<b.day[i]?i:a);
      return [a,b.day[0]===50&&b.day[h]>=60?act(a.end,1,15,h,u):b];
    }
    let moves;
    if(n===2){
      const key=p.join(",");
      if(key==="0,0,0,0")moves=[[1,15,0],[2,15,1]];
      else if(t===60&&u===60&&key==="20,10,50,50")moves=[[1,11,0],[4,7,1]];
      else if(t===60&&u===60&&key==="30,0,60,40")moves=[[2,7,0],[8,11,1]];
      else if(t===50&&u===50&&["20,20,50,50","20,20,30,60","20,20,40,70","20,20,20,80"].includes(key))
        moves=[[4,p[2]<=30?7:3,0],[8,p[3]<=70?11:3,1]];
    }
    if(!moves)return null;
    const a=act(p,...moves[0],t),b=a&&act(a.end,...moves[1],u);
    return b?[a,b]:null;
  }
  function fixedDays(o){
    const {n,p,talk:t,nextTalk:u,s}=o;
    const order=[...leaders(o),...I.filter(i=>!isCore(o,i))],v=order.map(i=>p[i]);
    const days=pair(n,v,t,u);
    if(!days)return null;
    if(n===2&&t===60&&u===60&&v.join(",")==="30,0,60,40"&&s[0]==="0"){
      days[0]=act(v,8,15,0,t);days[1]=act(days[0].end,2,3,1,u);
    }
    const remask=m=>order.reduce((a,i,j)=>a|((m&bits[j])?bits[i]:0),0);
    return days.map(z=>({...z,L:remask(z.L),T:remask(z.T),flip:remask(z.flip),h:order[z.h],
       day:I.map(i=>z.day[order.indexOf(i)]),end:I.map(i=>z.end[order.indexOf(i)])}));
  }
  function sample(n,t,count=4,cores=[0,1]){
    const out=[];let p=[0,0,0,0];
    for(let i=1;i<=count;i++){
      const days=plan({...initial(),day:i*2-1,p,n,talk:t,nextTalk:t,cores});
      out.push({i,p,days});
      p=after(days[1].end,true);
    }
    return out;
  }
  function enumerate(p,k,amount,n,f,cb,constraints){
    const bound=constraints?.fixed||0,sz=constraints?.size??allowed(p,k,false,f),skip=banned(f.ban);
    for(const L of masks[sz])for(let T=15;T>=0;T--){
      if((T&skip)||(bound&&((L&bound)!==constraints.live||(T&bound)!==constraints.training)))continue;
      const day=daytime(p,L,T,canRush(f),f);
      if(!day)continue;
      const [aw,ag]=gain({L,T},n,f),ct=num[T&core(n)&~bound],peak=Math.max(...day);
      for(let h=0;h<4;h++){
        if(!day[h]&&peak>0)continue;
        cb({L,T,h,day,end:chat(day,h,f.sim?relief(f,h,!!f.projected):amount),flip:0,aw,ag,ct,peak});
      }
    }
  }
  function plan(o,nightTarget){
    const {n,p,k,s,talk:t,nextTalk:u,nextK:k2,need}=o,first=!calendar(o).last, nf={sim:o.sim,projected:true,k:k2,s:"?",g:0,w:0,cores:o.cores,ban:o.ban?.map(v=>Math.max(0,v-1))};
    const constraints=rules(o);
    if(constraints.why)return null;
    if(o.phase===1||(!first&&o.lock&&num[o.lock.L]===constraints.size&&aligns(o.lock,o,o.pins))){
      const m=o.lock;
      if(m){
        const z=act(p,m.L,m.T,m.h,relief(o,m.h),m.flip,canRush(o),o);
        if(z&&m.train)z.train=m.train.slice();
        if(z&&!(z.T&banned(o.ban)))return [o.phase===1?resolveNight(o,z,nightTarget):z];
      }
    }
    if(!o.sim&&first&&constraints.size&&k===1&&k2===1&&!banned(o.ban)){
      const fixed=fixedDays(o);
      if(fixed){
        if(aligns(fixed[0],o,o.pins)&&gain(fixed[0],o,o)[1]+gain(fixed[1],o,nf)[1]+1e-7>=need
          && (s==="?"||s[0]==="0"||(fixed[0].L&core(o))))return fixed;
      }
    }
    let best=null,score=null;
    function consider(a,b){
      const end=(b||a).end;
      const w=a.aw+(b?b.aw:0),g=a.ag+(b?b.ag:0),ci=a.ct+(b?b.ct:0);
      const cost=Math.min(ci,Math.max(0,Math.ceil((need-g-1e-7)/.75)));
      const reserve=allowed(end,3,false,o),min=Math.min(...end);
      const load=end[0]+end[1]+end[2]+end[3],sq=end[0]**2+end[1]**2+end[2]**2+end[3]**2;
      const q=[b?num[b.L]:0,Math.min(need,g+.75*cost),+(reserve>=1),w-.75*cost,
        reserve,+end.some((v,i)=>canAct(v,5,false,o,i)),num[a.T]+(b?num[b.T]:0),ci-cost,-load,-sq,-Math.max(a.peak,b?b.peak:0),a.aw,num[a.T],-a.peak];
      if(!cmp(q,score))return;
      score=q;
      best=(b?[a,b]:[a]).map(z=>({...z}));
      let left=cost;
      for(let j=best.length-1;j>=0;j--)for(const i of leaders(o).reverse())if(left&&best[j].T&bits[i]&&(j!==0||!(constraints.fixed&bits[i]))){
        best[j].flip|=bits[i];left--;
      }
    }
    enumerate(p,k,t,o,o,a=>{
      if(first)enumerate(a.end,k2,u,o,nf,b=>consider(a,b));
      else consider(a,null);
    },constraints);
    return best;
  }
  function compact(z){return {L:z.L,T:z.T,h:z.h,flip:z.flip||0,...(z.train?{train:z.train.slice()}:{})}}
  function evening(o){
    if(o.eve)return o.eve;
    const m=o.lock;
    return {actual:daytime(o.p,m.L,m.T,canRush(o),o),mode:0,target:o.lockedH!==undefined&&m.h!==o.lockedH?m.h:-1,lucky:-1,cupWin:null,cupWho:-1,date:false,pick:-1};
  }
  function lock(o,arr){
    const x={...o,phase:1,lock:compact(arr[0]),preview:arr[1]?compact(arr[1]):null,lockedTalk:o.talk,lockedRelief:I.map(i=>relief(o,i)),lockedH:arr[0].h};
    delete x.eve;x.eve=evening(x);return x;
  }
  const groupExtras=[10,15,20],defaultGroupExtra=15;
  const cupKnown=e=>typeof e.cupWin==="boolean"&&I.includes(e.cupWho);
  const pendingNight=e=>e?.mode===1?e.lucky<0:e?.mode===2&&!cupKnown(e);
  function settle(actual,amount,mode,target,lucky,date,cupWin=null,groupExtra=defaultGroupExtra){
    const relief=mode===2?(cupWin===true?70:cupWin===false?50:0):amount;
    return actual.map((v,i)=>Math.max(0,v-(mode===1?10+(i===lucky?groupExtra:0):(target===i?relief:0))-(i===date?20:0)));
  }
  function banAfter(ban,day,gap=1,peak=day){
    return I.map(i=>day[i]>=100||peak[i]>=100?3-gap:Math.max(0,(ban?.[i]||0)-gap));
  }
  function nextBan(o,actual,peak=actual){
    if(lastTraining(o))return zeros();
    return banAfter(o.ban,actual,calendar(o).last?2:1,peak);
  }
  function resolveNight(o,z,nightTarget){
    const adjusted=I.includes(o.dated)&&!o.before?chat(z.day,o.dated,20):z.day;
    const e=evening(o),actual=e.actual,ban=nextBan(o,actual,z.day);
    const sameRates=I.every(i=>relief(o,i)===(o.lockedRelief?.[i]??o.lockedTalk));
    const unchanged=equal(actual,adjusted)&&sameRates&&!e.date;
    const rank=(end,h)=>{
      const sum=end.reduce((x,y)=>x+y,0),sq=end.reduce((x,y)=>x+y*y,0);
      if(lastTraining(o))return [-sum,-Math.max(...end),-sq,+(h===o.lock.h)];
      const rush=canRush(o,1)&&lastTraining(o,1);
      const eligible=i=>!ban[i]&&canAct(end[i],1,rush,o,i);
      const trainable=I.filter(eligible).length,dual=I.filter(i=>!ban[i]&&canAct(end[i],5,rush,o,i)).length;
      const slots=allowed(end,calendar(o).last?1:o.nextK,rush,o),coreFree=leaders(o).filter(eligible).length;
      return [slots,coreFree,trainable-Math.max(0,slots-dual-I.filter(i=>canAct(end[i],4,rush,o,i)&&!eligible(i)).length),
        -Math.max(...end),-sum,-sq,-leaders(o).reduce((a,i)=>a+end[i],0),+(h===o.lock.h)];
    };
    const groupExtra=o.sim?.groupExtra??defaultGroupExtra;
    function best(mode,target=-1,pick=-1,lucky=-1){
      let result;
      for(const h of (mode===1?[-1]:mode===2?[target]:target>=0?[target]:I))for(const d of (!e.date?[-1]:pick>=0?[pick]:I)){
        const end=settle(actual,relief(o,h),mode,h,lucky,d,e.cupWin,groupExtra),score=rank(end,h);
        if(!result||cmp(score,result.score))result={h,d,end,score};
      }
      return result;
    }
    const rec=best(0,-1,e.pick);
    const normal=I.includes(nightTarget)?best(0,nightTarget,e.pick):unchanged?best(0,o.lock.h):rec;
    // Old saves in the middle of a group activity predate the two switches.
    const group=(o.sim?.considerGroup??(e.mode===1))?best(1,-1,e.pick,e.mode===1?e.lucky:-1):null;
    const cup=o.sim?.considerCup&&cupKnown(e)?best(2,e.cupWho,e.pick):null;
    const choices=[normal,group,cup];
    let bestMode=0;
    for(const i of [1,2])if(choices[i]&&cmp(choices[i].score,choices[bestMode].score))bestMode=i;
    // Compare hypothetical winners only for advice. No outcome or winner is
    // selected on the player's behalf, and the preview never credits a guess.
    const cupCases=o.sim?.considerCup&&!cup?[true,false].map(win=>I.filter(i=>{
      const end=settle(actual,0,2,i,-1,-1,win);
      return cmp(rank(end,i),choices[bestMode].score);
    })):[];
    const pending=pendingNight(e);
    const applied=e.mode===2?(cup||best(2,-1,e.pick)):e.mode===1&&group?group:best(0,e.target<0?normal.h:e.target,e.pick);
    const dateAuto=best(e.mode,applied.h,-1,e.lucky).d;
    const possibilities=group?I.map(i=>settle(actual,0,1,-1,i,applied.d,null,groupExtra)):[];
    return {...z,adjusted,actual,h:applied.h,end:applied.end,dateTarget:applied.d,dateAuto,pending,possibilities,
      advice:{normal,group,cup,cupCases,bestMode},ban,
      same:unchanged&&e.mode===0&&applied.h===o.lock.h};
  }
  function forecast(o,z,won=false){
    const j=!calendar(o).last;
    const next={...initial(),day:o.day+1,n:o.n,p:after(z.end,!j&&won),team:team(o).slice(),notes:o.notes?.slice()||["","","",""],ban:z.ban||nextBan(o,z.day),talk:o.talk,nextTalk:o.talk};
    next.cores=[...(o.cores||[0,1])];
    if(j){
      next.need=Math.max(0,Math.round((o.need-gain(z,o,o)[1])*1e8)/1e8);
      next.talk=o.nextTalk;next.nextTalk=o.nextTalk;next.k=o.nextK;
      if(o.preview&&z.same!==false&&I.every(i=>relief(o,i)===(o.lockedRelief?.[i]??o.lockedTalk))&&o.lockedH===z.h)next.lock=o.preview;
    }
    return next;
  }
  function advance(o,z,won=false){
    if(z.pending)throw Error("请先填完今晚活动的结算结果");
    return forecast(o,z,won);
  }
  const clean=x=>Math.round(x*1000)/1000;
  const ready=z=>z&&[z.L,z.T,z.flip].every(v=>Number.isInteger(v)&&v>=0&&v<=15)&&I.includes(z.h)&&(z.flip&z.T)===z.flip&&
    (z.train===undefined||four(z.train,(v,i)=>Number.isInteger(v)&&v>=0&&v<=3&&!!v===!!(z.T&bits[i])));
  const four=(a,check)=>Array.isArray(a)&&a.length===4&&a.every(check);
  const line=(v,len)=>typeof v==="string"&&v.length<=len&&!/[\u0000-\u001F\u007F]/.test(v);
  const validTeam=(x,partial=false)=>{
    if(!four(x,v=>line(v,20)&&(v.trim().length>0||(partial&&v===""))))return false;
    const selected=x.filter(Boolean).map(v=>v.trim());
    return new Set(selected).size===selected.length;
  };
  const validEve=x=>x&&four(x.actual,v=>Number.isInteger(v)&&v>=0&&v<=100)&&[0,1,2].includes(x.mode)&&typeof x.date==="boolean"&&
    (x.cupWin==null||typeof x.cupWin==="boolean")&&(x.cupWho===undefined||x.cupWho===-1||I.includes(x.cupWho))&&
    [x.target,x.lucky,x.pick].every(v=>v===-1||I.includes(v));
  function valid(o){
    return !!o&&typeof o==="object"&&Number.isSafeInteger(o.day)&&o.day>=1&&o.day<10000000&&[0,1].includes(o.phase)&&[1,2].includes(o.n)&&
      four(o.p,v=>Number.isInteger(v)&&v>=0&&v<=100)&&
      (o.cores===undefined||(Array.isArray(o.cores)&&o.cores.length===2&&o.cores.every(i=>I.includes(i))&&o.cores[0]!==o.cores[1]))&&
      (!("team" in o)||validTeam(o.team,o.forming===true))&&(!("notes" in o)||four(o.notes,v=>line(v,60)))&&
      (o.forming===undefined||(o.forming===true&&o.team?.includes("")&&o.phase===0&&!o.match&&!o.lock))&&
      (!("ban" in o)||four(o.ban,v=>[0,1,2].includes(v)))&&(!("eve" in o)||(o.phase===1&&validEve(o.eve)))&&
      (o.lockedRelief===undefined||four(o.lockedRelief,v=>Number.isInteger(v)&&v>=0&&v<=100))&&
      [o.talk,o.nextTalk].every(x=>Number.isInteger(x)&&x>=0&&x<=100)&&[o.k,o.nextK].every(x=>[1,2,3].includes(x))&&
      [o.g,o.w,o.need].every(v=>Number.isFinite(v)&&v>=0&&v<=1e6)&&["?","20","11","10","02","01","00"].includes(o.s)&&
      (o.pins==null||(Array.isArray(o.pins)&&o.pins.length===4&&o.pins.every(x=>Number.isInteger(x)&&x>=-1&&x<=7)))&&
      (o.noStream===undefined||typeof o.noStream==="boolean")&&(!o.noStream||(!o.lock?.L&&!o.pins?.some(x=>x>=4)))&&
      (!o.phase||!!o.lock)&&(!o.lock||(ready(o.lock)&&
        (o.sim?.shows?.length||canRush(o)?num[o.lock.L]<=rules(o).size:num[o.lock.L]===(o.phase?rules(o).size:allowed(o.p,o.k,false,o)))&&
        !!daytime(o.p,o.lock.L,o.lock.T,canRush(o),o)))&&
      (!o.phase||(!rules(o).why&&(o.lock.L&rules(o).fixed)===rules(o).live&&(o.lock.T&rules(o).fixed)===rules(o).training&&!(o.lock.flip&rules(o).fixed)))&&
      (!o.preview||ready(o.preview));
  }
  return {letters,bits,I,core,leaders,isCore,setLeader,remap,num,liveCost,trainCost,relief,allowed,finalRound,lastTraining,rushAllowed,canRush,canRushFor,canAct,fullMask,banAfter,nextBan,tag,act,span,calendar,pendingNight,groupExtras,defaultGroupExtra,cupKnown,chat,initial,advance,gain,plan,after,compact,lock,valid,clean,sample,pair,automatic,actions,rules,kinds,trainingKind,labels,pressure,roster,team,playerName,validTeam,evening,settle,forecast};
})();
if(typeof module!=="undefined")module.exports=Engine;
