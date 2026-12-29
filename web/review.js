"use strict";
function screenshotInput({E,$,readState,commit,open,note,trainingTarget,fromEditor}){
  const modal=$("scanReview"),list=$("scanItems"),button=$("scanApply");
  const originalHint=$("scanHint").textContent;
  const member=$("trainingMember");
  let playerRefs=null,mode="auto",training=null;
  function switchMode(next){
    mode=next;
    const isPlayer=mode==="player",isTraining=mode==="training";
    $("scanConfig").hidden=isPlayer||isTraining;$("playerNote").hidden=!isPlayer;
    $("trainingMemberField").hidden=!isTraining||editing;
    if(isTraining){
      $("scanTitle").textContent="识别训练增量";
      $("scanHint").textContent=(editing?"":"请先选择截图对应的队员。")+"请保留训练标题和三格属性。可在每行下拉框中核对训练类型，只填入勾选的行。";
      $("scanManual").textContent=editing?"返回编辑":"取消";
      if(!editing){
        member.replaceChildren(new Option("请选择队员","-1"),...E.team(source).map((name,i)=>new Option(name,i)));
        member.onchange=()=>{items.forEach(row=>row.updatePreview());status()};
      }
      return;
    }
    $("scanTitle").textContent=isPlayer?"导入队员总览":mode==="auto"?"识别截图":"识别直播截图";
    $("scanHint").textContent=isPlayer?"可直接粘贴一张四人总览，或逐人导入详情图。整队图请保留姓名、直播专长图标和三行属性。确认前都可以修改。":originalHint;
    $("scanManual").textContent=editing?"返回编辑":isPlayer?"手动录入属性":"手动填写";
    if(!isPlayer)$("broadcastNames").replaceChildren(...Programs.titles().map(t=>new Option(t,t)));
    if(source?.forming&&isPlayer){
      $("scanHint").textContent="可用一张四人总览填入空位，也支持分次导入个人详情。确认前可调整位置、属性、晨压和直播专长。";
      $("scanManual").textContent="手动选择队员";
    }
  }
  let refs=null,items=[],active=0,epoch=0,source,editing=false,messages=[];
  const num=(name,n,max=999999999)=>`<label>${name}<input type="number" inputmode="numeric" min="0" max="${max}" step="1" placeholder="未知" value="${n??""}"></label>`;
  const count=()=>items.filter(x=>x.keep.checked).length;
  function status(){
    const n=count();
    if(mode==="training"){
      const incomplete=items.some(row=>row.keep.checked&&row.inputs.some(q=>!q.validity.valid));
      const missing=items.some(row=>row.keep.checked&&row.kind<0);
      const name=editing?training.name:E.team(source)[+member.value];
      button.disabled=!!active||!n||incomplete||missing||!name;
      button.textContent=n?`填入 ${n} 项训练`:"填入训练增量";
      const line=items.length?`已选 ${n} 行`:"请选择或粘贴训练截图";
      $("scanStatus").textContent=active?"正在识别训练增量…":[name||"待选队员",line,missing?"请选择训练类型":incomplete?"请补全选中的增量":null,...messages.slice(-1)].filter(Boolean).join(" · ");
      return;
    }
    if(mode==="player"){
      const chosen=items.filter(x=>x.keep.checked).map(x=>x.parse());
      const slots=new Set(chosen.map(x=>x.slot)),names=new Set(chosen.map(x=>x.name));
      let warning="";
      if(chosen.some(x=>x.slot<0))warning="请选择每张截图对应的位置。";
      else if(slots.size<n)warning="有多张截图指向同一个位置，请调整或取消勾选。";
      else if(chosen.some(x=>!x.name)||names.size<n)warning="请核对姓名，避免重名或空白。";
      else if(chosen.some(x=>[x.p,...x.v].some(q=>!Number.isInteger(q)||q<0||q>999999)||x.p>100))warning="请补全属性与压力，压力范围 0～100。";
      else if(chosen.some(x=>x.skill.some(v=>v!==null&&(!Number.isInteger(v)||v<0||v>9999))))warning="直播专长请填 0～9999 的整数，未知项可以留空。";
      button.disabled=!!active||!n||!!warning;
      button.textContent=n?`导入 ${n} 人`+(source.forming&&E.team(source).some((v,i)=>!v&&!slots.has(i))?"":+$("scanDay").value%(E.span(source)+1)?"并重排":"并进入比赛日"):"确认导入";
      if(items.some(row=>row.board)){
        $("scanHint").textContent=source.sim.boardSeen?"整队图不含压力，已按姓名保留原晨压，新队员默认 0。属性和直播专长取自本次截图，请核对后导入。":"首次导入整队图，晨压默认 0，可手动填写。后续导入按姓名保留晨压。请核对三项属性和四项直播专长。";
      }
      $("scanStatus").textContent=active?"正在识别队员…":[n?`已选 ${n} / 4 人`:"",warning,...messages.slice(-2)].filter(Boolean).join("　");
      $("overviewTotal").textContent=n&&!warning?`所选队员感知合计 ${chosen.reduce((s,a)=>s+a.v[2],0)}　·　最高晨压 ${Math.max(...chosen.map(a=>a.p))}`:"可只导入一名队员，其余位置不变。";
      return;
    }
    button.disabled=!!active||!n;
    button.textContent=editing?`导入草稿（${n}）`:n?`确认 ${n} 场并排班`:"确认并排班";
    $("scanStatus").textContent=active?"正在识别，请稍候…":[n?`已选 ${n} / ${items.length} 场，所有数值均可修改。`:"",...messages.slice(-3)].join(" ");
  }
  function start(requested="stream"){
    if(modal.open)return true;
    const o=readState();
    if(o.phase||o.match||o.complete){note("请在白天行动前导入截图");return false}
    editing=$("editor").open;
    if([...document.querySelectorAll("dialog[open]")].some(d=>d.id!=="editor"))return false;
    training=editing?trainingTarget():null;
    if(requested==="training"&&!training)return false;
    source=editing&&!training?fromEditor():o;
    if(!source)return false;
    const n=source.sim.shows.length;
    ++epoch;active=0;items=[];messages=[];list.replaceChildren();
    $("scanDay").replaceChildren(...E.dates(source.sim.rounds,E.span(source)).map(d=>new Option(d.label,d.calendar)));
    $("scanDay").value=E.currentDate(source);
    $("scanDay").onchange=status;
    $("keepText").textContent="保留原有 "+n+" 场候选";$("keepRow").hidden=!n;$("keepCards").checked=!!n;
    $("scanLimit").value=source.sim.limit;
    $("preservePins").checked=false;
    $("keepPinLabel").hidden=!(source.pins||[]).some(i=>i>=0);
    switchMode(training?"training":source.forming||source.directMatch?"player":editing?"stream":requested);
    status();modal.showModal();modal.scrollTop=0;return true;
  }
  function draw(sourceCanvas,r){
    const {card:q,box,flags}=r,wrap=document.createElement("article"),index=items.length;
    const original=q.title;
    wrap.className="scanItem";
    const fields=(title,keys,values,limit)=>`<div class="scanLabel">${title}</div><div class="numGrid cols${keys.length}">${keys.map((v,j)=>num(v,values[j],limit)).join("")}</div>`;
    wrap.innerHTML=`<div class="row scanHead"><label><input type="checkbox" checked>纳入候选</label><span class="${flags.length?"yellow":"green"}">${flags.length?"请核对"+flags.join("、"):"已识别，请核对"}</span></div>
      <div class="scanCard"><div class="scanImage"><canvas aria-label="原图对应直播区域"></canvas></div>
      <div class="scanData">
        <div class="numGrid cols2"><label>直播名<input type="text" maxlength="40" list="broadcastNames" placeholder="未认清，请填直播名"></label><label>主持人<select></select></label></div>
        ${fields("最低点数",E.skills,q.req,9999)}
        ${fields("团队新增",["粉丝","积分"],[q.fans,q.pts])}
        ${fields("参与者每人（含主持人）",E.dims,q.common,999999)}
        ${fields("主持人额外",E.dims,q.extra,999999)}
        <div class="helper scanCombined"></div>
        <label class="saveFromScan"><input type="checkbox" class="rememberCard"> 另存为我的模板</label>
      </div></div>`;
    const canvas=wrap.querySelector("canvas"),ctx=canvas.getContext("2d");
    canvas.width=590;canvas.height=Math.ceil(canvas.width*box.h/box.w);
    ctx.drawImage(sourceCanvas,box.x,box.y,box.w,box.h,0,0,canvas.width,canvas.height);
    const keep=wrap.querySelector('input[type="checkbox"]'),text=wrap.querySelector('input[type="text"]'),sel=wrap.querySelector('select');
    const inputs=Array.from(wrap.querySelectorAll('input[type="number"]'));
    text.value=q.title;sel.add(new Option("自动选择","-1"));E.team(source).forEach((v,i)=>sel.add(new Option(v,String(i))));
    const parse=()=>{
      const v=inputs.map(x=>x.value===""?null:x.valueAsNumber);
      return {title:Programs.fallback(text.value),req:v.slice(0,4).map(x=>x||0),fans:v[4],pts:v[5],
        common:v.slice(6,9).map(x=>x||0),extra:v.slice(9,12).map(x=>x||0),host:+sel.value};
    };
    const update=()=>{
      const c=parse();
      wrap.querySelector('.scanCombined').textContent="主持人共计　"+E.dims.map((x,i)=>x+" +"+(c.common[i]+c.extra[i])).join("　");
      wrap.classList.toggle("omit",!keep.checked);
      status();
    };
    wrap.oninput=update;items.push({keep,parse,inputs,remember:wrap.querySelector(".rememberCard"),original,signature:r.signature});list.append(wrap);update();
  }
  const aliases=new Map([["东爱璃Lovely","东爱璃"],["雪糕cheese","雪糕"],["塔菲","永雏塔菲"],["七海Nana7mi","七海"]]);
  const canon=n=>aliases.get(n)||E.playerName(n);
  function drawPlayer(sourceCanvas,r,suggested=-1){
    const {box,pressure,attrs,warnings,preview}=r,names=E.team(source),actor=E.playerName(r.actor);
    const prior=names.findIndex(n=>n&&canon(n)===actor);
    const used=items.filter(row=>row.keep.checked).map(row=>row.parse().slot);
    const target=prior>=0?prior:suggested>=0?suggested:names.findIndex((n,i)=>!n&&!used.includes(i));
    const wrap=document.createElement("article");
    wrap.className="scanItem playerImport"+(r.board?" squadCard":"");
    wrap.innerHTML=`<div class="row scanHead"><label><input type="checkbox">导入此人</label><span class="${warnings.length||prior<0?"yellow":"green"}"></span></div>
      <div class="playerCard"><canvas aria-label="队员原图"></canvas>
      <div class="scanData"><div class="numGrid cols2"><label>队伍位置<select></select></label><label>姓名<input type="text" maxlength="20" placeholder="填写姓名"></label></div>
      <div class="numGrid cols4 statInputs">${["意志","逻辑","感知","晨压"].map((dim,i)=>num(dim,i===3?pressure:attrs[i],i===3?100:999999)).join("")}</div>
      <div class="helper comparison"></div>
      <div class="reviewSkills">
        <div class="skillHeading"><b>直播专长</b><span class="skillSource"></span><button type="button" class="skillRevert" hidden>恢复带入值</button></div>
        <div class="numGrid cols4 skillInputs">${E.skills.map(dim=>num(dim,null,9999)).join("")}</div>
        <div class="helper">按当前星级填写，留空表示未知，不计入直播点数。</div>
      </div></div></div>`;
    const ca=wrap.querySelector("canvas");ca.width=450;ca.height=Math.min(450,Math.round(ca.width*box.h/box.w));
    ca.getContext("2d").drawImage(sourceCanvas,box.x,box.y,box.w,box.h,0,0,ca.width,ca.height);
    const keep=wrap.querySelector('input[type="checkbox"]'),sel=wrap.querySelector("select"),name=wrap.querySelector('input[type="text"]'),inputs=Array.from(wrap.querySelectorAll('.statInputs input'));
    const skillInputs=Array.from(wrap.querySelectorAll(".skillInputs input")),revert=wrap.querySelector(".skillRevert"),skillSource=wrap.querySelector(".skillSource");
    const msg=wrap.querySelector(".scanHead>span");
    msg.textContent=warnings.length?"请核对 · "+warnings.join(" · "):prior>=0?"已按姓名匹配":target>=0?(names[target]?"将更换该位置的队员":"已分配空位，位置可改"):"请选择队伍位置";
    keep.checked=!preview;
    sel.add(new Option("选择位置","-1"));names.forEach((v,i)=>sel.add(new Option((i+1)+" · "+(v||"空位")+(v&&E.isCore(source,i)?"（核心）":""),String(i))));
    sel.value=String(target);name.value=prior<0?actor:names[prior];
    for(const q of inputs)q.required=true;
    // Match by name, never by destination slot. Manual edits belong to the
    // imported card and survive corrections to its name and position.
    const touched=new Set();
    let matched=null,initialSkill=[],origin="",pressureChanged=false,pressureText="";
    inputs[3].oninput=()=>{pressureChanged=true};
    const syncSkills=()=>{
      const person=canon(name.value.trim());
      if(matched!==person){
        matched=person;
        const idx=names.findIndex(v=>v&&canon(v)===person);
        const previous=idx>=0?source.sim.people[idx].skill:E.person(person).skill;
        initialSkill=previous;
        origin=initialSkill.every(v=>v===null)?"可手动填写":idx>=0?"沿用队员设置":"已填参考值";
        if(r.board){
          initialSkill=r.skill.map((v,j)=>v??(idx>=0?previous[j]:null));
          origin=r.skill.includes(null)?"请核对未读项":"来自整队截图";
          const keepPressure=source.sim.boardSeen&&idx>=0;
          if(!pressureChanged)inputs[3].value=keepPressure?source.p[idx]:0;
          pressureText=keepPressure?"沿用原晨压 "+source.p[idx]:source.sim.boardSeen?"新队员晨压默认 0":"首次导入晨压默认 0";
        }
        skillInputs.forEach((q,i)=>{if(!touched.has(i))q.value=initialSkill[i]??""});
      }
      skillSource.textContent=touched.size?"已手填 "+touched.size+" 项":origin;
      revert.hidden=!touched.size;
      skillInputs.forEach((q,i)=>q.classList.toggle("changedSkill",touched.has(i)));
    };
    const parse=()=>({slot:+sel.value,name:E.playerName(name.value.trim()),v:inputs.slice(0,3).map(n=>n.valueAsNumber),p:inputs[3].valueAsNumber,
      skill:skillInputs.map(q=>q.validity.badInput?NaN:q.value===""?null:q.valueAsNumber)});
    const update=()=>{
      syncSkills();
      const a=parse(),i=a.slot;
      wrap.classList.toggle("omit",!keep.checked);
      wrap.querySelector(".comparison").textContent=i<0?"指定导入位置后再确认。":!names[i]?"将填入第 "+(i+1)+" 个位置。":(canon(names[i])===canon(a.name)?"将替换":"将改名并替换")+"第 "+(i+1)+" 位 · 原有数值 "+[...source.sim.people[i].v,source.p[i]].map(v=>v===null?"—":v).join(" / ");
      if(r.board)wrap.querySelector(".comparison").textContent+="　·　"+(pressureChanged?"晨压已手改":pressureText);
      status();
    };
    sel.onchange=()=>{if(+sel.value>=0&&!name.value.trim())name.value=names[+sel.value];update()};
    name.onchange=()=>{const m=names.findIndex(n=>n&&canon(n)===canon(name.value.trim()));if(m>=0)sel.value=m;update()};
    skillInputs.forEach((q,i)=>{
      q.onfocus=()=>q.select();
      q.oninput=()=>touched.add(i);
    });
    revert.onclick=()=>{touched.clear();matched=null;update()};
    wrap.oninput=update;items.push({keep,parse,inputs:[...inputs,...skillInputs],board:!!r.board});list.append(wrap);update();
  }
  function savePlayers(selected){
    const fresh=E.copy(source),s=fresh.sim,old=E.team(source),newNames=old.slice(),rows=selected.map(x=>x.parse());
    for(const a of rows)newNames[a.slot]=a.name;
    if(!E.validTeam(newNames,!!source.forming)){messages.push("与未导入队员重名，请核对队伍位置。");status();return}
    const order=newNames.map((a,i)=>a?old.findIndex(b=>canon(a)===canon(b)):i);
    const available=E.I.filter(i=>!order.includes(i));
    if(new Set(order.filter(j=>j>=0)).size===order.filter(j=>j>=0).length)
      E.remap(fresh,order.map(i=>i<0?available.shift():i));
    fresh.team=newNames;fresh.lock=null;
    fresh.notes=fresh.notes||["","","",""];fresh.ban=fresh.ban||[0,0,0,0];
    if(!$("preservePins").checked)fresh.pins=E.automatic();
    for(const a of rows){
      const i=a.slot,j=old.findIndex(n=>canon(n)===canon(a.name));
      const person=j<0?E.person(canon(a.name),source.sim):E.copy(source.sim.people[j]);
      person.v=a.v;person.skill=a.skill.slice();person.earned=[0,0,0];s.people[i]=person;fresh.p[i]=a.p;
      if(j<0&&fresh.daily)fresh.daily[i]=[0,0,0];
      fresh.notes[i]=j<0?"":source.notes?.[j]||"";
      fresh.ban[i]=a.p>=100?2:j<0?0:source.ban?.[j]||0;
    }
    if(s.people.every(p=>p.v[2]!==null))s.sense=null;
    else if(s.sense!==null){
      if(rows.every(a=>source.sim.people[a.slot].v[2]!==null))s.sense=Math.max(0,s.sense+rows.reduce((q,a)=>q+a.v[2]-source.sim.people[a.slot].v[2],0));
      else s.sense=null;
    }
    if(selected.some(row=>row.board))s.boardSeen=true;
    E.finishRoster(fresh);
    const dated=E.setDate(fresh,+$("scanDay").value);
    if(!E.valid(dated)){messages.push("姓名或数值不正确，请核对。");status();return}
    modal.close();commit(dated);note("已导入 "+rows.length+" 人 · 关卡第 "+E.currentDate(dated)+" 天");
  }
  function drawTraining(sourceCanvas,{kind,values,check,box}){
    const wrap=document.createElement("article");
    wrap.className="scanItem trainingRow";
    const uncertain=E.dims.filter((_,j)=>check[j]);
    wrap.innerHTML=`<div class="row scanHead"><div class="trainingPick"><input type="checkbox" checked>
      <select aria-label="训练类型"><option value="-1" disabled>选择训练类型</option>${E.kinds.map((name,i)=>`<option value="${i}">${name}</option>`).join("")}</select></div>
      <span></span></div>
      <div class="scanCard"><div class="scanImage"><canvas></canvas></div>
      <div class="scanData"><div class="numGrid cols3">${E.dims.map((v,j)=>num(v,values[j],999999)).join("")}</div>
      <div class="helper"></div></div></div>`;
    const canvas=wrap.querySelector("canvas");
    canvas.width=600;canvas.height=Math.round(canvas.width*box.h/box.w);
    canvas.getContext("2d").drawImage(sourceCanvas,box.x,box.y,box.w,box.h,0,0,canvas.width,canvas.height);
    const keep=wrap.querySelector('input[type="checkbox"]'),inputs=[...wrap.querySelectorAll('input[type="number"]')];
    const select=wrap.querySelector("select"),hint=wrap.querySelector(".scanHead>span");
    select.value=kind;
    inputs.forEach((q,j)=>{
      q.required=true;
      q.classList.toggle("uncertain",check[j]);q.oninput=()=>q.classList.remove("uncertain");
    });
    const item={kind,keep,inputs,wrap,parse:()=>({kind:item.kind,values:inputs.map(q=>q.valueAsNumber)})};
    item.updatePreview=()=>{
      const previous=editing?training.previous:source.sim.people[+member.value]?.t;
      wrap.querySelector(".helper").textContent=item.kind<0?"已保留数字，请根据游戏画面选择训练类型。":
        previous?"原增量　"+previous[item.kind].join(" / "):"选择队员后可对照原增量。";
    };
    items.push(item);
    const choose=()=>{
      const k=item.kind=Number(select.value),name=E.kinds[k]||"未分类训练";
      keep.setAttribute("aria-label","导入"+name);canvas.setAttribute("aria-label",name+"原图");
      inputs.forEach((q,j)=>q.setAttribute("aria-label",name+E.dims[j]+"增量"));
      hint.textContent=k<0?"类型待确认":uncertain.length?"请核对"+uncertain.join("、"):k===kind?"已识别":"已手动选择";
      hint.className=k<0||uncertain.length?"yellow":"green";
      item.updatePreview();
      // Unknown rows stay independent until the player chooses their types.
      if(k>=0&&keep.checked)for(const row of items){
        if(row!==item&&row.kind===k&&row.keep.checked){
          row.keep.checked=false;row.wrap.classList.add("omit");
          messages.push("同类训练只能勾选一行");
        }
      }
      wrap.classList.toggle("omit",!keep.checked);
      status();
    };
    select.onchange=()=>{keep.checked=true;choose()};
    keep.onchange=choose;wrap.oninput=status;list.append(wrap);choose();
  }
  async function add(fileList){
    const files=[...fileList].filter(v=>v&&v.type.startsWith("image/"));
    if(!files.length||!start("auto"))return;
    const id=epoch;
    active++;status();
    try{
      for(const file of files){
        let bitmap;
        try{
          bitmap=await createImageBitmap(file);
          if(epoch!==id||!modal.open)return;
          const canvas=document.createElement("canvas");
          const scale=Math.min(1,4700/Math.max(bitmap.width,bitmap.height),Math.sqrt(12000000/(bitmap.width*bitmap.height)));
          canvas.width=Math.round(scale*bitmap.width);canvas.height=Math.round(scale*bitmap.height);
          const ctx=canvas.getContext("2d",{willReadFrequently:true});
          ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
          const data=ctx.getImageData(0,0,canvas.width,canvas.height);
          if(mode==="training"||mode==="auto"){
            playerRefs=playerRefs||StreamScan.unpack(PlayerFeatures);
            const rows=TrainingScan.recognize(data,playerRefs);
            if(mode==="training"||rows.length){
              if(mode==="auto")switchMode("training");
              messages=rows.length?[]:["未读到完整训练行，请保留训练标题、三格数字和属性名"];
              rows.forEach(row=>drawTraining(canvas,row));
              canvas.width=canvas.height=1;
              continue;
            }
          }
          refs=refs||StreamScan.unpack(StreamStrokes);
          let lineup=[];
          if(mode!=="stream"){
            playerRefs=playerRefs||StreamScan.unpack(PlayerFeatures);
            lineup=OverviewScan.recognize(data,playerRefs,refs);
          }
          if(lineup.length){
            switchMode("player");
            const names=E.team(source),reserved=new Set(items.filter(a=>a.keep.checked).map(a=>a.parse().slot));
            for(const row of lineup)if(row.actor)reserved.add(names.findIndex(n=>n&&canon(n)===canon(row.actor)));
            for(const row of lineup){
              let slot=-1;
              if(row.board&&!names.some(n=>n&&canon(n)===canon(row.actor))){
                slot=E.I.find(i=>!reserved.has(i)&&!names[i])??E.I.find(i=>!reserved.has(i))??-1;
                if(slot>=0)reserved.add(slot);
              }
              drawPlayer(canvas,row,slot);
            }
            if(lineup[0].board&&lineup.length<4)messages.push("整队图只读到 "+lineup.length+" 人，请核对是否截全。");
          }else if(mode==="player")messages.push("未找到队员。整队图请保留专长和完整属性栏，个人图请保留姓名、压力和白底属性区。");
          else {
            const results=StreamScan.recognize(data,refs);
            if(!results.length)messages.push("未找到完整直播卡或总览，请保留完整信息再试。");
            else switchMode("stream");
            for(const r of results){
              let title;
              if(!r.card.title)$("scanStatus").textContent="正在逐字识别新标题，首次加载本机字形需要几秒…";
              try{title=await CardTitle.read(data,r)}catch{title={text:r.card.title,review:true}}
              if(id!==epoch||!modal.open)return;
              r.card.title=title.text;
              r.flags=r.flags.filter(x=>x!=="名称");
              if(title.review)r.flags.unshift(title.text?"识别出的直播名":"未识别的名称");
              draw(canvas,r);
            }
          }
          canvas.width=canvas.height=1;
        }catch(e){messages.push("图片读取失败，请尝试 PNG 或直接手填。")}
        finally{bitmap?.close()}
      }
    }finally{if(epoch===id){active--;status()}}
  }
  modal.addEventListener("close",()=>{if(modal.open)return;epoch++;items=[];list.replaceChildren();source=null;training=null;active=0});
  $("playersOpen").onclick=()=>start("player");
  $("scanOpen").onclick=()=>start("stream");$("scanClose").onclick=()=>modal.close();
  $("scanFile").onchange=e=>{const all=[...e.target.files];e.target.value="";add(all)};
  $("uploadChoose").onclick=()=>$("scanFile").click();
  $("scanManual").onclick=()=>{const blank=source?.forming;modal.close();if(blank)$("teamEdit").click();else if(!editing&&mode!=="training")open(mode==="player"?"profile":"stream")};
  window.addEventListener("paste",e=>{
    const files=[...(e.clipboardData?.files||[])].filter(v=>v.type.startsWith("image/"));
    if(files.length){e.preventDefault();add(files)}
  });
  window.addEventListener("dragover",e=>{if(e.dataTransfer?.types.includes("Files"))e.preventDefault()});
  window.addEventListener("drop",e=>{if(e.dataTransfer?.files.length){e.preventDefault();add(e.dataTransfer.files)}});
  button.onclick=()=>{
    if(active)return;
    const selected=items.filter(row=>row.keep.checked);
    if(!selected.length)return;
    for(const row of selected)for(const q of row.inputs)if(!q.reportValidity())return;
    if(mode==="training"){
      const rows=selected.map(row=>row.parse()),slot=+member.value;
      if(rows.some(r=>r.kind<0)||!editing&&!E.I.includes(slot))return;
      modal.close();
      if(!editing)open("profile",slot);
      trainingTarget().fill(rows);return;
    }
    if(mode==="player"){savePlayers(selected);return}
    const fresh=E.copy(source),s=fresh.sim;
    const incoming=selected.map(row=>row.parse()),kept=$("keepCards").checked?s.shows:[];
    if(incoming.length+kept.length>20){messages.push("一次最多比较 20 场，请减少勾选。");status();return}
    s.shows=[...kept,...incoming];s.selected=-1;s.limit=+$("scanLimit").value;
    fresh.k=Math.min(fresh.k,s.limit);fresh.nextK=Math.min(fresh.nextK,s.limit);fresh.lock=null;
    if(!E.valid(fresh)){messages.push("请核对填写的数值。");status();return}
    const saved=[];
    selected.forEach((row,i)=>{
      const actual=incoming[i];
      if(actual.title!==row.original||!row.original||!Programs.titles().includes(row.original))CardTitle.remember(row.signature,actual.title);
      if(row.remember?.checked)saved.push(Programs.add(actual));
    });
    modal.close();if(editing)fromEditor(fresh,kept.length);else commit(fresh);
    note("已导入 "+incoming.length+" 场直播"+(saved.length?" · "+[...new Set(saved)].join("、"):""));
  };
  return {start};
}
