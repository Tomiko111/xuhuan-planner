"use strict";
// Transfer only the typed game state. Never serialize browser storage or a raw
// imported object, even when the app can read additional, future fields.
const Transfer=(()=>{
 const pick=(s,keys)=>Object.fromEntries(keys.split(" ").filter(k=>Object.hasOwn(s,k)).map(k=>[k,s[k]]));
 const limit=48000;
 const knownTitle=/^(弹唱歌会|外卖判官|Boss挑战|练琴回|主题歌会|特别演出|演奏回)$/;
 function snapshot(o,E,custom=false){
   if(!E.valid(o))throw Error("Invalid team data");
   const result=pick(o,"day n cores p k s w logicBonus g need talk nextTalk nextK phase lockedRelief pins team ban date pick before dated daily rerank");
   for(const k of ["lockedTalk","lockedH","program","anchor"])if(Number.isInteger(o[k]))result[k]=o[k];
   if(o.match===true)result.match=true;
   if(o.noStream===true)result.noStream=true;
   if(o.directMatch===true)result.directMatch=true;
   if(o.forming===true)result.forming=true;
   if(o.complete)result.complete={win:o.complete.win};
   result.notes=["","","",""];
   if(result.team)result.team=E.team(o);
   if(!custom&&result.team)result.team=result.team.map((v,i)=>!v||E.roster.includes(v)||v==="塔菲"?v:"队员 "+(i+1));
   for(const key of ["lock","preview"])if(o[key])result[key]=pick(o[key],"L T h flip train");
   if(o.eve)result.eve=pick(o.eve,"actual mode target lucky cupWin cupWho date pick");
   if(o.sim){  // Include schedule and activity preferences with the game data.
     const s=o.sim,sim=pick(s,"rounds liveCost trainCost daysPerRound fullRound finalRush considerGroup groupExtra considerCup limit fans pts chips fanAdd ptAdd purchases owned sense slots capacity selected compact boardSeen");
     sim.people=s.people.map(p=>pick(p,"focus rushAllowed liveCost trainCost relief star skill v t earned"));
     sim.goal=pick(s.goal,"fans chips type value count grade met cards");
     if(!custom&&!/^(?:[A-FS]{1,3}[+−-]?)?$/i.test(sim.goal.grade))sim.goal.grade="";
     sim.shows=s.shows.map((c,i)=>{
       const item=pick(c,"title req fans pts common extra host");
       if(!custom&&!knownTitle.test(item.title))item.title="自选场次 "+(i+1);
       return item;
     });
     sim.last=[];
     result.sim=sim;
   }
   if(!E.valid(result))throw Error("Invalid transfer");
   return result;
 }
 function encode(o,E,custom=false){
   const bytes=new TextEncoder().encode(JSON.stringify(snapshot(o,E,custom)));
   const code=btoa(Array.from(bytes,x=>String.fromCharCode(x)).join("")).replaceAll("+","-").replaceAll("/","_").replaceAll("=","");
   if(code.length>limit)throw Error("Progress too long");
   return code;
 }
 function decode(raw,E,onRecovery){
   if(typeof raw!=="string"||raw.length>limit+4096)throw Error("Invalid transfer length");
   const code=raw.trim().split("#p=").at(-1);
   if(!/^[A-Za-z0-9_-]{1,48000}$/.test(code))throw Error("Invalid transfer format");
   const src=new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob(code.replaceAll("-","+").replaceAll("_","/")),c=>c.charCodeAt(0)));
   const value=JSON.parse(src);
   const fixed=E.recoverActions(value),result=snapshot(fixed,E,true);
   if(fixed!==value)onRecovery?.();
   return result;
 }
 return {snapshot,encode,decode};
})();
if(typeof module!=="undefined")module.exports=Transfer;
