const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;global.document={documentElement:{lang:process.env.CODEX_TEST_LANG||'pt'}};
for(const n of ['planner','projects','farmPlans','stockroom','agriculture','overview'])require('../src/Panel/'+n);
const wood='(O)388',stone='(O)390',melon='(O)254';
const context=()=>({...structuredClone(require('./diary-test.json')),goals:structuredClone(require('./stock.json')),money:5000,state:{mode:1,tasks:[],holds:[]}});
const task=(key,kind='construction',goal=1)=>({key,kind,title:key,goal});
const book=stockroom.ledger;
const hold=(key,qty,quality=0)=>({key,qty,quality,reason:'personal'});
test('personal and building claims share real stock without mutating it',()=>{
 const c=context();c.state.holds.push(hold(wood,35));c.state.tasks.push(task('Coop'));
 const original=structuredClone(c),b=book(c),e=b.entries.get(wood);
 assert.deepEqual([e.total,e.reserved,e.available,e.missing],[310,310,0,25]);
 assert.equal(b.cash,1000);assert.equal(b.plan(b.plans[0]).ready,false);
 assert.deepEqual(c,original);
 c.state.holds=[];assert.equal(book(c).entries.get(wood).available,10);
 c.state.tasks[0].done=true;assert.equal(book(c).cash,5000);
});
test('quality thresholds precede ordinary claims',()=>{
 const c=context();c.goals.stock[melon]=[[2,4,0],[4,0,0],[3,2,2]];
 c.state.holds.push(hold(melon,4),hold(melon,4,2),hold(melon,1,4));
 const b=book(c).entries.get(melon);
 assert.equal(b.available,0);assert.equal(b.missing,0);
 c.state.holds=[hold(melon,8,2)];
 const m=book(c).entries.get(melon);
 assert.equal(m.missing,3);assert.equal(m.available,4);
});
test('two projects cannot spend the same gold, wood or stone',()=>{
 const c=context();c.state.tasks=[task('Coop'),task('Barn')];
 const b=book(c);assert.equal(b.cash,0);assert.equal(b.entries.get('gold').missing,5000);
 assert.equal(b.entries.get(wood).missing,340);assert.equal(b.entries.get(stone).missing,150);
 assert.equal(b.plan(b.plans.find(x=>x.key==='Coop')).ready,true);
 assert.equal(b.plan(b.plans.find(x=>x.key==='Barn')).ready,false);
});
test('upgrade, duplicates and construction in progress',()=>{
 const c=context(),b=book(c);
 assert.equal(b.plan(b.plans.find(x=>x.key==='Big Coop')).base,'Galinheiro');
 c.goals.blueprints[0].built=1;c.state.tasks=[task('Coop','construction',2)];
 assert.equal(book(c).cash,1000);c.goals.blueprints[0].started=1;
 assert.equal(book(c).cash,5000);
});
test('museum, bundle quality, remittance, and Joja',()=>{
 const c=context();c.goals.canRead=true;c.bundles=[{key:'3',name:'Fruit',goal:1,choices:[{id:melon,index:0,count:5,quality:2}]}];
 assert.ok(book(c).hints.has(melon));assert.ok(book(c).hints.has('(O)60'));
 c.state.tasks=[task('3/0/1','slot'),task('(O)60','museum'),task('ship|254','perfect')];
 assert.equal(book(c).entries.get(melon).missing,1);
 assert.equal(book(c).entries.get('(O)60').available,0);
 c.goals.joja=true;assert.equal(book(c).entries.get(melon).available,4);
});
test('recipe alternatives reserve only the remaining units',()=>{
 const c=context();c.goals.planning={recipes:{'cook|Soup':[{items:[wood,stone],count:12}]}};
 c.state.tasks=[task('cook|Soup','perfect'),task('Coop')];
 const b=book(c);assert.equal(b.entries.get(wood).missing,2);
 c.state.tasks.pop();assert.equal(book(c).entries.get(wood).available,298);
});
test('net snapshot is idempotent and reduces seed budget',()=>{
 const c=context();c.state.holds=[hold(wood,110),hold('gold',500)];
 const n=stockroom.available(c);
 assert.equal(n.money,4500);assert.equal(stockroom.available(n),n);
 const p={seed:wood,phases:[1],days:1,regrow:-1,seasons:[0,1,2,3]};
 assert.equal(agriculture.calculate(n,p,{quantity:210,offset:0,price:3}).cost,30);
});
test('unknown resources and missing stock',()=>{
 const c=context();c.state.holds=[hold('(O)Mod.A',15)];
 assert.equal(book(c).entries.get('(O)Mod.A').missing,15);
 assert.equal(stockroom.available({...c,goals:null}).goals,null);
});
test('allocation always conserves units and never assigns a stack twice',()=>{
 for(let n=0;n<512;n++){
  const c=context();c.goals.stock[melon]=[0,1,2,4].map((q,i)=>[(n*(i+3))%17,q,i]);
  c.state.holds=[hold(melon,n%12),hold(melon,(n*3)%9,4),hold(melon,n%18,2)];
  const e=book(c).entries.get(melon);
  assert.equal(e.available+e.reserved,e.total);
  assert.equal(e.reserved+e.missing,c.state.holds.reduce((s,h)=>s+h.qty,0));
  assert.ok(e.free.every(x=>x[0]>0));
 }
});
