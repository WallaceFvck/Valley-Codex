(()=>{
 const {t,norm,fishInfo}=planner;
 const labels=t(['Resumo do dia','Buscar na fazenda','Amizades','Pesca','Minas','Receitas','Estações','Simular produção','Histórico','Mapa','Metas','Perfil e avisos'],
 ['Daily report','Search farm','Friends','Fishing','Mines','Recipes','Seasons','Simulate production','History','Map','Goals','Profile & alerts']);
 const cats=t(['Lavoura','Animais','Máquinas','Economia','Exploração','Social','Coleções','Agenda'],['Crops','Animals','Machines','Money','Exploration','Social','Collections','Schedule']);
 const places=t({ManorHouse:"Casa do prefeito",SeedShop:"Armazém do Pierre",Saloon:"Saloon",Blacksmith:"Ferraria",AnimalShop:"Rancho da Marnie",WizardHouse:"Torre do Mago",Mine:"Minas",FishShop:"Peixaria",ScienceHouse:"Carpintaria",Trailer:"Trailer",ArchaeologyHouse:"Museu",Hospital:"Clínica",Farm:'Fazenda',Town:'Vila Pelicanos',Forest:'Floresta Cinzaseiva',Mountain:'Montanha',Beach:'Praia',Greenhouse:'Estufa',FarmHouse:'Casa da fazenda',Desert:'Deserto',IslandWest:'Ilha Oeste',Backwoods:'Bosque',BusStop:'Ponto de ônibus'},{});
 const place=name=>Object.hasOwn(places,name)?places[name]:name;
 const storage=name=>name?.replace(/^([^•·]+?)(?=\s*[•·]|$)/,key=>place(key));
 const tags=t(['Confirmado','Calculado','Estimado','Desconhecido','Recomendação'],['Confirmed','Calculated','Estimated','Unknown','Suggestion']);
 const seasons=t(['Primavera','Verão','Outono','Inverno'],['Spring','Summer','Fall','Winter']);
 const season=s=>['spring','summer','fall','winter'].indexOf(s);
 const sum=(list,fn=x=>x)=>list.reduce((v,x)=>v+fn(x),0);
 const gold=n=>Math.round(n).toLocaleString(document.documentElement.lang)+'g';
 const date=projects.calendar;
 const products=t(['Leite de vaca','Leite de cabra','Ovos','Ovos de pato','Lã de ovelha','Lã de coelho','Trufas','Bebidas','Conservas','Queijos','Queijos de cabra'],
 ['Cow milk','Goat milk','Eggs','Duck eggs','Sheep wool','Rabbit wool','Truffles','Beverages','Preserves','Cheese','Goat cheese']);
 const produced=rows=>products.map((label,i)=>[label,sum(rows,x=>x.production?.[i]||0)]).filter(([,n])=>n).map(([s,n])=>s+' × '+n).join(' · ');
 const group=id=>window.perfection?.data?.goals?.find(g=>g.id===id)?.entries||[];
 function prioritize(c,groups){
  const pref=c.state.preferences||{},all=[];
  for(const [section,list] of Object.entries(groups))for(const row of list){
   const a=row.action,s=norm(row.title);
   const cat=/maquina|machine/.test(s)?2:a==='agriculture'||a?.calculator||/regar|colher|cultiv|water |harvest|plant/.test(s)?0:
    a==='animals'?1:a==='machines'?2:['economy','stock','build'].includes(a)?3:
    a?.kind==='species'||/pesc|fish|chuva|rain|minas|mines/.test(s)?4:a?.kind==='gift'?5:['museum','center'].includes(a)||a?.kind==='slot'?6:7;
   const rank=section==='alerts'?(cat===0&&row.rank<=2?0:row.rank<=2?1:2):section==='offers'?(row.rank>=7?4:3):5;
   const id='skip'+cat+s.replace(/\d+/g,'').slice(0,48);
   if(+pref[id]>c.today||pref['w'+cat]==='0'||all.some(x=>x.id===id))continue;
   all.push({...row,id,cat,rank,section,score:rank*4-(+pref['w'+cat]||1)});
  }
  return all.sort((a,b)=>a.score-b.score).slice(0,+pref.limit||8);
 }
 function batch(parts,book,n){
  const left=new Map();
  const rows=[...parts].sort((a,b)=>a.items.length-b.items.length).map(p=>{
   let missing=p.count*n;
   const used=[];
   for(const k of p.items){
    const available=left.get(k)??book.entries.get(k)?.available??0;
    const qty=Math.min(available,missing);
    if(qty){used.push([k,qty]);left.set(k,available-qty);missing-=qty}
    if(!missing)break;
   }
   return {...p,need:p.count*n,missing,used};
  });
  return {rows,ok:rows.length>0&&rows.every(x=>!x.missing)};
 }
 function maximum(parts,book){
  let lo=0,hi=1;
  while(hi<1e9&&batch(parts,book,hi).ok){lo=hi;hi*=2}
  while(hi-lo>1){const mid=Math.floor((hi+lo)/2);if(batch(parts,book,mid).ok)lo=mid;else hi=mid}
  return lo;
 }
 function profit(c,p,budget,space,days,price,speed,start){
  if(p.sale==null||price==null)return null;
  const duration=agriculture.growth(p,speed,c.goals.agriculturist,false);
  const n=Math.min(space,price?Math.floor(budget/price):space);
  if(!n||duration<=0||days<duration||!p.seasons.includes(Math.floor(start/28)%4))return null;
  const cycles=1+Math.floor((days-duration)/(p.regrow>0?p.regrow:duration));
  const plants=p.regrow>0?1:cycles;
  const net=n*(p.sale*cycles-price*plants);
  return {p,n,cycles,plants,net,daily:net/days,unit:net/n,price};
 }
 function intent(c,input){
  const q=norm(input);
  if(!q||/^(pesca|fishing|amizades|friendships)$/.test(q))return;
  if(/present|gift/.test(q))return [2,c.people.find(x=>q.includes(norm(x.name)))?.name||''];
  if(/vender|venda|sell|acumul|surplus/.test(q))return [1,'',true];
  if(/inverno|winter|plantar|estacao|season/.test(q)&&!/\d/.test(q))return [6];
  if(/barris|jarras|keg|jar|process/.test(q))return [7];
  if(/quanto.*casa|house upgrade|economizar|ganhar|save up|earn|milhao|million/.test(q))return [10,q];
  if(/caveira|skull|preparado|minera|\bminas?\b|\bmines?\b/.test(q))return [4];
  if(/peixe|pescar|catch/.test(q))return [3];
 }
 function render(host,c,view,arg,extra,u){
  const {el,btn,box,field,select,check,save,go,open,review,stock,weather,luck}=u;
  const f=c.goals,o=c.operations,pref=c.state.preferences??={},book=view===11?null:stockroom.ledger(c);
  const line=p=>box(p,'adv-line'),text=(p,s)=>box(p,'adv-detail',s);
  const head=box(host,'top advisor-head');
  btn(head,'‹ '+t('Início','Home'),()=>go(-1),'adv-back');
  el(head,'h2',labels[view]);
  codexNavigation.header(host,el,head,date(c.today),11,view);
  const page=box(host,'adv-page');
  const heading=label=>el(page,'h3',label);
  const fold=(parent,label)=>{
   const d=el(parent,'details');
   el(d,'summary',label);
   return d;
  };
  const card=(title,detail='',tag=0,parent=page)=>{
   const b=box(parent,'adv-card');
   el(b,'span',tags[tag],'adv-tag tag'+tag);el(b,'strong',title);if(detail)text(b,detail);
   return b;
  };
  const add=(b,task)=>btn(b,task.repeat===7?t('Revisar lembrete semanal','Review weekly reminder'):t('Revisar tarefa','Review task'),()=>review([task]));
  const set=(key,v)=>{pref[key]=String(v);save()};
  const number=(p,label,v,min=0,max=999999999)=>{
   const i=field(p,label,v);i.type='number';i.min=min;i.max=max;
   i.read=()=>Math.max(min,Math.min(max,Math.floor(+i.value||0)));return i;
  };
  const pick=(p,label,list,index=0)=>select(p,label,list.map((x,i)=>[i,x]),index);
  const entry=k=>book.entries.get(k);
  const locate=(k,free=false)=>(entry(k)?.[free?'free':'stacks']||[]).map(([n,,s])=>(s?storage(f.sources[s]):t('Mochila','Backpack'))+' × '+n).join(' · ');
  const jump=(b,k)=>btn(b,book.name(k)+' ›',()=>stock(k));
  const linkMap=(b,key)=>btn(b,labels[9],()=>open(9,key));
  const names=view===1?new Map(c.items):null;
  const options=(p,draw,placeholder=arg||'')=>{
   const q=field(p,t('Pesquisar','Search'),placeholder);
   const out=box(page,'adv-results');
   let timer;
   const run=()=>{out.replaceChildren();draw(out,norm(q.value));if(!out.childElementCount)text(out,t('Nenhum resultado para este filtro.','No results for this filter.'))};
   q.oninput=e=>{clearTimeout(timer);if(e?.type==='restore')run();else timer=setTimeout(run,140)};run();return run;
  };
  const catalog=[1,3,5].includes(view)?Object.entries(f?.catalog||{}):[];
  const parts=id=>f?.planning?.recipes?.[id]||[];
  const byIngredient=new Map();
  if(view===1||view===3)for(const pair of catalog){
   const keys=new Set(parts(pair[0]).flatMap(p=>[p.key,...p.items]));
   for(const k of keys)if(k){
    if(!byIngredient.has(k))byIngredient.set(k,[]);
    byIngredient.get(k).push(pair);
   }
  }
  const uses=k=>byIngredient.get(k)||[];
  const fish=[1,3,6,9].includes(view)?Object.entries(c.windows||{}).map(([name,x])=>({...x,name,...fishInfo(c,name)})).sort((a,b)=>a.rank-b.rank):[];
  const bundle=k=>(c.bundles||[]).filter(b=>b.choices?.some(x=>x.id===k));
  const finance=o&&f&&[0,7,8,10].includes(view)?farmOps.finance(c,'day',book):null;
  if(view!==11&&(!f||!o)){
   card(t('Leitura parcial','Partial reading'),t('Atualize e consulte o registro do SMAPI.','Refresh and check the SMAPI log.'),3);return;
  }
  if(view===0){
   const night=arg==='night'||arg!=='day'&&c.time>=1800;
   const bar=line(page);
   btn(bar,t('Manhã','Morning'),()=>open(0,'day')).setAttribute('aria-pressed',String(!night));
   btn(bar,t('Fim do dia','Evening'),()=>open(0,'night')).setAttribute('aria-pressed',String(night));
   btn(bar,t('Planejar meu dia','Plan my day'),()=>u.plan());
   card(night?t('Boa noite','Good evening'):t('Bom dia','Good morning'),[weather,luck,gold(c.money),t('Disponível ','Available ')+gold(book.cash),t('Dias até o fim da estação · ','Days left in season · ')+(28-c.day)].join(' · '),1);
   const tasks=c.state.tasks.filter(x=>x.day<=c.today);
   const herd=farmOps.herd(c);
   card(t('Produção','Production'),[t('Para colher · ','Ready to harvest · ')+c.ripe,t('Máquinas prontas ','Ready machines ')+c.machines,t('Sem carinho ','Need petting ')+herd.care.length].join(' · '));
   if(night){
    card(t('Concluídas hoje','Done today'),tasks.filter(x=>x.done&&x.finished===c.today).map(x=>x.title).join(' · ')||'—');
    card(t('Ouro gasto','Gold spent')+' '+gold(finance.spent),t('Entradas ','Inflows ')+gold(finance.income));
    card(t('Produção de hoje','Today’s production'),produced(finance.rows)||'—');
    card(t('Remessas ','Shipping ')+gold(finance.bin),o.bin.map(x=>x.name+' × '+x.qty).join(', '),2);
    card(t('Amanhã','Tomorrow'),[date(c.today+1),...c.state.tasks.filter(x=>x.day===c.today+1).map(x=>x.title),t(({Sun:'Sol',Rain:'Chuva',Storm:'Tempestade',Snow:'Neve',Wind:'Vento',GreenRain:'Chuva verde',Festival:'Festival'})[c.tomorrow]||c.tomorrow,c.tomorrow)].filter(Boolean).join(' · '),2);
   }
   if(c.festivals?.length)card(t('Festivais próximos','Upcoming festivals'),c.festivals.map(date).join(' · '),1);
   const pending=tasks.filter(x=>!x.done);
   if(pending.length)btn(card(t('Pendências','Outstanding'),pending.map(x=>x.title).join(' · ')),t('Ver Diário','Open diary'),()=>go(0));
   const suggestions=prioritize(c,overview.build(c));
   let group;
   for(const x of suggestions){
    const label=x.rank<=2?t('Confira primeiro','Check first'):x.rank<5?t('Se der tempo','If you have time'):t('Próximos passos','Next steps');
    if(group!==label){heading(label);group=label}
    const b=card(x.title,x.detail,4);
    if(x.action)btn(b,overview.actionLabel(x.action),()=>u.action(x.action));
    btn(b,t('Ocultar até amanhã','Hide until tomorrow'),()=>{set(x.id,c.today+1);open(0,arg)});
   }
   btn(page,t('Preparar próxima estação','Prepare next season'),()=>open(6));
  }
  if(view===1){
   const bar=line(page),sale=check(bar,t('Só itens livres para venda','Only surplus for sale'),!!extra);
   const run=options(bar,(out,q)=>{
    const match=x=>norm(x).includes(q);
    const list=[...new Set([...book.entries.keys(),...names.keys()])].filter(k=>match(book.name(k))||q&&match(k));
    list.sort((a,b)=>(entry(b)?.available||0)-(entry(a)?.available||0));
    for(const k of list.filter(k=>!sale.checked||k!=='gold'&&entry(k)?.available&&!book.hints.has(k)&&!f.noShipping?.includes(k)&&f.prices?.some(x=>x.key===k)).slice(0,30)){
     const e=entry(k),recipes=uses(k),works=book.plans.filter(b=>b.materials?.some(m=>m.key===k));
     const b=card(book.name(k),e?[t('Disponível ','Available ')+e.available,t('Reservado ','Reserved ')+e.reserved,t('Total ','Total ')+e.total].join(' · '):t('Sem estoque','Out of stock'),1,out);
     if(e&&k!=='gold')text(b,locate(k));
     const related=[...new Set([...(e?.claims||[]).map(x=>x.source.title||x.source.reason),...(book.hints.get(k)||[]),...works.map(x=>x.name),...recipes.slice(0,6).map(([,x])=>x.name)])].filter(Boolean);
     if(related.length)text(fold(b,t('Onde usar','Uses')),related.join(' · '));
     if(e)btn(b,t('Ver estoque e reservar','View stock and reserve'),()=>stock(k));
     if(e?.stacks.some(x=>x[2]))linkMap(b,k);
     if(recipes.length)btn(b,labels[5]+' ('+recipes.length+')',()=>open(5,'',k));
     if(k==='gold')continue;
     const a=el(b,'a','Wiki ↗');a.href='{{origin}}mediawiki/index.php?search='+encodeURIComponent(book.name(k));
    }
    if(!sale.checked&&q){
     const results=(rows,label,visit)=>{
      for(const x of rows.filter(x=>match(x.name||x.title)).slice(0,10))
       btn(out,label+' · '+(x.name||x.title),()=>visit(x));
     };
     for(const [index,rows] of [[2,c.people],[3,fish],[5,catalog.map(([,r])=>r)]])results(rows,labels[index],x=>open(index,x.name));
     results(o.animals,cats[1],x=>u.find('animals',x));
     results(o.machines,cats[2],x=>u.find('machines',x));
     results(book.plans,t('Construções','Buildings'),x=>u.find('build',x));
     results(c.state.tasks,cats[7],x=>u.find('task',x));
     results(c.bundles||[],projects.name('center'),x=>u.find('center',x));
     results(f.museum?.missing||[],projects.name('museum'),x=>u.find('museum',x));
    }
   });
   sale.onchange=run;
  }
  if(view===2){
   const bar=line(page),spoiler=check(bar,t('Somente gostos descobertos','Only discovered tastes'),pref.safe!=='0');
   const days=p=>{const v=f.social?.[p.id];return v?.day>0&&season(v.season)>=0?(season(v.season)*28+v.day-1-c.today%112+112)%112:999};
   text(page,t('Confira os presentes que você tem. Se quiser, agende um lembrete semanal.','Check the gifts you have. You can schedule a weekly reminder.'));
   const run=options(bar,(out,q)=>{
    for(const p of [...c.people].sort((a,b)=>days(a)-days(b)).filter(p=>norm(p.name).includes(q))){
     const v=f.social?.[p.id],r=f.planning.contacts[p.id];
     if(!v)continue;
     const b=card(p.name+'  '+p.hearts+' ♥',[place(v.region),days(p)<112?t('Aniversário · ','Birthday · ')+date(c.today+days(p)):'',r?r.gifts+t(' presentes na semana',' gifts this week'):'',r?.talked?t('Conversou hoje','Talked today'):''].filter(Boolean).join(' · '),0,out);
     const events=(c.events||[]).filter(x=>x.npc===p.id).sort((a,b)=>a.points-b.points);
     const seen=events.filter(x=>x.seen);
     if(seen.length)text(b,t('Eventos vistos · ','Seen events · ')+seen.map(x=>place(x.place)+' '+Math.ceil(x.points/250)+' ♥').join(', '));
     const next=events.find(x=>!x.seen);
     if(!spoiler.checked&&next)text(b,t('Possível evento · ','Possible event · ')+place(next.place)+' · '+next.points+t(' pontos, sujeito a outras condições',' points, other conditions may apply'));
     const gifts=Object.entries(v.tastes).filter(([k])=>!spoiler.checked||v.revealed.includes(k)).sort(([a,x],[b,y])=>Number(!entry(a)?.available)-Number(!entry(b)?.available)||x-y);
     for(const taste of [0,2,4,6]){
      const rows=gifts.filter(([,v])=>v===taste);
      if(rows.length)text(b,t(['Ama','','Gosta','','Não gosta','','Odeia'],['Loves','','Likes','','Dislikes','','Hates'])[taste]+' · '+rows.map(([k])=>book.name(k)+' ('+(entry(k)?.available||0)+t(entry(k)?.available===1?' livre':' livres',' free')+')').join(', '));
     }
     const best=gifts.find(([k,v])=>v<=2&&entry(k).available)?.[0];
     b.dataset.person=p.name;
     b.dataset.talk=r?.talked?'no':'yes';
     if(best&&!p.gift&&(+r?.gifts<2||!r?.gifts||days(p)===0))b.dataset.gift=book.name(best);
     if(best){text(b,locate(best,true));jump(b,best)}
     else text(b,t('Nenhum presente favorito disponível neste filtro.','No favorite gifts available with this filter.'));
     linkMap(b,p.id);
     const delay=days(p)<7&&days(p)>0?days(p):p.gift||r?.gifts>=2&&days(p)!==0?7-(c.today+1)%7:0;
     add(b,{title:t('Presentear ','Gift ')+p.name+(best?' · '+book.name(best):''),kind:'gift',key:p.id,day:c.today+delay,repeat:7,hint:best?locate(best,true):''});
    }
   });
   spoiler.onchange=()=>{set('safe',spoiler.checked?1:0);run()};
  }
  if(view===3){
   const bar=line(page),filter=pick(bar,t('Mostrar peixes','Show fish'),t(['Todos','Agora','Mais tarde','Chuva','Não capturados','Conjuntos','Receitas','Nesta estação'],['All','Now','Later','Rain','Uncaught','Bundles','Recipes','This season']));
   text(page,c.hasRod?t('Vara na mochila. Confira isca e anzol.','Rod packed. Check bait and tackle.'):t('Leve uma vara de pesca.','Bring a fishing rod.'));
   const run=options(bar,(out,q)=>{
    for(const x of fish){
     const needs=bundle(x.id),recipes=uses(x.id);
     if(!norm(x.name+' '+x.hint).includes(q)||![true,x.now,x.later,x.weather==='rainy',!x.caught,needs.length,recipes.length,x.rank<2][+filter.value])continue;
     const b=card(x.name+(x.caught?' ✓':''),x.hint.replace(/^(Estimativa|Estimate)\s*[•·]\s*/,''),2,out);
     text(b,[...x.seasons.split(' ').map(s=>seasons[season(s)]),...needs.map(v=>v.name),...recipes.map(([,r])=>r.name)].join(' · '));
     add(b,{kind:'species',key:x.id,title:t('Pescar ','Catch ')+x.name,hint:x.hint});
     if(x.regions?.length)linkMap(b,x.id);
    }
   });filter.onchange=run;
  }
  if(view===4){
   const tools=f.tools||{},bag=k=>sum((entry(k)?.free||[]).filter(x=>!x[2]),x=>x[0]);
   card(t('Caverna da Caveira','Skull Cavern'),[luck,t('Minas • andar ','Mines • floor ')+c.mine,f.planning.cavern?t('Chave obtida','Key acquired'):t('Falta a chave','Missing key')].join(' · '));
   const kit=[[t('Picareta','Pickaxe'),+tools.pick,1],[t('Arma','Weapon'),+tools.weapon,1],[t('Bombas','Bombs'),sum(['286','287','288'],k=>bag('(O)'+k)),10],
    [t('Alimentos','Food'),sum(f.food||[],bag),5],[t('Escadas','Stairs'),bag('(O)71'),5],[t('Espaços livres','Free slots'),tools.slots,5]];
   const missing=kit.filter(([,n,min])=>!(n>=min));
   const b=card(missing.length||!f.planning.cavern||!f.desert?t('Revise antes de partir','Check before leaving'):t('Kit básico pronto','Basic kit packed'),t('Compare o que há na mochila com a quantidade sugerida. Itens reservados não contam.','Compare your backpack with the suggested quantities. Reserved items are excluded.'),4);
   for(const [name,n,min] of kit)text(b,(n>=min?'✓ ':'! ')+name+'  '+(n??'?')+' / '+min);
   if(missing.length)btn(b,t('Revisar o que levar','Review packing list'),()=>review(missing.map(([title,n,min])=>({title:t('Levar ','Pack ')+title+' × '+min}))));
   for(const [id,floors] of [['378','2–39'],['380','41–79'],['384','81–119'],['386',t('Caverna da Caveira','Skull Cavern')]]){
    const k='(O)'+id,e=entry(k);
    const row=card(book.name(k)+' · '+(id==='386'?'':t('andares ','floors '))+floors,t('Falta para as reservas · ','Missing from reservations · ')+(e?.missing||0),4);
    if(e)jump(row,k);
   }
   for(const x of group('guild').filter(x=>x.current<x.total))add(card(x.name,t('Guilda • faltam ','Guild • remaining ')+(x.total-x.current),1),{title:x.name,kind:'perfect',key:'guild|'+x.key,goal:x.total});
   const museum=el(page,'details');el(museum,'summary',t('Museu • minerais pendentes','Museum • missing minerals'));
   for(const x of f.museum?.missing||[])if(!x.artifact)text(museum,[x.name,...(x.geodes||[]),...(x.places||[])].join(' · '));
  }
  if(view===5){
   const bar=line(page),kind=pick(bar,t('Mostrar','Show'),t(['Todas','Culinária','Artesanato','Conhecidas','Desconhecidas','Materiais suficientes','Perfeição','Mineração','Pesca'],['All','Cooking','Crafting','Known','Unknown','Enough materials','Perfection','Mining','Fishing']));
   const amount=number(bar,t('Quantas vezes fazer','Times to make'),1,1,9999);
   text(page,t('A lista inclui os baús. O custo estimado é quanto você ganharia vendendo os ingredientes.','Includes chests. Gather ingredients and check kitchen access. Cost uses sale value.'));
   const run=options(bar,(out,q)=>{
    const n=amount.read(),limit=40;
    const rows=catalog.filter(([id,r])=>norm(r.name+' '+id).includes(q)&&(!extra||parts(id).some(p=>p.key===extra||p.items.includes(extra)))).map(([id,r])=>{
     const [type,key]=id.split(/\|(.+)/),cook=type==='cook',list=parts(id),work=batch(list,book,n);
     const need=group(type).some(x=>x.key===key&&x.current<x.total);
     const buff=attr=>r.buffs?.some(x=>x.stats?.[attr]>0);
     return {id,r,key,cook,work,list,need,show:[true,cook,!cook,r.known,!r.known,work.ok,need,buff('MiningLevel')||buff('LuckLevel'),buff('FishingLevel')][+kind.value]};
    }).filter(x=>x.show).sort((a,b)=>Number(b.work.ok)-Number(a.work.ok)||Number(b.r.known)-Number(a.r.known));
    let index=0;
    function more(){
     for(const {r,key,cook,work,list,need} of rows.slice(index,index+limit)){
      const b=card(r.name+' × '+n*(r.qty||1),[cook?labels[5]+' · '+t('Cozinha','Kitchen'):t('Artesanato','Crafting'),need?t('Pendente para perfeição','Needed for perfection'):'',r.known?t('Vezes que pode fazer · ','Can make · ')+maximum(list,book):t('Ainda não aprendida','Not learned')].filter(Boolean).join(' · '),r.known?1:3,out);
      for(const buff of r.buffs||[])text(b,[buff.BuffId,...Object.entries(buff.stats||{}).filter(([,v])=>v).map(([k,v])=>t(({FarmingLevel:'Cultivo',MiningLevel:'Mineração',FishingLevel:'Pesca',ForagingLevel:'Coleta',LuckLevel:'Sorte',Speed:'Velocidade',Defense:'Defesa',Attack:'Ataque'})[k]||k,k.replace('Level',''))+' '+v),buff.Duration>0?buff.Duration+' min':buff.Duration===-2?t('Dia todo','All day'):''].filter(Boolean).join(' · '));
      let cost=0,unknown=!work.ok;
      for(const p of work.rows){
       text(b,p.name+' × '+p.need+t(' · reservado ',' · reserved ')+sum(p.items,k=>entry(k)?.reserved||0)+t(' · falta ',' · missing ')+p.missing);
       for(const [k,qty] of p.used){
        jump(b,k);text(b,locate(k,true));
        let pending=qty;
        for(const [available,quality] of entry(k).free){
         const price=f.prices?.find(x=>x.key===k&&x.quality===quality);
         const take=Math.min(available,pending);
         if(!price)unknown=true;else cost+=take*price.price;
         pending-=take;if(!pending)break;
        }
       }
       const dep=catalog.find(([,x])=>x.key===p.key);
       if(dep)btn(b,'↳ '+dep[1].name,()=>open(5,dep[1].name));
      }
      if(!unknown)text(b,t('Custo estimado ','Estimated cost ')+gold(cost));
      if(r.known){
       const task={kind:cook?'cook':'craft',key,goal:n};
       btn(b,t('Revisar tarefa e reserva','Review task and reservation'),()=>review([{...task,title:r.name+' × '+n*(r.qty||1),project:r.name}]));
      }
     }
     index+=limit;
     if(index<rows.length){const next=btn(out,t('Mais receitas','More recipes'),()=>{next.remove();more()})}
    }
    more();
   });
   kind.onchange=amount.onchange=run;
  }
  if(view===6){
   const herd=farmOps.herd(c),next=c.today+29-c.day;
   const loss=agriculture.read(c).filter(x=>x.loss);
   card(t('Próxima estação · ','Next season · ')+date(next),t('Podem não amadurecer a tempo · ','Might not mature in time · ')+(loss.map(x=>x.name+' × '+x.count).join(', ')||'—'),1);
   const hay=herd.count*28,short=Math.max(0,hay-o.hay-o.trough);
   card(t('Inverno sem pasto','Winter without grazing'),[t('Feno ','Hay ')+(o.hay+o.trough)+' / '+hay,t('Falta ','Short ')+short,t('Abrigos sem aquecedor ','Unheated rooms ')+o.rooms.filter(x=>x.count&&!x.heater).length,t('Disponível ','Available ')+gold(book.cash)].join(' · '),2);
   const last=fish.filter(x=>!x.caught&&x.rank<2&&!x.seasons.split(' ').includes(['spring','summer','fall','winter'][Math.floor(next/28)%4]));
   card(t('Peixes que saem de estação','Fish leaving season'),last.map(x=>x.name).join(', ')||'—',2);
   const slots=new Set((c.bundles||[]).flatMap(b=>b.choices?.map(x=>x.id)||[]));
   const seasonal=[...(f.planting||[]).filter(x=>x.seasons.includes(season(c.season))),...(f.forage||[]).filter(x=>x.season===season(c.season))];
   card(t('Conjuntos • itens da estação','Bundles • seasonal items'),[...new Set(seasonal.filter(x=>slots.has(x.key)).map(x=>book.name(x.key)))].join(', ')||'—',1);
   heading(t('O que vale a pena plantar?','What should I plant?'));
   const controls=line(page),when=pick(controls,t('Início','Start'),[date(c.today),...[0,28,56,84].map(x=>date(next+x))]);
   const money=number(controls,t('Orçamento','Budget'),book.cash),space=number(controls,t('Espaços para plantar','Planting tiles'),120,1,10000),days=number(controls,t('Dias disponíveis','Days available'),28-c.day,0,27);
   const boost=pick(controls,t('Acelerador','Speed boost'),['0%','10%','25%','33%']);
   const sort=pick(controls,t('Ordenar','Sort'),t(['Lucro','Por espaço','Safras'],['Profit','Per tile','Harvests']));
   text(page,t('A estimativa considera um fruto comum por planta e desconta as sementes de cada plantio. Adubo não incluído.','Editable seed price assumptions. One normal unit per plant. Reinvests in seeds, excludes fertilizer costs.'));
   const prices={472:20,473:60,474:80,475:50,476:40,477:80,478:100,479:80,480:50,481:80,482:40,483:10,484:40,485:100,486:400,487:150,488:20,489:30,490:100,491:50,492:60,493:240,494:20,745:100};
   const results=box(page,'adv-results');
   function update(){
    results.replaceChildren();
    const start=+when.value?next+28*(+when.value-1):c.today;
    const list=(f.planting||[]).filter(x=>x.seasons.includes(Math.floor(start/28)%4)).map(p=>{
     const price=pref['price'+p.seed]??prices[p.seed.slice(3)];
     return {p,price,v:profit(c,p,money.read(),space.read(),Math.min(days.read(),27-start%28),price==null?null:+price,[0,.10,.25,.33][+boost.value],start)};
    });
    const k=['net','unit','cycles'][sort.value];
    list.sort((a,b)=>(b.v?.[k]??-Infinity)-(a.v?.[k]??-Infinity));
    for(const {p,price,v} of list){
     const b=card(p.name,v?[t('Lucro · ','Profit · ')+gold(v.net),gold(v.daily)+t('/dia','/day'),gold(v.unit)+t('/espaço','/tile'),v.n+t(' espaços',' tiles'),v.cycles+t(' safras',' harvests'),v.plants+t(' plantios',' plantings')].join(' · '):t('Confira preço, orçamento e prazo.','Check price, budget and time.'),v?2:3,results);
     const i=number(line(b),t('Preço · ','Price · ')+p.seedName,price??'');
     i.onchange=()=>{set('price'+p.seed,i.read());update()};
    }
   }
   when.onchange=()=>{days.value=+when.value?27:28-c.day;update()};
   for(const i of [money,space,days,boost,sort])i.onchange=update;update();
  }
  if(view===7){
   const herd=farmOps.herd(c),rooms=o.rooms;
   const b=card(t('Criação','Livestock'),[herd.count+t(' animais',' animals'),o.animals.filter(x=>x.baby).length+t(' filhotes',' young'),sum(rooms,x=>x.capacity-x.count)+t(' vagas',' slots')].join(' · '));
   for(const type of new Set(o.animals.map(x=>x.type))){
    const group=o.animals.filter(x=>x.type===type);
    text(b,type+' × '+group.length+t(' · coleta com ferramenta ',' · tool harvest ')+group.filter(x=>x.produce).length+t(' · qualidade superior ',' · higher quality ')+group.filter(x=>x.produce&&x.quality>0).length);
   }
   for(const r of rooms)text(b,r.place+' · '+r.count+'/'+r.capacity+t(' · chão e coletor ',' · floor and collector ')+(r.grabbed+r.loose));
   heading(t('Quando o investimento se paga?','When will I break even?'));
   const bar=line(page),hay=number(bar,t('Preço por feno','Hay price'),50),cost=number(bar,t('Investimento','Investment'),10000),daily=number(bar,t('Receita diária','Daily revenue'),0);
   const roi=box(page,'adv-detail');
   function returnOnHerd(){
    const feed=hay.read()*herd.count,net=daily.read()-feed;
    roi.textContent=tags[2]+' · '+t('Feno por dia sem pasto · ','Daily hay cost without grazing · ')+gold(feed)+(net>0?t(' · retorno em ',' · break even in ')+Math.ceil(cost.read()/net)+t(' dias',' days'):t(' · A receita precisa superar o custo do feno.',' · Revenue must exceed hay costs.'));
   }
   for(const i of [hay,cost,daily])i.onchange=returnOnHerd;returnOnHerd();
   const count=o.machines.length,busy=o.machines.filter(m=>m.state==='busy').length;
   card(t('Máquinas em uso','Active machines'),busy+'/'+count+' · '+(count?Math.round(100*busy/count)+'%':'—'),1);
   const choices=finance.stock.filter(x=>x.qty>0&&x.options.length);
   if(!choices.length){text(page,t('Não há itens livres para processar. Confira o estoque e as reservas.','No items available for processing. Check stock and reservations.'));return}
   heading(t('Quanto rende processar?','How much does processing earn?'));
   const tools=line(page),choice=pick(tools,t('Produto','Product'),choices.map(x=>x.name+' ★'+x.quality+' × '+x.qty)),extra=number(tools,t('Máquinas adicionais','Extra machines'),0,0,9999);
   const out=box(page,'adv-results');
   function simulate(){
    out.replaceChildren();const item=choices[choice.value];
    for(const x of farmOps.compare(item,true)){
     const available=o.machines.filter(m=>m.name===x.machine&&m.state==='idle').length;
     const n=available+extra.read(),cycles=n?Math.ceil(item.qty/n):null;
     const row=card(x.machine+' · '+x.product,[t('Ociosas ','Idle ')+available,cycles?cycles+t(' ciclos',' cycles')+' · '+Math.ceil(cycles*x.minutes/60)+'h':t('Sem capacidade livre','No spare capacity'),t('Ganho sobre venda ','Gain over sale ')+gold(x.extra*item.qty),gold(x.daily)+t('/dia por máquina','/day per machine')].join(' · '),2,out);
     text(row,t('Máquinas que faltam para processar tudo de uma vez · ','Extra machines needed for one batch · ')+Math.max(0,item.qty-n));
     btn(row,labels[5],()=>open(5,x.machine));
    }
   }
   choice.onchange=extra.onchange=simulate;simulate();
  }
  if(view===8){
   const days=o.accounts,worth=sum(f.prices,x=>x.price*sum((entry(x.key)?.stacks||[]).filter(y=>y[1]===x.quality),y=>y[0]));
   const avg=days.length?sum(days,x=>x.income-x.spent)/days.length:0;
   card(t('Saldo + estoque · ','Cash + stock · ')+gold(worth+c.money),t('Itens com preço conhecido · ','Known item prices · ')+gold(worth)+t(' · ouro reservado · ',' · reserved gold · ')+gold(c.money-book.cash),2);
   card(t('Cenário de venda em 7 dias','Seven-day sale scenario'),t('Saldo livre + remessas + máquinas prontas + próxima safra comum • ','Free cash + shipping + ready machines + next common harvest • ')+gold(book.cash+finance.bin+finance.ready+finance.estimate),2);
   const record=days.reduce((a,x)=>!a||x.income>a.income?x:a,null);
   if(record)card(t('Maior receita diária · ','Highest daily income · ')+gold(record.income),date(record.day)+t(' · média diária após gastos · ',' · daily average after expenses · ')+gold(avg),1);
   const range=pick(line(page),t('Agrupar por','Group by'),t(['Estação','Ano','Dia'],['Season','Year','Day']));
   const out=box(page,'adv-results');
   function graph(){
    out.replaceChildren();
    const groups=new Map(),step=[28,112,1][range.value];
    for(const d of days){const k=d.day-d.day%step;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(d)}
    const peak=Math.max(1,...[...groups.values()].map(rows=>sum(rows,d=>d.income)));
    for(const [k,rows] of [...groups].reverse()){
     const income=sum(rows,x=>x.income),spent=sum(rows,x=>x.spent),last=rows.at(-1);
     const b=card(date(k)+' · '+gold(income-spent),['+ '+gold(income),'− '+gold(spent),t('Variação noturna incluída ','Includes overnight delta ')+gold(sum(rows,x=>x.overnight||0)),t('Saldo ','Balance ')+gold(last.balance)].join(' · '),1,out);
     const si=sum(rows,x=>x.shopIn||0),so=sum(rows,x=>x.shopOut||0),bo=sum(rows,x=>x.builderOut||0);
     const detail=fold(b,t('Ver movimentações e produção','See activity and production'));
     text(detail,[t('Com loja aberta ','With shop open ')+'+ '+gold(si)+' / − '+gold(so),t('Construtor aberto ','Builder open ')+'− '+gold(bo),t('Origem desconhecida ','Unknown source ')+'+ '+gold(income-si)+' / − '+gold(spent-so-bo)].join(' · '));
     if(produced(rows))text(detail,produced(rows));
     const meter=el(b,'meter');meter.min=0;meter.max=peak;meter.value=income;meter.title=gold(income);
     const sampled=rows.filter(x=>x.idle!=null);
     if(sampled.length){
      const d=sampled.at(-1);
      text(detail,[t('Saldo + estoque · ','Cash + stock · ')+gold(d.balance+d.inventory),t('Ociosas no fim do dia, média ','Average idle at close ')+(sum(sampled,x=>x.idle)/sampled.length).toFixed(1),t('Construções ','Buildings ')+d.buildings,t('Conjuntos ','Bundles ')+d.bundles,t('Amizade total ','Friendship points ')+sum(Object.values(d.friendships||{}))].join(' · '));
      for(const a of o.animals){
       const v=d.livestock?.[a.id];if(v)text(detail,a.name+' · '+v[0]+' ♥ · '+v[1]+t(' produto no animal',' product on animal'));
      }
     }
    }
   }
   range.onchange=graph;graph();
   text(page,t('Movimentos sem origem comprovada ficam sem categoria. A linha do tempo começa com os registros disponíveis.','Unattributed changes remain unclassified. Timeline starts at the first available observation.'));
   for(const [label,test] of [[t('Primeiro milhão observado','First observed million'),d=>d.balance>=1e6],[t('Primeira construção adicional','First additional building'),d=>d.buildings>days.find(x=>x.idle!=null)?.buildings],[t('Primeiro conjunto observado','First observed bundle'),d=>d.bundles>0]]){
    const day=days.find(test);if(day)text(page,date(day.day)+' · '+label);
   }
  }
  if(view===9){
   const layers={stock:t('Baús','Chests'),build:t('Construções','Buildings'),crop:t('Cultivos','Crops'),ripe:t('Maduros','Ripe'),dry:t('Secos','Dry'),water:t('Aspersores','Sprinklers'),guard:t('Espantalhos','Scarecrows'),pot:t('Vasos','Pots'),tree:t('Frutíferas','Fruit trees'),ready:t('Prontas','Ready'),busy:t('Em uso','Busy'),idle:t('Ociosas','Idle'),animal:cats[1],npc:labels[2],task:cats[7]};
   const colors=['#82451c','#534895','#457235','#b74a05','#ac2117','#217297','#d9a02a','#762750','#207557','#d22e08','#354892','#696059','#9a326b','#115957','#722692'];
   const points=[...(f.atlas||[]),...o.machines.map(m=>({...m,layer:m.state,key:m.id})),...o.animals.map(a=>({...a,layer:'animal'})),...c.people.filter(p=>f.social?.[p.id]?.region).map(p=>({...f.social[p.id],layer:'npc',key:p.id,name:p.name}))];
   const source=new Set(entry(arg)?.stacks.map(s=>String(s[2])));
   const target=points.find(x=>arg&&x.layer==='stock'&&source.has(x.key))||
    points.find(x=>arg&&(x.key===arg||x.region+'|'+x.x+'|'+x.y===arg));
   const tasks=new Map(c.state.tasks.filter(x=>!x.done&&x.key).map(x=>[x.key,x.title]));
   for(const e of book.entries.values())if(e.claims.length)for(const s of e.stacks)if(s[2])tasks.set(String(s[2]),e.name);
   points.push(...points.filter(p=>tasks.has(p.key)).map(p=>({...p,name:tasks.get(p.key),layer:'task'})));
   const areas=[...new Set(['Farm',...points.map(p=>p.region),...fish.flatMap(x=>x.regions||[])])].filter(Boolean);
   const region=select(line(page),t('Região','Region'),areas.map(x=>[x,place(x)]),target?.region||fish.find(x=>x.id===arg)?.regions?.[0]||(areas.includes(arg)?arg:'Farm'));
   const filters=fold(page,t('Escolher o que mostrar no mapa','Choose map markers'));
   const buttons=line(filters),checks={};
   for(const [key,label] of Object.entries(layers)){
    const input=checks[key]=check(buttons,label,!['guard','water'].includes(key));
    input.parentElement.style.borderBottom='4px solid '+colors[Object.keys(layers).indexOf(key)];
    input.onchange=draw;
   }
   text(page,t('Clique em um ponto ou escolha um local na lista abaixo do mapa.','Coordinate map. Click a point or choose from the list.'));
   const canvas=el(page,'canvas',null,'adv-map');canvas.width=840;canvas.height=480;
   const list=line(page),info=box(page,'adv-detail');
   function draw(){
    const ctx=canvas.getContext('2d'),all=points.filter(p=>p.region===region.value&&Number.isFinite(p.x)&&Number.isFinite(p.y));
    const rows=all.filter(p=>checks[p.layer]?.checked);
    const land=region.value==='Farm'?f.terrain:null;
    const width=all.reduce((n,p)=>Math.max(n,p.x+1),land?.width||20),height=all.reduce((n,p)=>Math.max(n,p.y+1),land?.height||15);
    canvas.height=land?Math.min(1100,Math.max(380,Math.ceil(840*height/width))):480;
    const scale=Math.min(810/width,(canvas.height-30)/height);
    const left=(840-width*scale)/2,top=(canvas.height-height*scale)/2;
    const X=p=>left+scale*(p.x+.5),Y=p=>top+scale*(p.y+.5);
    const base=document.createElement('canvas');base.width=840;base.height=canvas.height;
    const g=base.getContext('2d');
    g.fillStyle='#f4e4ad';g.fillRect(0,0,840,canvas.height);
    if(land){
     const palette={w:'#67b8d1',g:'#bfd67b',b:'#739752',v:'#597a49',p:'#d6b078',d:'#bb854b',a:'#a1c663',t:'#417d4d'};
     for(let i=0;i<land.cells.length;i++){
      const x=i%land.width,y=Math.floor(i/land.width);
      g.fillStyle=palette[land.cells[i]];
      g.fillRect(Math.floor(left+x*scale),Math.floor(top+y*scale),Math.ceil(scale)+1,Math.ceil(scale)+1);
     }
     if(checks.build.checked)for(const b of land.buildings){
      const x=left+b.x*scale,y=top+b.y*scale;
      g.fillStyle='#774326';g.fillRect(x,y,b.w*scale,b.h*scale);
      g.fillStyle='#f3cd8c';g.fillRect(x+2,y+2,b.w*scale-4,b.h*scale-4);
      g.fillStyle='#b35233';g.fillRect(x+1,y+1,b.w*scale-2,b.h*scale*.48);
     }
    }
    g.fillStyle=land?'#38562624':'#d2c489';
    for(let i=0;i<=width;i+=5)g.fillRect(left+i*scale,top,1,height*scale);
    for(let i=0;i<=height;i+=5)g.fillRect(left,top+i*scale,width*scale,1);
    function show(p){
     info.replaceChildren();
     ctx.drawImage(base,0,0);
     for(const a of rows){
      ctx.fillStyle=colors[Object.keys(layers).indexOf(a.layer)];
      if(a.layer==='guard'){ctx.globalAlpha=.25;ctx.beginPath();ctx.arc(X(a),Y(a),scale*a.radius,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}
      const r=['crop','ripe','dry','water'].includes(a.layer)?Math.max(1,scale*.4):5;
      ctx.fillRect(X(a)-r,Y(a)-r,r*2,r*2);
      if(['npc','stock','animal','task','ready'].includes(a.layer)){ctx.strokeStyle='#fff4c7';ctx.lineWidth=1.5;ctx.strokeRect(X(a)-r,Y(a)-r,r*2,r*2)}
     }
     if(p){
      ctx.strokeStyle='#2e1b13';ctx.lineWidth=3;ctx.beginPath();ctx.arc(X(p),Y(p),10,0,Math.PI*2);ctx.stroke();
      text(info,p.name+' · '+layers[p.layer]+' ('+p.x+', '+p.y+')'+(p.layer==='tree'?' × '+p.radius:''));
      if(p.layer==='stock')for(const e of book.entries.values()){
       const n=sum(e.stacks.filter(s=>String(s[2])===p.key),x=>x[0]);if(n)btn(info,e.name+' × '+n,()=>stock(e.key));
      }
     }
     const local=fish.filter(x=>x.regions?.includes(region.value)&&x.now);
     if(local.length)text(info,labels[3]+' · '+local.map(x=>x.name).join(', '));
    }
    list.replaceChildren();
    const index=Math.max(0,rows.indexOf(target)),sel=pick(list,t('Ponto','Point'),rows.map(x=>x.name+' ('+x.x+', '+x.y+')'),index);
    sel.onchange=()=>show(rows[sel.value]);show(rows[index]);
    canvas.onclick=e=>{
     const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)*840/rect.width,y=(e.clientY-rect.top)*canvas.height/rect.height;
     let best=Infinity;
     rows.forEach((p,i)=>{const d=Math.hypot(X(p)-x,Y(p)-y);if(d<best){best=d;sel.value=i}});
     sel.onchange();
    };
   }
   region.onchange=draw;draw();
  }
  if(view===10){
   const q=norm(arg),home=/casa|house/.test(q),level=f.tools?.house;
   const amount=+(q.replace(/[.,]/g,'').match(/\d+/)?.[0]||0);
   const goal=number(line(page),t('Quanto ouro quer guardar?','How much gold do you want to save?'),amount||(home?[10000,65000,100000,0][level]:+pref.goal||1000000));
   const timing=card(t('Poupança','Savings'),'',2);
   function recalc(){
    const need=Math.max(0,goal.read()-book.cash),avg=sum(o.accounts,d=>d.income-d.spent)/Math.max(1,o.accounts.length);
    timing.querySelector('.adv-detail')?.remove();
    const progress=need?[t('Faltam ','Still needed ')+gold(need),t('Guarde ','Save ')+gold(Math.ceil(need/(29-c.day)))+t(' por dia até o fim da estação.',' per day until season end.'),avg>0?t('Nesse ritmo, faltam ','At this rate, ')+Math.ceil(need/avg)+t(' dias.',' days left.'):'']:[t('Meta alcançada!','Goal reached!')];
    const result=text(timing,progress.filter(Boolean).join(' · '));
    timing.querySelector('strong').after(result);
   }
   goal.onchange=()=>{set('goal',goal.read());recalc()};recalc();
   btn(timing,t('Revisar meta no Diário','Review goal in diary'),()=>review([{title:t('Acumular ','Accumulate ')+gold(goal.read()),kind:'money',goal:Math.max(1,goal.read()+c.money-book.cash)}]));
   if(home)card(t('Casa • referência padrão','House • reference cost'),[t('450 madeiras','450 wood'),t('100 madeiras de lei','100 hardwood'),t('Porão','Cellar'),t('Concluída','Done')][level],2);
   heading(t('Outros objetivos','Other goals'));
   for(const id of ['center','museum'])btn(page,projects.name(id),()=>u.action(id));
   for(const id of ['all','friends','craft','cook','guild']){
    const plan=farmPlans.build(c,id);
    if(!plan)continue;
    const b=card(plan.project,plan.progress||plan.message,4);
    if(plan.rows.length)btn(b,t('Próximas etapas','Next steps'),()=>review(plan.rows.slice(0,10)));
   }
   if(!f.planning.island){
    const list=[['709',200],['787',5],['337',5]].map(([id,goal])=>({key:'(O)'+id,kind:'item',goal,title:book.name('(O)'+id)+' × '+goal,project:t('Ilha Gengibre','Ginger Island')}));
    const b=card(t('Ilha Gengibre','Ginger Island'),t('Conclua o Centro ou a rota Joja e confira o barco do Willy.','Complete the Center or Joja route and check Willy’s boat.'),4);
    btn(b,t('Planejar reparos','Plan repairs'),()=>review(list));
   }
   const b=card(t('Produção de vinho','Wine production'),t('Confira frutas livres, capacidade e materiais para barris.','Check available fruit, capacity and keg materials.'),4);
   btn(b,labels[7],()=>open(7));btn(b,labels[5],()=>open(5,'Keg'));
   for(const x of book.plans.filter(x=>book.plan(x).task||norm(x.name)===q)){
    const p=book.plan(x),b=card(x.name,gold(x.cost)+' · '+x.days+'d · '+(p.base||'')+' · '+p.parts.map(m=>m.name+' '+m.have+'/'+m.qty).join(' · '),1);
    for(const m of p.parts)if(m.key!=='gold'&&entry(m.key))jump(b,m.key);btn(b,t('Obras','Buildings'),()=>stock('build'));
   }
  }
  if(view===11){
   heading(t('Avisos e aparência','Alerts and appearance'));
   const bar=line(page);
   for(const [k,label] of [['morning',t('Abrir resumo pela manhã','Open morning report')],['night',t('Aviso às 22h','Reminder at 10 pm')]]){
    const i=check(bar,label,c.state[k]);i.onchange=()=>{c.state[k]=i.checked;save()};
   }
   for(const [key,label] of [['large',t('Texto maior','Larger text')],['contrast',t('Alto contraste','High contrast')]]){
    const i=check(bar,label,pref[key]==='1');i.onchange=()=>{set(key,+i.checked);open(11)};
   }
   const limit=number(bar,t('Máximo de sugestões','Suggestion limit'),+pref.limit||8,1,30);
   limit.onchange=()=>set('limit',limit.read());
   const profiles=t(['Agricultor','Pecuarista','Industrial','Comerciante','Explorador','Social','Completista','Casual'],['Farmer','Rancher','Industrial','Merchant','Explorer','Social','Completionist','Casual']);
   heading(t('O que você quer ver primeiro?','What should appear first?'));
   text(page,t('Escolha um ou mais perfis. As mudanças são salvas na hora.','Choose one or more profiles. Changes are saved immediately.'));
   const presets=line(page);
   const toggles=profiles.map((name,i)=>{
    const key='w'+i;
    const button=btn(presets,name,()=>{
     const enabled=pref[key]==='3';
     if(i===7&&!enabled){limit.value=3;set('limit',3)}
     set(key,enabled?1:3);
     button.setAttribute('aria-pressed',String(!enabled));
     weights.querySelectorAll('select')[i].value=pref[key];
    });
    button.setAttribute('aria-pressed',String(pref[key]==='3'));
    return button;
   });
   text(page,t('O perfil Casual define o limite em 3. Você pode ajustar o número acima.','Casual sets the limit to 3. You can adjust it above.'));
   const weights=line(fold(page,t('Ajustar prioridades por assunto','Adjust priority by topic')));
   cats.forEach((name,i)=>{
    const v=pick(weights,name,t(['Silenciar','Normal','Importante','Favorita'],['Mute','Normal','Important','Favorite']),pref['w'+i]??1);
    v.onchange=()=>{set('w'+i,v.value);toggles[i].setAttribute('aria-pressed',String(v.value==='3'))};
   });
   const errors=[...(!f?['Stock']:[]),...(!o?['Operations']:[]),...(f?.issues||[])];
   if(errors.length)card(t('Dados indisponíveis','Unavailable data'),errors.join(' · '),3);
  }
 }
 window.advisor={render,labels,prioritize,profit,batch,maximum,intent};
})();
