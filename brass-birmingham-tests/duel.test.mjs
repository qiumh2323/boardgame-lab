import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {configure,createGame,marketPrice,applyAction,current,ends,distances,legalActions,upgradeDuelState} from '../brass-birmingham/engine.js?v=0.62';
import {selectAI} from '../brass-birmingham/ai.js?v=0.62';
import {Room} from '../brass-birmingham/room.js';

const facts=JSON.parse(fs.readFileSync(new URL('../brass-birmingham/facts-duel.json',import.meta.url)));
const layout=JSON.parse(fs.readFileSync(new URL('../brass-birmingham/layout-duel.json',import.meta.url)));
configure(facts);

test('duel setup restricts player count and uses the pictured single-column markets',()=>{
 const state=createGame(['A','B'],[false,false],51);
 assert.equal(state.mapId,'duel');assert.equal(state.coal,7);assert.equal(state.iron,5);
 assert.throws(()=>createGame(['A','B','C']),/2名/);
 assert.equal(state.merchants.length,5);assert.equal(state.merchants.filter(m=>m.loc==='lancashire').length,2);
 assert.equal(marketPrice('coal',7),1);assert.equal(marketPrice('coal',6),2);assert.equal(marketPrice('iron',4),2);
 assert.equal(marketPrice('coal',0),8);assert.equal(marketPrice('iron',0),6);
 assert.equal(marketPrice('iron',4,true),1);
 state.order=[0,1];state.players[0].money=100;
 const result=applyAction(state,0,{type:'develop',card:0,industries:['coalMine','coalMine']},{auto:true});
 assert.ok(result.ok,result.error);assert.equal(result.state.iron,3);assert.equal(result.state.players[0].spent,3);
});

test('every duel slot, market, merchant and connection has an in-bounds artwork position',()=>{
 const nodes=new Set([...Object.keys(facts.cities),...Object.keys(facts.merchants),...Object.keys(facts.farms)]);
 const check=([x,y])=>assert.ok(x>0&&x<1&&y>0&&y<1);
 for(const [id,city] of Object.entries(facts.cities)){
  assert.equal(layout.slots[id].length,city.slots.length,id);layout.slots[id].forEach(check);
 }
 for(const [id,m] of Object.entries(facts.merchants)){
  assert.equal(layout.merchants[id].length,m.slots);layout.merchants[id].forEach(check);layout.merchantBeer[id].forEach(check);
 }
 for(const resource of ['coal','iron'])assert.equal(layout.markets[resource].length,facts.markets[resource].capacity);
 for(const route of facts.connections){
  assert.ok(nodes.has(route.from)&&nodes.has(route.to));check(layout.routes[route.id].center);
 }
 assert.equal(new Set(facts.connections.map(c=>c.id)).size,facts.connections.length);
 assert.equal(layout.turnOrder.length,2);assert.equal(layout.turnSpend.length,2);
 assert.deepEqual(facts.cities.worcester.slots[0],['pottery']);assert.equal(facts.cities.coalbrookdale.slots.length,2);
});

test('western and southern farms join their printed connections and Lancashire is a market endpoint',()=>{
 assert.deepEqual(ends('coalbrookdale-wolverhampton'),['coalbrookdale','wolverhampton','western']);
 assert.ok(ends('kidderminster-worcester').includes('southern'));
 const state=createGame(['A','B'],[false,false],63);
 state.links['coalbrookdale-wolverhampton']={owner:0};
 assert.equal(distances(state,['western']).coalbrookdale,1);
 assert.ok(!facts.cities.derby&&!facts.cities.stone&&!facts.merchants.oxford);
 const legal=legalActions(state,current(state));assert.ok(legal.some(a=>a.edges?.includes('lancashire-stafford')));
});

test('placed duel links leave every industry and merchant slot unobstructed in both eras',()=>{
 const rectangle=([x,y],w,h,angle=0)=>{
  const a=angle*Math.PI/180;
  return [[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([u,v])=>[x+u*Math.cos(a)-v*Math.sin(a),y+u*Math.sin(a)+v*Math.cos(a)]);
 };
 const overlaps=(a,b)=>{
  for(const polygon of [a,b])for(let i=0;i<4;i++){
   const [x,y]=polygon[i],[u,v]=polygon[(i+1)%4],axis=[y-v,u-x];
   const project=p=>p.map(([px,py])=>px*axis[0]+py*axis[1]);
   const aa=project(a),bb=project(b);
   if(Math.max(...aa)<=Math.min(...bb)||Math.max(...bb)<=Math.min(...aa))return false;
  }
  return true;
 };
 const occupied=[...Object.entries(layout.slots).flatMap(([id,slots])=>slots.map(pos=>[id,rectangle(pos,.046,.046)])),...Object.entries(layout.merchants).flatMap(([id,slots])=>slots.map(pos=>[id,rectangle(pos,.048,.048)]))];
 for(const era of ['canal','rail'])for(const c of facts.connections){
  if(!c[era])continue;
  const r=layout.routes[c.id].eras?.[era]??layout.routes[c.id];
  const piece=rectangle(r.center,layout.routePieceWidth/100,layout.routePieceWidth/100*5/9,r.angle);
  for(const [id,slot] of occupied)assert.ok(!overlaps(piece,slot),`${era} ${c.id} covers ${id}`);
 }
});

test('duel AI finishes both eras with resources and industry slots remaining valid',()=>{
 let state=createGame(['AI0','AI1'],[true,true],987),steps=0;
 while(!state.gameOver&&steps++<220){
  const action=selectAI(state);assert.ok(action);
  const result=applyAction(state,current(state),action,{auto:true});assert.ok(result.ok,result.error);state=result.state;
  assert.ok(state.coal>=0&&state.coal<=7&&state.iron>=0&&state.iron<=5);
  for(const [key,tile] of Object.entries(state.board)){
   const [loc,slot]=key.split(':');
   assert.ok((facts.cities[loc]?.slots[slot]??['brewery']).includes(tile.type));
  }
 }
 assert.ok(state.gameOver);assert.equal(state.scores.length,2);assert.ok(state.players.some(p=>p.vp>0));
});

test('rooms share an entry point and publish the selected map in their lobby',()=>{
 assert.equal(new Room(()=>{}).prefix,'brassnight-');
 const duelRoom=new Room(()=>{},'duel');
 assert.equal(duelRoom.prefix,'brassnight-');assert.equal(duelRoom.lobby().mapId,'duel');assert.equal(new Room(()=>{}).lobby().mapId,'standard');
});


test('the original two-player preview permits the Birmingham–Redditch canal, while the standard board does not',()=>{
 const standard=JSON.parse(fs.readFileSync(new URL('../brass-birmingham/facts.json',import.meta.url)));
 const state=createGame(['A','B'],[false,false],84);state.order=[0,1];state.players[0].money=100;
 state.board['birmingham:0']={owner:0,type:'cottonMill',level:1,resource:0,flipped:false};
 assert.ok(legalActions(state,0).some(a=>a.type==='network'&&a.edges.includes('birmingham-redditch')));
 const result=applyAction(state,0,{type:'network',card:0,edges:['birmingham-redditch']},{auto:true});
 assert.ok(result.ok,result.error);assert.equal(result.state.links['birmingham-redditch'].owner,0);assert.equal(result.state.players[0].spent,3);
 assert.equal(standard.connections.find(c=>c.id==='birmingham-redditch').canal,false);
 const railOnly=facts.connections.filter(c=>!c.canal&&c.rail).map(c=>c.id).sort();
 assert.deepEqual(railOnly,['birmingham-nuneaton','burtonOnTrent-cannock','coventry-nuneaton','tamworth-walsall']);
});

test('two-player industries follow the original preview icons rather than the enlarged reconstruction',()=>{
 const expected={stafford:[['manufacturer','cottonMill'],['pottery']],burtonOnTrent:[['manufacturer','coalMine'],['brewery']],tamworth:[['cottonMill','coalMine'],['cottonMill']],coalbrookdale:[['ironWorks'],['coalMine']],birmingham:[['cottonMill','manufacturer'],['cottonMill'],['ironWorks'],['manufacturer']],nuneaton:[['manufacturer','brewery'],['cottonMill','coalMine']],worcester:[['pottery'],['cottonMill']]};
 for(const [loc,slots]of Object.entries(expected))assert.deepEqual(facts.cities[loc].slots,slots,loc);
 assert.equal(facts.farms.western!==undefined,true);
});

test('old two-player market saves and undo checkpoints are upgraded exactly once',()=>{
 const old={mapId:'duel',coal:8,iron:3,turnUndo:[{mapId:'duel',coal:7,iron:6}]};
 assert.equal(upgradeDuelState(old),true);assert.equal(old.coal,7);assert.equal(old.iron,2);assert.equal(old.turnUndo[0].coal,6);assert.equal(old.turnUndo[0].iron,5);
 assert.equal(upgradeDuelState(old),false);assert.equal(old.iron,2);
 const fresh=createGame(['A','B']);assert.equal(fresh.rulesRevision,2);assert.equal(upgradeDuelState(fresh),false);assert.equal(fresh.coal,7);
 const standard={coal:13,iron:8};assert.equal(upgradeDuelState(standard),false);assert.equal(standard.iron,8);
});
