const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
global.document={documentElement:{lang:process.env.CODEX_TEST_LANG||'pt'}};
for(const f of ['planner','projects','farmPlans','overview'])require('../src/Panel/'+f);
function context(){
 const c=structuredClone(require('./diary-test.json'));
 Object.assign(c,structuredClone(require('./projects.json')),{today:43,day:16,time:900,season:'summer',mine:120,money:3100,
  state:{tasks:[],mode:0},quests:[],birthday:null,ripe:0,dry:0,machines:0,rain:false,hasRod:true,
  bundles:[{name:'Verão',key:'1',value:3,goal:4,area:1,choices:[{index:0,id:'(O)254',name:'Melão',count:1}]}]});
 Object.assign(c.goals,{planting:[{key:'(O)254',days:12,seasons:[1],seed:'(O)479'}],
  year:1,stock:{},crops:{},greenhouse:false,canRead:true,museum:{missing:[],total:95}});
 return c;
}
const board=overview.build;
test('last planting day, next season and greenhouse',()=>{
 const c=context();
 assert.equal(board(c).alerts[0].action.deadline,43);
 c.today--;c.day--;
 assert.equal(board(c).future[0].action.deadline,43);
 c.goals.greenhouse=true;assert.equal(board(c).future.length,0);
 c.goals.greenhouse=false;c.today=44;c.day=17;
 assert.equal(board(c).alerts.length,0);
});
test('planted, ready, delivered, Joja, locked',()=>{
 const c=context();c.goals.crops['(O)254']=1;
 assert.equal(board(c).alerts.length,0);assert.equal(board(c).keep.length,1);
 c.goals.stock['(O)254']=[[1,0,1]];
 assert.equal(board(c).offers[0].action,'center');
 for(const flags of [{joja:true},{canRead:false},{centerDone:true}]){
  const x=structuredClone(c);Object.assign(x.goals,flags);
  assert.equal(board(x).offers.length+board(x).keep.length,0);
 }
 c.bundles=[];assert.equal(board(c).offers.length,0);
});
test('quality requirement and vault budget',()=>{
 const c=context();c.bundles[0].choices[0].quality=2;
 c.goals.stock['(O)254']=[[12,0,1]];
 assert.equal(board(c).offers.length,0);
 c.bundles=[{area:4,key:'3',name:'Cofre',value:0,goal:1,choices:[{id:'gold',name:'2500g',count:2500,index:0}]}];
 assert.ok(board(c).offers[0].detail.includes('600g'));
 assert.equal(board(c).alerts[0].action,'center');
 c.money=2400;assert.equal(board(c).offers.length,0);
});
test('museum counts types, after hours, festival and donation',()=>{
 const c=context();c.goals.stock.a=[[9,0,2],[4,0,0]];
 c.goals.museum.missing=[{key:'a',name:'A'},{key:'b',name:'B'}];
 assert.match(board(c).offers[0].title,/1/);
 c.time=1800;assert.equal(board(c).future[0].action,'museum');
 c.time=900;c.festival=true;assert.equal(board(c).offers.length,0);
 c.goals.museum.missing=[];assert.equal(board(c).future.length,0);
});
test('rain, split fishing windows, closing, no rod and collection',()=>{
 const c=context();c.bundles=[];c.windows.A={id:'(O)1',weather:'rainy',seasons:'summer',places:['Praia'],times:'600 1000 1400 1900'};
 const data={goals:[{id:'fish',entries:[{name:'A',current:0,total:1}]}]};
 const read=()=>board(c,data);
 assert.equal(read().future.length,1);
 c.rain=true;assert.equal(read().alerts[0].action.key,'(O)1');assert.match(read().alerts[0].detail,/10h00/);
 c.time=1000;assert.equal(read().offers.length,1);assert.equal(read().alerts.length,0);
 c.time=1900;assert.equal(read().offers.length,0);
 c.time=600;c.hasRod=false;assert.equal(read().offers.length,0);
 c.hasRod=true;data.goals[0].entries[0].current=1;assert.equal(read().offers.length,0);
});
test('quest priority, duplicate link, gift, rain, overdue and week cutoff',()=>{
 const c=context();c.birthday='Abigail';c.dry=8;
 c.quests=[{title:'A',days:1},{title:'B',days:7},{title:'C',days:8}];
 c.state.tasks=[{title:'A',day:43},{title:'Outra',day:40}];
 const copy=structuredClone(c),b=board(c);
 assert.deepEqual(c,copy);assert.equal(b.alerts[0].action,'journal');
 assert.equal(b.future.length,1);assert.equal(b.future[0].action.deadline,49);
 assert.ok(b.alerts.some(x=>x.action?.kind==='gift'));
 c.people.find(x=>x.id==='Abigail').gift=1;c.rain=true;
 assert.equal(board(c).alerts.length,b.alerts.length-2);
});
test('no goals, year boundary and agenda grouping',()=>{
 const c=context();c.goals=null;c.today=111;c.day=28;
 c.state.tasks=[{title:'A',day:112},{title:'B',day:112},{title:'C',day:115,done:true}];
 assert.equal(board(c).future.length,1);assert.equal(board(c).future[0].detail,projects.calendar(112));
 assert.equal(board(c).alerts.length,1);
});
