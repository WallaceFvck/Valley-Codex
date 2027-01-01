(()=>{
 const {t,norm,fishInfo}=window.planner;
 const labels={
  ship:t('Remessas','Shipping'),today:t('Hoje','Today'),week:t('Semana','Week'),move:t('Adiar para amanhã','Move to tomorrow'),
  all:t('Perfeição','Perfection'),fish:t('Pesca','Fishing'),friends:t('Amizades','Friendships'),
  cook:t('Culinária','Cooking'),craft:t('Artesanato','Crafting'),guild:t('Guilda','Guild')
 };
 function identify(input){
  const s=norm(input);
  if(/^(planejar o dia|plan today|hoje|today)$/.test(s))return 'today';
  if(/^(organizar a semana|plan my week|semana|week)$/.test(s))return 'week';
  if(/^(reorganizar para amanha|reschedule for tomorrow|adiar para amanha|move to tomorrow)$/.test(s))return 'move';
  if(/perfeic|perfection/.test(s))return 'all';
  if(/^(pesca|fish|fishing)$/.test(s))return 'fish';
  if(/amizade|friendship/.test(s))return 'friends';
  if(/culinaria|cooking/.test(s))return 'cook';
  if(/artesanato|crafting/.test(s))return 'craft';
  if(/guilda|guild/.test(s))return 'guild';
 }
 function build(c,id,data=window.perfection?.data){
  c=window.stockroom?.available(c)||c;
  const f=c.goals,ctx=f?.planning;
  if(!ctx||!labels[id]||!data)return null;
  const cap=[3,5,8][c.state.mode],day=c.today;
  const project=labels[id],groups=new Map(data.goals.map(g=>[g.id,g])),pending=c.state.tasks.filter(x=>!x.done);
  const left=k=>(groups.get(k)?.entries||[]).filter(r=>r.current<r.total);
  const qty=key=>(f.stock[key]||[]).reduce((n,s)=>n+s[0],0);
  const hintFor=key=>{
   const place=f.stock[key]?.[0]?.[2];
   return place===0?t('Mochila','Backpack'):place===1?t('Baús da fazenda','Farm chests'):f.sources?.[place]||'';
  };
  const manual=(title,hint='')=>({title,hint,kind:'',key:'',goal:1,day,project});
  const tracked=(k,r,title,hint,goal=r.total)=>({...manual(title,hint),kind:'perfect',key:k+'|'+(r.key||r.name),goal,value:r.current});
  const existing=x=>pending.some(y=>(x.kind&&y.kind===x.kind&&x.key===y.key)||norm(y.title)===norm(x.title));
  const rows=[];
  const add=x=>{if(x&&!existing(x)&&!rows.some(y=>x.title===y.title))rows.push(x)};
  const contacts=ctx.contacts;
  const birthday=c.people.find(x=>x.id===c.birthday);
  const present=birthday&&!birthday.gift&&contacts[birthday.id]&&c.time<2200?
   {...manual(t('Presentear ','Give a gift to ')+birthday.name,t('Aniversário hoje','Birthday today')),kind:'gift',key:birthday.id}:null;
  const fish=()=>left('fish').map(r=>({r,w:fishInfo(c,r.name)}))
   .filter(({w})=>c.hasRod&&(w.now||w.later))
   .sort((a,b)=>a.w.rank-b.w.rank||a.w.end-b.w.end)
   .map(({r,w})=>{
    const minutes=n=>Math.floor(n/100)*60+n%100;
    const closing=w.now&&minutes(w.end)-minutes(c.time)<=90;
    return {...tracked('fish',r,t('Pescar ','Catch ')+r.name,w.hint),priority:closing?2:w.now&&c.rain?4:w.now?8:10};
   });
  const friends=()=>left('friends').filter(r=>contacts[r.key]&&r.key!==present?.key&&!contacts[r.key].talked)
   .sort((a,b)=>contacts[b.key].points-contacts[a.key].points)
   .map(r=>{
    const next=Math.min(r.current+1,r.total);
    const tip=contacts[r.key].gifts>=2?t('Já recebeu dois presentes nesta semana. Converse.','Two gifts this week. Talk instead.'):t('Converse e confira os gostos antes de presentear.','Talk and check preferences before gifting.');
    return tracked('friends',r,r.name+' • '+r.current+' → '+next+' ♥',tip,next);
   });
  const guild=()=>left('guild').filter(r=>{
   if(['Mummies','Dinos','Serpents'].includes(r.key))return f.desert&&ctx.cavern;
   if(r.key==='FlameSpirits')return ctx.island;
   return (c.mine>0||day>=4)&&(r.current>0||['Slimes','Crabs','Insects','Duggy'].includes(r.key));
  }).sort((a,b)=>a.total-a.current-(b.total-b.current)).map(r=>{
   const n=Math.min(10,r.total-r.current);
   return tracked('guild',r,t('Derrotar ','Defeat ')+n+' × '+r.name,
     t('Guilda','Guild')+' • '+r.current+'/'+r.total+t(' • faltam ',' • remaining ')+(r.total-r.current),r.current+n);
  });
  const recipes=k=>{
   if(k==='cook'&&!ctx.kitchen&&!qty('(O)926'))return [manual(t('Preparar um local para cozinhar','Prepare a cooking station'),t('Confira a melhoria da casa com Robin ou use um kit de cozinha.','Check the house upgrade with Robin or use a cookout kit.'))];
   const available=new Map(Object.keys(f.stock).map(key=>[key,qty(key)]));
   const ready=[],later=[];
   const known=left(k).filter(r=>ctx.recipes[k+'|'+r.key]?.length)
     .sort((a,b)=>ctx.recipes[k+'|'+a.key].length-ctx.recipes[k+'|'+b.key].length);
   for(const r of known){
    const items=ctx.recipes[k+'|'+r.key],used=new Map(),missing=[],where=new Set();
    const title=(k==='cook'?t('Cozinhar ','Cook '):t('Fabricar ','Craft '))+r.name;
    const task=tracked(k,r,title,'');
    if(existing(task))continue;
    for(const part of items){
     let n=part.count;
     for(const key of part.items){
      const take=Math.min(n,(available.get(key)||0)-(used.get(key)||0));
      if(take>0){used.set(key,(used.get(key)||0)+take);n-=take;where.add(hintFor(key))}
      if(!n)break;
     }
     if(n){
      const shortage=part.count-part.items.reduce((sum,key)=>sum+qty(key),0);
      missing.push(shortage>0?shortage+' × '+part.name:null);
     }
    }
    if(!missing.length){
     for(const [key,n] of used)available.set(key,available.get(key)-n);
     task.hint=items.map(x=>x.count+' × '+x.name).concat([...where].filter(Boolean)).join(' • ');
     ready.push(task);
    }else if(missing.length===1 && used.size && missing[0] && !missing[0].includes('???')){
     later.push(manual(t('Separar para ','Gather for ')+r.name,missing[0]));
    }
   }
   return k==='cook'?[...ready,...later.slice(0,3)]:ready.length?ready:later;
  };
  const ship=()=>left('ship').filter(r=>qty('(O)'+r.key)>1)
   .sort((a,b)=>qty('(O)'+b.key)-qty('(O)'+a.key))
   .map(r=>tracked('ship',r,t('Enviar 1 × ','Ship 1 × ')+r.name,hintFor('(O)'+r.key)+t(' • Use a caixa de remessas.',' • Use the shipping bin.')));
  const pools={fish,friends,guild,cook:()=>recipes('cook'),craft:()=>recipes('craft'),ship};
  const stats=k=>{const g=groups.get(k);return g?g.current+'/'+g.total:''};
  let progress=id==='all'?((data.score||0)*100).toFixed(1)+'%':stats(id);
  let message=t('Sugestões baseadas no progresso da fazenda.','Suggestions based on farm progress.');
  if(id==='move'){
   const due=pending.filter(x=>planner.canMove(c,x)).sort((a,b)=>Number(b.pin)-Number(a.pin)||a.day-b.day);
   for(const x of due)rows.push({...x,move:true,hint:x.hint||'',day:day+1+Math.floor(rows.length/cap)});
   message=t('Só pendências sem repetição. A data muda na mesma tarefa.','Only one-time pending tasks. Updates the existing task.');
  }else if(id==='today'||id==='week'){
   // Rank before applying the pace limit. Keep date-bound rows on their actual day.
   const offer=(x,priority)=>{if(x)add({...x,priority})};
   for(const q of c.quests){
    if(q.days===1)offer(manual(q.title,t('Último dia • ','Last day • ')+projects.calendar(day)),0);
    else if(id==='week'&&q.days>1&&q.days<=7){
     const due=day+q.days-1;
     offer({...manual(q.title,t('Prazo • ','Due • ')+projects.calendar(due)),day:due},1);
    }
   }
   const center=projects.build(c,'center').rows.filter(x=>!x.optional);
   for(const x of center.filter(x=>x.deadline===day))offer(x,1);
   offer(present,3);
   if(c.festival||c.passive)offer(manual(t('Conferir o festival no calendário','Check the festival calendar')),3);
   if(c.dry&&!c.rain)offer(manual(t('Regar cultivos secos','Water dry crops')+' ('+c.dry+')'),5);
   if(c.ripe)offer(manual(t('Colher cultivos maduros','Harvest ripe crops')+' ('+c.ripe+')'),5);
   const donation=projects.build(c,'museum').rows.find(x=>x.rank===0&&x.day===day);
   offer(donation,c.time>=1600?4:7);
   offer(center.find(x=>x.rank<=0.5&&x.rank>=0&&x.day===day),6);
   if(c.operations)for(const x of farmOps.actions(c))offer(manual(x.title,x.detail),x.priority);
   else if(c.machines)offer(manual(t('Recolher produtos das máquinas','Collect machine output')+' ('+c.machines+')'),9);
   if(id==='week'){
    for(const x of center.filter(x=>x.deadline>day&&x.deadline<=day+6))
     offer({...x,day:x.deadline},2);
   }
   for(const pool of [fish,()=>recipes('cook'),guild,ship,()=>recipes('craft'),friends]){
    for(const x of pool().filter(x=>!existing(x)).slice(0,id==='week'?2:1)){
     if(id==='week'&&pool!==fish)x.day=day+1+(rows.filter(y=>y.day>day).length%6);
     add(x);
    }
   }
   rows.sort((a,b)=>(a.priority??11)-(b.priority??11)||a.day-b.day);
   if(id==='week'){
    // Select by priority first, then display the chosen week chronologically.
    const selected=rows.splice(0,cap*3).sort((a,b)=>a.day-b.day);
    rows.unshift(...selected);
   }
   message=id==='today'?t('Priorize compromissos de hoje.','Prioritize today’s commitments.'):t('Sete dias a partir de hoje. Confira os prazos antes de salvar.','Seven days starting today. Review dates before saving.');
  }else if(id==='all'){
   const lists=Object.values(pools).map(fn=>fn().filter(x=>!existing(x)&&x.kind==='perfect'));
   for(let i=0;i<cap;i++)for(const list of lists)add(list[i]);
   message=t('Perfeição no jogo • uma etapa por vez.','In-game perfection • one step at a time.');
  }else if(pools[id]){
   if(id==='friends')add(present);
   for(const x of pools[id]())add(x);
  }
  if(!rows.length)message=t('Sem novas ações verificadas agora. Confira as pendências, os desbloqueios e a Agenda.','No new verified actions now. Check missing goals, unlocks and your schedule.');
  const limit=id==='week'?cap*3:id==='move'?rows.length:cap;
  return {rows,progress,message,project,limit,scope:id};
 }
 function brief(c,id,request){
  const plan=build(c,id);
  if(!plan)return null;
  const cards=new Map(),moving=id==='move';
  let lines='';
  for(const x of plan.rows){
   const code='T'+(cards.size+1);
   const info=moving?[x.kind||'manual',x.pin?'★':'',x.day-c.today]:[x.title,x.hint,projects.calendar(x.day)];
   const line=code+' | '+info.filter(Boolean).join(' | ')+'\n';
   if(lines.length+line.length>2350)break;
   cards.set(code,x);lines+=line;
  }
  const limit=Math.min(plan.limit,cards.size);
  const prompt=[request.slice(0,300)||plan.project,plan.progress,projects.calendar(c.today),c.time+' • '+c.money+'g',
   c.rain?t('Chuva','Rain'):t('Sem chuva','No rain'),plan.message,lines.trim(),
   t('Stardew Valley. Ordene até ','Stardew Valley. Rank up to ')+limit+
   t(' ações. Priorize prazos de hoje, aniversários e materiais disponíveis. Varie as metas em Perfeição. Na semana distribua as escolhas entre as datas. Ao adiar, priorize estrelas. Responda somente com códigos da lista, um por linha.',
   ' actions. Prioritize deadlines today, birthdays and available supplies. Vary perfection goals. Spread weekly choices across dates. When postponing prioritize stars. Reply only with list codes, one per line.')].filter(Boolean).join('\n');
  return {cards,plan,prompt,limit,cap:[3,5,8][c.state.mode]};
 }
 function resolve(selection,text,today){
  const {cards,plan,limit,cap}=selection;
  const codes=new Set(String(text).toUpperCase().match(/\bT\d{1,3}\b/g)||[]);
  let rows=[...codes].map(k=>cards.get(k)).filter(Boolean).slice(0,limit);
  if(rows.length&&['today','week'].includes(plan.scope)){
   const urgent=plan.rows.filter(x=>x.priority<=1);
   rows=[...new Set([...urgent,...rows])].slice(0,limit);
  }
  if(rows.length&&plan.scope==='move'){
   rows=rows.concat(plan.rows.filter(x=>!rows.includes(x))).map((x,i)=>({...x,day:today+1+Math.floor(i/cap)}));
  }
  if(plan.scope==='week')rows.sort((a,b)=>a.day-b.day);
  const tasks=rows.map(x=>({...x,hint:(x.hint||'').slice(0,300)}));
  return {tasks,text:tasks.map(x=>(x.day-today)+' | '+x.title+(x.hint?' - '+x.hint:'')).join('\n')};
 }
 window.farmPlans={identify,build,brief,resolve};
})();
