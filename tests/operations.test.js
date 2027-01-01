const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;global.document={documentElement:{lang:process.env.CODEX_TEST_LANG||'pt'}};
for(const f of ['planner','projects','farmPlans','stockroom','agriculture','operations','overview'])require('../src/Panel/'+f);
const context=()=>structuredClone(require('./operations.json'));
const {herd,actions,eta,compare,finance}=farmOps;
test('animal states and silo plus trough coverage',()=>{
 const c=context(),h=herd(c);
 assert.deepEqual([h.count,h.days,h.care.length,h.products.length,h.empty.length],[2,1,1,1,1]);
 c.operations.animals[0].auto=true;assert.equal(herd(c).care.length,0);
 c.operations.animals=[];assert.equal(herd(c).days,null);
 assert.ok(!actions(c).some(x=>x.section==='animals'));
});
test('hay threshold, heaters, auto-grabbers',()=>{
 const c=context(),o=c.operations;
 o.rooms[0].heater=false;o.rooms[0].grabbed=4;o.rooms[0].loose=3;
 c.season='fall';c.day=21;assert.equal(herd(c).cold.length,0);
 c.day=22;assert.equal(herd(c).cold.length,1);assert.equal(herd(c).loose,7);
 c.season='winter';assert.equal(herd(c).cold.length,1);
 o.hay=7;assert.equal(herd(c).days,4);
 assert.ok(!actions(c).some(x=>x.priority===3));
});
test('machine ETA across midnight and sleeping hours',()=>{
 const c=context(),m={state:'busy',minutes:80};
 assert.equal(eta(c,m).time,740);
 c.time=2310;assert.deepEqual(eta(c,m),{day:1,time:2430,overnight:false});
 c.time=2450;assert.deepEqual(eta(c,m),{day:2,time:600,overnight:true});
 c.time=600;m.minutes=1440;assert.equal(eta(c,m).day,2);
 assert.equal(eta(c,{...m,cask:true}),null);
 assert.equal(eta(c,{...m,state:'idle'}),null);
});
test('cash flow excludes projected sales and commitments',()=>{
 const c=context(),r=finance(c);
 assert.deepEqual([r.income,r.spent,r.net,r.book.cash,r.bin,r.ready,r.estimate],[500,200,300,4040,500,160,105]);
 assert.equal(finance(c,'week').net,4540);
 c.operations.bin=[];assert.equal(finance(c).net,300);
 c.today=28;assert.equal(finance(c,'season').net,0);
});
test('rolling week includes today and previous six days',()=>{
 const c=context();c.today=8;
 c.operations.accounts=Array.from({length:10},(_,day)=>({day,income:100,spent:20}));
 assert.equal(finance(c,'week').net,560);assert.equal(finance(c,'season').net,720);
});
test('unit pricing respects quality and reservations',()=>{
 const c=context(),before=finance(c);
 c.state.holds.push({key:'(O)254',quality:2,qty:4,reason:'Test'});
 const after=finance(c);
 assert.equal(before.stockValue-after.stockValue,4*375);
 assert.equal(after.stock.find(x=>x.key==='(O)254'&&x.quality===2).qty,1);
});
test('processing order changes between gain per day and gain per item',()=>{
 const c=context();const melon=finance(c).stock.find(x=>x.key==='(O)254'&&x.quality===2);
 assert.equal(compare(melon,false)[0].extra,375);assert.equal(compare(melon,true)[0].extra,175);
 assert.equal(compare(melon,true)[0].daily,63);
});
test('overview includes only one machine task and does not mutate data',()=>{
 const c=context(),original=structuredClone(c),v=overview.build(c);
 assert.equal(v.offers.filter(x=>x.action==='machines').length,1);
 assert.ok(v.alerts.some(x=>x.action==='animals'));assert.ok(v.offers.some(x=>x.action==='economy'));
 assert.deepEqual(c,original);
});
test('empty snapshot is safe and has no speculative income',()=>{
 const c=context();c.goals=null;c.operations={rooms:[],animals:[],machines:[],accounts:[],bin:[],trough:0,hay:0};
 assert.equal(finance(c).stockValue,0);assert.equal(finance(c).estimate,0);assert.deepEqual(actions(c),[]);
});
