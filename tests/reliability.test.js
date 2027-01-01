const assert=require('node:assert/strict');
const test=require('node:test');
global.window=global;
global.document={documentElement:{lang:process.env.CODEX_TEST_LANG||'pt'}};
require('../src/Panel/planner');
require('../src/Panel/projects');
require('../src/Panel/farmPlans');
const row={key:'1',name:'Peixe',current:0,total:1};
global.perfection={data:{goals:[{id:'fish',entries:[row]}]}};
function context(){
 const c=structuredClone(require('./projects.json'));
 Object.assign(c,{today:43,day:16,season:'summer',time:900,hasRod:true,quests:[{title:'Missão',days:1}],
  birthday:'Gus',people:[{id:'Gus',name:'Gus'}],state:{mode:0,tasks:[]},money:5000,
  ripe:7,dry:2,machines:3,rain:false,windows:{Peixe:{seasons:'summer',weather:'both',places:['Praia'],times:'600 1000 1700 2200'}},
  bundles:[{name:'Verão',key:'1',area:1,goal:1,value:0,choices:[{id:'(O)254',name:'Melão',count:1,index:0}]}]});
 Object.assign(c.goals,{year:1,canRead:true,greenhouse:false,stock:{},crops:{},planning:{kitchen:true,recipes:{},contacts:{Gus:{}}},museum:{total:0,missing:[]},
  planting:[{key:'(O)254',days:12,seasons:[1],seed:'(O)479'}]});
 return c;
}
const fish=c=>planner.fishInfo(c,'Peixe');
const crop=c=>projects.build(c,'center').rows[0];
for(let mode=0;mode<3;mode++)test('priorities before cap '+mode,()=>{
 const c=context();c.state.mode=mode;
 const list=planner.plan(c,'today');
 assert.equal(list.length,[3,5,7][mode]);
 assert.deepEqual(list.slice(0,3).map(x=>x.kind),['','slot','perfect']);
 assert.equal(list[0].title,'Missão');
 assert.equal(list[1].deadline,c.today);
 assert.ok(list.every(x=>x.day===c.today));
});
test('weekly deadlines across season, no eighth day',()=>{
 const c=context();Object.assign(c,{day:28,today:55});
 c.quests.push({title:'A',days:7},{title:'B',days:8});
 const rows=planner.plan(c,'week');
 assert.equal(rows.find(x=>x.title==='A').day,61);
 assert.ok(!rows.some(x=>x.title==='B'));
 assert.ok(rows.every((x,i)=>x.day>=55&&x.day<62&&(!i||x.day>=rows[i-1].day)));
});
test('open, gap, second opening, closing and malformed windows',()=>{
 const c=context();
 for(const [time,rank] of [[600,0],[1000,.5],[1650,.5],[1700,0],[2200,1]]){
  c.time=time;assert.equal(fish(c).rank,rank);
 }
 c.time=900;c.windows.Peixe.times='900 1065';assert.equal(fish(c).rank,1);
 c.windows.Peixe.times=null;assert.equal(fish(c).rank,1);
});
test('weather, location, equipment and season',()=>{
 const c=context(),w=c.windows.Peixe;
 w.weather='rainy';assert.equal(fish(c).rank,1);
 c.rain=true;assert.equal(fish(c).rank,0);
 c.hasRod=false;assert.equal(planner.plan(c,'fish').length,0);
 w.places=[];assert.equal(fish(c).rank,1);
 c.season='winter';assert.equal(fish(c).rank,2);
});
test('last evening defers fish to valid season',()=>{
 const c=context();Object.assign(c,{today:55,day:28,time:2230});
 c.bundles[0].choices[0]={name:'Peixe',id:'(O)1',count:1,index:0};
 assert.equal(crop(c).day,140);
 c.windows.Peixe.seasons='summer fall';assert.equal(crop(c).day,56);
});
test('planting deadline, greenhouse, existing plant, multiple seasons',()=>{
 const c=context();
 assert.equal(crop(c).deadline,43);
 c.goals.crops['(O)254']=1;assert.equal(crop(c).deadline,undefined);
 c.goals.crops={};c.day++;c.today++;assert.equal(crop(c).day,140);
 c.goals.greenhouse=true;assert.equal(crop(c).deadline,null);
 c.goals.greenhouse=false;c.goals.planting[0].seasons.push(2);
 assert.equal(crop(c).deadline,71);
});
test('online choices preserve deadlines and reject unknown codes',()=>{
 const c=context(),b=farmPlans.brief(c,'today','');
 assert.equal(farmPlans.resolve(b,'T888',43).tasks.length,0);
 assert.deepEqual(farmPlans.resolve(b,'T5 T5 T4',43).tasks.map(x=>x.priority),[0,1,5]);
});
test('automatic moves protect timed tasks and leave originals untouched',()=>{
 const c=context();c.state.tasks=[crop(c),{title:'Missão'},{title:'Gus',kind:'gift',key:'Gus'},{title:'Peixe',kind:'species'},{title:'Livre'}].map(x=>({...x,day:43}));
 for(const input of ['move to tomorrow','replan'])assert.deepEqual(planner.plan(c,input).map(x=>x.title),['Livre']);
 assert.ok(c.state.tasks.every(x=>x.day===43));
});
test('eight valid actions fit optimized mode',()=>{
 const c=context();c.state.mode=2;c.passive=true;
 assert.equal(planner.plan(c,'today').length,8);
});
test('fallback without planning data',()=>{
 const c=context();delete c.goals.planning;
 assert.equal(planner.plan(c,'today')[0].title,'Missão');
 c.hasRod=false;assert.equal(planner.plan(c,'Pesca').length,0);
});
