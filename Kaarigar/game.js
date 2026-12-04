/* kārigaṛ — game logic, rendering and drag & drop. Data lives in data.js. */
{
const LOTUS=f=>`<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M24 4C30 14 30 26 24 36C18 26 18 14 24 4ZM24 36C14 34 6 26 4 14C14 16 22 24 24 36ZM24 36C34 34 42 26 44 14C34 16 26 24 24 36Z" fill="${f}" stroke="#1F1B18" stroke-width="2"/></svg>`;
const view=document.getElementById('view');
let S={phase:'welcome',count:2,names:['','','',''],avs:[0,1,2,3],quick:true};
let cont=null,pickCb=null;

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const cur=()=>S.players[S.cur];
const nextP=()=>S.players[(S.cur+1)%S.players.length];
const log=t=>{S.log.unshift(t);S.log.length=Math.min(S.log.length,40);};
const countBy=a=>a.reduce((o,m)=>(o[m]=(o[m]||0)+1,o),{});
const removeRandom=(a,k)=>{const o=[];for(let i=0;i<k&&a.length;i++)o.push(a.splice(Math.floor(Math.random()*a.length),1)[0]);return o;};
const ini=n=>n.trim().split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase()||'?';

function newGame(){
  const n=S.count,names=S.names.slice(0,n).map((x,i)=>(x||'').trim()||('Player '+(i+1)));
  const cd=[];Object.keys(CRAFTS).forEach(k=>cd.push(k,k));shuffle(cd);
  const deck=[];Object.keys(RES_COUNTS).forEach(m=>{for(let i=0;i<RES_COUNTS[m];i++)deck.push({t:'r',m});});
  Object.keys(SPECIALS).forEach(id=>deck.push({t:'s',id}));shuffle(deck);
  const players=names.map((nm,i)=>({name:nm,color:PCOL[i],av:S.avs[i],hand:[],crafts:[cd.pop()],done:[],coins:0,gi:0,faded:[],seen:0,news:[]}));
  S={phase:'handoff',count:S.count,names:S.names,avs:S.avs,quick:S.quick,players,cur:0,turn:0,craftDeck:cd,deck,disc:{A:[],B:[]},log:[],lastRound:false,modal:null,pool:null};
  log('The game begins. Everyone secretly drew one craft card.');render();
}
function beginTurn(){S.phase='turn';cur().seen=S.log.length;S.news=cur().news||[];cur().news=[];checkComplete(render);}
function afterAction(){
  S.modal=null;
  checkComplete(()=>{
    const p=cur(),goal=target();
    const go=()=>{
      if(S.deck.length===0&&!S.lastRound){S.lastRound=true;log('The resource deck is empty. Final round!');}
      const nx=(S.cur+1)%S.players.length;S.turn++;
      if(S.lastRound&&nx===(S.ender!=null?S.ender:0)){endGame();return;}
      S._next=nx;S.done=true;render();
    };
    if(!S.lastRound&&p.done.length>=goal){
      S.lastRound=true;S.ender=S.cur;log(p.name+' mastered '+goal+' crafts. Last round!');
      S.players.forEach(o=>{if(o!==p)o.news.push(p.name+' mastered '+goal+' crafts. This is your last turn');});
      S.modal={type:'final'};cont=go;render();return;
    }
    go();
  });
}
const target=()=>S.players.length===2?3:2;
function passOn(){S.cur=S._next;S.modal=null;S.gain=null;S.done=false;S.news=[];S.phase='handoff';render();}
function checkComplete(done){
  const p=cur();
  for(let i=0;i<p.crafts.length;i++){
    const k=p.crafts[i],need=CRAFTS[k].need,have=countBy(p.hand);
    if(Object.keys(need).every(m=>(have[m]||0)>=need[m])){
      for(const m in need)for(let c=0;c<need[m];c++)p.hand.splice(p.hand.indexOf(m),1);
      p.crafts.splice(i,1);p.done.push(k);p.coins+=CRAFTS[k].coins;
      log(p.name+' completed '+CRAFTS[k].name+' (+'+CRAFTS[k].coins+' coins).');
      Sound.play('complete');S.modal={type:'reveal',craft:k,tab:0};cont=()=>checkComplete(done);render();return;
    }
  }
  done();
}
/* actions */
function actDraw(){Sound.play('draw');S.pool=[];drawStep();}
/* draw helper.
   1) of the two cards you draw, at least one is a material your crafts still need (if any are left in the deck)
   2) pity: after 2 turns without gaining a useful material, that helpful card comes from the craft you're closest to finishing */
function missing(p,onlyClosest){
  const have=countBy(p.hand),out={};let crafts=p.crafts;
  if(onlyClosest&&crafts.length>1){const left=k=>Object.keys(CRAFTS[k].need).reduce((s,m)=>s+Math.max(0,CRAFTS[k].need[m]-(have[m]||0)),0);crafts=[crafts.slice().sort((a,b)=>left(a)-left(b))[0]];}
  for(const k of crafts)for(const m in CRAFTS[k].need){const n=CRAFTS[k].need[m]-(have[m]||0);if(n>0)out[m]=1;}
  return out;
}
function nudgeDeck(){
  if(!S.quick||!S.deck.length||S.deck[S.deck.length-1].t!=='r')return;
  const p=cur(),slot=S.pool.length,anyUseful=S.pool.some(m=>missing(p)[m]);
  if(slot===0&&!(p.dry>=2))return;          // first card stays random unless the pity rule is on
  if(slot===1&&anyUseful)return;           // already have a useful one
  let want=missing(p,p.dry>=2);if(!Object.keys(want).length)want=missing(p);
  if(!Object.keys(want).length)return;
  const cand=[];S.deck.forEach((c,i)=>{if(c.t==='r'&&want[c.m])cand.push(i);});
  if(!cand.length)return;
  const j=cand[Math.floor(Math.random()*cand.length)],t=S.deck.length-1;[S.deck[j],S.deck[t]]=[S.deck[t],S.deck[j]];
}
function noteGain(p,m){const useful=m&&missing(p)[m];p.dry=useful?0:(p.dry||0)+1;}
function drawStep(){
  while(S.pool.length<2&&S.deck.length){nudgeDeck();const c=S.deck.pop();if(c.t==='s'){showSpecial(c.id,drawStep);return;}S.pool.push(c.m);}
  if(S.pool.length===2){S.modal={type:'keep',kept:null,sel:null};render();return;}
  if(S.pool.length===1){noteGain(cur(),S.pool[0]);cur().hand.push(S.pool[0]);S.gain={m:S.pool[0]};log(cur().name+' kept the last resource card.');}
  S.pool=null;afterAction();
}
function keepResolve(keepIdx,pile){
  const p=cur(),kept=S.pool[keepIdx],other=S.pool[1-keepIdx];
  Sound.play('discard');noteGain(p,kept);p.hand.push(kept);S.disc[pile].push(other);S.gain={m:kept,pile};
  log(p.name+' kept a card and discarded '+MATS[other].n+' to pile '+pile+'.');
  S.pool=null;afterAction();
}
function actTake(pile){Sound.play('draw');const m=S.disc[pile].pop();noteGain(cur(),m);cur().hand.push(m);S.gain={m};log(cur().name+' took '+MATS[m].n+' from pile '+pile+'.');afterAction();}
function actCraft(){Sound.play('draw');noteGain(cur(),null);cur().crafts.push(S.craftDeck.pop());S.gain={craft:true};log(cur().name+' drew another craft card.');afterAction();}
/* specials */
function showSpecial(id,after){Sound.play(SPECIALS[id].kind==='h'?'helper':'disrupt');S.modal={type:'special',id};cont=()=>resolveSpecial(id,after);render();}
function blocked(pl,id){if(pl.gi>0){pl.gi--;if(pl!==cur())(pl.news||(pl.news=[])).push('your GI Tag blocked '+SPECIALS[id].name);log(pl.name+'’s GI Tag blocked '+SPECIALS[id].name+'.');return true;}return false;}
function pick(o,fn){S.modal={type:'pick',title:o.title,lead:o.lead,items:o.items,count:o.count,sel:[]};pickCb=fn;render();}
function resolveSpecial(id,after){
  const p=cur(),nm=p.name;S.modal=null;
  switch(id){
    case'flood':
      if(p.hand.length>1&&!blocked(p,id)){const k=Math.floor(p.hand.length/2);removeRandom(p.hand,k);log('Monsoon Flood washed away '+k+' of '+nm+'’s cards.');}
      else if(p.hand.length<=1)log('Monsoon Flood hit '+nm+', but there was nothing to wash away.');
      return after();
    case'middleman':{
      if(!p.hand.length){log('The Middleman found nothing to take from '+nm+'.');return after();}
      if(blocked(p,id))return after();
      const need=Math.min(2,p.hand.length),to=nextP();
      return pick({title:'The Middleman takes his cut',lead:'Choose '+need+' card'+(need>1?'s':'')+' to give to '+to.name+'.',count:need,items:p.hand.map(m=>({label:MATS[m].n,c:MATS[m].c,m}))},sel=>{
        sel.sort((a,b)=>b-a).forEach(ix=>to.hand.push(p.hand.splice(ix,1)[0]));if(to!==p)to.news.push('The Middleman made '+nm+' give you '+need+' card'+(need>1?'s':''));log('The Middleman: '+nm+' gave '+need+' card'+(need>1?'s':'')+' to '+to.name+'.');after();});}
    case'factory':
      S.players.forEach(pl=>{if(pl.hand.length&&!blocked(pl,id)){const l=removeRandom(pl.hand,1);if(pl!==p)pl.news.push('Factory Copy took your '+MATS[l[0]].n);}});log('Factory Copy: everyone lost a resource card.');return after();
    case'shortage':{
      const keys=Object.keys(MATS);
      return pick({title:'Material Shortage',lead:'Name a material. Everyone discards all cards of that type, you included.',count:1,items:keys.map(m=>({label:MATS[m].n,c:MATS[m].c,m}))},sel=>{
        const m=keys[sel[0]];S.players.forEach(pl=>{if(pl.hand.includes(m)&&!blocked(pl,id)){const n=pl.hand.filter(x=>x===m).length;pl.hand=pl.hand.filter(x=>x!==m);if(pl!==p)pl.news.push('a Material Shortage took your '+(n>1?n+' ':'')+MATS[m].n);}});log('Material Shortage: '+nm+' named '+MATS[m].n+'.');after();});}
    case'apprentice':
      if(!p.crafts.length){log('Apprentice Leaves: '+nm+' had no unfinished crafts.');return after();}
      if(blocked(p,id))return after();
      return pick({title:'Your apprentice leaves',lead:'Choose one unfinished craft. It fades and costs you '+FADE+' coins.',count:1,items:p.crafts.map(k=>({label:CRAFTS[k].name,c:CRAFTS[k].panel}))},sel=>{
        const k=p.crafts.splice(sel[0],1)[0];p.coins-=FADE;p.faded.push(k);log('Apprentice Leaves: '+CRAFTS[k].name+' faded from '+nm+'’s workshop.');after();});
    case'family':{
      const drawn=[],aside=[];
      while(drawn.length<3&&S.deck.length){const c=S.deck.pop();if(c.t==='s')aside.push(c);else drawn.push(c.m);}
      aside.forEach(c=>S.deck.splice(Math.floor(Math.random()*(S.deck.length+1)),0,c));
      if(drawn.length<=2){drawn.forEach(m=>p.hand.push(m));log('Family Hands: '+nm+' gathered '+drawn.length+' extra card'+(drawn.length===1?'':'s')+'.');return after();}
      return pick({title:'Family Hands',lead:'Your family helped gather materials. Keep 2 of these 3.',count:2,items:drawn.map(m=>({label:MATS[m].n,c:MATS[m].c,m}))},sel=>{
        sel.forEach(ix=>p.hand.push(drawn[ix]));log('Family Hands: '+nm+' kept 2 extra resource cards.');after();});}
    case'master':{
      const items=[],refs=[];
      ['A','B'].forEach(pl=>S.disc[pl].forEach((m,ix)=>{items.push({label:MATS[m].n+' · pile '+pl,c:MATS[m].c,m,sub:'Pile '+pl});refs.push([pl,ix]);}));
      if(!items.length){log('Master’s Guidance: both discard piles were empty.');return after();}
      return pick({title:'Master’s Guidance',lead:'Take any one card from either discard pile.',count:1,items},sel=>{
        const r=refs[sel[0]],m=S.disc[r[0]].splice(r[1],1)[0];p.hand.push(m);log('Master’s Guidance: '+nm+' took '+MATS[m].n+'.');after();});}
    case'gi':p.gi++;log(nm+' earned a GI Tag.');return after();
  }
  after();
}
function endGame(){
  S.players.forEach(p=>{p.crafts.forEach(k=>{p.faded.push(k);p.coins-=FADE;});p.crafts=[];});
  S.phase='end';S.modal=null;render();
}
/* views */
function craftCard(k,hand,isNew){
  const c=CRAFTS[k],have=countBy(hand);
  const pills=Object.keys(c.need).map(m=>{const h=Math.min(have[m]||0,c.need[m]);return `<span class="pill${h>=c.need[m]?' ok':''}" style="--c:${MATS[m].c}"><i></i>${MATS[m].n} ${h}/${c.need[m]}</span>`;}).join('');
  const size=c.name.length>15?'s':c.name.length>12?'m':'';
  return `<article class="cc${isNew?' new':''}" style="--panel:${c.panel}" aria-label="${c.name} craft card"><div class="in"><div class="mot" style="background-image:url(assets/crafts/${k}-motif.png?v=2)"></div><h3 class="${size}">${c.name}</h3><p>${c.region} · ${c.coins} coins</p><div class="img" style="background-image:url(assets/crafts/${k}.jpg?v=3)"><div class="pills">${pills}</div></div></div></article>`;
}
const resCard=(m,n,extra='')=>`<div class="rc ${extra}" style="--c:${MATS[m].c}"><i style="background-image:url(assets/resources/${m}.jpg)"></i><span>${MATS[m].n}<small>Resource</small></span>${n>1?`<em>×${n}</em>`:''}</div>`;
const soundBtn=()=>`<button class="iconbtn" data-a="sound" aria-label="${Sound.on?'Turn sound off':'Turn sound on'}" aria-pressed="${Sound.on}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/>${Sound.on?'<path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>':'<path d="M17 9l5 6M22 9l-5 6"/>'}</svg></button>`;
const avatar=(p,s)=>p.av!=null&&AVATARS[p.av]?`<span class="avatar pic${s<64?' sm':''}" role="img" aria-label="${esc(p.name)}, ${AVATARS[p.av].n}" style="width:${s}px;height:${s}px;--pc:${p.color};background-image:url(assets/avatars/${AVATARS[p.av].id}.webp)"></span>`:`<span class="avatar" style="width:${s}px;height:${s}px;background:${p.color};font-size:${Math.round(s*.38)}px">${esc(ini(p.name))}</span>`;

function welcomeView(){
  return `<div class="toran big"><img src="assets/toran-large.svg" alt=""></div><div class="welcome">
  <span class="eyebrow">A game about the crafts of India</span>
  <h1 class="wlogo">kārigaṛ</h1>
  <span class="wrule" aria-hidden="true"></span>
  <p class="wline">What the hands remember,<br>the world must not forget.</p>
  <button class="btn wide" data-a="enter" style="margin-top:auto">Begin</button></div>`;
}
function setupView(){
  const inputs=[...Array(S.count)].map((_,i)=>`<div class="namefield"><button type="button" class="avpick" data-a="pickAv" data-i="${i}" aria-label="Choose an avatar for player ${i+1}">${avatar({av:S.avs[i],color:PCOL[i],name:S.names[i]||'Player '+(i+1)},40)}<span class="avedit" aria-hidden="true">✎</span></button><input data-name="${i}" value="${esc(S.names[i])}" placeholder="Player ${i+1}" maxlength="14" aria-label="Player ${i+1} name" autocomplete="off"></div>`).join('');
  const seg=[2,3,4].map(n=>`<button type="button" data-a="count" data-n="${n}" aria-pressed="${S.count===n}">${n}</button>`).join('');
  return `<div class="toran"><img src="assets/toran-large.svg" alt=""></div><div class="setup">
  <div class="top"><span class="eyebrow">A game about the crafts of India</span><span style="display:flex;gap:6px">${soundBtn()}<button class="iconbtn" data-a="rules" aria-label="How to play" style="border-radius:50%;font:600 18px var(--card)">?</button></span></div>
  <div><h1 class="logo">kārigaṛ</h1><p class="muted" style="font-size:17px;margin-top:4px">Collect the materials. Finish the craft.<br>Don’t let it fade.</p></div>
  <section class="panel" aria-label="Players"><div class="top"><span class="eyebrow">Who’s playing?</span><div class="seg" role="group" aria-label="Number of players">${seg}</div></div>${inputs}</section>
  <div style="margin-top:auto;display:flex;flex-direction:column;gap:6px;align-items:center"><button class="btn wide" data-a="start">Start the game</button><span class="muted" style="font-size:13px">One phone · pass it around · 2–4 players</span></div></div>`;
}
function handoffView(){
  const p=cur();
  return `<div class="toran"><img src="assets/toran-small.svg" alt=""></div><div class="handoff">
  <span style="font:400 26px var(--display)">kārigaṛ</span>
  <div class="hoav">${avatar(p,128)}</div>
  <p class="muted" style="font-size:17px;margin-top:10px">Pass the phone to</p>
  <h1 style="font:400 54px/1.05 var(--display)">${esc(p.name)}</h1>
  <p class="muted">Everyone else, look away. Your cards are secret.</p>
  <figure class="handover"><img src="assets/handover.png" alt="One hand in a pink sleeve passes the phone to another in a mustard sleeve, both wearing gold bangles"></figure>
  <div style="width:100%;padding-top:18px"><button class="btn wide" data-a="begin"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>I’m ${esc(p.name)}, show my cards</button></div></div>`;
}
function turnView(){
  const p=cur(),round=Math.floor(S.turn/S.players.length)+1,idle=!S.modal&&!S.done,rv=S.done&&S.gain?S.gain:{};
  const opps=S.players.filter((_,i)=>i!==S.cur).map(o=>`<div class="opp">${avatar(o,30)}<div><b>${esc(o.name)}</b><br><span>${o.hand.length} cards · ${o.coins} coins${o.done.length?' · '+o.done.length+'✓':''}</span></div></div>`).join('');
  const canCraft=S.craftDeck.length>0&&p.crafts.length<3;
  const pile=k=>{const a=S.disc[k],t=a[a.length-1];return `<div class="slot pile${S.done&&rv.pile===k?' new':''}" data-pile="${k}">${t?`<div data-drag="pile${k}">${resCard(t,1)}</div>`:'<div class="back empty"></div>'}Pile ${k} · ${a.length}</div>`;};
  const table=`<section class="table" aria-label="Table"><div class="tgroup decks">
   <div class="slot">${canCraft?'<div class="back craft" data-drag="craft"></div>':'<div class="back empty"></div>'}Crafts · ${S.craftDeck.length}</div>
   <div class="slot">${S.deck.length?`<div class="back res${idle?' bob':''}" data-drag="deck"><b>${S.deck.length}</b></div>`:'<div class="back empty"></div>'}Resources</div></div>
   <div class="tgroup piles">${pile('A')}${pile('B')}</div></section>`;
  const crafts=p.crafts.map((k,i)=>craftCard(k,p.hand,rv.craft&&i===p.crafts.length-1)).join('')+(p.crafts.length<3?`<div class="emptycraft">Drag a craft card here to take on another craft</div>`:'');
  const g=countBy(p.hand),hand=Object.keys(MATS).filter(m=>g[m]).map(m=>resCard(m,g[m],rv.m===m?'new':'')).join('')||'<span class="muted" style="font-size:14px;align-self:center">No resources yet. Drag the resource deck here.</span>';
  const nothing=!S.deck.length&&!S.disc.A.length&&!S.disc.B.length&&!canCraft;
  return `<div class="toran"><img src="assets/toran-small.svg" alt=""></div><div class="turn"><div class="turnbody">
   <div class="top">${avatar(p,34)}<div style="flex:1;line-height:1.1"><div style="font:400 21px var(--display)">${esc(p.name)}’s turn</div><div class="muted" style="font-size:13px">Round ${round}${S.lastRound?' · final round':''} · make one move</div></div>
     ${soundBtn()}<button class="iconbtn" data-a="rules" aria-label="How to play"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01"/></svg></button>
     <button class="iconbtn" data-a="askNew" aria-label="New game"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg></button></div>
   <section class="opps" aria-label="Other players">${opps}</section>
   ${table}
   ${S.done?`<p class="hint" id="hint">${esc(S.log[0]||'')}</p>`:`<p class="hint" id="hint">${S.news&&S.news.length?esc('While you were away: '+S.news.join(' · ')+'.'):nothing?'Nothing left to take.':'Drag a card from the table, or tap it'}</p>`}
   ${nothing&&!S.done?'<button class="btn ghost" data-a="pass">Pass this turn</button>':''}
   <section class="crafts" data-drop="crafts" aria-label="Your crafts"><div class="top"><span class="eyebrow">Your crafts · ${p.crafts.length} of 3</span>${p.crafts.length>1?'<span class="muted" style="font-size:12px">swipe ›</span>':''}</div><div class="crow">${crafts}</div></section>
   </div>
   <section class="tray" data-drop="hand" aria-label="Your hand">
     <div class="handbox"><span class="eyebrow">Your hand · ${p.hand.length}</span><div class="hand">${hand}</div></div>
     <div class="tallies"><div class="coinbox madebox" aria-label="${p.done.length} of ${target()} crafts made"><span class="minicraft" aria-hidden="true"><i></i><i></i></span><b class="coinnum">${p.done.length}<small>/${target()}</small></b><small>crafts</small></div><div class="coinbox" aria-label="${p.coins} coins"><img class="coinicon" src="assets/coins.webp" alt=""><b class="coinnum">${p.coins}</b><small>coins</small>${p.gi?`<small class="gitag">GI ×${p.gi}</small>`:''}</div></div>
     ${S.done?`<button class="btn wide" data-a="passOn">Hide my cards · pass to ${esc(S.players[S._next].name)}</button>`:''}
   </section></div>`;
}
function endView(){
  const r=S.players.slice().sort((a,b)=>b.coins-a.coins||b.done.length-a.done.length),t=r[0];
  const rows=r.map(p=>{const w=p.coins===t.coins&&p.done.length===t.done.length;return `<tr${w?' class="win"':''}><td>${esc(p.name)}${w?' · winner':''}</td><td class="n">${p.coins}</td><td>${p.done.map(k=>CRAFTS[k].name).join(', ')||'None'}</td><td>${p.faded.map(k=>CRAFTS[k].name).join(', ')||'None'}</td></tr>`;}).join('');
  return `<div class="toran"><img src="assets/toran-small.svg" alt=""></div><div class="setup" style="text-align:left">
   <span class="eyebrow">The season is over</span><h1 style="font:400 48px/1 var(--display)">${esc(t.name)} wins</h1>
   <div class="endfaces">${r.map(p=>{const w=p.coins===t.coins&&p.done.length===t.done.length,av=AVATARS[p.av];return `<figure class="${w?'win':''}">${av?`<img src="assets/avatars/${av.id}-${w?'happy':'sad'}.webp" alt="${esc(p.name)}, ${w?'smiling':'sad'}">`:''}<figcaption><b>${esc(p.name)}</b><span>${p.coins} coins</span></figcaption></figure>`;}).join('')}</div>
   <p class="muted">${t.coins} coins · ${t.done.length} craft${t.done.length===1?'':'s'} completed</p>
   <div class="panel" style="overflow-x:auto"><table class="score"><thead><tr><th>Player</th><th>Coins</th><th>Made</th><th>Faded</th></tr></thead><tbody>${rows}</tbody></table></div>
   <p class="muted" style="font-size:14px">Unfinished crafts faded away. Each faded craft cost ${FADE} coins.</p>
   <button class="btn wide" data-a="again" style="margin-top:auto">Play again</button></div>`;
}
function modalView(){
  const m=S.modal;if(!m)return'';let b='';
  if(m.type==='rules')b=`<h2>How to play</h2><ol class="rules"><li>Everyone secretly holds a craft card listing the materials it needs.</li><li>On your turn make one move: drag the resource deck to your hand (draw 2, keep 1, discard 1), drag the top of pile A or B to your hand, or drag the craft deck to your crafts (hold up to 3). Tapping works too.</li><li>Special cards hide in the resource deck and act the moment they’re drawn.</li><li>Gather every material on a craft card to complete it and earn its coins.</li><li>The first to complete 3 crafts (2 crafts with 3–4 players) starts the last round: everyone else gets one more turn. If the resource deck runs out first, finish the round.</li><li>Then unfinished crafts fade and cost ${FADE} coins each. Most coins wins.</li></ol><button class="btn wide" data-a="close">Got it</button>`;
  else if(m.type==='avatar'){const i=m.i;b=`<h2>Choose your kārigar</h2><p class="muted" style="text-align:center">${esc(S.names[i]||'Player '+(i+1))} plays as…</p><div class="avgrid">${AVATARS.map((a,v)=>{const who=S.avs.indexOf(v),mine=who===i,taken=who>-1&&who<S.count&&!mine;return `<button class="avopt${mine?' on':''}" data-a="setAv" data-v="${v}" aria-pressed="${mine}"><img src="assets/avatars/${a.id}.webp" alt=""><b>${a.n}</b>${taken?`<small>Swap with ${esc(S.names[who]||'Player '+(who+1))}</small>`:''}</button>`;}).join('')}</div><button class="btn ghost wide" data-a="close">Done</button>`;}
  else if(m.type==='final'){const p=cur(),av=AVATARS[p.av];b=`<span class="eyebrow">A master kārigar</span>${av?`<img class="face big" src="assets/avatars/${av.id}-happy.webp" alt="">`:''}<h2>${esc(p.name)} has mastered ${target()} crafts!</h2><p class="muted" style="text-align:center">Everyone else gets one last turn. Any craft still unfinished after that will fade away.</p><button class="btn wide" data-a="spOk">Begin the last round</button>`;}
  else if(m.type==='confirmNew')b=`<h2>Start a new game?</h2><p class="muted" style="text-align:center">This ends the current game.</p><div style="display:flex;gap:8px;width:100%"><button class="btn ghost" style="flex:1" data-a="close">Keep playing</button><button class="btn" style="flex:1" data-a="again">New game</button></div>`;
  else if(m.type==='keep'){
    const kept=m.kept;
    const cards=S.pool.map((mat,i)=>kept===i?`<div class="rc big" style="--c:${MATS[mat].c};opacity:.35"><i></i><span>Kept</span></div>`:`<div data-drag="k${i}" data-i="${i}">${resCard(mat,1,'big'+(m.sel===i?' sel':''))}</div>`).join('');
    const msg=kept==null?(m.sel==null?'Drag one card into your hand, the other onto a pile. Or tap a card to keep it.':'Now tap a pile for the other card.'):'Drag the other card onto pile A or B.';
    b=`<h2>Keep one, discard one</h2><p class="muted" style="text-align:center;font-size:14px">${msg}</p>
     <div class="zones"><button type="button" class="zone" data-drop="kA" data-a="kpile" data-p="A">Discard to<br>pile A</button><button type="button" class="zone" data-drop="kB" data-a="kpile" data-p="B">Discard to<br>pile B</button></div>
     <div class="pair">${cards}</div>
     <div class="zones"><div class="zone" data-drop="khand" style="min-height:72px">${kept==null?'Your hand · keep one here':'Kept in your hand ✓'}</div></div>`;
  } else if(m.type==='special'){
    const sp=SPECIALS[m.id],d=sp.kind==='d',c=d?'#8E2333':'#5E6B2E',t=d?'#F6D9DE':'#E3E8CF';
    b=`<span class="eyebrow" style="color:${c}">${d?'You drew a disruption':'A helping hand'}</span><article class="spcard" style="--c:${c};--t:${t}"><div class="k"><span>${d?'DISRUPTION':'HELPER'}</span><span>NOW</span></div><div class="art" style="background-image:url(assets/special/${m.id}.jpg?v=1)" role="img" aria-label="Illustration: ${sp.art}"></div><div class="bd"><h3>${sp.name}</h3><p style="font-weight:600">${sp.eff}</p><p class="fact"><b style="display:block;font-size:10px;letter-spacing:.12em;color:#5A4E44">REAL FACT</b>${sp.fact}</p></div></article><button class="btn wide" data-a="spOk">${m.id==='gi'?'Keep the GI Tag':'Resolve it'}</button>`;
  } else if(m.type==='pick'){
    const asCards=m.items.every(x=>x.m);
    const it=m.items.map((x,i)=>asCards
      ?`<button type="button" class="pickcard" data-a="pickItem" data-i="${i}" aria-pressed="${m.sel.includes(i)}" aria-label="${esc(x.label)}">${resCard(x.m,1)}<b class="tick" aria-hidden="true">✓</b>${x.sub?`<small>${x.sub}</small>`:''}</button>`
      :`<button type="button" class="pick" data-a="pickItem" data-i="${i}" aria-pressed="${m.sel.includes(i)}"><span class="dot" style="background:${x.c};width:11px;height:11px"></span>${esc(x.label)}</button>`).join('');
    b=`<h2>${esc(m.title)}</h2><p class="muted" style="text-align:center">${esc(m.lead)}</p><div class="picks${asCards?' cards':''}">${it}</div>${asCards&&m.count>1?`<p class="muted" style="font-size:14px">${m.sel.length} of ${m.count} chosen</p>`:''}<button class="btn wide" data-a="pickOk"${m.sel.length===m.count?'':' disabled'}>Confirm</button>`;
  } else if(m.type==='reveal'){
    const c=CRAFTS[m.craft];
    const tabs=INFO.map((x,i)=>`<button type="button" class="tab" role="tab" data-a="tab" data-i="${i}" aria-selected="${m.tab===i}">${x}</button>`).join('');
    const full=[];for(const x in c.need)for(let n=0;n<c.need[x];n++)full.push(x);const me=cur(),av=AVATARS[me.av];
    b=`<span class="eyebrow">Craft complete</span><div class="donecard">${craftCard(m.craft,full)}</div><p class="muted" style="text-align:center">${esc(me.name)} is now a kārigar of ${c.region}</p><div class="donerow"><span class="coinpill"><img src="assets/coins.webp" alt="">+${c.coins} coins</span>${av?`<img class="face" src="assets/avatars/${av.id}-happy.webp" alt="${esc(me.name)}, smiling">`:''}</div>
     <article class="info excerpt" aria-label="About ${c.name}">${INFO.map((h,i)=>`<section><h4>${h}</h4><p>${(CRAFTINFO[m.craft]||[])[i]||''}</p></section>`).join('')}</article><button class="btn wide" data-a="revealOk">Continue</button>`;
  }
  const peekable=m.type==='keep'||m.type==='pick';
  if(peekable&&S.peek){const t=m.type==='keep'?'Keep one, discard one':(m.title||'Make your choice');
    return `<button class="peekbar" data-a="unpeek" aria-label="${t}. Tap to open and choose"><span class="grab"></span><b>${t}</b><small>Tap or swipe up to choose</small></button>`;}
  const top=peekable?`<button class="grabzone" data-a="peek" aria-label="Slide down to see your hand and crafts"><span class="grab"></span><small>↓ Slide down to see your hand &amp; crafts</small></button>`:'<span class="grab"></span>';
  return `<div class="scrim"${m.type==='keep'?' style="background:rgba(74,16,28,.3)"':''}><div class="sheet" role="dialog" aria-modal="true">${top}${b}</div></div>`;
}
function render(){
  const main=S.phase==='welcome'?welcomeView():S.phase==='setup'?setupView():S.phase==='handoff'?handoffView():S.phase==='end'?endView():turnView();
  if(!S.modal)S.peek=false;
  view.innerHTML=main+modalView();
  view.classList.toggle('peeking',!!(S.modal&&S.peek));
  if(S.modal&&S.peek){const h=document.getElementById('hint');if(h)h.textContent='Just looking — finish your choice in the bar below';}
}
/* drag and tap */
function allowed(src){
  const m=S.modal,p=S.players&&cur();
  if(S.phase!=='turn')return[];
  if(S.done)return[];
  if(!m){if(src==='deck'&&S.deck.length)return['hand'];if(src==='pileA'&&S.disc.A.length)return['hand'];if(src==='pileB'&&S.disc.B.length)return['hand'];if(src==='craft'&&S.craftDeck.length&&p.crafts.length<3)return['crafts'];return[];}
  if(m.type==='keep'&&/^k[01]$/.test(src)){const i=+src[1];if(m.kept===i)return[];return m.kept==null?['khand','kA','kB']:['kA','kB'];}
  return[];
}
function onTap(src){
  if(src==='deck')actDraw();else if(src==='pileA')actTake('A');else if(src==='pileB')actTake('B');else if(src==='craft')actCraft();
  else if(/^k[01]$/.test(src)){const m=S.modal,i=+src[1];if(m.kept==null){m.sel=i;render();}}
}
function onDrop(src,tgt){
  if(['deck','pileA','pileB','craft'].includes(src))return onTap(src);
  const m=S.modal,i=+src[1];
  if(tgt==='khand'){m.kept=i;m.sel=null;render();return;}
  const pile=tgt==='kA'?'A':'B';
  keepResolve(m.kept!=null?m.kept:1-i,pile);
}
let D=null;
view.addEventListener('pointerdown',e=>{
  const el=e.target.closest('[data-drag]');if(!el)return;
  const src=el.dataset.drag;if(!allowed(src).length)return;
  e.preventDefault();
  D={src,el,x:e.clientX,y:e.clientY,moved:false,ghost:null,over:null,id:e.pointerId};
});
window.addEventListener('pointermove',e=>{
  if(!D)return;
  if(!D.moved&&Math.hypot(e.clientX-D.x,e.clientY-D.y)>7){
    D.moved=true;const g=D.el.firstElementChild&&D.el.classList.contains('back')?D.el.cloneNode(true):(D.el.firstElementChild||D.el).cloneNode(true);
    g.classList.add('ghost');g.classList.remove('bob','sel');document.body.appendChild(g);D.ghost=g;
    D.el.style.opacity='.3';
    allowed(D.src).forEach(z=>view.querySelectorAll(`[data-drop="${z}"]`).forEach(n=>n.classList.add('ok')));
    const h=document.getElementById('hint');if(h)h.textContent='Drop it where it glows';
  }
  if(!D.moved)return;
  D.ghost.style.left=e.clientX+'px';D.ghost.style.top=e.clientY+'px';
  D.ghost.style.display='none';const under=document.elementFromPoint(e.clientX,e.clientY);D.ghost.style.display='';
  const z=under&&under.closest('[data-drop]'),name=z&&allowed(D.src).includes(z.dataset.drop)?z.dataset.drop:null;
  if(name!==D.over){view.querySelectorAll('.over').forEach(n=>n.classList.remove('over'));if(name)view.querySelectorAll(`[data-drop="${name}"]`).forEach(n=>n.classList.add('over'));D.over=name;}
});
function endDrag(cancel){
  if(!D)return;const d=D;D=null;
  if(d.ghost)d.ghost.remove();
  if(!d.moved){if(!cancel)onTap(d.src);return;}
  if(!cancel&&d.over){onDrop(d.src,d.over);return;}
  render();
}
window.addEventListener('pointerup',()=>endDrag(false));
window.addEventListener('pointercancel',()=>endDrag(true));
/* swipe the choice sheet down to peek at your cards, and back up */
let SW=null;
view.addEventListener('pointerdown',e=>{const z=e.target.closest('.grabzone,.sheet h2,.peekbar');if(z)SW={y:e.clientY,up:!!e.target.closest('.peekbar')};},true);
window.addEventListener('pointerup',e=>{if(!SW)return;const dy=e.clientY-SW.y,up=SW.up;SW=null;
  if(!up&&dy>45&&S.modal&&!S.peek){S.peek=true;render();}else if(up&&dy<-30&&S.peek){S.peek=false;render();}});
/* clicks */
view.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a;
  switch(a){
    case'count':S.count=+b.dataset.n;render();break;
    case'start':newGame();break;
    case'enter':Sound.play('helper');S.phase='setup';render();break;
    case'sound':Sound.toggle();render();break;
    case'begin':beginTurn();break;
    case'pass':log(cur().name+' passed.');afterAction();break;
    case'passOn':passOn();break;
    case'rules':S.modal={type:'rules',prev:S.modal};render();break;
    case'askNew':S.modal={type:'confirmNew'};render();break;
    case'peek':S.peek=true;render();break;
    case'unpeek':S.peek=false;render();break;
    case'pickAv':S.modal={type:'avatar',i:+b.dataset.i};render();break;
    case'setAv':{const i=S.modal.i,v=+b.dataset.v,j=S.avs.indexOf(v);if(j>-1&&j!==i)S.avs[j]=S.avs[i];S.avs[i]=v;S.modal=null;render();break;}
    case'close':S.modal=S.modal&&S.modal.prev||null;render();break;
    case'again':S={phase:'setup',count:S.count,names:S.names,avs:S.avs,quick:S.quick};render();break;
    case'spOk':case'revealOk':{S.modal=null;const f=cont;cont=null;f?f():render();break;}
    case'tab':S.modal.tab=+b.dataset.i;render();break;
    case'kpile':{const m=S.modal;if(!m||m.type!=='keep')break;if(m.kept!=null)keepResolve(m.kept,b.dataset.p);else if(m.sel!=null)keepResolve(m.sel,b.dataset.p);break;}
    case'pickItem':{const i=+b.dataset.i,m=S.modal,at=m.sel.indexOf(i);if(at>-1)m.sel.splice(at,1);else if(m.count===1)m.sel=[i];else if(m.sel.length<m.count)m.sel.push(i);render();break;}
    case'pickOk':{const s=S.modal.sel.slice();S.modal=null;const g=pickCb;pickCb=null;g&&g(s);break;}
  }
});
view.addEventListener('input',e=>{if(e.target.dataset.name!=null)S.names[+e.target.dataset.name]=e.target.value;});
render();
/* scale the phone frame to fit laptop/desktop screens (no effect on phones) */
const fitFrame=()=>{const r=document.documentElement,s=Math.min(1,(innerHeight-40)/868,(innerWidth-40)/414);r.style.setProperty('--fit',s.toFixed(3));
  /* tablet: a touch screen at least 700px on its short side, e.g. iPad. Scale the game up so cards and text are bigger,
     while giving the layout a little more room than a phone (about 580 x 760 points). */
  const tab=matchMedia('(pointer:coarse)').matches&&Math.min(innerWidth,innerHeight)>=700;
  r.classList.toggle('tablet',tab);
  if(tab){const land=innerWidth>innerHeight,z=Math.max(1,Math.min(1.6,land?innerHeight/740:Math.min(innerWidth/580,innerHeight/800)));r.style.setProperty('--tz',z.toFixed(3));
    /* landscape: keep the game as a centred column so the layout isn't stretched sideways */
    r.style.setProperty('--aw',(land?Math.min(innerWidth/z,640):innerWidth/z).toFixed(1)+'px');r.style.setProperty('--ah',(innerHeight/z).toFixed(1)+'px');}
  else{r.style.removeProperty('--tz');}
};
fitFrame();addEventListener('resize',fitFrame);
}
