(() => {
 const pt=document.documentElement.lang.startsWith('pt');
 const t=(a,b)=>pt?a:b;
 const norm=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
 const group=id=>window.perfection.data?.goals.find(g=>g.id===id);
 const goalName=id=>window.perfection.names[id]||id;
 const names={
  construction:t('Obra concluída','Completed construction'),
  '':t('Manual','Manual'),species:t('Peixe específico','Specific fish'),fish:t('Peixes pescados','Fish caught'),kills:t('Monstros abatidos','Monsters defeated'),
  forage:t('Itens coletados na natureza','Items foraged'),plant:t('Sementes plantadas','Seeds sown'),
  money:t('Saldo em ouro','Gold balance'),mine:t('Andar das minas','Mine floor'),gift:t('Presente hoje','Gift today'),
  hearts:t('Corações','Hearts'),item:t('Itens na mochila','Items in backpack'),cook:t('Receitas preparadas','Dishes cooked'),craft:t('Unidades fabricadas','Items crafted'),
  museum:t('Doação ao museu','Museum donation'),slot:t('Entrega ao conjunto','Bundle delivery'),bundle:t('Doações ao conjunto','Bundle donations'),building:t('Construção pronta','Construction finished'),perfect:t('Perfeição','Perfection')
 };
 function options(c,kind){
  if(kind==='cook')return Object.entries(c.goals?.catalog||{}).filter(([k,x])=>k.startsWith('cook|')&&x.known).map(([k,x])=>[k.slice(5),x.name]);
  if(kind==='species')return Object.entries(c.windows||{}).filter(([,val])=>val.id).map(([name,val])=>[val.id,name]);
  if(kind==='gift'||kind==='hearts')return c.people.map(p=>[p.id,p.name]);
  return ({item:c.items,craft:c.recipes,building:c.buildings})[kind]||[];
 }
 function detect(c,title){
  const s=norm(title).replace(/(\d)[.,](?=\d{3})/g,'$1');
  const goal=Math.min(999999999,Math.max(1,Number(s.match(/\d+/)?.[0]||1)));
  function find(k){
   const clean=text=>' '+norm(text).replace(/[\s!?.]+/g,' ').replace(/res\b/g,'r').replace(/s\b/g,'')+' ';
   const phrase=clean(s);
   let best='',length=0;
   for(const [id,label] of options(c,k)){
    for(const name of [label,id]){
     if(!name || name.length<=2 || name.startsWith('('))continue;
     const key=clean(name);
     if(key.length>length && phrase.includes(key)){best=id;length=key.length}
    }
   }
   return best;
  }
  const spec=(kind,key='',n=kind?goal:1)=>({kind,key,goal:n});
  if(/presente|gift|corac|hearts/.test(s)){
   const key=find('gift');if(key)return /corac|hearts/.test(s)?spec('hearts',key):spec('gift',key,1);
  }
  // A date, a price or shop hours are not task quantities.
  const floor=s.match(/\b(?:andar|floor|nivel(?: das? minas?)?)\s*(?:n[º°.]?\s*)?(\d{1,3})\b/);
  if(floor&&+floor[1]>0)return spec('mine','',+floor[1]);
  if(/\b(cofre|vault)\b/.test(s)){
   const amounts=[...s.matchAll(/\b(\d+)\s*(?:g|ouro[s]?|gold)\b/g)].map(m=>Number(m[1]));
   const matches=(c.bundles||[]).filter(b=>b.area===4&&b.choices?.some(x=>x.id==='gold'&&amounts.includes(x.count)));
   if(matches.length===1){
    const b=matches[0],x=b.choices.find(x=>x.id==='gold'&&amounts.includes(x.count));
    return spec('slot',b.key+'/'+x.index+'/'+b.goal,1);
   }
   return spec('','',1);
  }
  if(/\b(doar|doe|donate|entregar|entregue|deliver)\b/.test(s)){
   if(c.goals?.museum && /museu|gunther/.test(s)){
    const phrase=' '+s.replace(/[^\p{L}\p{N}]+/gu,' ')+' ';
    const matches=c.goals.museum.missing.filter(x=>phrase.includes(' '+norm(x.name).replace(/[^\p{L}\p{N}]+/gu,' ')+' '));
    const action=s.replace(/\b\d{1,2}(?:h\d{0,2}|:\d{2})?\s+(?:e|and)\s+\d{1,2}(?:h\d{0,2}|:\d{2})?\b/g,'');
    if(matches.length===1 && !/\b(e|and)\b/.test(action))return spec('museum',matches[0].key,1);
   }
   return spec('');
  }
  if(/\b(?:e|and|depois|then)\s+(?:regar|plantar|coletar|comprar|visitar|ir|levar|pescar|colher|water|sow|collect|buy|visit|harvest)\b/.test(s))return spec('');
  const balance=s.match(/\b(\d+)\s*(?:g|ouros?|gold)\b/);
  if(balance&&/\b(ter|saldo|juntar|economizar|reservar|have|balance|save|earn)\b/.test(s)&&!/miner|barra|ore|bar /.test(s))return spec('money','',+balance[1]||1);
  if(/\b(pescar|pesque|capturar|capture|catch|fish)\b/.test(s)){
   const key=find('species');
   const count=Number(s.match(/\b(?:pescar|pesque|capturar|capture|catch|fish)\s+(\d+)\b/)?.[1]||1);
   if(key)return spec('species',key,count);
   if(/\bpeixes?\b|fish\b/.test(s))return spec('fish','',count);
  }
  if(/monstro|monster/.test(s))return spec('kills');
  if(/plantar.*semente|sow.*seed/.test(s))return spec('plant');
  if(/construi|build/.test(s)){const key=find('building');if(key)return spec('building',key,1)}
  if(/fabricar|craft|produzir/.test(s)){const key=find('craft');if(key)return spec('craft',key)}
  const collect=s.match(/\b(?:juntar|conseguir|reunir|coletar|gather|collect|obter|ter|get|have)\s+(\d+)?/);
  if(collect||/mochila|backpack/.test(s)){
   const key=find('item');if(key)return spec('item',key,+collect?.[1]||1);
  }
  return spec('');
 }
 function readTasks(text,structured=false){
  const out=[],seen=new Set();
  for(const raw of String(text||'').split(/\r?\n/)){
   const line=raw.replace(/[*\x60]/g,'').replace(/^[\s•|–-]+/,'').replace(/\s*\|\s*$/,'').trim();
   if(!line||/^VC-(?:BEGIN|END)|^[-: |]+$/i.test(line))continue;
   const match=line.match(/^(?:(?:dia|day)\s*)?\+?(\d{1,3})\s*[|｜]\s*(.*)$/i);
   if(!match&&structured)continue;
   const title=(match?match[2]:line).trim().slice(0,320);
   if(!title||seen.has(norm(title)))continue;
   seen.add(norm(title));
   out.push({title,offset:Number(match?.[1]||0)});
   if(out.length===20)break;
  }
  return out;
 }
 function fishInfo(c,name){
  const w=c.windows?.[name];if(!w)return {rank:1,hint:''};
  const inSeason=String(w.seasons||'').split(/\s+/).includes(c.season);
  const valid=n=>n>=600&&n<=2600&&n%100<60;
  const times=[...String(w.times||'').matchAll(/\b(\d{3,4})\s+(\d{3,4})\b/g)]
   .map(([,a,b])=>[+a,+b]).filter(([a,b])=>valid(a)&&valid(b)&&a<b).sort((a,b)=>a[0]-b[0]);
  const clock=n=>Math.floor(n/100)+'h'+String(n%100).padStart(2,'0');
  const hours=times.map(pair=>pair.map(clock).join('–')).join(' / ');
  const slot=times.find(([,end])=>end>c.time);
  const available=inSeason && (w.weather==='both'||w.weather===(c.rain?'rainy':'sunny')) && slot && w.places?.length;
  const now=!!available && slot[0]<=c.time;
  const later=!!available && !now;
  const status=now?t('Agora','Now'):later?t('Mais tarde','Later today'):'';
  const weather=w.weather==='rainy'?t('chuva','rain'):w.weather==='sunny'?t('sem chuva','dry'):'';
  const seasons=inSeason?'':String(w.seasons||'').split(' ').map(x=>pt?({spring:'primavera',summer:'verão',fall:'outono',winter:'inverno'})[x]||x:x).join(', ');
  const places=(w.places||[]).join(', ');
  return {rank:now?0:later?0.5:inSeason?1:2,now,later,start:slot?.[0],end:slot?.[1],
   hint:[t('Estimativa','Estimate'),status,places||t('Confira o local na wiki','Check the wiki for locations'),hours,weather,seasons].filter(Boolean).join(' • ')};
 }
 function perfect(c,g,r,label){
  const key=g.id+(r?'|'+(r.key||r.name):'');
  const detail=g.id==='fish' && r?fishInfo(c,r.name).hint:'';
  return {kind:'perfect',key,project:goalName(g.id),goal:(r||g).total,value:(r||g).current,
   title:((label||goalName(r?.name||g.id))+(detail?' • '+detail:'')).slice(0,140)};
 }
 function canMove(c,x){
  if(x.done||x.repeat||x.day>c.today||x.key?.startsWith('fish|')||x.kind==='species')return false;
  if(x.kind==='gift'&&x.key===c.birthday||/festival/i.test(x.title))return false;
  if(c.quests.some(q=>q.days>0&&norm(q.title)===norm(x.title)))return false;
  if(x.kind==='slot'){
   const [bundle,index]=String(x.key).split('/');
   const choice=c.bundles?.find(b=>String(b.key)===bundle)?.choices?.find(i=>String(i.index)===index);
   if(choice&&(c.windows?.[choice.name]||c.goals?.planting?.some(p=>p.key===choice.id)))return false;
  }
  return true;
 }
 function plan(c,input,force){
  const s=norm(input),state=c.state,limit=[3,5,8][state.mode],out=[];
  const weekly=/semana|week/.test(s);
  function add(title,kind='',goal=1,key='',extra={}){
   const row={title:title.slice(0,140),kind,goal,key,...extra};
   if([...state.tasks,...out].some(x=>!x.done && (norm(x.title)===norm(row.title) ||
    (row.kind && row.kind===x.kind && row.key===x.key && row.goal===x.goal))))return;
   out.push(row);
  }
  const goal=!force && window.projects?.identify(input);
  if(goal&&c.goals)return window.projects.build(c,goal).rows.filter(x=>x.selected);
  const tailored=window.farmPlans?.build(c,force||window.farmPlans?.identify(input||'today'));
  if(tailored)return tailored.rows.slice(0,tailored.limit);
  const replan=/reorgani|replanej|reschedule|replan/.test(s);
  if(replan){
   return state.tasks.filter(x=>canMove(c,x)).sort((a,b)=>Number(b.pin)-Number(a.pin)||a.day-b.day)
    .map((x,i)=>({...x,move:true,day:c.today+Math.floor(i/limit)+(s.includes('amanha')||s.includes('tomorrow')?1:0)}));
  }
  const focus=force||(/pesc|fish/.test(s)?'fish':/amizade|friend/.test(s)?'friends':/culinar|cozinh|cook/.test(s)?'cook':
   /artesanato|crafting/.test(s)?'craft':/guilda|guild/.test(s)?'guild':/perfeic|perfection/.test(s)?'all':null);
  const shops={pierre:['Pierre',900,1700],clint:['Clint',900,1600],robin:['Robin',900,1700],marnie:['Marnie',900,1600],willy:['Willy',900,1700]};
  const shop=Object.keys(shops).find(k=>s.includes(k));
  const direct=force?{kind:''}:detect(c,input);
  const firstDay=c.today===0 && !c.hasRod;
  const minesOpen=c.today>=4 || c.mine>0;
  const birthday=c.people.find(p=>p.id===c.birthday);
  const more=()=>{if(c.mine<120 && c.day>=1 && minesOpen){
   let target=Math.min(120,(Math.floor(c.mine/5)+1)*5);
   add(t('Chegar ao andar ','Reach floor ')+target+t(' das minas',' in the mines'),'mine',target);
  }};
  if(!force && direct.kind && !weekly){
   add(input,direct.kind,direct.goal,direct.key);
  }else if(shop && !force && !weekly){
   const [name,start,end]=shops[shop];
   const away=!c.stores?.includes(name);
   const time=start/100+'h–'+end/100+'h';
   const hint=away?t(' • fora da loja agora',' • away now'):'';
   add(input+' • '+time+hint,'',1,'',{day:c.today+Number(c.time>=end||c.festival)});
  }else if(focus){
   const early=c.today<28 && c.mine<40;
   const order=['ship','friends','craft','fish','level','cook','guild','stars','obelisk','clock','nuts'];
   let goals=focus==='all'?(window.perfection.data?.goals||[]).filter(g=>g.current<g.total).sort((a,b)=>b.current/b.total-a.current/a.total):[group(focus)].filter(Boolean);
   if(early&&focus==='all')goals.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
   for(const g of goals){
    if(focus==='all' && (firstDay&&g.id==='fish'||!minesOpen&&g.id==='guild'))continue;
    let rows=g.entries.filter(r=>r.current<r.total);
    if(g.id==='fish'){
     if(!c.hasRod)continue;
     rows=rows.filter(r=>fishInfo(c,r.name).rank<1).sort((a,b)=>fishInfo(c,a.name).rank-fishInfo(c,b.name).rank);
     if(!rows.length)continue;
    }
    if(g.id==='friends')rows.sort((a,b)=>b.current-a.current);
    if(!rows.length && g.current<g.total)rows=[null];
    for(const row of rows){
     add('',null,1,'',perfect(c,g,row));
     if(focus==='all'||out.length>=limit*2)break;
    }
   }
  }else if(/centro comunitario|community cent/.test(s)){
   const season=({spring:'primavera',summer:'verao',fall:'outono',winter:'inverno'})[c.season];
   const here=b=>Number(norm(b.name).includes(season)||norm(b.name).includes(c.season));
   const bundles=(c.bundles||[]).slice().sort((a,b)=>b.ready-a.ready||here(b)-here(a)||b.value/b.goal-a.value/a.goal);
   for(const b of bundles){
    add(b.name+' • '+b.missing.join(', '),'bundle',b.goal,b.key,{value:b.value,project:t('Centro Comunitário','Community Center')});
   }
  }else if(/caverna da caveira|skull cavern/.test(s)){
   for(const title of [t('Separar comida e bombas','Pack food and bombs'),t('Preparar escadas e transporte','Prepare staircases and transport'),t('Explorar a Caverna da Caveira em dia de sorte','Visit Skull Cavern on a lucky day')])add(title);
  }else if(/dinheiro|lucro|money|profit/.test(s)){
   if(c.ripe)add(t('Colher as plantações maduras','Harvest ripe crops'));
   if(c.machines)add(t('Recolher e vender produtos das máquinas','Collect and sell machine output'));
   if(c.hasRod)add(t('Pescar 5 peixes para vender','Catch 5 fish to sell'),'fish',5);
   add(t('Separar o excedente para venda','Ship surplus goods'));
  }else if(/mina|mines/.test(s)){
   if(!minesOpen)add(t('Conferir a entrada das minas após o deslizamento','Check the mine entrance after the landslide'),'',1,'',{day:4});
   else{more();add(t('Derrotar 10 monstros','Defeat 10 monsters'),'kills',10)}}
  else if(!input || weekly || /dia|rotina|today|day|plan/.test(s)){
   for(const q of c.quests.filter(q=>q.days===1))add(q.title,'',1,'',{day:c.today,hint:t('Último dia','Last day')});
   if(c.day>=26)add(t('Revisar cultivos antes da virada da estação','Check crops before the season changes'));
   if(c.festival||c.passive)add(t('Conferir o festival de hoje no calendário','Check today’s festival on the calendar'),'',1,'',{day:c.today});
   if(birthday && !birthday.gift)add(t('Presentear ','Give a gift to ')+birthday.name,'gift',1,birthday.id,{day:c.today});
   if(c.ripe)add(t('Colher plantações maduras','Harvest ripe crops')+' ('+c.ripe+')');
   if(c.dry && !c.rain)add(t('Regar cultivos secos','Water dry crops')+' ('+c.dry+')');
   if(c.machines)add(t('Recolher máquinas prontas','Collect machine output')+' ('+c.machines+')');
   if(c.luck>.025 && c.time<1800)more();
   const delivery=c.bundles?.find(b=>b.ready>0 && (!c.goals||c.goals.canRead && (c.goals.completed||0)>=([1,0,1,2,4,3][b.area]||0)));
   if(delivery && c.time<2000)add(delivery.name+' • '+(delivery.missing.filter(x=>x.startsWith('✓')).join(', ')||delivery.missing[0]||''),'bundle',delivery.goal,delivery.key,{value:delivery.value,project:t('Centro Comunitário','Community Center')});
   const g=group('fish');
   const fish=g?.entries.find(r=>!r.current && fishInfo(c,r.name).rank===0);
   if(c.hasRod && fish && (c.rain||c.day>=24))add('',null,1,'',perfect(c,g,fish));
   for(const q of c.quests)if(q.days<=0||q.days<=7&&weekly)add(q.title,'',1,'',q.days>0?{day:c.today+q.days-1}:{});
   if(c.hasRod && c.time<2200)add(t('Pescar 3 peixes','Catch 3 fish'),'fish',3);
   if(c.time<1900)add(t('Coletar 3 itens na natureza','Forage 3 items'),'forage',3);
   if(c.time>=2000)add(t('Guardar ferramentas e organizar a mochila','Store tools and sort your backpack'));
   if(weekly && firstDay)add(t('Conferir a carta de Willy e visitar a praia','Check Willy’s letter and visit the beach'),'',1,'',{day:1});
   if(weekly)for(const title of [t('Visitar os aldeões','Visit villagers'),t('Conferir conjuntos da estação','Review seasonal bundles'),t('Repor materiais de fabricação','Restock crafting materials'),t('Revisar o progresso da semana','Review weekly progress')])add(title);
  }else add(input);
  return out.slice(0,weekly?limit*3:force?limit*2:limit).map((x,i)=>({...x,day:x.day??c.today+(weekly?Math.floor(7*i/out.length):Math.floor(i/limit))}));
 }
 window.planner={canMove,t,norm,names,detect,readTasks,plan,options,perfect,fishInfo};
})();
