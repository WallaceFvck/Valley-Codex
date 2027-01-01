(() => {
 const {t,norm,names,detect,plan,options,perfect}=window.planner;
 const host=document.getElementById('diary');
 const title=t('Diário da Coruja','Owl Diary');
 const tabs=[t('Hoje','Today'),t('Agenda','Schedule'),t('Objetivos','Goals'),t('Concluídas','Done'),t('Planejador','Planner')];
 const modes=[t('Tranquilo','Relaxed'),t('Equilibrado','Balanced'),t('Otimizado','Optimized')];
 let route=null,returnPlan=null,draftBrief=null,sentBrief=null,checkedPlan=null;
 let importing=false,c,s,ticket,tab=-1,preview=null,input='',project='',note='',confirming='',editor=null,remote='',aiPrompt='';
 const post=msg=>window.chrome?.webview?.postMessage(ticket+'|'+msg);
 function el(p,tag,text,cls){
  const n=document.createElement(tag);
  if(text!=null)n.textContent=text;
  if(cls)n.className=cls;
  p.append(n);return n;
 }
 const box=(p,cls,text)=>el(p,'div',text,cls);
 function btn(p,text,fn,cls,tip){
  const b=el(p,'button',text,cls);b.type='button';b.onclick=fn;
  if(tip){b.title=tip;b.ariaLabel=tip}
  return b;
 }
 function field(p,caption,value='',limit=320){
  const l=el(p,'label',caption),n=el(l,'input');n.maxLength=limit;n.value=value;return n;
 }
 function select(p,caption,entries,value){
  const n=el(el(p,'label',caption),'select');
  for(const [id,label] of entries)n.add(new Option(label,id));
  n.value=value;return n;
 }
 const choice=(p,label,values,index)=>select(p,label,values.map((v,i)=>[i,v]),index);
 function check(p,caption,value){
  const l=el(p,'label',null,'check'),n=el(l,'input');n.type='checkbox';n.checked=value;l.append(caption);return n;
 }
 const active=x=>x.day<=c.today && (!x.done||x.finished===c.today);
 const pinned=(day=c.today,except=null)=>s.tasks.filter(x=>x!==except && x.pin &&
  (day<=c.today?active(x):x.day===day)).length;
 const limit=day=>day<=c.today?t('As vagas de hoje estão ocupadas. Desmarque uma estrela ou aumente o limite em Ajustes.','Today’s slots are full. Unpin a task or raise the limit in Settings.'):
  t('Limite de estrelas nessa data','Pin limit for that date')+' • '+s.pinLimit;
 let stockTarget=null;
 let initialSeed=null;
 let onHud=new Set();
 const due=()=>s.tasks.filter(active);
 const day=d=>d===c.today?tabs[0]:d===c.today+1?t('Amanhã','Tomorrow'):d<c.today?t('Atrasada','Overdue'):'+'+(d-c.today)+t(' dias',' days');
 const date=d=>projects.calendar(d);
 const make=fields=>({id:Date.now().toString(36)+Math.random().toString(36).slice(2),title:'',project:'',day:c.today,repeat:0,
  pin:false,done:false,finished:0,kind:'',key:'',goal:1,start:-1,value:0,...fields,hint:(fields.hint||'').slice(0,300)});
 let baseline='',pendingId=0,saveTimer,saveIssue='';
 function saveStatus(){
  document.querySelector('#save-status')?.remove();
  if(!saveIssue&&!pendingId)return;
  const status=el(document.body,'div',saveIssue||t('Salvando…','Saving…'),'save-status');
  status.id='save-status';status.setAttribute('role','status');
  if(saveIssue&&pendingId)btn(status,t('Tentar novamente','Retry'),()=>save());
  if(saveIssue&&!pendingId)btn(status,t('Entendi','Dismiss'),()=>{saveIssue='';saveStatus()});
 }
 window.diarySaved=(token,id,ok)=>{
  if(ticket!==token||id!==pendingId)return;
  clearTimeout(saveTimer);
  if(ok){pendingId=0;saveIssue=''}
  else saveIssue=t('Gravação não confirmada. Tente novamente antes de fechar.','Save not confirmed. Retry before closing.');
  saveStatus();
 };
 function save(){
  const json=JSON.stringify(s);
  if(json.length>220000){
   const old=JSON.parse(baseline);
   for(const k of Object.keys(s))delete s[k];
   Object.assign(s,old);
   saveIssue=t('Diário cheio. A alteração não foi salva. Encurte o texto ou libere espaço.','Diary full. Change not saved. Shorten the text or free space.');
   saveStatus();return false;
  }
  baseline=json;editedAt=Date.now();saveIssue='';
  const id=pendingId=crypto.getRandomValues(new Uint32Array(1))[0]||1;
  clearTimeout(saveTimer);saveStatus();
  post('save|'+id+'|'+json);
  saveTimer=setTimeout(()=>window.diarySaved(ticket,id,false),6000);
  return true;
 }
 let opTarget=null,shown=null;
 const past=[],future=[];
 const fields='.ag-panel input,.ag-panel select,.adv-page > .adv-line input,.adv-page > .adv-line select,.adv-page > details .adv-line input,.paper form input,form.paper input,form.paper select,.draft input,.paper .grid input,.paper .grid select,.paper textarea';
 function readFields(){
  return [...host.querySelectorAll(fields)].map(n=>({
   type:n.type,value:n.value,checked:n.checked,focus:n===document.activeElement,
   caption:n.parentElement.firstChild?.textContent
  }));
 }
 function restoreFields(page){
  if(!page)return;
  const tabs=host.querySelectorAll('.ag-tabs button');
  if(page.active>=0&&tabs[page.active]?.getAttribute('aria-pressed')==='false')tabs[page.active].click();
  let nodes=[...host.querySelectorAll(fields)];
  let focus;
  for(const [i,field] of page.fields.entries()){
   const n=nodes[i];
   if(tab===11&&[10,11].includes(view))continue;
   if(!n||!n.isConnected||n.type!==field.type||n.parentElement.firstChild?.textContent!==field.caption)continue;
   if(field.focus)focus=n;
   if(n.type==='checkbox'){
    if(n.checked===field.checked)continue;
    n.checked=field.checked;
   }else{
    if(n.value===field.value)continue;
    if(n.tagName==='SELECT'&&![...n.options].some(o=>o.value===field.value))continue;
    n.value=field.value;
   }
   if(!n.closest('.paper')){
    if(n.oninput)n.oninput({type:'restore'});
    else if(n.onchange)n.onchange();
    else n.closest('.ag-form')?.oninput?.();
   }else if(n.closest('.draft')||n.closest('form.paper')){
    n.dispatchEvent(new Event('input'));
    if(n.tagName==='SELECT'){n.onchange?.();nodes=[...host.querySelectorAll(fields)]}
   }
  }
  for(const d of host.querySelectorAll('details:not(.module-menu)'))if(page.expanded.includes(d.querySelector('summary')?.textContent))d.open=true;
  focus?.focus({preventScroll:true});
 }
 function snapshot(){
  if(!shown)return null;
  const search=host.querySelector('.adv-results')&&host.querySelector('.adv-line input:not([type])');
  return {...shown,stockTarget:host.querySelector('.stock-panel')?.dataset.item||shown.stockTarget,y:scrollY,fields:readFields(),
   expanded:[...host.querySelectorAll('details[open]:not(.module-menu) summary')].map(n=>n.textContent),
   active:[...host.querySelectorAll('.ag-tabs button')].findIndex(n=>n.getAttribute('aria-pressed')==='true'),
   query:search?.value,sale:host.querySelector('.adv-line input[type=checkbox]')?.checked};
 }
 function remember(){
  const page=snapshot();
  if(page){past.push(page);if(past.length>40)past.shift()}
  future.length=0;
 }
 window.codexStep=forward=>{
  const from=forward?future:past,to=forward?past:future;
  if(document.body.classList.contains('tracking')&&!forward){window.perfection.close();return true}
  if(!from.length||!c)return false;
  const page=from.pop();
  to.push(snapshot());
  ({view,arg,extra,stockTarget,initialSeed}=page);
  if(page.tab===11&&[1,2,3,5].includes(view)&&page.query!=null){arg=page.query;if(view===1)extra=page.sale}
  go(page.tab,page.opTarget,true);
  if(page.editor||page.preview||page.route){
   editor=page.editor&&(s.tasks.find(x=>x.id===page.editor.id)||(!page.existing?page.editor:null));
   preview=page.preview;route=page.route;project=page.project;returnPlan=page.returnPlan;render();
  }
  restoreFields(page);scrollTo(0,page.y);return true;
 };
 function go(n,target=null,restoring=false){
  if(!restoring)remember();
  opTarget=target;
  interacted=false;
  route=null;returnPlan=null;importing=false;tab=n;editor=null;preview=null;confirming='';note='';remote='';aiPrompt='';project='';
  render();scrollTo(0,0);
 }
 function progress(p,rows){
  const total=rows.length,done=rows.filter(x=>x.done).length;
  const line=box(p,'meter');
  el(line,'i').style.width=(total?100*done/total:0)+'%';
  el(p,'span',total===1?(done?t('1 feita','1 done'):t('1 pendente','1 pending')):done+t(' de ',' of ')+total+t(' feitas',' done'),'counter');
 }
 function togglePin(x){
  note='';
  if(!x.pin && pinned(x.day)>=s.pinLimit)note=tab===0&&!s.advancedTasks?t('Desmarque outra estrela para liberar espaço no jogo.','Unpin another task to make room in game.'):limit(x.day);
  else{x.pin=!x.pin;save()}
  render();
 }
 let quickDraft='',quickEdit='',doneOpen=false;
 function viewPicker(p){
  const group=box(p,'task-views');
  group.setAttribute('role','group');
  group.ariaLabel=t('Modo do Diário','Diary mode');
  for(const [advanced,label] of [[false,t('Simples','Simple')],[true,t('Avançado','Advanced')]]){
   const selected=!!s.advancedTasks===advanced;
   const b=btn(group,label,()=>{
    if(selected)return;
    s.advancedTasks=advanced;
    if(!save())return;
    note='';confirming='';render();
   },'',advanced?t('Avançado • agenda, objetivos e automações','Advanced • schedule, goals and automation'):t('Simples • lista de hoje','Simple • today’s list'));
   b.setAttribute('aria-pressed',String(selected));
  }
 }
 function simpleDiary(){
  const top=box(host,'top');
  btn(top,'‹ {{1}}',()=>go(-1));
  el(top,'h2',title);
  viewPicker(top);
  const rows=due(),pending=rows.filter(x=>!x.done),done=rows.filter(x=>x.done);
  const head=box(host,'line quick-heading');
  el(head,'strong',tabs[0]);
  if(rows.length)progress(head,rows);
  const current=rows.find(x=>x.id===quickEdit);
  if(!current)quickEdit='';
  const form=el(host,'form',null,'quick-add');
  const text=el(form,'input');
  text.maxLength=320;text.required=true;text.autocomplete='off';
  text.placeholder=t('O que você quer fazer hoje?','What do you want to do today?');
  text.ariaLabel=current?t('Editar tarefa','Edit task'):t('Nova tarefa','New task');
  text.value=current?quickName:quickDraft;
  const send=el(form,'button',current?t('Salvar','Save'):t('Adicionar','Add'),'primary');
  send.type='submit';
  text.oninput=()=>{if(current)quickName=text.value;else quickDraft=text.value;send.disabled=!text.value.trim()};
  text.oninput();
  function reset(){quickEdit='';confirming='';note='';render();host.querySelector('.quick-add input').focus()}
  if(current){
   btn(form,t('Cancelar','Cancel'),reset);
   btn(form,t('Excluir','Delete'),e=>{
    if(confirming!==current.id){confirming=current.id;e.currentTarget.textContent=t('Confirmar exclusão','Confirm deletion');return}
    s.tasks.splice(s.tasks.indexOf(current),1);
    if(save())reset();else render();
   },'delete');
  }
  const warning=box(host,'warning',note);warning.setAttribute('role','status');
  form.onsubmit=e=>{
   e.preventDefault();
   const title=text.value.trim();
   if(!title)return;
   if(current)current.title=title;
   else{
    if(s.tasks.length>=300){warning.textContent=t('Você chegou a 300 tarefas. Exclua uma para adicionar outra.','You have 300 tasks. Delete one to add another.');return}
    s.tasks.unshift(make({title,pin:!!s.hud&&pinned()<s.pinLimit}));
   }
   if(!save()){render();return}
   if(!current)quickDraft='';
   reset();
  };
  if(!pending.length)box(host,'empty',done.length?t('Tudo feito por hoje!','All done for today!'):t('Sua lista está vazia. Escreva uma tarefa acima.','Your list is empty. Add a task above.'));
  else box(host,'sub legend',t('Marque ao concluir. Clique no nome para editar ou na estrela para mostrar no jogo.','Check to finish. Click the name to edit or the star to show in game.'));
  for(const x of pending)task(host,x,true);
  if(done.length){
   const fold=el(host,'details',null,'quick-done');
   el(fold,'summary',tabs[3]+' ('+done.length+')');
   fold.open=doneOpen;
   fold.ontoggle=()=>{if(fold.isConnected)doneOpen=fold.open};
   for(const x of done)task(fold,x,true);
  }
  const later=s.tasks.filter(x=>!x.done&&x.day>c.today).length;
  if(later)btn(host,t('Ver agenda','View schedule')+' ('+later+')',()=>go(1),'quick-later');
 }
 let quickName='';
 function task(p,x,simple=false){
  const line=box(p,'entry'+(x.done?' checked':''));
  btn(line,x.done?'✓':'',()=>{
   note='';x.done=!x.done;x.finished=x.done?c.today:0;
   x.manual=false;if(!x.done && x.kind){x.start=-1;x.value=0;note=t('O acompanhamento será retomado ao voltar ao jogo.','Tracking resumes when you return to the game.')}
   save();render();
  },'tick',(x.done?t('Reabrir','Reopen'):t('Concluir','Complete'))+' · '+x.title);
  const text=btn(line,'',()=>{
   if(simple){
    quickEdit=x.id;quickName=x.title;confirming='';note='';render();
    const f=host.querySelector('.quick-add input');f.focus();f.select();return;
   }
   editor=x;note='';render()
  },'tasktext',t('Editar tarefa · ','Edit task · ')+x.title);
  el(text,'span',x.title);
  if(simple){
   if(!x.done){
    if(x.day<c.today)el(text,'small',day(x.day));
    if(s.hud)btn(line,x.pin?'★':'☆',()=>togglePin(x),'pin'+(x.pin?' active':''),(x.pin?t('Desfixar','Unpin'):t('Mostrar na tela do jogo','Pin to HUD'))+' · '+x.title).setAttribute('aria-pressed',String(x.pin));
   }
   return;
  }
  const info=[x.project,day(x.day),x.pin&&active(x)&&!onHud.has(x)?t("Aguardando espaço na tela do jogo","Waiting for HUD"):"",x.repeat===1?t('Diária','Daily'):x.repeat===7?t('Semanal','Weekly'):'',
   x.kind?(x.manual?names['']:names[x.kind]||x.kind)+(x.goal>1?' '+Math.min(x.goal,x.value)+'/'+x.goal:''):''].filter(Boolean);
  el(text,'small',info.join('   •   '));
  if(x.hint&&!x.done)el(text,'small',x.hint);
  if(!x.done&&x.key&&(c.goals?.social?.[x.key]||c.goals?.stock?.[x.key]?.some(s=>s[2])||c.goals?.atlas?.some(p=>p.key===x.key)))
   btn(line,t('Mapa','Map'),()=>openAdvisor(9,x.key),'task-map',t('Ver no mapa · ','View on map · ')+x.title);
  if(!x.done||x.finished===c.today||x.pin)btn(line,x.pin?'★':'☆',()=>togglePin(x),'pin'+(x.pin?' active':''),(x.pin?t('Desfixar','Unpin'):t('Mostrar na tela do jogo','Pin to HUD'))+' · '+x.title);
  if(!x.done)btn(line,t('Adiar','Defer'),()=>{x.day=Math.max(c.today,x.day)+1;note=t('Adiada para ','Moved to ')+projects.calendar(x.day);save();render()},'postpone',t('Adiar um dia · ','Postpone one day · ')+x.title);
 }
 function edit(){
  const x=editor,existing=s.tasks.includes(x);
  const form=el(host,'form',null,'paper');
  el(form,'h2',existing?t('Editar tarefa','Edit task'):t('Nova tarefa','New task'));
  const text=field(form,t('Tarefa','Task'),x.title);text.required=true;text.placeholder=t('Ex. Pescar 5 peixes','e.g. Catch 5 fish');
  if(x.hint)box(form,'sub',x.hint);
  const a=box(form,'grid');
  const group=field(a,t('Objetivo (opcional)','Project (optional)'),x.project,80);
  const days=field(a,t('Dias a partir de hoje','Days from today'),Math.max(0,x.day-c.today));days.type='number';days.min=0;days.max=9999;days.required=true;
  const when=el(days.parentNode,'small');
  days.oninput=()=>{when.textContent=days.validity.valid?day(c.today+Number(days.value))+' • '+projects.calendar(c.today+Number(days.value)):t('Digite um número de dias.','Enter a number of days.')};
  days.oninput();
  const dates=box(a,'edit-when');
  days.parentNode.after(dates);
  for(const [n,label] of [[0,t('Hoje','Today')],[1,t('Amanhã','Tomorrow')]]){
   btn(dates,label,()=>{days.value=n;days.oninput()});
  }
  const repeat=select(a,t('Repetir','Repeat'),[[0,t('Uma vez','Once')],[1,t('Todo dia','Daily')],[7,t('Toda semana','Weekly')]],x.repeat);
  const b=box(form,'grid');
  const type=select(b,t('Como acompanhar','Track by'),Object.entries(names).filter(([k])=>!['perfect','bundle','slot','museum','construction'].includes(k)||x.kind===k),x.kind);
  const target=box(b,''), qty=field(b,t('Quantidade','Quantity'),x.goal);qty.type='number';qty.min=1;qty.max=999999999;qty.required=true;
  const help=box(form,'sub');
  let key;
  function fields(k){
   target.replaceChildren();key=null;
   const items=options(c,type.value);
   target.hidden=!items.length;
   if(items.length)key=select(target,t('Alvo','Target'),items.slice().sort((a,b)=>a[1].localeCompare(b[1])),k||items[0][0]);
   qty.parentNode.hidden=!type.value || ['gift','building','perfect','bundle','slot','museum','construction'].includes(type.value);
   if(type.value==='gift'||type.value==='building')qty.value=1;
   if(!type.value)qty.value=1;
   help.textContent=['fish','species','kills','forage','plant','craft','cook'].includes(type.value)?
    t('A contagem começa quando a tarefa fica ativa.','Counts new actions after activation.'):type.value?
    t('Usa o progresso atual da partida.','Uses current game progress.'):t('Marque a tarefa ao terminar ou use “Detectar pelo texto” para tentar acompanhar pelo jogo.','Check it off yourself or use “Detect from text” to find an automatic rule.');
  }
  fields(x.key);type.onchange=()=>fields('');
  const controls=box(form,'line');
  btn(controls,t('Detectar pelo texto','Detect from text'),()=>{
   const auto=detect(c,text.value);type.value=auto.kind;qty.value=auto.goal;fields(auto.key);
  });
  const pin=check(controls,t('Mostrar na tela do jogo','Pin to HUD'),x.pin);
  const actions=box(form,'line');
  const alert=box(form,'warning');
  el(actions,'button',t('Salvar','Save'),'primary').type='submit';
  btn(actions,t('Cancelar','Cancel'),()=>{editor=null;confirming='';render()});
  if(existing)btn(actions,confirming===x.id?t('Confirmar exclusão','Confirm deletion'):t('Excluir','Delete'),e=>{
   if(confirming!==x.id){confirming=x.id;e.currentTarget.textContent=t('Confirmar exclusão','Confirm deletion');return}
   s.tasks.splice(s.tasks.findIndex(t=>t.id===x.id),1);if(!save())return;editor=null;confirming='';render();
  },'delete');
  form.onsubmit=e=>{
   e.preventDefault();
   if(!text.value.trim())return;
   const targetDay=c.today+Number(days.value);
   if(pin.checked && (!x.pin || Math.max(c.today,x.day)!==targetDay) && pinned(targetDay,x)>=s.pinLimit){
    alert.textContent=limit(targetDay);return;
   }
   if(!existing && s.tasks.length>=300){alert.textContent=t('Limite de 300 tarefas.','300 tasks maximum.');return}
   const id=['perfect','bundle','slot','museum','construction'].includes(type.value)?x.key:key?.value||'';
   if(key&&!id){alert.textContent=t('Escolha um alvo.','Choose a target.');return}
   const next={...x};
   if(type.value!==x.kind||id!==x.key){next.start=-1;next.value=0}
   Object.assign(next,{manual:false,title:text.value.trim(),project:group.value.trim(),repeat:+repeat.value,day:c.today+Number(days.value),
    kind:type.value,key:id,goal:['perfect','bundle','slot','museum','construction'].includes(type.value)?x.goal:+qty.value,pin:pin.checked});
   if(!existing)s.tasks.push(next);else s.tasks[s.tasks.findIndex(t=>t.id===x.id)]=next;
   if(!save())return;
   shown.editor=null;go(next.done?3:next.day>c.today?1:0);
  };
  text.focus();
 }
 function suggestions(list,group='',previous=null){
  returnPlan=previous;
  route=null;importing=false;tab=4;editor=null;preview=list;project=group.slice(0,80);note='';remote='';aiPrompt='';render();
 }
 function review(){
  const p=box(host,'paper');
  if(!preview.length){
   box(p,'sub',t('Nenhuma sugestão nova. Ajuste o pedido ou adicione uma tarefa manual.','No new suggestions. Change the request or add a task.'));
   btn(p,t('Voltar','Back'),()=>go(4));return;
  }
  el(p,'h2',t('Revise o plano','Review plan'));
  const moving=preview[0].move;
  const listed=new Set([...preview,...s.tasks.filter(x=>!x.done&&x.day<=c.today)].map(x=>norm(x.title)));
  const missed=c.quests.filter(q=>q.days===1&&!listed.has(norm(q.title)));
  if(!moving&&missed.length)box(p,'warning',t('Também vencem hoje • ','Also due today • ')+missed.map(q=>q.title).join(', '));
  box(p,'sub',t('Desmarque o que não quiser. Escolha quando fazer cada tarefa e confirme no fim da lista.','Uncheck anything you want to skip. Choose a day for each task and confirm below.'));
  const group=moving?null:field(p,t('Nome do objetivo (opcional)','Goal name (optional)'),project,80);
  const rows=preview.map(x=>{
   const line=box(p,'draft');
   const accept=check(line,'',true);
   const text=field(line,'',x.title);text.title=x.title;
   const delta=field(line,'',Math.max(0,(x.day??c.today)-c.today));delta.type='number';delta.min=0;delta.max=999;delta.required=true;delta.step=1;delta.title=t('Dias a partir de hoje','Days from today');
   const timing=el(line,'span','','draft-day');
   const offset=()=>Number(delta.value);
   const shortcuts=box(line,'draft-when');
   for(const [n,label] of [[0,t('Hoje','Today')],[1,t('Amanhã','Tomorrow')]]){
    btn(shortcuts,label,()=>{delta.value=n;delta.dispatchEvent(new Event('input',{bubbles:true}))});
   }
   const summary=el(shortcuts,'small','','draft-date');
   function update(){
    const rule=text.value===x.title||['slot','museum','perfect','construction'].includes(x.kind)?x:detect(c,text.value);
    const target=rule.key&&['species','item','gift','craft','cook','building','hearts'].includes(rule.kind)?options(c,rule.kind).find(([id])=>id===rule.key)?.[1]:'';
    if(!delta.validity.valid){
     summary.textContent=t('Use um número inteiro de 0 a 999 dias.','Enter a whole number from 0 to 999 days.');
     delta.setAttribute('aria-invalid','true');return;
    }
    delta.removeAttribute('aria-invalid');
    timing.textContent=offset()===1?t('dia','day'):t('dias','days');
    summary.textContent=day(c.today+offset())+' · '+projects.calendar(c.today+offset())+' • '+(names[rule.kind]&&rule.kind?names[rule.kind]:t('Marque ao terminar','Check off when done'))+(target?' • '+target:'')+(rule.goal>1?' • '+rule.goal:'');
   }
   if(x.hint)el(line,'small',x.hint,'full-task');
   if(x.priority<=1||x.deadline!=null){
    const caution=el(line,'small','','full-task');
    const warn=()=>{caution.textContent=c.today+Number(delta.value)>(x.deadline??x.day)
     ?t('Atenção • data após o prazo previsto','Warning • date past expected deadline'):''};
    delta.addEventListener('input',warn);warn();
   }
   if(!x.hint&&text.value.length>58){
    const full=el(line,'small',text.value,'full-task');text.oninput=()=>full.textContent=text.value;
   }
   update();if(x.repeat===7)el(line,'small',t('Semanal','Weekly'));text.onchange=update;delta.oninput=update;delta.setAttribute('aria-label',delta.title+' • '+x.title);accept.setAttribute('aria-label',x.title);
   return {x,accept,text,offset,delta};
  });
  const pin=moving?null:check(p,t('Mostrar no jogo enquanto houver espaço','Pin to available HUD slots'),true);
  const actions=box(p,'line');
  btn(actions,moving?t('Reagendar','Reschedule'):t('Adicionar selecionadas','Add selected'),()=>{
   const invalid=rows.find(r=>r.accept.checked&&!r.delta.validity.valid);
   if(invalid){invalid.delta.oninput();invalid.delta.focus();return}
   let count=0,duplicates=0,full=0,unpinned=0;
   for(const {x,accept,text,offset} of rows){
    if(!accept.checked||!text.value.trim())continue;
    const day=c.today+offset();
    if(moving){
     const old=s.tasks.find(y=>y.id===x.id);
     if(old){old.day=day;old.title=text.value.trim();count++}
    }else{
     if(s.tasks.length>=300){full++;continue}
     const rule=text.value===x.title||['slot','museum','perfect','construction'].includes(x.kind)?x:detect(c,text.value);
     if(s.tasks.some(y=>!y.done && (['slot','museum','perfect','construction'].includes(rule.kind)?y.kind===rule.kind&&y.key===rule.key:norm(y.title)===norm(text.value)))){duplicates++;continue}
     const star=pin.checked&&pinned(day)<s.pinLimit;
     if(pin.checked&&!star)unpinned++;
     // Keep only the tracking fields, never the planner's ranking or candidate metadata.
     const {kind='',key='',goal=1,value=0,hint=''}=rule;
     s.tasks.push(make({kind,key,goal,value,hint,repeat:x.repeat||0,title:text.value.trim(),day,project:group.value.trim()||x.project||'',pin:star}));count++;
    }
   }
   const details=[
    duplicates?t('Já estavam na Agenda','Already scheduled')+' • '+duplicates:'',
    full?t('Limite de 300 tarefas atingido. Remova tarefas antigas para adicionar as restantes.','300 task limit reached. Remove old tasks to add the rest.'):'',
    unpinned?t('Sem vaga no painel','No free panel slot')+' • '+unpinned+t('. Altere o limite em Ajustes.','. Change the limit in Settings.'):''
   ].filter(Boolean);
   if(!count){
    const warn=p.querySelector('.warning')||box(p,'warning');
    warn.textContent=details.join(' · ')||t('Selecione pelo menos uma tarefa com título.','Select at least one named task.');
    warn.scrollIntoView({block:'nearest'});return;
   }
   if(!save())return;
   shown.preview=null;go(1);note=[(moving?t('Reagendadas','Rescheduled'):t('Adicionadas à Agenda','Added to schedule'))+' • '+count,...details].join(' · ');render();
  },'primary');
  if(returnPlan)btn(actions,t('‹ Voltar à seleção','‹ Back to selection'),()=>{route=returnPlan;preview=null;render();scrollTo(0,0)},'reselect');
  else btn(actions,t('Voltar ao Planejador','Back to Planner'),()=>go(4));
 }
 function showProject(){
  const {rows,project,progress,message}=route;
  const panel=box(host,'paper route');
  const top=box(panel,'plan-head');
  el(top,'h2',project);
  btn(top,t('‹ Voltar','‹ Back'),()=>go(4),'back');
  box(panel,'meta',[progress,c.goals?.greenhouse?t('Estufa disponível','Greenhouse available'):''].filter(Boolean).join(' • '));
  if(message)box(panel,'sub',message);
  if(!rows.length){
   if(!message)box(panel,'empty',t('Nenhuma nova pendência.','No new tasks.'));
   return;
  }
  const filters=box(panel,'filters');
  const view=choice(filters,t('Mostrar','Show'),[t('Plano completo','Full plan'),t('Selecionadas','Selected'),t('Prontas para entregar','Ready to deliver'),t('Para depois','Later'),t('Alternativas','Alternatives')],0);
  const search=field(filters,t('Buscar','Search'));
  search.placeholder=t('Item ou grupo','Item or group');
  const actions=box(panel,'line');
  const review=btn(actions,'',()=>{
   const selected=rows.filter(x=>x.selected).map(x=>{
    const {hint,rank,group,optional,selected,wiki,source,bundle,needed,...task}=x;
    return {...task,hint:hint.slice(0,300)};
   });
   if(selected.length){Object.assign(route,{page,filter:view.value,query:search.value});suggestions(selected,project,route);scrollTo(0,0)}
  },'primary');
  btn(actions,t('Limpar seleção','Clear selection'),()=>{rows.forEach(x=>x.selected=false);refresh()});
  const list=box(panel,'route-list');
  const footer=box(panel,'line pager');
  let page=route.page||0;view.value=route.filter||'0';search.value=route.query||'';
  function refresh(){
   const selected=rows.filter(x=>x.selected).length;
   review.textContent=t('Revisar tarefas','Review tasks')+' ('+selected+')';
   review.disabled=!selected;
   const q=norm(search.value);
   const filtered=rows.filter(x=>(!q||norm([x.title,x.hint,x.group,x.bundle].join(' ')).includes(q))&&
    [true,x.selected,x.rank===0,x.day>c.today,!!x.optional][+view.value]);
   list.replaceChildren();footer.replaceChildren();
   if(!filtered.length)box(list,'empty',t('Nenhum item neste filtro.','No matches.'));
   const pages=Math.ceil(filtered.length/8);
   page=Math.max(0,Math.min(page,pages-1));
   for(const x of filtered.slice(page*8,page*8+8)){
    const row=box(list,'route-row'+(x.selected?' picked':''));
    const name=check(row,x.title,x.selected);
    name.onchange=()=>{
     x.selected=name.checked;
     if(x.selected && x.bundle!=null){
      const others=rows.filter(y=>y!==x&&y.selected&&y.bundle===x.bundle);
      if(others.length>=x.needed)others.at(-1).selected=false;
     }
     refresh();
    };
    const tag=x.day>c.today?window.projects.calendar(x.day):x.rank===0?t('Pronto','Ready'):x.optional?t('Alternativa','Alternative'):x.group;
    el(row,'span',tag,'route-tag');
    box(row,'sub',x.hint);
    if(x.wiki){
     const wiki=el(row,'a','Wiki ↗');
     wiki.href='{{origin}}mediawiki/index.php?search='+encodeURIComponent(x.wiki)+'&go=Go';
    }
   }
   if(pages>1){
    btn(footer,t('‹ Anterior','‹ Previous'),()=>{page--;refresh();filters.scrollIntoView()}).disabled=page===0;
    el(footer,'span',(page+1)+' / '+pages);
    btn(footer,t('Próxima ›','Next ›'),()=>{page++;refresh();filters.scrollIntoView()}).disabled=page===pages-1;
   }
  }
  search.oninput=view.onchange=()=>{page=0;refresh()};refresh();
 }
 function assistant(){
  if(route)return showProject();
  if(preview)return review();
  const p=box(host,'paper planner');
  const back=()=>{draftBrief=null;importing=false;aiPrompt='';note='';render()};
  if(importing){
   el(p,'h2',t('Importar tarefas','Import tasks'));
   btn(p,t('Usar a última resposta da coruja','Use the Owl’s last reply'),()=>post('import'),'last-reply');
   const label=el(p,'label',t('Ou cole uma tarefa por linha','Or paste one task per line'));
   const lines=el(label,'textarea',null,'pasted');
   lines.placeholder=t('Pescar 3 peixes\nVisitar o museu','Catch 3 fish\nVisit the museum');
   lines.value=remote;lines.maxLength=4000;
   const actions=box(p,'line');
   btn(actions,t('‹ Voltar','‹ Back'),back,'back');
   const next=btn(actions,t('Revisar lista','Review list'),()=>window.importPlan(lines.value),'primary');
   lines.oninput=()=>{remote=lines.value;next.disabled=!remote.trim()};
   lines.oninput();
   return;
  }
  if(aiPrompt){
   el(p,'h2',t('Revisar pedido à coruja','Review Owl request'));
   box(p,'sub',t('A consulta é online. Remova os dados que não quiser compartilhar antes de enviar.','This request goes online. Remove anything you don’t want to share before sending.'));
   const text=el(p,'textarea',null,'request');
   text.ariaLabel=t('Pedido e dados da fazenda','Request and farm details');
   text.maxLength=3950;text.value=aiPrompt.slice(0,3950);
   const actions=box(p,'line');
   btn(actions,t('‹ Voltar','‹ Back'),back,'back');
   const send=btn(actions,t('Enviar à coruja','Send to Owl'),()=>{
    if(!text.value.trim())return;
    sentBrief=draftBrief;draftBrief=null;
    post('ask|'+text.value);note=t('A coruja está preparando seu plano. Você poderá revisar as tarefas antes de adicionar.','The Owl is preparing a plan. You can review tasks before adding them.');aiPrompt='';render();
   },'primary');
   text.oninput=()=>{aiPrompt=text.value;send.disabled=!text.value.trim()};
   return;
  }
  const heading=box(p,'plan-head');
  const question=el(heading,'h2',t('O que você quer fazer?','What would you like to do?'));
  question.id='plan-question';
  const mode=choice(heading,t('Tarefas por dia','Tasks per day'),modes.map((m,i)=>[3,5,8][i]+' · '+m),s.mode);
  mode.onchange=()=>{s.mode=+mode.value;save()};
  const prompt=el(p,'textarea',null,'goal');
  prompt.setAttribute('aria-labelledby',question.id);
  prompt.maxLength=600;prompt.value=input;
  prompt.placeholder=t('Escreva seu objetivo ou escolha uma sugestão abaixo','Describe a goal or choose a suggestion below');
  const shortcuts=box(p,'shortcuts');
  const phrases=[t('Planejar o dia','Plan today'),t('Organizar a semana','Plan my week'),t('Reorganizar para amanhã','Reschedule for tomorrow'),t('Perfeição','Perfection'),projects.name('center'),projects.name('museum')];
  const chips=phrases.map((phrase,i)=>btn(shortcuts,[t('Hoje','Today'),t('Semana','Week'),t('Adiar para amanhã','Move to tomorrow'),t('Perfeição','Perfection'),projects.name('center'),projects.name('museum')][i],()=>{
   prompt.value=phrase;prompt.oninput();
  },'chip'));
  const more=el(shortcuts,'select');
  more.setAttribute('aria-label',t('Outros objetivos','Other goals'));
  for(const label of [t('Outros objetivos','Other goals'),t('Pesca','Fishing'),t('Amizades','Friendships'),t('Culinária','Cooking'),t('Artesanato','Crafting'),t('Guilda','Guild')])more.add(new Option(label,label));
  more.onchange=()=>{if(more.selectedIndex>0){prompt.value=more.value;prompt.oninput()}};
  prompt.oninput=()=>{
   input=prompt.value;
   more.selectedIndex=Math.max(0,[...more.options].findIndex(x=>x.value===input.trim()));
   chips.forEach((b,i)=>b.setAttribute('aria-pressed',String(input.trim()===phrases[i])));
  };
  prompt.oninput();
  const amount=box(p,'sub pace');
  const explain=()=>amount.textContent=t('Até ','Up to ')+[3,5,8][s.mode]+t(' sugestões por dia. Você escolhe o que entra no Diário.',' daily suggestions. You choose what goes into the diary.');
  explain();mode.addEventListener('change',explain);

  const actions=box(p,'plan-actions');
  const local=btn(actions,t('Planejar sem internet','Plan offline'),()=>{
   const answer=advisor.intent(c,input);
   if(answer&&c.goals?.catalog){openAdvisor(...answer);return}
   const id=projects.identify(input);
   if(id){route=projects.build(c,id);note='';render();scrollTo(0,0)}
   else suggestions(plan(c,input.trim()),input.trim());
  },'primary');
  const online=btn(actions,t('Pedir à coruja','Ask the Owl'),()=>{
   const id=projects.identify(input);
   draftBrief=id?projects.brief(c,id,input.trim()):window.farmPlans?.brief(c,farmPlans.identify(input||"today"),input.trim());
   if(draftBrief){
    if(!draftBrief.cards.size){
     route=draftBrief.plan;draftBrief=null;
     note=t('Não há ações imediatas para a coruja ordenar. Confira o plano local.','No immediate actions for the Owl to rank. Check the local plan.');
    }else{
     aiPrompt=draftBrief.prompt;
     note=t('A coruja escolhe entre ações verificadas. O Diário mantém as datas e acompanha o progresso.','The Owl ranks verified actions. The diary keeps the dates and tracks progress.');
    }
    render();scrollTo(0,0);return;
   }
   const goals=window.perfection.data?.goals.map(g=>(window.perfection.names[g.id]||g.id)+' '+g.current+'/'+g.total).join(', ');
   const summary=[c.date,Math.floor(c.time/100)+'h'+String(c.time%100).padStart(2,'0'),weather(),luck(),c.money+'g',t('Colheitas','Ripe')+' '+c.ripe,t('Máquinas','Machines')+' '+c.machines,
    t('Mochila','Backpack')+' '+(c.bag||[]).slice(0,8).map(i=>i.Stack+'× '+i.DisplayName).join(', '),
    t('Missões','Quests')+' '+c.quests.slice(0,4).map(q=>q.title).join(', '),c.birthday||'',
    t('Tarefas em aberto','Open tasks')+' '+s.tasks.filter(x=>!x.done).length,goals].join(' • ');
   const limits=c.goals?[
    !c.goals.canRead&&!c.goals.joja?t('Conjuntos bloqueados. Apenas separar itens até ler o texto dos Junimos.','Bundles locked. Save items until Junimo text is readable.'):'',
    c.today<4&&!c.mine?t('Minas fechadas até 5 da primavera.','Mines closed until Spring 5.'):'',
    c.today===0&&!c.hasRod?t('Sem vara. Willy envia carta amanhã.','No rod. Willy sends a letter tomorrow.'):''
   ].filter(Boolean).join(' '):'';
   const farm=c.goals?[projects.calendar(c.today),t('Minas','Mines')+' '+c.mine,c.goals.greenhouse?t('Estufa disponível','Greenhouse available'):t('Sem estufa','No greenhouse'),c.goals.structures.join(', ')].join(' • '):'';
   aiPrompt=[input.trim()||t('Planeje o dia','Plan my day'),summary.slice(0,850),farm.slice(0,210),limits,modes[s.mode],
    t('Use só os itens confirmados na mochila ou nos baús. Não presuma que metas ou possíveis achados já foram obtidos. Uma ação por linha, até 95 caracteres.','Use only confirmed inventory or chest items. Goals and possible finds are not owned. One action per line, up to 95 characters.'),
    t('Proponha até ','Suggest up to ')+[3,5,8][s.mode]+t(' tarefas curtas para Stardew Valley. Responda somente com uma linha por tarefa, sem introdução. Cada linha começa com dias a partir de hoje, | e a tarefa.',' short Stardew Valley tasks. Respond only with one task per line. Start each line with days from today, | and the task.')].filter(Boolean).join('\n\n');

   note='';render();
  });
  el(local,'span',t('Usa os dados do jogo • Offline','Uses game data • Offline'));
  el(online,'span',t('Revise antes de enviar • Online','Review before sending • Online'));
  const bottom=box(p,'plan-bottom');
  btn(bottom,t('Importar lista ou resposta da coruja  ›','Import a list or Owl reply  ›'),()=>{note='';importing=true;render()},'import-link');
 }
 window.codexHome=()=>{
  window.perfection?.close();
  document.querySelector('#shelf').open=false;
  const help=document.querySelector('#how');
  help.hidden=true;help.previousElementSibling.setAttribute('aria-expanded','false');
  go(-1);
 };
 window.openStock=key=>{if(c){window.perfection?.close();stockTarget=key;go(7)}};
 window.openDiary=()=>{if(c){window.perfection.close();go(0)}};
 window.resolveProjectReply=value=>{
  if(!sentBrief||!c)return null;
  const selection=sentBrief;sentBrief=null;
  checkedPlan=(selection.plan.scope?farmPlans:projects).resolve(selection,value,c.today);
  if(!checkedPlan.tasks.length){
   if(tab===4&&!preview&&!route&&!editor){
    note=t('Não consegui conferir a resposta da coruja. Veja as opções locais antes de adicionar.','Could not verify the Owl’s answer. Review the local options before adding.');
    if(selection.plan.scope)suggestions(selection.plan.rows.slice(0,selection.plan.limit),selection.plan.project);
    else route=selection.plan;
    render();
   }
   return t('Resposta não confirmada. Consulte o plano local no Diário.','Unverified reply. Check the local plan in the diary.');
  }
  checkedPlan.message=[selection.plan.progress,selection.plan.message].filter(Boolean).join(' • ');
  return checkedPlan.text;
 };
 window.offerPlan=value=>{
  if(tab!==4||preview||editor||route||aiPrompt||!c)return;
  if(checkedPlan?.text===value)return window.importPlan(value);
  const lines=window.planner.readTasks(value,true);
  if(lines.length)window.importPlan(lines.map(x=>x.offset+' | '+x.title).join('\n'));
  else{importing=true;remote=value.slice(0,4000);note=t('Revise o texto da coruja.','Check the Owl’s reply.');render()}
 };
 window.importPlan=value=>{
  if(!c)return;
  if(tab!==4){window.perfection.close();go(4)}
  if(checkedPlan?.text===value && checkedPlan.tasks.length){
   suggestions(checkedPlan.tasks,checkedPlan.tasks[0].project);
   note=checkedPlan.message;render();return;
  }
  const hasDates=window.planner.readTasks(value,true).length>0;
  const list=window.planner.readTasks(value,hasDates&&!importing)
   .map(({title,offset})=>({title,day:c.today+offset,...detect(c,title)}));
  if(!list.length){note=t('Aguarde a resposta ou cole o texto aqui.','Select a reply or paste it here.');render();return}
  suggestions(list,importing?'':input.length>48?t("Plano da coruja","Owl plan"):input);
 };
 function settings(){
  const p=box(host,'paper');el(p,'h2',t('Painel no jogo','In-game panel'));
  const grid=box(p,'grid');
  const display=choice(grid,t('Exibir painel','Show panel'),[t('Oculto','Hidden'),t('Aberto','Open'),t('Minimizado','Minimized')],s.hud);
  const pos=choice(grid,t('Posição','Position'),[t('Superior esquerdo','Top left'),t('Superior direito','Top right'),t('Inferior esquerdo','Bottom left'),t('Inferior direito','Bottom right')],s.corner);
  const slots=select(grid,t('Limite de tarefas na tela','HUD task limit'),Array.from({length:10},(_,i)=>[i+1,String(i+1)]),s.pinLimit);
  slots.className='pin-limit';
  const opacity=field(grid,t('Opacidade','Opacity'),s.alpha);opacity.type='range';opacity.min=40;opacity.max=100;
  const previewOpacity=()=>opacity.parentNode.firstChild.textContent=t('Opacidade','Opacity')+' • '+opacity.value+'%';
  opacity.oninput=previewOpacity;previewOpacity();
  box(p,'sub',t('O painel aparece quando há tarefas com ★ para hoje. Clique na coruja para abrir o Diário ou no título para recolher o painel.','The panel appears when tasks are starred for today. Click the owl to open the diary or the heading to collapse the panel.'));
  const notify=check(p,t('Lembrete pela manhã e avisos de conclusão','Morning reminder and completion alerts'),s.notify);
  box(p,'sub',t('O limite vale por dia. As tarefas futuras não ocupam vagas hoje. Se reduzir o limite, as estrelas extras ficam na fila.','The limit applies per day. Future tasks do not take up slots today. Lowering the limit keeps extra stars in the queue.'));
  btn(p,t('Salvar','Save'),()=>{Object.assign(s,{pinLimit:+slots.value,hud:+display.value,corner:+pos.value,alpha:+opacity.value,notify:notify.checked});if(save())go(0)},'primary');
  const count=s.tasks.length;
  if(!count)return;
  const manage=box(host,'paper clear-tasks');
  function ready(){
   manage.replaceChildren();
   el(manage,'h2',t('Tarefas do diário','Diary tasks')+' • '+s.tasks.length);
   const actions=box(manage,'line');
   btn(actions,t('Apagar todas as tarefas','Delete all tasks'),confirmClear,'delete');
  }
  function confirmClear(){
   manage.replaceChildren();
   el(manage,'h2',t('Apagar todas as tarefas?','Delete all tasks?'));
   box(manage,'warning',t('Total de tarefas neste diário','Total tasks in this diary')+' • '+count);
   box(manage,'sub',t('Inclui as tarefas agendadas, recorrentes, concluídas e fixadas na tela do jogo. Seus ajustes e o progresso da fazenda serão mantidos.','Includes scheduled, repeating, completed and pinned tasks. Your settings and farm progress will be kept.'));
   const actions=box(manage,'line');
   const cancel=btn(actions,t('Cancelar','Cancel'),ready,'primary');
   btn(actions,t('Confirmar exclusão','Confirm deletion'),()=>{
    const previous=s.tasks;
    s.tasks=[];
    if(!save())return;
    manage.replaceChildren();
    box(manage,'sub',t('Todas as tarefas foram apagadas.','All tasks were deleted.'));
    btn(manage,t('Desfazer','Undo'),()=>{s.tasks=previous;if(save())ready()},'undo').focus();
   },'delete');
   cancel.focus();
  }
  ready();
 }
 const weather=()=>c.rain?t('Chuva','Rain'):c.snow?t('Neve','Snow'):t('Sem chuva','Dry');
 const luck=()=>t('Sorte ','Luck ')+(c.luck>.025?t('boa','good'):c.luck<-.025?t('baixa','low'):t('neutra','neutral'));
 let interacted=false;
 host.addEventListener('input',()=>{interacted=true});
 host.addEventListener('change',()=>{interacted=true});
 host.addEventListener('click',e=>{if(e.target.closest('.ag-tabs,.stock-panel,.ops-page,.ag-panel,.adv-map'))interacted=true},true);
 let view=0,arg='',extra,waiting=false,deferred=null,editedAt=0;
 let owlTarget=null;
 window.owlReply=value=>{
  owlTarget=null;
  const answer=window.localOwl(value);
  if(!answer)return null;
  return {text:answer,local:true,target:owlTarget};
 };
 window.localOwl=value=>{
  if(!c)return null;
  const q=norm(value);
  if(/centro comunitario|community center/.test(q)){
   const list=projects.build(c,'center');
   return (list?.rows||[]).slice(0,4).map(x=>x.title).join('\n')||t('Confira o Centro no Menu da fazenda.','Check the Center in your farm menu.');
  }
  const item=[...(c.items||[])].filter(([,name])=>name.length>=3&&q.includes(norm(name))).sort((a,b)=>b[1].length-a[1].length)[0];
  const result=advisor.intent(c,value)||(/amizade|friendship/.test(q)?[2]:/hoje|today|amanha|tomorrow/.test(q)?[0]:[1,item?.[1]||value]);
  if(result[0]===1&&item){result[1]=item[1];result[2]=false}
  // Never navigate or mutate the active form to answer a side-panel question.
  const pane=document.createElement('div');
  const [id,term='',option]=result;
  if(!c.goals?.catalog||!c.operations)return t('Atualize a fazenda para consultar esses dados.','Refresh the farm to load these details.');
  const noop=()=>{};
  advisor.render(pane,c,id,term,option,{el,btn,box,check,field,select,weather:weather(),luck:luck(),go:noop,open:noop,action:noop,review:noop,save:noop,stock:noop,plan:noop});
  const cards=[...pane.querySelectorAll('.adv-card')];
  owlTarget={view:id,term,caption:advisor.labels[id]};
  if(id===4){
   const missing=[...pane.querySelectorAll('.adv-card .adv-detail')].map(x=>x.textContent).filter(x=>x.startsWith('! '));
   return missing.length?t('Para as minas, confira a mochila. Você tem / sugestão','For the mines, check your bag. Packed / suggested')+'\n'+missing.map(x=>'• '+x.slice(2)).join('\n'):t('O kit básico está pronto. Confira a sorte antes de sair.','Basic kit ready. Check your luck before leaving.');
  }
  if(id===2&&cards.length){
   const person=cards.find(b=>b.dataset.gift)||cards.find(b=>b.dataset.talk==='yes')||cards[0];
   const who=person.dataset.person;
   owlTarget.term=who;
   return (person.dataset.talk==='yes'?t('Converse hoje com ','Talk today to ')+who+'. ':who+' · ')+(person.dataset.gift?t('Você pode dar ','You can give ')+person.dataset.gift+'.':t('Confira os presentes descobertos em Amizades.','Check known gifts in Friends.'));
  }
  return cards.slice(0,3).map(b=>[b.querySelector('strong')?.textContent,...[...b.querySelectorAll('.adv-detail')].slice(0,2).map(x=>x.textContent)].join(' · ')).join('\n')||
   t('Consulte os filtros do painel. Para a wiki, use a busca superior.','Check panel filters or use the top search for the wiki.');
 };
 window.openAdvisor=(n,q='',x)=>{if(c){window.perfection?.close();view=n;arg=q;extra=x;go(11)}};
 function daily(){
  const list=plan(c,'');
  if(!s.preferences||!Object.keys(s.preferences).length)return list;
  return advisor.prioritize(c,{offers:list.map(x=>({title:x.title,action:x,rank:3}))}).map(x=>x.action);
 }
 function render(){
  shown={tab,view,arg,extra,stockTarget,initialSeed,opTarget,editor,existing:!!editor&&s.tasks.includes(editor),preview,route,project,returnPlan};
  const start=document.querySelector('#start');
  const landing=tab===-1&&c;
  document.body.classList.toggle('writing',tab!==-1);
  if(!landing||!host.querySelector('.journal')){
   host.replaceChildren();
   start.querySelectorAll('.plan,.open-farm').forEach(b=>b.remove());
   const help=start.querySelector('#how');
   help.hidden=true;
   help.previousElementSibling.setAttribute('aria-expanded','false');
   document.querySelector('#shelf').open=false;
  }
  if(!c)return;
  const prefs=s.preferences||{};
  host.classList.toggle('adv-large',prefs.large==='1');
  host.classList.toggle('adv-contrast',prefs.contrast==='1');
  if(tab===-1){
   // Keep keyboard focus and click targets stable during live updates.
   let banner=host.querySelector('.journal');
   if(!banner){
    banner=btn(host,'',()=>go(0),'journal');
    const owl=el(banner,'img');owl.src='OWL_ICON';owl.alt='';
    el(banner,'span',title);
    el(banner,'span',null,'journal-status');
    el(banner,'span','›');
    start.prepend(btn(start,t('Planejar com a coruja','Plan with the Owl'),()=>go(4),'plan'));
    start.append(btn(start,t('Minha fazenda','My farm'),()=>go(-2),'open-farm'));
   }
   const tasks=due(),status=banner.querySelector('.journal-status');
   status.replaceChildren();
   if(tasks.length)progress(status,tasks);else el(status,'span',t('Sem tarefas hoje','No tasks today'),'free');
   return;
  }
  if(tab===0&&!editor&&!s.advancedTasks)return simpleDiary();
  const refresh=codexNavigation.mount(host,{el,box,btn,action,open:openAdvisor,farm:tab===-2});
  const stamp=el(refresh,'span','','adv-stamp');
  stamp.setAttribute('role','status');
  btn(refresh,t('Atualizar','Refresh'),()=>{
   if(editor||preview||route||importing||aiPrompt){stamp.classList.add('busy');stamp.textContent=t('Conclua a edição antes de atualizar.','Finish editing before refreshing.');return}
   if(tab===5){stamp.classList.add('busy');stamp.textContent=t('Salve os ajustes antes de atualizar.','Save settings before refreshing.');return}
   waiting=true;post('refresh');tickStamp();
   setTimeout(()=>{if(waiting){waiting=false;tickStamp()}},6000);
  },'adv-update');

  tickStamp();
  function find(kind,x){
   if(kind==='build'){openStock({building:x.key});return}
   if(kind==='task'){go(x.done?3:1);editor=x;render();return}
   if(kind==='center'||kind==='museum'){
    go(4);route=projects.build(c,kind);
    const row=route.rows.find(r=>(x.key!=null&&r.key===x.key)||(x.id!=null&&r.key===x.id)||r.group===x.name||norm(r.title).includes(norm(x.name)));
    route.query=kind==='center'?x.name:row?.title||x.name;render();return;
   }
   go(kind==='animals'?8:9,x);
   host.querySelector('.ops-animals-list,.ops-machine-list')?.scrollIntoView({block:'nearest'});
  }
  function action(action){
     if(['animals','machines','economy'].includes(action))go(8+['animals','machines','economy'].indexOf(action));
     else if(action==='stock'||action==='build'){stockTarget=action;go(7)}
     else if(action==='agriculture'||action.calculator){initialSeed=action.calculator||null;go(6)}
     else if(action==='agenda')go(1);
     else if(action==='assistant')go(4);
     else if(action==='map')openAdvisor(9);
     else if(action==='report')openAdvisor(0);
     else if(action==='journal')go(0);
     else if(action==='center'||action==='museum'){
      go(4);route=projects.build(c,action);render();
     }else if(action==='today')suggestions(daily());
     else suggestions([action],action.project||'');
     scrollTo(0,0);
  }
  if(tab===11){
   try{advisor.render(host,c,view,arg,extra,{find,el,box,btn,check,select,field,save,go,open:openAdvisor,review:list=>suggestions(list,list[0]?.project||''),stock:openStock,weather:weather(),luck:luck(),action,plan:()=>suggestions(daily())})}
   catch(error){console.error(error);box(host,'warning',t('Leitura indisponível • ','Unavailable • ')+error.message)}
   return;
  }
  if(tab===-2){
   const board=box(host,'farm-board');
   try{
    overview.render(board,c,{el,btn,box,weather:weather(),luck:luck(),open:action});
   }catch(error){
    console.error(error);
    board.textContent=t('Resumo indisponível. Reabra o Codex para atualizar.','Overview unavailable. Reopen the Codex to refresh.');
   }
   return;
  }
  if(tab>=8){
   farmOps.render(host,c,['animals','machines','economy'][tab-8],{target:opTarget,el,btn,box,field,select,back:()=>go(-1),
    review:list=>{suggestions(list,list[0].project);scrollTo(0,0)}});
   return;
  }
  if(tab===7){
   stockroom.render(host,c,{el,btn,box,field,select,save,target:stockTarget,back:()=>go(-1),journal:()=>go(1),
    review:x=>{suggestions([x],x.project);scrollTo(0,0)}});
   return;
  }
  if(tab===6){
   agriculture.render(host,c,{el,box,btn,select,field,check,initialSeed,back:()=>go(-1),review(tasks){
    suggestions(tasks,t('Lavoura','Crops'));scrollTo(0,0);
   }});
   return;
  }
  const top=box(host,'top');
  btn(top,'‹ {{1}}',()=>go(-1));
  el(top,'h2',tab===5?t('Ajustes do Diário','Diary settings'):tab===4?tabs[4]:title);
  btn(top,tab===5?t('Voltar ao Diário','Back to diary'):t('Ajustes','Settings'),()=>go(tab===5?0:5));
  if(tab===0&&!editor)viewPicker(top);
  codexNavigation.header(host,el,top,[projects.calendar(c.today),weather(),luck()].join(' · '),editor||preview||importing||route||aiPrompt?null:tab);
  const nav=box(host,'tabs');
  tabs.forEach((v,i)=>btn(nav,v,()=>go(i),i===tab?'chosen':'').setAttribute('aria-pressed',String(i===tab)));
  if(note)box(host,'warning',note).setAttribute('role','status');
  if(editor)return edit();
  if(tab===4)return assistant();
  if(tab===5)return settings();
  if(!tab){
   const birthday=c.people.find(p=>p.id===c.birthday);
   const urgent=c.quests.filter(q=>q.days===1);
   if(urgent.length)box(host,'warning',t('Vence hoje • ','Due today • ')+urgent.map(q=>q.title).join(', '));
   const summary=[birthday?t('Aniversário de ','Birthday • ')+birthday.name:'',c.festival||c.passive?t('Festival hoje','Festival today'):'',
    c.ripe?c.ripe+t(' cultivos maduros',' ripe crops'):'',c.machines?c.machines+t(' máquinas prontas',' machines ready'):'',
    c.day>=26?t('Fim da estação próximo','Season ending soon'):''].filter(Boolean);
   if(summary.length)box(host,'callout',summary.join('   •   '));
   if(!s.hud&&pinned())btn(host,t('O painel está oculto. Abrir Ajustes','Panel hidden. Open Settings'),()=>go(5),'import-link');
   const late=s.tasks.filter(x=>x.day<c.today && planner.canMove(c,x));
   if(late.length)btn(host,t('Reorganizar pendências','Reschedule overdue')+' ('+late.length+')',()=>suggestions(plan(c,t('Reorganizar','Replan')).filter(x=>late.some(t=>t.id===x.id))));
  }
  const bar=box(host,'line');
  btn(bar,t('+ Nova tarefa','+ New task'),()=>{editor=make({pin:pinned()<s.pinLimit});render()},'primary');
  btn(bar,t('Planejar meu dia','Plan my day'),()=>suggestions(daily()));
  onHud=new Set(due().filter(x=>x.pin).sort((a,b)=>Number(a.done)-Number(b.done)||b.day-a.day).slice(0,s.pinLimit));
  if(tab===0){progress(bar,due());el(bar,'span',t('★ No jogo · ','★ In game · ')+onHud.size+'/'+s.pinLimit,'hud-count')}
  const rows=(!tab?due():s.tasks.filter(x=>tab===3?x.done:tab===2?!!x.project:!x.done))
   .sort((a,b)=>tab===3?b.finished-a.finished:Number(a.done)-Number(b.done)||a.day-b.day||Number(b.pin)-Number(a.pin));
  if(rows.length && tab===0)box(host,'sub legend',t('Marque a caixa ao terminar. Clique no nome para editar ou em ☆ para ver no jogo.','Check off finished tasks. Click a name to edit or ☆ to show in game.'));
  if(!rows.length)box(host,'empty',[t('Dia livre! Crie uma tarefa ou use Planejar dia para ver sugestões da fazenda.','A clear day! Add a task or use Plan day for farm suggestions.'),
   t('Nenhuma tarefa em aberto.','No open tasks.'),t('Dê o mesmo objetivo a várias tarefas para acompanhar o progresso aqui.','Give tasks the same project name to track progress here.'),t('Suas tarefas concluídas aparecerão aqui.','Completed tasks will appear here.')][tab]);
  if(!rows.length && (tab===0||tab===2))btn(host,t('Escolher um objetivo','Choose a goal'),()=>go(4));
  const groups=new Map();
  for(const x of rows){
   const k=tab===2?x.project:tab===1?x.day:tab===3?x.finished:'';
   if(!groups.has(k))groups.set(k,[]);
   groups.get(k).push(x);
  }
  for(const [k,list] of groups){
   if(tab){
    const header=box(host,'line group');
    el(header,'strong',tab===2?k:date(k)+(tab===1?' • '+(k>=c.today+7?t('Mais tarde','Later'):day(k)):''));
    if(tab===2){
     progress(header,list);
     btn(header,'+',()=>{editor=make({project:k});render()});
    }
   }
   for(const x of list)task(host,x);
  }
 }
 window.diaryAdd=(g,row,label,all)=>{
  if(!c)return;
  window.perfection.close();
  if(all)suggestions(plan(c,'',g.id),label);
  else{
   tab=0;
   const goal=perfect(c,g,row,label);
   editor=s.tasks.find(x=>!x.done && x.kind==='perfect'&& x.key===goal.key)||make({...goal,pin:pinned()<s.pinLimit});
   render();
  }
  scrollTo(0,0);
 };
 function tickStamp(){
  const n=host.querySelector('.adv-stamp');if(!n||!c)return;
  const old=!c.readAt||Date.now()-c.readAt>120000;
  n.title=t('Última atualização no horário do computador','Last update in computer time')+(c.readAt?' · '+new Date(c.readAt).toLocaleTimeString():'');
  n.textContent=waiting?t('Atualizando…','Refreshing…'):deferred?t('Dados novos • termine a edição e atualize','New data • finish editing and refresh'):
   (c.readAt?(old?t('Dados das ','Data from '):t('Atualizado às ','Updated at '))+new Date(c.readAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:false}):t('Sem horário','Time unknown'));
  n.classList.toggle('busy',!!deferred||waiting);
  n.classList.toggle('stale',!!deferred||old);
 }
 setInterval(tickStamp,15000);
 window.liveDiary=(data,token,goals,force=false)=>{
  if(ticket!==token||data.owner!==c?.owner)return;
  const manual=waiting;waiting=false;
  if(!force&&(tab===5||editor||preview||importing||route||aiPrompt||!manual&&(host.querySelector('details[open]')||tab===4||interacted&&tab>=6||host.contains(document.activeElement)&&document.activeElement.matches('input,textarea,select')))){
   deferred=[data,token,goals];tickStamp();return;
  }
  deferred=null;interacted=false;
  const y=scrollY;
  if(goals)window.updatePerfection(goals);
  if(data.readAt<editedAt)data.state=s;
  else if(s){
   const fresh=new Map(data.state.tasks.map(x=>[x.id,x]));
   for(const x of s.tasks){
    const next=fresh.get(x.id);
    if(next&&!x.manual&&x.kind&&x.kind===next.kind&&x.goal===next.goal&&x.key===next.key&&x.day===next.day)
     Object.assign(x,{start:next.start,value:next.value,done:next.done,finished:next.finished});
   }
   data.state=s;
  }
  const page=manual?snapshot():null,search=tab===11&&view===1,focused=search&&document.activeElement===host.querySelector('.adv-line input:not([type])');
  if(search&&page?.query!=null){arg=page.query;extra=page.sale}
  if(manual&&tab===7)stockTarget=page?.stockTarget;
  c=data;s=c.state;baseline=JSON.stringify(s);render();if(manual)restoreFields(page);scrollTo(0,y);
  if(focused)host.querySelector('.adv-line input:not([type])')?.focus({preventScroll:true});
 };
 window.updateDiary=(context,token,last)=>{
  deferred=null;waiting=false;interacted=false;editedAt=0;
  if(!context||ticket!==token||c?.owner!==context.owner){past.length=future.length=0;shown=null;clearTimeout(saveTimer);saveIssue='';pendingId=0;saveStatus()}
  if(!context){quickDraft=quickEdit=quickName='';doneOpen=false;tab=-1;c=null;render();if(token)box(host,'warning',t('Diário indisponível. Consulte o registro do SMAPI.','Diary unavailable. Check the SMAPI log.'));return}
  if(c?.owner!==context.owner){tab=-1;input='';quickDraft=quickEdit=quickName='';doneOpen=false}
  if(ticket!==token){if(tab===11){arg="";extra=null;view=0}sentBrief=draftBrief=checkedPlan=null;returnPlan=null;route=null;importing=false;editor=null;preview=null;remote='';note='';aiPrompt='';confirming=''}
  c=context;if(last)c.state=last;
  s=c.state;s.pinLimit=Number.isInteger(s.pinLimit)?Math.max(1,Math.min(10,s.pinLimit)):5;ticket=token;baseline=JSON.stringify(s);render();
 };
})();
