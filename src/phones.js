/* ---- phones: the laptop is the host and only truth; each phone gets its own seat's view and nothing else ---- */
const PRE='sh4-room-',ABC='ABCDEFGHJKLMNPQRSTUVWXYZ',online=/^http/.test(location.protocol);
const peerOpts=()=>window.PEER_OPTS||{};
const newCode=()=>Array.from({length:5},()=>ABC[Math.floor(rng()*ABC.length)]).join('');
const phonesOn=()=>st.phones&&!!st.s&&!allBots();
const allReady=()=>st.ready.every(Boolean);
const people=()=>chairs().filter(i=>!st.bots[i]);
let host=null,links={},heard={},net='',guests=new Set(); // guests: phones still choosing a chair
const isOn=i=>!!links[i]&&links[i].open&&Date.now()-(heard[i]||0)<13000;
function openRoom(){
  if(host||!window.Peer)return;
  if(!st.code)st.code=newCode();
  net='Opening the room';
  const h=host=new Peer(PRE+st.code,peerOpts());
  const again=(ms)=>{if(host===h){host=null;try{h.destroy()}catch{}setTimeout(()=>{if(st.phones&&st.view!=='setup')openRoom()},ms)}};
  h.on('open',()=>{net='';render()});
  h.on('disconnected',()=>{if(host===h&&!h.destroyed)setTimeout(()=>{try{h.reconnect()}catch{}},1500)});
  h.on('error',e=>{
    if(e.type==='unavailable-id'){if(st.view==='lobby'&&!st.tokens.some(Boolean))st.code='';net='Reopening the room';again(st.code?4000:100)}
    else if(['network','server-error','socket-error','socket-closed'].includes(e.type)){net='Can\'t reach the connection service. Check the laptop\'s internet.';again(4000)}
    else if(e.type==='browser-incompatible')net='This browser can\'t connect phones. Try Chrome, Edge, Firefox or Safari.';
    render()});
  h.on('connection',c=>{
    c.on('data',d=>{let m;try{m=JSON.parse(String(d).slice(0,2000))}catch{return}if(m&&typeof m==='object')hear(c,m)});
    c.on('close',()=>{if(c.seat>=0&&links[c.seat]===c){delete links[c.seat];render()}});
  });
}
function closeRoom(){const h=host;host=null;links={};guests.clear();if(h)try{h.destroy()}catch{}}
const tell=(c,o)=>{try{c.open&&c.send(JSON.stringify(o))}catch{}};
function seatOf(token){return typeof token==='string'&&token.length>9?st.tokens.findIndex((t,i)=>t===token&&chairs().includes(i)&&!st.bots[i]):-1}
const joinView=msg=>({kind:'join',th:st.mode==='berlin'?'berlin':'classic',msg:msg||'',chairs:people().map(i=>({i,name:st.s?st.s.names[i]:st.names[i],taken:!!st.tokens[i]}))});
/* c.last holds the plain list, so push() keeps a message on screen until a chair really changes. */
const offer=(c,msg)=>{guests.add(c);c.last=JSON.stringify(joinView());tell(c,joinView(msg))};
function attach(c,i){const old=links[i];guests.delete(c);links[i]=c;c.seat=i;c.last='';heard[i]=Date.now();if(old&&old!==c){old.seat=-1;try{old.close()}catch{}}render()}
function hear(c,m){
  if(c.seat>=0)heard[c.seat]=Date.now();
  if(m.k==='ping')return tell(c,{kind:'pong'});
  if(m.k==='hello'){const i=seatOf(m.token);return i>=0?attach(c,i):offer(c)}
  if(m.k==='join'){
    const i=m.seat;if(!people().includes(i)||typeof m.token!=='string'||m.token.length<10||m.token.length>60)return;
    if(st.tokens[i]&&st.tokens[i]!==m.token)return offer(c,'That chair was just taken.');
    st.tokens=st.tokens.map((t,j)=>t===m.token&&j!==i?null:t);st.tokens[i]=m.token;
    const n=String(m.name||'').replace(/\s+/g,' ').trim().slice(0,14);if(n&&!st.s)st.names[i]=n;
    return attach(c,i);
  }
  if(c.seat>=0&&links[c.seat]===c)obey(c.seat,m);
}
/* A phone may only do what its seat may do right now. The step number drops late or doubled taps. */
function obey(i,m){
  if(!st.s||!phonesOn()||resume)return;
  /* A headline is not tied to a turn. The number of headlines left drops a doubled tap instead. */
  if(m.k==='press'){const s=st.s;if(allReady()&&s.cfg.press&&s.phase!=='over'&&s.alive[i]&&s.papers[i]>0&&m.n===s.papers[i]&&typeof m.kind==='string'&&Object.hasOwn(PAPERS,m.kind)&&Number.isInteger(m.i)&&s.alive[m.i]){plant(s,i,m.kind,m.i);render()}return}
  if(m.step!==st.step)return;
  const s=st.s,int=Number.isInteger(m.i)?m.i:-1;
  if(m.k==='done'){if(st.todo)A.done();return}
  if(st.todo)return;
  if(m.k==='ready'){if(!st.ready[i]){st.ready[i]=true;render()}return}
  if(!allReady()||!s.alive[i])return;
  if(m.k==='korps'&&s.phase==='korps'&&s.pres===i&&(m.i===-1||targets(s).includes(int)))return move(x=>act(x,{t:'korps',who:m.i},rng));
  if(m.k==='agree'&&s.phase==='agree'&&s.chan===i)return move(x=>act(x,{t:'agree',agree:!!m.yes},rng));
  if(m.k==='vote'||m.k==='strike'){if(s.phase!==m.k)return;st.cast[i]=!!m.yes;return living(s).every(j=>s.bots[j]||st.cast[j]!==null)?tally():render()}
  if(s.pres===i&&m.k==='back'&&s.phase==='vote')return A.back();
  if(s.pres===i&&m.k==='nominate'&&s.phase==='nominate'&&eligible(s).includes(int))return A.nominate({i:int});
  if(s.pres===i&&m.k==='kill'&&s.phase==='kill'&&s.alive[int]&&int!==i)return move(x=>act(x,{t:'kill',who:int},rng));
  if(s.pres===i&&m.k==='peeked'&&s.phase==='peek')return A.peeked();
  if(s.pres===i&&m.k==='veto'&&s.phase==='veto')return move(x=>act(x,{t:'veto',agree:!!m.yes},rng));
  if(m.k==='tile'&&['pres','chan'].includes(s.phase)&&actor()===i&&int>=0&&int<s.hand.length)return move(x=>act(x,{t:x.phase,i:int},rng));
  if(m.k==='askveto'&&s.phase==='chan'&&s.chan===i&&mayVeto(s))return A.askveto();
}
function tally(){const s=st.s,v=s.roles.map((_,i)=>!s.alive[i]?null:s.bots[i]?(s.phase==='strike'?botStrike(s,i):botVote(s,i,rng)):st.cast[i]);move(()=>act(s,{t:s.phase,votes:v},rng))}
/* Everything one phone is allowed to know. */
function viewFor(i){
  if(st.view==='lobby')return{kind:'wait',th:st.mode==='berlin'?'berlin':'classic',name:st.names[i]||label(i),head:'You\'re in',text:'The game starts when everyone has joined.'};
  const s=st.s,N=j=>s.names[j],o={step:st.step,name:N(i),th:s.cfg.theme||'classic'},wait=(head,text='')=>({...o,kind:'wait',head,text});
  if(resume)return{...o,kind:'wait',head:'One moment',text:'The laptop is deciding whether to continue this game.'};
  o.role=roleInfo(s,i);
  if(st.todo)return{...o,kind:'todo',todo:st.todo};
  if(!st.ready[i])return{...o,kind:'role'};
  if(!allReady())return wait('Keep it secret','Waiting for the others to read their roles.');
  if(s.phase==='over')return{...o,kind:'over',winner:s.winner,reason:s.reason,all:s.roles.map((r,j)=>[N(j),s.party&&s.party[j]||r]),goals:B()?goalRows(s):[]};
  if(s.cfg.press&&s.alive[i])o.press={n:s.papers[i],q:s.queue.filter(h=>h.by===i).length,opts:living(s).map(j=>[j,N(j)])};
  if(!s.alive[i])return wait(B()?'The Freikorps seized you':'You were executed','You can watch, but not talk or vote.');
  const P=N(s.pres),C=s.chan>=0?N(s.chan):'',mine=s.pres===i;
  if(s.phase==='vote')return{...o,kind:'vote',p:P,c:C,mine:st.cast[i],late:s.fas>=3,back:mine};
  if(s.phase==='strike')return{...o,kind:'strike',mine:st.cast[i]};
  if(s.phase==='agree'&&s.chan===i)return{...o,kind:'agree',p:P,who:N(s.target),text:KORPS()};
  if(s.phase==='chan'&&s.chan===i)return{...o,kind:'tiles',use:'enact',tiles:[...s.hand],veto:mayVeto(s),refused:s.vetoRefused,p:P};
  if(mine){
    if(s.phase==='nominate')return{...o,kind:'pick',use:'nominate',opts:eligible(s).map(j=>[j,N(j)])};
    if(s.phase==='pres')return{...o,kind:'tiles',use:'discard',tiles:[...s.hand],c:C};
    if(s.phase==='peek')return{...o,kind:'peek',tiles:s.deck.slice(0,3)};
    if(s.phase==='korps')return{...o,kind:'pick',use:'korps',c:C,text:KORPS(),opts:targets(s).map(j=>[j,N(j)])};
    if(s.phase==='kill')return{...o,kind:'pick',use:'kill',opts:living(s).filter(j=>j!==i).map(j=>[j,N(j)])};
    if(s.phase==='veto')return{...o,kind:'veto',c:C};
  }
  return wait(...({nominate:[`${P} is President`,'Choosing a Chancellor.'],pres:[`${P} is discarding a tile`,'No talking until the policy is out.'],chan:[`${C} is enacting a policy`,'No talking until the policy is out.'],peek:[`${P} is looking at the next three tiles`],kill:[`${P} must execute someone`],veto:[`${C} asks for a veto`,`${P} decides.`],korps:[`${P} may call the Freikorps`],agree:[`${C} has to agree`,s.target<0||s.target===undefined?'':`${P} wants the Freikorps to seize ${N(s.target)}.`]})[s.phase]);
}
function push(){
  if(!host)return;
  for(const i of people()){const c=links[i];if(!c||!c.open)continue;const v=viewFor(i),t=JSON.stringify(v);if(c.last!==t){c.last=t;tell(c,v)}}
  const v=joinView(),t=JSON.stringify(v);
  for(const c of guests){if(!c.open||c.seat>=0)guests.delete(c);else if(c.last!==t){c.last=t;tell(c,v)}}
}
/* ---- laptop screens for phone play ---- */
const joinURL=()=>location.href.split('#')[0]+'#'+st.code;
function qr(){try{const q=qrcode(0,'M');q.addData(joinURL());q.make();return q.createSvgTag({scalable:true,margin:2})}catch{return''}}
const roomCard=()=>`<div class="room"><div class="qr" role="img" aria-label="QR code to join">${qr()}</div><div class="stack"><p>Scan the code, or open <b class="url">${esc(location.host+location.pathname)}</b> and type</p><div class="code" aria-label="Room code">${st.code}</div></div></div>`;
const seatName=i=>st.s?st.s.names[i]:`Chair ${i+1}${st.names[i]?`, ${st.names[i]}`:''}`;
const arrows=i=>`<span class="mv"><button id="up${i}" data-a="up" data-i="${i}" aria-label="Move ${esc(seatName(i))} up"${i?'':' disabled'}>↑</button><button id="dn${i}" data-a="down" data-i="${i}" aria-label="Move ${esc(seatName(i))} down"${i<chairs().length-1?'':' disabled'}>↓</button></span>`;
/* Before the deal, two neighbors swap chairs. Everything tied to a chair moves with its player. */
function swapSeats(i,j){
  if(st.s||st.view!=='lobby'||!chairs().includes(i)||!chairs().includes(j))return;
  for(const a of[st.names,st.bots,st.tokens,links,heard])[a[i],a[j]]=[a[j],a[i]];
  for(const k of[i,j])if(links[k])links[k].seat=k;else delete links[k];
  render();
  const up=$('up'+j),dn=$('dn'+j),b=j<i?up:dn;(b.disabled?(b===up?dn:up):b).focus({preventScroll:true});
}
const seatList=()=>`<div class="votes seatlist">${chairs().map(i=>`<div>${st.s?'':arrows(i)}<span class="who">${esc(seatName(i))}<span class="note">${st.bots[i]?'Computer':!st.tokens[i]?'Waiting for a phone':isOn(i)?'Joined':'Phone offline'}</span></span>${!st.bots[i]&&st.tokens[i]?`<button data-a="free" data-i="${i}" id="free${i}">Free chair</button>`:''}</div>`).join('')}</div>`;
function lobby(){
  const ok=people().every(i=>st.tokens[i]);
  return `<div class="setup"><section class="panel stack"><h2>Join on your phone</h2>${net?`<p role="status"><b>${esc(net)}</b></p>`:''}${roomCard()}<p>Each person picks the chair they are sitting in. Chairs go clockwise.</p></section><section class="panel stack"><h2>${ok?'Everyone is here':'Who is in?'}</h2><p>Use the arrows to match the order to your table, clockwise.</p>${seatList()}<div class="row"><button class="go" id="begin" data-a="begin"${ok?'':' disabled'}>Deal the roles</button><button id="unlobby" data-a="unlobby">Back</button></div></section></div>`;
}
function voteStrip(){const e=latest().find(x=>x.k==='vote'&&x.yes);return e?`<div class="cast"><b>${nm(e.p)} and ${nm(e.c)}: ${e.ok?'elected':'voted down'}</b>${st.s.roles.map((_,i)=>e.yes.includes(i)?`<span class="ja">${nm(i)} Ja</span>`:e.no.includes(i)?`<span>${nm(i)} Nein</span>`:'').join('')}</div>`:''}
function pStage(){
  const s=st.s,P=nm(s.pres),C=s.chan>=0?nm(s.chan):'',b=!['vote','strike'].includes(s.phase)&&s.bots[actor()];
  const who=(l,f)=>`<div class="cast big">${l.map(i=>`<span class="${f(i)?'ja':''}">${nm(i)}${f(i)?' is ready':''}</span>`).join('')}</div>`;
  if(!allReady())return `<h2>Look at your phone</h2><p>Your secret role is on it. Tap to show it, then hide it again.</p>${who(s.roles.map((_,i)=>i).filter(i=>!s.bots[i]),i=>st.ready[i])}`;
  if(s.phase==='vote')return `<h2>${P} proposes ${C}</h2><p>Talk it over, then vote on your phones. Votes appear once everyone has voted.</p>${s.fas>=3?`<p>If ${C} is ${W().boss} and this passes, the ${W().side.F} win.</p>`:''}${who(living(s),i=>s.bots[i]||st.cast[i]!==null)}`;
  if(s.phase==='strike')return `<h2>A general strike?</h2><p>${STRIKE}</p><p>Choose on your phones. Only the totals are shown.</p>${who(living(s),i=>s.bots[i]||st.cast[i]!==null)}`;
  const t={nominate:[`${P} is President`,b?'The computer is choosing a Chancellor.':'Choose a Chancellor on your phone.'],pres:[`${P} is discarding a tile`,'No talking until the policy is out.'],chan:[`${C} is enacting a policy`,'No talking until the policy is out.'],peek:[`${P} is looking at the next three tiles`,'Only the President sees them.'],kill:[`${P} must execute someone`,'If it is Hitler, the Liberals win.'],veto:[`${C} asks for a veto`,`${P} decides.`],korps:[`${P} may call the Freikorps`,`${KORPS()} ${C} has to agree.`],agree:[`${P} wants the Freikorps to seize ${s.target>=0?nm(s.target):''}`,`${C} has to agree.`]}[s.phase];
  return `${voteStrip()}<h2>${t[0]}</h2><p>${t[1]}</p>`;
}
const offline=()=>people().filter(i=>!isOn(i));
function roomLine(){if(!phonesOn())return'';const o=offline();return `<div class="check-board" role="status"><b>Room ${st.code}</b><span>${net?esc(net):o.length?`Phone offline: ${o.map(nm).join(', ')}`:'All phones connected'}</span></div>`}
function roomHTML(){return `<div class="stack"><h2>Room ${st.code}</h2>${roomCard()}${seatList()}<p>If a phone breaks, free its chair and join from another phone. Or finish the game on the laptop by passing it around.</p><div class="row"><button id="nophones" data-a="nophones">Play without phones</button><button data-a="closerules" id="closeroom">Close</button></div></div>`}
/* ---- the phone itself ---- */
let me=null;
const MEKEY='sh4-phone';
function startPhone(code){
  if(music)music.stop();
  let old={};try{old=JSON.parse(localStorage.getItem(MEKEY))||{}}catch{}
  me={code:code||'',token:old.token||Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join(''),name:old.name||'',v:null,shown:false,sel:-1,roleOpen:false,note:'',seat:-1,peer:null,c:null,at:0,seen:false};
  saveMe();if(me.code)dial();renderPhone();
}
const saveMe=()=>{try{localStorage.setItem(MEKEY,JSON.stringify({token:me.token,name:me.name}))}catch{}};
function dial(){
  if(!me||!me.code)return;
  if(!window.Peer){me.note='This browser can\'t connect.';return renderPhone()}
  me.at=Date.now();
  if(!me.peer||me.peer.destroyed){
    const p=me.peer=new Peer(peerOpts());
    p.on('open',link);
    p.on('disconnected',()=>{if(!p.destroyed)setTimeout(()=>{try{p.reconnect()}catch{}},1500)});
    p.on('error',e=>{if(e.type==='peer-unavailable'){me.note=me.seen?'Waiting for the laptop':'No room with that code yet. Check the laptop screen.'}else if(e.type!=='webrtc'){me.note='No connection. Trying again.';try{p.destroy()}catch{}}renderPhone()});
  }else if(me.peer.open)link();
}
function link(){
  if(me.c)try{me.c.close()}catch{}
  const c=me.c=me.peer.connect(PRE+me.code,{reliable:true});if(!c)return;
  c.on('open',()=>{me.at=Date.now();tell(c,{k:'hello',token:me.token})});
  c.on('data',d=>{if(me.c!==c)return;let v;try{v=JSON.parse(d)}catch{return}me.at=Date.now();const noted=me.note;if(me.note){me.note='';if(v.kind==='pong')renderPhone()}
    if(v.kind==='pong')return;me.seen=true;
    if(!noted&&!v.msg&&v.kind==='join'&&me.v&&me.v.kind==='join'&&patchChairs(v))return;
    const o=me.v,fresh=!o||o.kind!==v.kind||o.step!==v.step;me.v=v;
    if(fresh){me.shown=false;me.sel=-1;me.roleOpen=false;if(['role','pick','tiles','peek','veto','vote'].includes(v.kind)&&navigator.vibrate)try{navigator.vibrate(120)}catch{}}
    renderPhone()});
}
setInterval(()=>{
  if(me&&me.code){if(me.c&&me.c.open)tell(me.c,{k:'ping'});if(Date.now()-me.at>10000){if(me.seen){me.note='Reconnecting';renderPhone()}dial()}}
  else if(phonesOn()||st.view==='lobby'){const o=offline().join();if(o!==wasOff){wasOff=o;render()}}
},3000);
let wasOff='';
addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){wake();if(me&&me.code&&Date.now()-me.at>4000)dial()}});
let lock=null;
async function wake(){try{if((me||phonesOn())&&navigator.wakeLock&&(!lock||lock.released))lock=await navigator.wakeLock.request('screen')}catch{}}
const send=(k,x={})=>{if(me.c&&me.c.open)tell(me.c,{k,step:me.v&&me.v.step,...x});else{me.note='Reconnecting';dial();renderPhone()}};
function roleText(r){
  if(!B())return classicRole(r);
  const mates=(r.mates||[]).map(([n,x])=>`${n} is ${W().role[x]}.`).join(' '),two=r.two?' You can plant two headlines.':'';
  return{L:[`You are a ${W().role[r.party]}`,`You are in the Coalition with the ${r.party==='S'?'Liberals':'Social Democrats'}. Find Liebknecht, and get Republic policies through.`,r.goal?`Your secret goal: ${r.goal} It counts only if the Coalition wins.`:''],
    F:['You are Rosa Luxemburg',`${mates} Get Liebknecht elected Chancellor after three Council policies.${two}`],G:['You are Leo Jogiches',`${mates} Get Liebknecht elected Chancellor after three Council policies.`],
    H:['You are Karl Liebknecht',`${mates} Stay trusted, then get elected Chancellor after three Council policies.`]}[r.r];
}
const classicRole=r=>r.r==='L'?['You are a Liberal','You know nobody else. Find Hitler, and get Liberal policies through.']:r.r==='F'?['You are the Fascist',`${r.mate} is Hitler. Get Hitler elected Chancellor after three Fascist policies.`]:['You are Hitler',r.mate?`${r.mate} is your Fascist. Stay trusted, then get elected Chancellor after three Fascist policies.`:'You are alone. Pass as a Liberal until three Fascist policies are out, then get elected Chancellor.'];
const chairText=c=>`Chair ${c.i+1}${c.name?`, ${c.name}`:''}${c.taken?' (taken)':''}`;
/* Updates the chair buttons in place, so a phone keyboard stays open while someone types their name. */
function patchChairs(v){
  const b=v.chairs.map(c=>$('sit'+c.i));
  if(b.some(x=>!x)||document.querySelectorAll('[data-a=sit]').length!==b.length)return false;
  me.v=v;v.chairs.forEach((c,n)=>{b[n].disabled=c.taken;b[n].textContent=chairText(c)});return true;
}
function phoneBody(){
  const v=me.v,go=(id,a,t,x='')=>`<button class="go" id="${id}" data-a="${a}" ${x}>${t}</button>`;
  if(!me.code||!v)return `<h2>Join a game</h2><form class="stack" id="codeform"><label for="codein">Room code on the laptop</label><input type="text" id="codein" class="codein" maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${esc(me.code)}"><button class="go" id="codego">Join</button></form><button id="hostit" data-a="hostit">Host a game on this device instead</button>`;
  if(v.kind==='join')return `<h2>Take your chair</h2>${v.msg?`<p><b>${esc(v.msg)}</b></p>`:''}<label for="myname">Your name</label><input type="text" id="myname" maxlength="14" autocomplete="off" value="${esc(me.name)}"><p>Where are you sitting? Chairs go clockwise.</p><div class="choices">${v.chairs.map(c=>`<button data-a="sit" data-i="${c.i}" id="sit${c.i}"${c.taken?' disabled':''}>${esc(chairText(c))}</button>`).join('')}</div>`;
  if(v.kind==='todo'){const t=v.todo,[h,...r]=t.steps;return `${t.mark?`<div class="bigmark" style="fill:var(--${t.mark==='L'?'lib':'fas'})">${mark(t.mark)}</div>`:''}<h2>${esc(h)}</h2>${r.length?`<ul class="steps">${r.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${t.said.map(x=>`<p>${esc(x)}</p>`).join('')}${go('pdone','p-done','Done')}<p class="note">One person taps this for everyone.</p>`}
  if(v.kind==='role'){if(!me.shown)return `<h2>Your secret role</h2><p>Make sure nobody can see your screen.</p>${go('pshow','p-show','Show my role')}`;const[a,b,g]=roleText(v.role);return `<h2>${a}</h2><p>${esc(b)}</p>${g?`<p><b>${esc(g)}</b></p>`:''}${go('pready','p-ready','Got it, hide it')}`}
  if(v.kind==='wait')return `<h2>${esc(v.head)}</h2><p>${esc(v.text)}</p>`;
  if(v.kind==='vote')return `<h2>${esc(v.p)} and ${esc(v.c)}?</h2><p>${esc(v.p)} proposes ${esc(v.c)} as Chancellor.${v.late?` If ${esc(v.c)} is ${W().boss} and this passes, the ${W().side.F} win.`:''}</p><div class="jn"><button id="pja" data-a="p-vote" data-v="1" aria-pressed="${v.mine===true}">Ja</button><button id="pnein" data-a="p-vote" data-v="0" aria-pressed="${v.mine===false}">Nein</button></div><p>${v.mine===null?'Nobody sees your vote until everyone has voted.':'Vote sent. You can change it until everyone has voted.'}</p>${v.back?'<button id="pback" data-a="p-back">Pick someone else</button>':''}`;
  if(v.kind==='strike')return `<h2>Strike or work?</h2><p>${STRIKE}</p><div class="jn"><button id="pja" data-a="p-vote" data-v="1" aria-pressed="${v.mine===true}">Strike</button><button id="pnein" data-a="p-vote" data-v="0" aria-pressed="${v.mine===false}">Work</button></div><p>${v.mine===null?'Nobody ever sees what you chose. Only the totals are shown.':'Sent. You can change it until everyone has chosen.'}</p>`;
  if(v.kind==='agree')return `<h2>Seize ${esc(v.who)}?</h2><p>${esc(v.p)} wants to call the Freikorps. ${esc(v.text)}</p>${go('pgn','p-agree','Refuse','data-v="0"')}<button id="pgy" data-a="p-agree" data-v="1">Agree</button>`;
  if(v.kind==='pick'&&v.use==='korps')return `<h2>Call the Freikorps?</h2><p>${esc(v.text)} ${esc(v.c)} has to agree.</p><div class="choices votes">${v.opts.map(([i,n])=>`<button id="pk${i}" data-a="p-pick" data-i="${i}" class="${me.sel===i?'sure':''}">${me.sel===i?`Yes, propose ${esc(n)}`:`Seize ${esc(n)}`}</button>`).join('')}</div>${go('pnokorps','p-nokorps','Leave them out of it')}`;
  if(v.kind==='pick'){const k=v.use==='kill';return `<h2>${k?'Execute someone':'You are President'}</h2><p>${k?'If it is Hitler, the Liberals win.':'Who should be Chancellor?'}</p><div class="choices votes">${v.opts.map(([i,n])=>`<button id="pk${i}" data-a="p-pick" data-i="${i}" class="${k&&me.sel===i?'sure':''}">${k&&me.sel===i?`Yes, execute ${esc(n)}`:esc(n)}</button>`).join('')}</div>`}
  if(v.kind==='tiles'||v.kind==='peek'){
    const d=v.use==='discard',pk=v.kind==='peek';
    if(!me.shown)return `<h2>${pk?'Look at the next three tiles':d?'You drew three tiles':`${esc(v.p)} handed you two tiles`}</h2><p>Make sure nobody can see your screen.</p>${go('pshow','p-show','Show the tiles')}`;
    if(pk)return `<h2>Next three, in order</h2><div class="hand">${v.tiles.map(t=>`<figure>${tile(t)}${pol(t)}</figure>`).join('')}</div>${go('ppeeked','p-peeked','Hide them')}`;
    return `<h2>${d?'Discard one':'Enact one'}</h2><p>${d?`The other two go to ${esc(v.c)}.`:'It goes on the board. The other is discarded in secret.'}</p><div class="hand">${v.tiles.map((t,k)=>`<button id="pt${k}" data-a="p-tile" data-i="${k}" aria-pressed="${me.sel===k}">${tile(t)}${pol(t)}</button>`).join('')}</div>${go('pplay','p-play',d?'Discard it':'Enact it',me.sel<0?'disabled':'')}${v.veto?'<button id="pveto" data-a="p-askveto">Ask for a veto instead</button>':''}${v.refused?`<p>${esc(v.p)} refused the veto, so you must enact one.</p>`:''}`;
  }
  if(v.kind==='veto')return `<h2>${esc(v.c)} asks for a veto</h2><p>Agree, and both tiles are discarded. It counts as a failed government.</p>${go('pvy','p-veto','Agree','data-v="1"')}<button id="pvn" data-a="p-veto" data-v="0">Refuse</button>`;
  if(v.kind==='over')return `<h2>${W().wins[v.winner]}</h2><p>${esc(v.reason)}.</p><ul class="steps">${v.all.map(([n,r])=>`<li>${esc(n)}: ${W().role[r]}</li>`).join('')}</ul>${goalList(v.goals||[])}<p>Start the next game on the laptop.</p>`;
  return '';
}
/* Everyone alive always has this button, so having no headlines left does not show. */
function pressBody(p){
  const back='<button id="prback" data-a="p-press">Back</button>',ok=me.pk&&p.opts.some(([i])=>i===me.pw);
  if(!p.n)return `<h2>Headlines</h2><p>${p.q?'Your headline is at the printer. It appears before the next President.':'You have no headlines left.'}</p>${back}`;
  return `<h2>Plant a headline</h2><p>It appears on the laptop before the next President, without your name. You have ${p.n} left.</p><h3>About whom?</h3><div class="who-pick">${p.opts.map(([i,n])=>`<button id="pw${i}" data-a="p-pw" data-i="${i}" aria-pressed="${me.pw===i}">${esc(n)}</button>`).join('')}</div><h3>What does it say?</h3><div class="choices">${Object.keys(PAPERS).map(k=>`<button id="pk-${k}" data-a="p-pk" data-k="${k}" aria-pressed="${me.pk===k}">${esc(headline(k,(p.opts.find(([i])=>i===me.pw)||[0,'Someone'])[1]))}</button>`).join('')}</div><button class="go" id="prgo" data-a="p-print"${ok?'':' disabled'}>Print it</button>${back}`;
}
function renderPhone(){
  const v=me.v;dress();const f=document.activeElement&&document.activeElement.id,val=$('codein')&&$('codein').value,nam=$('myname')&&$('myname').value;
  document.body.dataset.view='phone';document.body.dataset.kind=v?v.kind:'';document.body.dataset.won=v&&v.kind==='over'?v.winner:'';$('cover').hidden=true;
  $('tools').innerHTML=v&&v.role&&v.kind!=='role'&&v.kind!=='over'?`<button id="myrole" data-a="p-role">${me.roleOpen?'Hide role':'My role'}</button>${v.press?`<button id="press" data-a="p-press">${me.pressOpen?'Close':'Headline'}</button>`:''}`:'';
  document.querySelector('header h1').textContent=v&&v.name?v.name:W().title;
  const r=me.roleOpen&&v&&v.role?roleText(v.role):null;
  $('app').innerHTML=`<div class="ph stack">${me.note?`<p class="news-line" role="status">${esc(me.note)}</p>`:''}<section class="stack" aria-live="polite">${r?`<h2>${r[0]}</h2><p>${esc(r[1])}</p>${r[2]?`<p><b>${esc(r[2])}</b></p>`:''}<button class="go" id="rolehide" data-a="p-role">Hide role</button>`:me.pressOpen&&v&&v.press?`${v.kind==='wait'?'':'<p class="news-line">The game is waiting for you.</p>'}${pressBody(v.press)}`:phoneBody()}</section></div>`;
  if($('codein')&&val!=null)$('codein').value=val;if($('myname')&&nam!=null)$('myname').value=nam;
  const e=f&&$(f);if(e)e.focus({preventScroll:true});
}
const PA={
  'p-show':()=>{me.shown=true;renderPhone()},'p-role':()=>{me.roleOpen=!me.roleOpen;me.pressOpen=false;renderPhone()},
  'p-press':()=>{me.pressOpen=!me.pressOpen;me.roleOpen=false;me.pk='';me.pw=-1;renderPhone();scrollTo(0,0)},'p-pw':d=>{me.pw=d.i;renderPhone()},'p-pk':d=>{me.pk=d.k;renderPhone()},
  'p-print':()=>{send('press',{n:me.v.press.n,kind:me.pk,i:me.pw});me.pk='';me.pw=-1;me.pressOpen=false;renderPhone();scrollTo(0,0)},
  'p-agree':d=>send('agree',{yes:d.v==='1'}),'p-nokorps':()=>send('korps',{i:-1}),
  'p-ready':()=>{me.shown=false;send('ready');renderPhone()},'p-done':()=>send('done'),'p-back':()=>send('back'),
  'p-vote':d=>send(me.v.kind==='strike'?'strike':'vote',{yes:d.v==='1'}),'p-pick':d=>{if(['kill','korps'].includes(me.v.use)&&me.sel!==d.i){me.sel=d.i;return renderPhone()}send(me.v.use,{i:d.i})},
  'p-tile':d=>{me.sel=d.i;renderPhone()},'p-play':()=>{const i=me.sel;send('tile',{i})},'p-askveto':()=>send('askveto'),'p-peeked':()=>{send('peeked')},'p-veto':d=>send('veto',{yes:d.v==='1'}),
  sit:d=>{me.name=$('myname').value.trim().slice(0,14);saveMe();send('join',{seat:d.i,name:me.name,token:me.token})},
  hostit:()=>{if(me.peer)try{me.peer.destroy()}catch{}me=null;history_clear();render()}
};
const history_clear=()=>{try{window.history.replaceState(null,'',location.pathname)}catch{}};
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='codeform'){const c=$('codein').value.toUpperCase().replace(/[^A-Z]/g,'');if(c.length!==5){me.note='The code has five letters.';return renderPhone()}me.code=c;me.note='Connecting';me.seen=false;dial();renderPhone()}});
