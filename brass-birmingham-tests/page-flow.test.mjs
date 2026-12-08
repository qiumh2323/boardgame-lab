import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseHTML} from 'linkedom';
import {configure,createGame} from '../brass-birmingham/engine.js?v=0.62';
test('full page restores a game, develops from mat before discarding, and updates the stack',async()=>{
 const root=new URL('../brass-birmingham/',import.meta.url),{window,document}=parseHTML(fs.readFileSync(new URL('index.html',root),'utf8'));
 globalThis.document=document;globalThis.window=window;globalThis.location={search:'',origin:'http://test',pathname:'/'};
 configure(JSON.parse(fs.readFileSync(new URL('facts.json',root),'utf8')));let s=createGame(['You','AI'],[false,true],28);s.order=[0,1];s.round=2;s.players[0].money=100;s.board['southern:0']={owner:0,type:'brewery',level:2,resource:2,flipped:false};
 const store=new Map([['brass-night-save-v1',JSON.stringify(s)]]);globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 globalThis.fetch=async url=>({json:async()=>JSON.parse(fs.readFileSync(new URL(url.split('?')[0],root),'utf8'))});
 window.HTMLElement.prototype.scrollIntoView=()=>{};let modal=document.querySelector('#modal');modal.close=()=>modal.open=false;modal.showModal=()=>modal.open=true;
 const requested=[];
 globalThis.Image=class {
  set src(url){
   requested.push(url);
   queueMicrotask(()=>url.endsWith('piece-card-back.webp')?this.onerror():this.onload());
  }
 };
 await import('../brass-birmingham/app.js?integration');await new Promise(r=>setImmediate(r));
 delete globalThis.Image;
 assert.equal(document.body.dataset.map,'duel');assert.equal(document.querySelector('#map-choice').value,'duel');
 assert.equal(requested.length,new Set(requested).size);
 assert.ok(requested[0].endsWith('piece-card-back.webp'));
 assert.equal(requested.filter(url=>url.startsWith('assets/tiles/')).length,232);
 assert.equal(requested.filter(url=>/^assets\/tiles\/tile-gray-.*\.jpg$/.test(url)).length,29);
 assert.ok(requested.includes('assets/pieces/beer-white.svg'));
 for(const url of requested)assert.ok(fs.existsSync(new URL(url,root)),url);
 let $=q=>document.querySelector(q);
 assert.equal($('link[href^="lobby.css"]'),null);assert.ok($('#lobby .lobby-copy'));assert.ok($('#lobby .lobby-board'));assert.ok($('#player-count'));
 for(const image of document.querySelectorAll('#lobby img'))assert.ok(fs.existsSync(new URL(image.getAttribute('src'),root)),image.getAttribute('src'));
 for(const n of [4,3,2]){$(`#player-count option[value="${n}"]`).selected=true;assert.equal(Number($('#player-count').value),n);$('#ai-start').onclick();const started=JSON.parse(store.get('brass-night-save-v1'));assert.equal(started.players.length,n);assert.equal(started.players[0].name,'玩家');assert.equal($('#lobby').hidden,true);$('#menu-btn').onclick();$('#back-btn').onclick();assert.equal($('#lobby').hidden,false);}
 store.set('brass-night-save-v1',JSON.stringify(s));$('#resume-btn').onclick();
 const indices=[...document.querySelectorAll('#hand [data-card]')].map(el=>+el.dataset.card),hand=s.players[0].hand;let seenIndustry=false;
 for(const i of indices){if(hand[i].kind==='industry')seenIndustry=true;if(hand[i].kind==='location')assert.equal(seenIndustry,false);}
 assert.equal($('#hand-float').hidden,false);assert.equal(document.querySelectorAll('#hand [data-card]').length,8);assert.equal(document.querySelectorAll('.score-estimate').length,2);assert.equal($('.score-estimate strong').textContent,'0');assert.match($('.score-current').textContent,/当前VP/);assert.match($('.score-estimate').textContent,/预计VP/);assert.equal($('#mat-player').tagName,'DIV');assert.equal(document.querySelectorAll('[data-mat-player]').length,2);let trackBefore=$('.track-token.vp').getAttribute('data-track-space');$('[data-mat-player="1"]').onclick();assert.ok($('#mat-tokens').innerHTML.includes('tile-purple-'));assert.equal($('[data-mat-player="1"]').getAttribute('aria-pressed'),'true');assert.equal(document.querySelectorAll('#hand [data-card]').length,0);assert.equal(document.querySelectorAll('#hand [data-card-back]').length,8);assert.ok([...document.querySelectorAll('#hand img')].every(e=>e.getAttribute('src')==='assets/cards/piece-card-back.webp'));assert.match($('#hand-float').getAttribute('aria-label'),/AI/);assert.equal(document.querySelectorAll('#hand .card-back span').length,0);assert.equal($('#hand').textContent,'');$('[data-mat-player="0"]').onclick();assert.equal($('.track-token.vp').getAttribute('data-track-space'),trackBefore);assert.equal(document.querySelectorAll('#hand [data-card]').length,8);assert.equal(document.querySelectorAll('#hand [data-card-back]').length,0);assert.equal(document.querySelectorAll('.mat-tile').length,29);
 const vpToken=$('.track-token.vp'),incomeToken=$('.track-token.income'),trackDetail=$('#track-detail');
 vpToken.onmouseenter();assert.equal(trackDetail.hidden,false);assert.equal(trackDetail.children.length,2);assert.match(trackDetail.textContent,/当前 VP 0 分.*预计 0 分/);vpToken.onmouseleave();assert.equal(trackDetail.hidden,true);
 incomeToken.onclick();assert.equal(incomeToken.getAttribute('aria-expanded'),'true');assert.match(trackDetail.textContent,/£0 \/ 轮.*收入轨第 10 格/);incomeToken.onmouseleave();assert.equal(trackDetail.hidden,false);incomeToken.onclick();assert.equal(trackDetail.hidden,true);


 assert.equal($('#action-hint'),null);assert.equal($('#game > .game-status'),null);assert.ok($('.sidebar').firstElementChild.classList.contains('dock-status'));assert.ok($('link[href^="localization.css"]'));
 assert.equal($('#zoom-btn').parentElement.id,'board-wrap');assert.equal($('#mat-preview').parentElement.id,'mat-board');assert.equal(document.querySelectorAll('[data-city-label]').length,25);assert.equal($('[data-city-label="nuneaton"]').textContent,'纳尼顿');assert.equal($('[data-city-label="northern"]'),null);assert.equal($('[data-city-label="southern"]'),null);assert.equal($('.mat-next'),null);assert.ok(!$('#mat-stacks').textContent.includes('下一块'));assert.ok($('[data-mat-type="coalMine"][data-level="1"]').classList.contains('unlocked'));assert.ok($('[data-mat-type="coalMine"][data-level="2"]').classList.contains('locked'));
 assert.equal($('[data-mat-player="0"]').textContent,'玩家面板（你）');assert.equal($('[data-mat-player="1"]').textContent,'玩家面板（AI 1）');
 $('#zoom-btn').onclick();assert.ok(document.body.classList.contains('board-focus'));assert.equal($('#zoom-btn').getAttribute('aria-pressed'),'true');assert.equal($('#zoom-btn').dataset.zoomState,'shrink');assert.equal($('#zoom-btn').parentElement.className,'board-column');assert.ok($('#zoom-btn svg'));$('#zoom-btn').onclick();assert.ok(!document.body.classList.contains('board-focus'));
 const smallMatIcon=$('#mat-preview').innerHTML;$('#mat-preview').onclick();assert.ok(document.body.classList.contains('mat-focus'));assert.ok(!$('#modal').open);assert.equal($('#mat-preview').dataset.zoomState,'shrink');assert.equal($('#mat-preview').getAttribute('aria-label'),'缩小玩家面板');assert.notEqual($('#mat-preview').innerHTML,smallMatIcon);$('#mat-preview').onclick();assert.equal($('#mat-preview').dataset.zoomState,'expand');assert.equal($('#mat-preview').innerHTML,smallMatIcon);assert.equal($('#mat-preview').parentElement.id,'mat-board');
 assert.equal($('#round-label').textContent,'第 2 轮');assert.ok(!$('#round-label').textContent.includes('牌库'));assert.equal(document.querySelectorAll('#players .player-summary').length,2);assert.ok([...document.querySelectorAll('#players .player')].every(e=>e.children.length===2));assert.ok($('link[href^="compact-table.css"]'));assert.equal($('.reserve-links strong').textContent,'运河板块14/14');
 assert.equal(document.querySelectorAll('#players .player-summary').length,2);assert.ok([...document.querySelectorAll('#players .player')].every(e=>e.children.length===2));assert.ok(!$('#round-label').textContent.includes('牌库'));assert.equal($('#action-buttons [data-type="pass"]'),null);assert.equal($('#market-state'),null);
 assert.equal($('#journal-dropdown').hasAttribute('open'),false);assert.equal($('.sidebar #log'),null);
 assert.equal(document.querySelectorAll('.industry-resources').length,0);assert.equal($('[data-loc="southern"][data-slot="0"] .resource-count').textContent,'2');

 assert.ok($('.market-cube.filled[data-resource="coal"]').classList.contains('resource-piece'));assert.ok($('.market-cube.filled[data-resource="iron"]').classList.contains('resource-piece'));assert.ok($('.slot .resource-count[data-resource="beer"]').classList.contains('resource-piece'));
 const beer=$('[data-beer-merchant]');assert.ok(beer);const merchant=$(`[data-merchant="${beer.dataset.beerMerchant}"]`),handler=merchant.onclick;let clicks=0;merchant.onclick=()=>clicks++;beer.click();assert.equal(clicks,1);beer.onkeydown({key:'Enter',preventDefault:()=>{}});assert.equal(clicks,2);merchant.onclick=handler;
 assert.equal($('#player-reserve').parentElement.className,'mat-workspace');assert.ok($('link[href^="refinement.css"]'));assert.ok($('link[href^="tabletop.css"]'));assert.equal($('#hand-toggle'),null);assert.ok(document.querySelectorAll('img[src*="piece-coin"]').length>0);assert.ok($('link[href^="legibility.css"]'));assert.ok(document.querySelectorAll('img[src*="beer-white.svg"]').length>0);
 $('[data-pile="draw"]').onmouseenter();assert.equal($('#card-catalogue').hidden,false);assert.match($('#catalogue-heading').textContent,/普通牌 40张/);assert.equal(document.querySelectorAll('.catalogue-card').length,40);assert.equal($('#catalogue-opening-discards'),null);
 assert.ok(document.querySelectorAll('.catalogue-card .in-hand').length>0);assert.equal($('#catalogue-close').hidden,true);$('[data-pile="draw"]').onmouseleave();$('#card-catalogue').onmouseenter();await new Promise(r=>setTimeout(r,140));assert.equal($('#card-catalogue').hidden,false);$('#card-catalogue').onmouseleave();await new Promise(r=>setTimeout(r,140));assert.equal($('#card-catalogue').hidden,true);
 $('#menu-btn').onclick();assert.ok($('#pass-menu-btn'));$('#pass-menu-btn').onclick();assert.ok(!$('#modal').open);assert.equal($('#flow-text').textContent,'选择一张弃牌。');$('#flow-cancel').onclick();
 $('[data-mat-player="1"]').onclick();assert.equal(document.querySelectorAll('#hand [data-card]').length,0);$('#action-buttons [data-type="develop"]').onclick();assert.equal(document.querySelectorAll('#hand [data-card]').length,8);assert.ok($('[data-mat-type="coalMine"][data-level="1"]').classList.contains('flow-target'));
 let before=$('[data-mat-type="coalMine"][data-level="1"]').dataset.count;$('[data-mat-type="coalMine"][data-level="1"]').onclick();assert.equal($('[data-mat-type="coalMine"][data-level="1"]').dataset.count,before);
 assert.ok($('[data-card="0"]').classList.contains('discard-allowed'));$('[data-card="0"]').onclick();assert.equal($('[data-mat-type="coalMine"][data-level="1"]').dataset.count,before);$('#flow-finish').onclick();
 assert.equal($('[data-mat-type="coalMine"][data-level="1"]').dataset.count,'0');assert.equal(JSON.parse(store.get('brass-night-save-v1')).players[0].stacks.coalMine[0],2);assert.ok($('[data-mat-type="coalMine"][data-level="2"]').classList.contains('unlocked'));
 assert.ok(!$('#modal').open);assert.match($('#flow-text').textContent,/先选择行动/);assert.ok(document.querySelectorAll('.catalogue-card .discarded').length>0);assert.equal($('#ai-hint'),null);assert.equal($('#action-history-btn'),null);assert.equal($('#journal-dropdown summary').textContent,'对局记录');assert.equal($('#latest-action').hidden,true);assert.ok($('link[href^="action-feedback.css"]'));assert.equal($('#action-announcement').hidden,false);assert.match($('#action-announcement').textContent,/研发/);assert.ok($('[data-mat-type="coalMine"][data-level="1"]').classList.contains('event-develop'));assert.match($('#log').textContent,/研发/);assert.ok($('#log .history-art img'));
 for(const [n,draw,total] of [[3,27,54],[4,28,64]]){
  $('#menu-btn').onclick();$('#back-btn').onclick();
  let game=createGame(Array.from({length:n},(_,i)=>'P'+i),Array(n).fill(false),31);game.order=game.players.map(p=>p.id);store.set('brass-night-save-v1',JSON.stringify(game));$('#resume-btn').onclick();
  assert.equal(document.querySelectorAll('#players .player').length,n);assert.equal(document.querySelectorAll('[data-mat-player]').length,n);assert.match($('[data-pile="draw"]').textContent,new RegExp(String(draw)));assert.equal($('[data-pile="wildLocation"]').textContent,'万能地点牌');assert.equal($('[data-pile="wildIndustry"]').textContent,'万能产业牌');
  assert.equal(document.querySelectorAll('.merchant-beer').length,game.merchants.filter(m=>m.beer).length);for(let id=1;id<n;id++){$(`[data-mat-player="${id}"]`).onclick();assert.equal(document.querySelectorAll('#hand [data-card]').length,0);assert.equal(document.querySelectorAll('#hand [data-card-back]').length,8);assert.ok([...document.querySelectorAll('#hand img')].every(e=>e.getAttribute('src')==='assets/cards/piece-card-back.webp'));}$('[data-mat-player="0"]').onclick();assert.equal(document.querySelectorAll('#hand [data-card]').length,8);
  $('[data-pile="draw"]').onmouseenter();assert.match($('#catalogue-heading').textContent,new RegExp('普通牌 '+total+'张'));$('[data-pile="draw"]').onmouseleave();await new Promise(r=>setTimeout(r,140));assert.equal($('#card-catalogue').hidden,true);
 }

 $('#menu-btn').onclick();$('#back-btn').onclick();
 const warningGame=createGame(['You','AI'],[false,true],52);warningGame.gameId='warning-game-one';warningGame.round=2;warningGame.order=[0,1];warningGame.players[0].money=100;warningGame.players[0].hand=Array.from({length:8},()=>({kind:'industry',types:['brewery']}));
 const restore=g=>{store.set('brass-night-save-v1',JSON.stringify(g));$('#resume-btn').onclick();};
 const proposeDerby=()=>{$('#action-buttons [data-type="build"]').onclick();assert.ok($('[data-loc="derby"][data-slot="0"]').classList.contains('flow-target'));$('[data-loc="derby"][data-slot="0"]').onclick();$('[data-industry-option="brewery"]').onclick();$('[data-card="0"]').onclick();$('#flow-finish').onclick();};
 restore(warningGame);proposeDerby();assert.equal($('#modal-title').textContent,'本局没有此城市的地点牌');assert.ok($('#skip-city-warning'));assert.equal(JSON.parse(store.get('brass-night-save-v1')).rev,0);$('#modal-close').onclick();assert.match($('#flow-text').textContent,/先选择行动/);
 proposeDerby();$('#skip-city-warning').checked=true;$('#continue-city-build').onclick();assert.equal(store.get('brass-missing-city-warning:warning-game-one'),'1');assert.equal(JSON.parse(store.get('brass-night-save-v1')).rev,1);assert.ok(JSON.parse(store.get('brass-night-save-v1')).board['derby:0']);assert.match($('#action-announcement').textContent,/建造 德比 酿酒厂/);
 $('#menu-btn').onclick();$('#back-btn').onclick();const resumed=structuredClone(warningGame);resumed.rev=2;restore(resumed);proposeDerby();assert.ok(!$('#modal').open);assert.equal(JSON.parse(store.get('brass-night-save-v1')).rev,3);
 $('#menu-btn').onclick();$('#back-btn').onclick();const newGame=structuredClone(warningGame);newGame.gameId='warning-game-two';restore(newGame);proposeDerby();assert.equal($('#modal-title').textContent,'本局没有此城市的地点牌');$('#cancel-city-build').onclick();assert.equal(JSON.parse(store.get('brass-night-save-v1')).rev,0);$('#menu-btn').onclick();$('#back-btn').onclick();
 $('#menu-btn').onclick();$('#back-btn').onclick();
 const networkGame=createGame(['You','AI'],[false,true],62);networkGame.gameId='warning-network';networkGame.round=2;networkGame.order=[0,1];networkGame.players[0].money=100;
 store.set('brass-night-save-v1',JSON.stringify(networkGame));$('#resume-btn').onclick();
 const proposeRoute=()=>{$('#action-buttons [data-type="network"]').onclick();$('[data-route="stokeOnTrent-stone"]').onclick();$('[data-card="0"]').onclick();$('#flow-finish').onclick();};
 proposeRoute();assert.equal($('#modal-title').textContent,'连接通向缺少地点牌的城市');assert.match($('#modal-content').textContent,/斯托克/);assert.match($('#modal-content').textContent,/斯东/);assert.equal(JSON.parse(store.get('brass-night-save-v1')).rev,0);
 $('#cancel-city-build').onclick();assert.ok(!modal.open);assert.equal(JSON.parse(store.get('brass-night-save-v1')).rev,0);
 proposeRoute();$('#skip-city-warning').checked=true;$('#continue-city-build').onclick();assert.ok(!modal.open);assert.ok(JSON.parse(store.get('brass-night-save-v1')).links['stokeOnTrent-stone']);assert.equal(store.get('brass-missing-city-warning:warning-network'),'1');
 $('#menu-btn').onclick();$('#back-btn').onclick();

 const over=createGame(['You','AI'],[false,true],73);over.gameId='own-cover';over.round=2;over.order=[0,1];over.players[0].money=100;over.players[0].stacks.ironWorks=over.players[0].stacks.ironWorks.filter(level=>level>1);over.board['birmingham:2']={owner:0,type:'ironWorks',level:1,resource:1,flipped:false};over.links['birmingham-oxford']={owner:0};over.players[0].hand=Array.from({length:8},()=>({kind:'location',loc:'birmingham'}));
 restore(over);
 const blocked=$('[data-route="birmingham-oxford"]');blocked.getBoundingClientRect=()=>({left:200,width:30,bottom:300});blocked.onclick();assert.equal($('#placement-hint').hidden,false);assert.match($('#placement-hint').textContent,/该线路不能建造/);assert.equal(JSON.parse(store.get('brass-night-save-v1')).rev,0);$('#flow-cancel').onclick();
 const blockedIndustry=$('[data-loc="derby"][data-slot="0"]');blockedIndustry.getBoundingClientRect=()=>({left:200,width:30,bottom:300});blockedIndustry.onclick();assert.match($('#placement-hint').textContent,/没有匹配/);$('#flow-cancel').onclick();
 assert.equal($('#player-action-hint').hidden,false);assert.match($('#player-action-hint').textContent,/先选择行动/);
 const proposeCover=()=>{$('#action-buttons [data-type="build"]').onclick();$('[data-loc="birmingham"][data-slot="2"]').onclick();$('[data-industry-option="ironWorks"]').onclick();$('[data-card="0"]').onclick();$('#flow-finish').onclick();};
 proposeCover();assert.equal($('#modal-title').textContent,'确认覆盖自己的产业');assert.equal(JSON.parse(store.get('brass-night-save-v1')).board['birmingham:2'].level,1);$('#cancel-overbuild').onclick();assert.equal(JSON.parse(store.get('brass-night-save-v1')).rev,0);
 proposeCover();$('#skip-overbuild-warning').checked=true;$('#continue-overbuild').onclick();assert.ok(!modal.open);assert.equal(JSON.parse(store.get('brass-night-save-v1')).board['birmingham:2'].level,2);assert.equal(store.get('brass-own-overbuild-warning:own-cover'),'1');
 $('#menu-btn').onclick();$('#back-btn').onclick();restore(over);proposeCover();assert.ok(!modal.open);assert.equal(JSON.parse(store.get('brass-night-save-v1')).rev,1);
 $('#menu-btn').onclick();$('#back-btn').onclick();restore({...over,gameId:'another-cover'});proposeCover();assert.equal($('#modal-title').textContent,'确认覆盖自己的产业');$('#modal-close').onclick();assert.match($('#flow-text').textContent,/先选择行动/);
 $('#menu-btn').onclick();$('#back-btn').onclick();

 const saleGame=createGame(['You','AI'],[false,true],81);saleGame.gameId='sale-loop';saleGame.order=[0,1];saleGame.round=2;saleGame.era='rail';saleGame.players[0].stacks.coalMine=saleGame.players[0].stacks.coalMine.filter(level=>level>1);
 saleGame.board={'worcester:0':{owner:0,type:'cottonMill',level:2,resource:0,flipped:false},'redditch:0':{owner:0,type:'cottonMill',level:2,resource:0,flipped:false},'southern:0':{owner:0,type:'brewery',level:2,resource:1,flipped:false}};
 saleGame.links={'gloucester-worcester':{owner:0},'gloucester-redditch':{owner:0}};saleGame.merchants=[{id:0,loc:'gloucester',buys:'any',beer:true}];restore(saleGame);
 $('#action-buttons [data-type="sell"]').onclick();$('[data-card="0"]').onclick();assert.ok($('[data-merchant="0"]').classList.contains('flow-target'));assert.equal(document.querySelectorAll('[data-flow-option]').length,0);
 $('[data-beer-merchant="0"]').onclick();assert.match($('#flow-text').textContent,/啤酒已选 1 \/ 所需 0 桶/);assert.equal($('#flow-finish').hidden,true);
 $('[data-loc="worcester"][data-slot="0"]').onclick();assert.match($('#flow-text').textContent,/继续选择待售产业.*确认出售/);assert.ok($('[data-loc="worcester"][data-slot="0"]').classList.contains('flow-selected'));assert.ok(!$('[data-mat-type="coalMine"][data-level="2"]').classList.contains('flow-target'));
 $('[data-loc="redditch"][data-slot="0"]').onclick();assert.equal($('#flow-finish').hidden,true);$('[data-loc="southern"][data-slot="0"]').onclick();assert.match($('#flow-text').textContent,/啤酒已选 2 \/ 所需 2 桶/);assert.equal(JSON.parse(store.get('brass-night-save-v1')).rev,0);assert.ok(!modal.open);assert.equal($('#flow-finish').textContent,'确认出售');$('#flow-finish').onclick();
 assert.equal(JSON.parse(store.get('brass-night-save-v1')).rev,0);assert.match($('#flow-text').textContent,/免费研发/);assert.ok(!$('[data-mat-type="coalMine"][data-level="1"]').classList.contains('flow-target'));assert.ok($('[data-mat-type="coalMine"][data-level="2"]').classList.contains('flow-target'));assert.equal(document.querySelectorAll('[data-flow-option]').length,1);
 $('[data-mat-type="coalMine"][data-level="2"]').onclick();assert.equal($('#flow-finish').textContent,'确认奖励');$('#flow-finish').onclick();
 const sold=JSON.parse(store.get('brass-night-save-v1'));assert.equal(sold.rev,1);assert.ok(sold.board['worcester:0'].flipped&&sold.board['redditch:0'].flipped);assert.equal(sold.board['southern:0'].resource,0);assert.equal(sold.players[0].stacks.coalMine.length,saleGame.players[0].stacks.coalMine.length-1);assert.equal(sold.players[0].hand.length,7);
 $('#menu-btn').onclick();$('#back-btn').onclick();

 const shared=createGame(['You','AI'],[false,true],111);shared.gameId='shared-slot';shared.order=[0,1];shared.round=2;shared.players[0].money=100;
 shared.players[0].hand[0]={id:998,kind:'location',loc:'birmingham'};
 shared.links['birmingham-oxford']={owner:1};
 for(const i of [1,3])shared.board[`birmingham:${i}`]={owner:1,type:'manufacturer',level:1,flipped:false,resource:0};
 restore(shared);
 $('#action-buttons [data-type="build"]').onclick();
 const drawPile=$('[data-pile="draw"]');drawPile.onmouseenter();assert.equal($('#card-catalogue').hidden,false);
 $('[data-loc="birmingham"][data-slot="0"]').onclick();
 const picker=$('#industry-picker');assert.equal(picker.hidden,false);assert.equal(picker.getAttribute('aria-label'),'伯明翰可建产业');
 assert.equal($('#card-catalogue').hidden,true);drawPile.onmouseenter();drawPile.onfocus();drawPile.onclick();assert.equal($('#card-catalogue').hidden,true);
 assert.deepEqual([...picker.querySelectorAll('button')].map(b=>b.dataset.industryOption),['cottonMill','manufacturer']);
 assert.equal(picker.querySelectorAll('img').length,2);assert.equal($('#flow-options').children.length,0);
 $('[data-industry-option="manufacturer"]').onclick();assert.equal(picker.hidden,true);assert.equal($('[data-card="0"]').getAttribute('aria-pressed'),'true');
 drawPile.onmouseenter();assert.equal($('#card-catalogue').hidden,false);drawPile.onmouseleave();
 $('#flow-finish').onclick();assert.equal(JSON.parse(store.get('brass-night-save-v1')).board['birmingham:0'].type,'manufacturer');
 $('#menu-btn').onclick();$('#back-btn').onclick();

 const review=createGame(['You','AI'],[false,true],44);review.gameId='turn-review';review.round=2;review.order=[1,0];review.turn=1;
 review.players[0].income=14;review.players[1].spent=5;review.players[0].spent=2;
 review.players[0].vp=review.players[1].income;
 restore(review);
 const overlappingVP=$('.track-token.vp[data-player="0"]'),overlappingIncome=$('.track-token.income[data-player="1"]');
 assert.equal(overlappingVP.dataset.trackSpace,overlappingIncome.dataset.trackSpace);
 overlappingIncome.onclick();assert.match(trackDetail.textContent,/收入轨/);assert.doesNotMatch(trackDetail.textContent,/VP/);
 overlappingVP.onmouseenter();assert.match(trackDetail.textContent,/当前 VP 10 分/);assert.doesNotMatch(trackDetail.textContent,/收入/);assert.equal(trackDetail.children.length,1);
 overlappingVP.onmouseleave();assert.equal(trackDetail.hidden,true);
 const saved=()=>JSON.parse(store.get('brass-night-save-v1'));
 const pass=()=>{$('#menu-btn').onclick();$('#pass-menu-btn').onclick();$('[data-card="0"]').onclick();$('#flow-finish').onclick();};
 pass();assert.equal(saved().used,1);assert.equal($('#end-turn').hidden,true);assert.equal($('#latest-action').hidden,true);
 pass();assert.equal(saved().turnPending,true);assert.equal(saved().players[0].hand.length,6);assert.equal(saved().deck.length,review.deck.length);assert.match($('#undo-action').textContent,/2/);
 $('#menu-btn').onclick();$('#back-btn').onclick();$('#resume-btn').onclick();
 $('#undo-action').onclick();assert.equal(saved().used,1);assert.equal(saved().rev,3);assert.equal(saved().players[0].hand.length,7);
 $('#undo-action').onclick();assert.equal(saved().used,0);assert.equal(saved().rev,4);assert.deepEqual(saved().players[0].hand,review.players[0].hand);assert.deepEqual(saved().actionHistory,review.actionHistory);assert.equal($('#undo-action').hidden,true);
 pass();pass();$('#end-turn').onclick();const settled=saved();
 assert.equal(settled.round,3);assert.deepEqual(settled.order,[0,1]);assert.equal(settled.players[0].money,review.players[0].money+2);assert.equal(settled.players[0].hand.length,8);assert.equal($('#undo-action').hidden,true);
 assert.equal($('#latest-action').hidden,false);assert.equal($('#latest-action strong').textContent,'刚刚 · You');assert.deepEqual([...$('#latest-action ol').children].map(e=>e.textContent),['弃牌跳过行动','弃牌跳过行动']);
 pass();assert.equal($('#latest-action ol').children.length,2);$('#undo-action').onclick();assert.equal($('#latest-action ol').children.length,2);
 assert.match($('#turn-transition').textContent,/第 2 轮结算/);assert.match($('#turn-transition').textContent,/第 3 轮开始/);assert.equal($('#turn-transition li').textContent,'1You原第 2');
 $('#menu-btn').onclick();$('#back-btn').onclick();

 // Both maps start and resume through the same page, including after changing player count.
 $('#player-count option[value="2"]').selected=true;
 $('#map-choice option[value="duel"]').selected=true;$('#map-choice').onchange();
 assert.equal($('#map-choice-field').hidden,false);assert.equal($('.lobby-board img').getAttribute('src'),'assets/board-duel.webp?v=0.62');
 $('#ai-start').onclick();const duelSave=store.get('brass-night-save-v1');
 assert.equal(JSON.parse(duelSave).mapId,'duel');assert.equal(document.querySelectorAll('[data-loc]').length,34);assert.equal(document.querySelectorAll('[data-merchant]').length,5);
 assert.equal(document.querySelectorAll('.market-cube.coal.filled').length,7);
 $('#menu-btn').onclick();$('#back-btn').onclick();
 $('#player-count option[value="3"]').selected=true;$('#player-count').onchange();
 assert.equal($('#map-choice-field').hidden,true);assert.equal(document.body.dataset.map,'standard');
 $('#ai-start').onclick();assert.equal(saved().players.length,3);assert.equal(saved().mapId,'standard');
 $('#menu-btn').onclick();$('#back-btn').onclick();
 $('#player-count option[value="2"]').selected=true;$('#player-count').onchange();
 assert.equal($('#map-choice-field').hidden,false);assert.equal(document.body.dataset.map,'duel');
 $('#map-choice option[value="standard"]').selected=true;$('#map-choice').onchange();$('#ai-start').onclick();
 assert.equal(saved().mapId,'standard');assert.equal(saved().players.length,2);assert.ok($('[data-loc="derby"]'));
 $('#menu-btn').onclick();$('#back-btn').onclick();
 store.set('brass-night-save-v1',duelSave);$('#resume-btn').onclick();
 assert.equal(document.body.dataset.map,'duel');assert.equal($('.board-art').getAttribute('src'),'assets/board-duel.webp?v=0.62');assert.equal(document.querySelectorAll('[data-loc]').length,34);
 $('#menu-btn').onclick();$('#back-btn').onclick();
 store.set('brass-night-save-v1',JSON.stringify(review));$('#resume-btn').onclick();
 assert.equal(document.body.dataset.map,'standard');assert.ok($('[data-loc="derby"]'));
 $('#menu-btn').onclick();$('#back-btn').onclick();

 $('#player-count option[value="4"]').selected=true;$('#player-count').onchange();
 assert.equal(document.body.dataset.map,'standard');
 $('#player-count option[value="2"]').selected=true;$('#player-count').onchange();
 assert.equal(document.body.dataset.map,'duel');assert.equal($('#map-choice').value,'duel');

});
