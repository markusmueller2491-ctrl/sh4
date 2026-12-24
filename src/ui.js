/* /ENGINE */
(()=>{ // a function, not a bare block: Safari mishandles functions declared in a block
const $=id=>document.getElementById(id),KEY=GAME==='berlin'?'berlin-v1':'sh4-v3'; // each page keeps its own saved game
try{localStorage.removeItem('sh4-v2')}catch{} // games saved before the reset of 2026-12-23
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rng=()=>{const u=new Uint32Array(1);crypto.getRandomValues(u);return u[0]/4294967296};
/* Words and shapes follow the game: the laptop knows its mode, a phone is told. */
const W=()=>WORDS[me?(me.v&&me.v.th)||GAME:st.mode==='berlin'?'berlin':'classic'],B=()=>W()===WORDS.berlin;
const pol=t=>W().pol[t],roleName=(s,i)=>W().role[s.party&&s.party[i]||s.roles[i]];
const fresh=()=>({view:'setup',mode:GAME==='berlin'?'berlin':'five',fasTiles:GAME==='berlin'?BERLIN[5].fasTiles:PRESETS.five.fasTiles,humanHitler:true,table:true,phones:/^http/.test(location.protocol),seats:5,opt:{},code:'',tokens:Array(8).fill(null),ready:[],cast:[],step:0,todo:null,flip:null,names:Array(8).fill(''),bots:[false,false,false,false,true,false,false,false],s:null,roleAt:-1,pace:1200,paused:false,test:null});
let st=fresh(),show=false,sel=-1,peekRole=-1,resume=false,ballots=[],timer=0;
const save=()=>{if(!resume)st.at=Date.now();try{localStorage.setItem(KEY,JSON.stringify(st))}catch{}};
const nm=i=>esc(st.s.names[i]);
const preset=()=>st.mode==='berlin'?berlin(st.seats):PRESETS[st.mode];
/* Extra rules for Berlin 1919. The strike and the rival allies start switched on from six chairs. */
const wants=k=>st.opt[k]??(k==='press'||st.seats>5);
/* Headlines and strikes are secret, so people need their phones for them. */
const secret=()=>st.phones||sb().every(Boolean);
const cfgNow=()=>({...preset(),...(st.mode==='berlin'?{press:wants('press')&&secret(),strike:wants('strike')&&secret(),rival:wants('rival')}:{}),fasTiles:st.fasTiles,humanHitler:st.humanHitler});
const chairs=()=>preset().roles.map((_,i)=>i),sb=()=>chairs().map(i=>st.bots[i]);
const label=i=>st.bots[i]?(sb().filter(Boolean).length>1?'Computer '+(i+1):'Computer'):'Player '+(i+1);
const allBots=()=>st.s&&st.s.bots.every(Boolean);
/* Policy tiles carry a shape as well as a colour, so they read without colour vision. */
const HUE={classic:{L:['#1f5fa8','#174a84'],F:['#c9301c','#9c2213']},berlin:{L:['#17595a','#0f4142'],F:['#b3261e','#8a1a14']}},STAR='M50 4 61.8 36.2 96 37.6 69.1 58.8 78.4 91.8 50 72.8 21.6 91.8 30.9 58.8 4 37.6 38.2 36.2z';
const tile=t=>B()?`<svg class="shape" viewBox="0 0 100 120" role="img" aria-label="${pol(t)} policy"><rect width="100" height="120" fill="#fffdf6"/><rect x="5" y="5" width="90" height="110" fill="none" stroke="${HUE.berlin[t][0]}" stroke-width="4"/>${t==='L'?'<rect x="23" y="33" width="54" height="54" fill="#17595a"/><path d="M35 45 65 75M65 45 35 75" stroke="#fffdf6" stroke-width="8"/>':`<path transform="translate(15 25) scale(.7)" d="${STAR}" fill="#b3261e"/>`}</svg>`:`<svg class="shape" viewBox="0 0 100 120" role="img" aria-label="${pol(t)} policy"><rect width="100" height="120" fill="#fffdf6"/><rect x="5" y="5" width="90" height="110" fill="none" stroke="${t==='L'?'#1f5fa8':'#c9301c'}" stroke-width="4"/>${t==='L'?'<circle cx="50" cy="60" r="29" fill="#1f5fa8"/><path d="M50 31a29 29 0 0 1 0 58z" fill="#174a84"/>':'<path d="M50 28 84 90H16z" fill="#c9301c"/><path d="M50 28 84 90H50z" fill="#9c2213"/>'}</svg>`;

/* The bare shape, for posters and small marks. */
const mark=t=>B()||t==='N'?`<svg class="shape" viewBox="0 0 100 100" aria-hidden="true">${t==='N'?'<path d="M14 0 50 36 86 0l14 14-36 36 36 36-14 14-36-36-36 36L0 86l36-36L0 14z"/>':t==='L'?'<path fill-rule="evenodd" d="M4 4h92v92H4zM28 20l-8 8 22 22-22 22 8 8 22-22 22 22 8-8-22-22 22-22-8-8-22 22z"/>':`<path d="${STAR}"/>`}</svg>`:`<svg class="shape" viewBox="0 0 100 100" aria-hidden="true">${t==='L'?'<circle cx="50" cy="50" r="48"/>':'<path d="M50 6 98 94H2z"/>'}</svg>`;
const both=()=>B()?`<svg class="shape" viewBox="0 0 200 220" aria-hidden="true"><rect x="4" y="4" width="130" height="130" fill="#17595a"/><path transform="translate(50 70) scale(1.5)" d="${STAR}" fill="#b3261e"/></svg>`:`<svg class="shape" viewBox="0 0 200 220" aria-hidden="true"><circle cx="82" cy="82" r="80" fill="#f7c325"/><path d="M122 60 200 218H44z" fill="#f8f1df"/></svg>`;
/* ---- table mode: the real board is public, the app keeps the secrets ---- */
const tableOn=()=>st.table&&st.mode!=='berlin'&&!allBots();
const signTo=()=>{const s=st.s,n=s.names[s.pres];return s.bots[s.pres]?`Put the President sign at ${n}'s seat`:`Give the President sign to ${n}`};
/* Turn what just happened into things to do on the real table. */
function chores(b){
  const s=st.s,out={mark:'',steps:[],said:[]},add=x=>out.steps.push(x);
  if(s.phase==='over')return null;
  for(const e of s.log.slice(b.n)){
    if(e.k==='enact'||e.k==='chaos'){
      out.mark=e.tile;add(`Place a ${pol(e.tile)} tile on the board`);
      if(e.k==='chaos'||b.tracker)add('Return the election tracker to the start');
      if(e.k==='chaos')out.said.push('Three governments failed, so the top tile was enacted. It gives no power, and nobody has to sit out.');
    }
    else if(e.k==='vote'&&!e.ok&&s.tracker)add(`Move the election tracker to ${s.tracker}`);
    else if(e.k==='veto'&&e.ok&&s.tracker){add(`Move the election tracker to ${s.tracker}`);out.said.push('The veto was agreed. Both tiles are gone.')}
    else if(e.k==='clear')add(`${s.names[e.c]} is not Hitler. Say it out loud`);
    else if(e.k==='kill')add(`${s.names[e.who]} is out, and was not Hitler`);
    else if(e.k==='peek'&&s.bots[e.p])add(`${s.names[e.p]} has seen the next three tiles`);
    else if(e.k==='claim')out.said.push(speech(e));
  }
  if(s.phase==='nominate'&&s.pres!==b.pres)add(signTo());
  return out.steps.length?out:null;
}
const firstChores=()=>({first:true,mark:'',said:[],steps:['Set up the real board',
  'Put out the Liberal board and the Fascist board for 5 to 6 players','Sort the policy tiles by color, face up. The app is the draw pile',st.phones?'Leave the voting cards and role envelopes in the box. Your phones replace them':'Give everyone a Ja and a Nein card. Leave the role envelopes in the box',
  ...(st.mode==='lone'?['House rule: the Fascists win at 5 policies, not 6']:[]),signTo()]});
/* Run a move, then queue the table chores it causes. */
function move(fn){st.step++;st.cast=st.s.roles.map(()=>null);const s=st.s,b={n:s.log.length,tracker:s.tracker,pres:s.pres};fn(s);st.flip=null;st.todo=tableOn()?chores(b):null;after()}
function table(){
  const s=st.s,c=s.cfg;
  const count=(t,n,need)=>`<span class="count" style="fill:var(--${t==='L'?'lib':'fas'})">${mark(t)}${n} of ${need} ${pol(t)}</span>`;
  const body=s.phase==='over'?`<section class="won ${s.winner} stack">${stageHTML()}</section>${seats()}`:`<section class="panel stack" aria-live="polite">${st.todo?(phonesOn()?voteStrip():'')+todo():phonesOn()?pStage():s.phase==='vote'?flipStage():stageHTML()}</section>`;
  return `<div class="table stack">${body}<div class="check-board"><b>Your board should show</b>${count('L',s.lib,c.libNeed)}${count('F',s.fas,c.fasNeed)}<span>Tracker at ${s.tracker}</span></div>${roomLine()}
  <details><summary>History</summary><div class="panel">${history()}</div></details>${s.phase==='over'?'':'<div><button id="full" data-a="tablemode">Play fully on screen instead</button></div>'}</div>`;
}
function todo(){
  const t=st.todo,[h,...rest]=t.steps;
  return `${t.mark?`<div class="bigmark" style="fill:var(--${t.mark==='L'?'lib':'fas'})">${mark(t.mark)}</div>`:''}<h2>${esc(h)}</h2>${rest.length?`<ul class="steps">${rest.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${t.said.map(x=>`<p>${esc(x)}</p>`).join('')}<div class="row"><button class="go" id="done" data-a="done">${t.first?(st.phones?'Ready, show the roles':'Ready, deal the roles'):'Done'}</button></div>`;
}
let count=0;
/* The computer only shows its vote once everyone has committed. */
function reveal(){const s=st.s;count=0;st.flip=s.roles.map((_,i)=>s.bots[i]&&s.alive[i]?botVote(s,i,rng):null);after()}
function flipStage(){
  const s=st.s,l=living(s),bots=l.filter(i=>s.bots[i]),many=bots.length>1,need=Math.floor(l.length/2)+1,P=nm(s.pres),C=nm(s.chan);
  const intro=`<h2>${P} proposes ${C}</h2><p>Put the Chancellor sign by ${C}. Talk it over, then everyone puts a Ja or Nein card <b>face down</b>.</p>${s.fas>=3?`<p>If ${C} is Hitler and this passes, the Fascists win.</p>`:''}`;
  const back=s.bots[s.pres]?'':'<button id="back" data-a="back">Pick someone else</button>';
  if(count>0)return `<h2>Flip on zero</h2><div class="tick" role="timer">${count}</div><p>The computer${many?'s flip':' flips'} with you.</p>`;
  if(bots.length&&!st.flip)return `${intro}<div class="row"><button class="go" id="flip" data-a="flip">All cards are down, start 3-2-1</button>${back}</div>`;
  const ja=bots.filter(i=>st.flip[i]).length,left=Math.max(0,need-ja);
  return `${bots.length?`<div class="ballots">${bots.map(i=>`<div class="ballot ${st.flip[i]?'ja':'nein'}"><span>${nm(i)}</span><b>${st.flip[i]?'Ja':'Nein'}</b></div>`).join('')}</div><h2>Did it pass?</h2>`:intro}
  <p>It passes with ${left} or more Ja among your ${l.length-bots.length} cards${bots.length?`. The computer${many?'s are':' is'} already counted`:''}.</p>
  <div class="two"><button class="go${sel===1?' sure':''}" id="pass" data-a="result" data-i="1">${sel===1?'Tap again: passed':'Passed'}</button><button class="go${sel===0?' sure':''}" id="fail" data-a="result" data-i="0">${sel===0?'Tap again: failed':'Failed'}</button></div>${bots.length?'':`<div>${back}</div>`}`;
}
/* ---- setup ---- */
function setup(){
  const c=cfgNow(),t=st.test,people=sb().filter(b=>!b).length,own=st.phones&&people>0; // own: people type their names on their phones
  return `<div class="setup"><section class="panel stack"><h2>Who is at the table?</h2>
  <p>${own?'Choose Person or Computer for each chair, clockwise around the table. People add their own names on their phones.':`List everyone in turn order.${st.mode==='five'?' The computer is your fifth player.':''}`}</p>
  <div class="chairs">${chairs().map(i=>`<div class="seatrow">${own?`<span class="chair"><b>Chair ${i+1}</b>${st.names[i]?`, ${esc(st.names[i])}`:''}</span>`:`<input type="text" id="n${i}" maxlength="14" autocomplete="off" aria-label="Name for seat ${i+1}" placeholder="${label(i)}" value="${esc(st.names[i])}">`}<div class="seg" role="group" aria-label="${own?'Chair':'Seat'} ${i+1}"><button id="h${i}" data-a="human" data-i="${i}" aria-pressed="${!st.bots[i]}">Person</button><button id="b${i}" data-a="bot" data-i="${i}" aria-pressed="${st.bots[i]}">Computer</button></div></div>`).join('')}</div>
  <div class="row"><button class="go" id="start" data-a="start">${!people?'Watch the bots play':st.phones?'Open the room':'Deal the roles'}</button><button id="allb" data-a="allbots">${people?'Make every seat a computer':chairs().length>5?'Back to people and one computer':'Back to four people'}</button><button id="mix" data-a="mix">Reshuffle roles</button></div>
  <div role="status">${mixes&&st.next&&st.next.key===mixKey()?`<p><b>Roles shuffled${mixes>1?` ${mixes} times`:''}.</b> They are dealt when the game starts.${st.mode!=='lone'&&(people>1||people===1&&!st.humanHitler)?` ${people>1?'The people never all get the same roles as last game.':'You never get the same role as last game.'}`:''}</p>`:''}</div>
  <label class="check" for="ph"><input type="checkbox" id="ph"${st.phones?' checked':''}${online?'':' disabled'}><span><b>Everyone plays on their own phone</b><br>${online?'Roles, votes and tiles go to the phones. The laptop stays put.':'Needs the web version of this page. This is a file on your laptop.'}</span></label>
  ${st.mode==='berlin'?'':`<label class="check" for="tm"><input type="checkbox" id="tm"${st.table?' checked':''}><span><b>Table mode: we have the physical game</b><br>The app tells you what to place and move on your own board.</span></label>`}</section>
  <section class="panel stack"><h2>Which rules?</h2>${st.mode==='berlin'?'':`<div class="modes">
  <button id="m-five" data-a="mode" data-m="five" aria-pressed="${st.mode==='five'}"><b>Four people and the computer</b>The official 5-player game: 3 Liberals against 1 Fascist and Hitler, who know each other.</button>
  <button id="m-lone" data-a="mode" data-m="lone" aria-pressed="${st.mode==='lone'}"><b>Lone Hitler, no computer</b>House rules for four seats: 3 Liberals against Hitler alone. Easier for the Liberals.</button>
  </div>`}
  ${st.mode==='berlin'?`<p>Social Democrats and Liberals defend the young Republic against Luxemburg and Liebknecht.</p>${berlinSetup()}`:''}
  <p>${c.theme?`The Coalition needs ${c.libNeed} Republic policies, the Spartacists need ${c.fasNeed} Council policies${c.start?' and start with one':''}. There are ${c.libTiles} Republic tiles.`:`Liberals need ${c.libNeed} policies, Fascists need ${c.fasNeed}. There are ${c.libTiles} Liberal tiles.`}</p>
  <div class="pick"><label for="tiles">${pol('F')} tiles in the deck</label><select id="tiles">${(c.theme?[-2,-1,0,1,2].map(d=>preset().fasTiles+d):[9,10,11,12,13]).map(n=>`<option value="${n}"${n===st.fasTiles?' selected':''}>${n}${n===preset().fasTiles?' (standard)':''}</option>`).join('')}</select></div>
  <label class="check" for="hh"><input type="checkbox" id="hh"${st.humanHitler?' checked':''}><span><b>${c.theme?'Liebknecht':'Hitler'} is always a person</b><br>${people===chairs().length?'Only matters with a computer at the table.':people===0?`No people at the table, so any computer can be ${W().boss}.`:people===1?`You will be ${W().boss} every game. The computers don't know that.`:c.theme?'A computer can still be another Spartacist, but never Liebknecht.':'The computer can still be the Fascist, but never Hitler.'}</span></label>
  <button id="test" data-a="test">Test these rules with ${testGames().toLocaleString('en')} bot games</button>
  <div aria-live="polite" class="stack">${t?`<div class="odds"><span class="l" style="width:${t.L}%">${W().side.L} ${t.L}%</span><span class="f" style="width:${100-t.L}%">${W().side.F} ${100-t.L}%</span></div><p class="note">About ${t.votes} votes per game.${t.N?` Not counted: everyone lost in ${t.N} of ${t.n} games.`:''} Bots don't talk or bluff out loud, so use this to compare settings, not to predict your evening.</p>`:''}</div></section></div>`;
}
const testGames=()=>chairs().length>6?600:2000;
function berlinSetup(){
  const box=(k,t,x,off)=>`<label class="check" for="o-${k}"><input type="checkbox" id="o-${k}"${wants(k)&&!off?' checked':''}${off?' disabled':''}><span><b>${t}</b><br>${off?'Needs everyone on their own phone.':x}</span></label>`;
  return `<div class="pick"><label for="seats">Chairs at the table</label><select id="seats">${[5,6,7,8].map(n=>`<option${n===st.seats?' selected':''}>${n}</option>`).join('')}</select></div>
  ${box('press','Secret headlines','Everyone can plant one unsigned headline on the laptop. Luxemburg gets two.',!secret())}
  ${box('strike','General strike','After three failed governments, everyone secretly chooses to strike or work. Best with six or more.',!secret())}
  ${box('rival','Rival allies','Everyone in the Coalition gets a secret goal for bragging rights. Best with six or more.')}`;
}
/* ---- public board ---- */
const tiles=(n,l)=>l===0?`${n} ${pol('F')}`:l===n?`${n} ${pol('L')}`:`${n-l} ${pol('F')}, ${l} ${pol('L')}`;
const headline=(k,n)=>PAPERS[k].replace('X',()=>n);
const speech=e=>`${st.s.names[e.who]} claims: “${e.drew===null?'I was handed':`I drew ${tiles(3,e.drew)} and passed`} ${tiles(2,e.got)}.”`;
const say=e=>({vote:()=>e.said?`${nm(e.p)} and ${nm(e.c)} were ${e.ok?'elected':'voted down'}.${e.said.map(([i,v])=>` ${nm(i)} voted ${v?'Ja':'Nein'}.`).join('')}`:`${nm(e.p)} and ${nm(e.c)} were ${e.ok?'elected':'voted down'}, ${e.yes.length} to ${e.no.length}. Yes: ${e.yes.map(nm).join(', ')||'nobody'}.`,
  enact:()=>`${nm(e.p)} and ${nm(e.c)} enacted a ${pol(e.tile)} policy.`,
  chaos:()=>`Three governments failed. The top tile was enacted: ${pol(e.tile)}.`,
  clear:()=>`${nm(e.c)} is confirmed not to be ${W().boss}.`,
  paper:()=>`Headline: “${headline(e.kind,nm(e.who))}.”`,
  strike:()=>`${e.n} of ${e.of} went on strike. ${e.ok?'The city stood still: no tile, and the election is put off by one government.':'That was not enough.'}`,
  korps:()=>e.who<0?`${nm(e.p)} left the Freikorps out of it.`:!e.ok?`${nm(e.p)} wanted the Freikorps to seize ${nm(e.who)}. ${nm(e.c)} refused.`:e.fall?`${nm(e.p)} and ${nm(e.c)} called the Freikorps a second time.`:`${nm(e.p)} and ${nm(e.c)} had the Freikorps seize ${nm(e.who)}, who was ${e.h?'':'not '}Liebknecht.`,
  peek:()=>`${nm(e.p)} looked at the top three tiles.`,
  veto:()=>e.ok?`${nm(e.c)} and ${nm(e.p)} vetoed both policies.`:`${nm(e.p)} refused the veto.`,
  claim:()=>esc(speech(e)),
  kill:()=>`${nm(e.p)} executed ${nm(e.who)}, who was ${e.h?'':'not '}Hitler.`})[e.k]();
function latest(){const l=st.s.log;let i=l.length-1;while(i>0&&l[i].k!=='vote')i--;return l.slice(Math.max(i,0))}
function tag(i,gov){
  const s=st.s,t=(c,x)=>`<span class="tag ${c}">${x}</span>`;
  if(s.phase==='over')return t(isFas(s.roles[i])?'F':'L',roleName(s,i));
  if(!s.alive[i])return t('off',B()?'Seized':'Executed');
  if(i===s.pres)return t('full','President');
  if(i===s.chan&&gov)return t('full','Chancellor');
  if(s.phase==='nominate'&&!eligible(s).includes(i))return t('','Sits out');
  return s.bots[i]&&s.names[i]!=='Computer'?t('off','Computer'):'';
}
/* One headline for what just happened. Vote details live in the history. */
function news(){
  const l=latest(),e=[...l].reverse().find(x=>!['claim','clear','vote','paper'].includes(x.k))||l[0],c=l.filter(x=>x.k==='claim');
  if(!e)return'';
  return `<div class="news" style="fill:var(--${e.tile==='L'?'lib':'fas'})">${e.tile?mark(e.tile):''}<p><b>${say(e)}</b>${c.map(x=>say(x)).join('<br>')}</p></div>`;
}
/* The newest edition stays up until the next vote is counted. */
function paper(){
  const p=st.s.phase==='over'?[]:latest().filter(e=>e.k==='paper');
  return p.length?`<article class="paper"><b class="mast">Extra! Extra!</b>${p.map(e=>`<p>${headline(e.kind,nm(e.who))}</p>`).join('')}<span>Unsigned. It may be a lie.</span></article>`:'';
}
/* Only policies that a government enacts move the calendar. */
function calendar(){
  const s=st.s,n=s.cfg.election+s.delay,k=Math.max(0,left(s));
  return `<section class="cal"><h3><span>Election on 19 January</span><span>${k?`${k} more government${k>1?'s':''}`:'Today'}</span></h3><div class="days">${Array.from({length:n+1},(_,i)=>`<span class="${i<=s.terms?'on':''}${i===s.terms?' now':''}">${5+Math.round(14*i/n)}</span>`).join('')}</div></section>`;
}
let seenLog=0;
function seats(){
  const s=st.s,gov=!['nominate','over'].includes(s.phase);
  return `<div class="seats" style="--n:${s.roles.length>6?4:s.roles.length}">${s.roles.map((_,i)=>`<div class="seat${i===s.pres&&s.phase!=='over'?' p':''}${s.alive[i]?'':' dead'}"><b class="${s.names[i].length>9?'long':''}" title="${nm(i)}">${nm(i)}</b>${tag(i,gov)}${allBots()&&s.phase!=='over'?`<span class="tag ${isFas(s.roles[i])?'F':'L'}">${roleName(s,i)}</span>`:''}</div>`).join('')}</div>`;
}
function history(){const s=st.s;return s.log.length?`<ol class="log" tabindex="0" aria-label="History">${[...s.log].reverse().map((e,i)=>`<li class="${i<latest().length?'now':''}">${say(e)}</li>`).join('')}</ol>`:'<p class="note">Votes and policies will be listed here.</p>'}
function board(){
  const s=st.s,c=s.cfg;
  const last=s.log.slice(seenLog).reverse().find(e=>e.tile),landed=last?last.tile:'';
  const track=(t,n,need)=>`<section class="track ${t}"><h3><span>${pol(t)} policies</span><span>${n} of ${need}</span></h3><div class="slots">${Array.from({length:need},(_,i)=>`<div class="slot${i<n?' on':''}${i===n-1&&landed===t?' new':''}">${i<n?tile(t):i===need-1?'Win':t==='F'?({peek:'Peek at 3 tiles',kill:'Execute',korps:'Freikorps'})[c.powers[i+1]]||'':''}</div>`).join('')}</div></section>`;
  return `<div class="stack">${seats()}
  ${track('L',s.lib,c.libNeed)}${track('F',s.fas,c.fasNeed)}${c.election?calendar():''}
  <div class="meter"><span>Failed governments<span class="dots" role="img" aria-label="${s.tracker} of 3">${[0,1,2].map(i=>`<i class="${i<s.tracker?'on':''}"></i>`).join('')}</span></span><span>Deck: ${s.deck.length}</span><span>Discards: ${s.disc.length}</span>${music?`<span id="song">${music.title()}</span>`:''}${s.korps&&s.phase!=='over'?'<b>One more call to the Freikorps and everyone loses</b>':''}</div>${allBots()||s.phase==='over'||B()?'':'<div><button id="totable" data-a="tablemode">Switch to table mode</button></div>'}</div>`;
}
function actor(){const s=st.s;return['chan','agree'].includes(s.phase)?s.chan:['vote','strike'].includes(s.phase)?-1:s.pres}
const KORPS=()=>st.s.korps?'They have been called before. A second time ends the Republic, and everyone loses.':'They seize one player, who is out of the game. If it is Liebknecht, the Coalition wins. A second call would end the Republic, and everyone would lose.';
const STRIKE='Three governments have failed. If more than half strike, no tile is enacted and the election is put off by one government. Otherwise the top tile is enacted. A strike can stop the city once per game.';
const HISTORY='What really happened: Luxemburg argued against the uprising. Freikorps troops murdered her and Liebknecht on 15 January 1919, and the election took place four days later.';
/* Rival allies: who met their secret goal. It counts only when the Coalition wins. */
const goalRows=s=>s.winner==='L'&&s.goal?s.goal.map((g,i)=>g?[s.names[i],GOALS[g].text,GOALS[g].ok(s,i)]:0).filter(Boolean):[];
const goalList=l=>l.length?`<ul class="steps goals">${l.map(([n,t,ok])=>`<li><b>${ok?'Goal met':'Goal missed'}: ${esc(n)}</b><br>${esc(t)}</li>`).join('')}</ul>`:'';
function stageHTML(){
  const s=st.s,P=nm(s.pres),C=s.chan>=0?nm(s.chan):'';
  if(s.phase==='over')return `${mark(s.winner)}<h2>${W().wins[s.winner]}</h2><p>${esc(s.reason)}.</p>${B()?`${goalList(goalRows(s))}<p class="past">${HISTORY}</p>`:''}<div class="row"><button class="go" id="again" data-a="again">Play again, same table</button><button id="toset" data-a="setup">Change players or rules</button></div>`;
  if(s.phase==='vote'&&!allBots())return `<h2>${P} proposes ${C}</h2><p>Talk it over. On three, all show thumbs up or down.${s.fas>=3?` If ${C} is ${W().boss}, a yes loses the game for the ${W().side.L}.`:''}</p>
    <div class="votes">${living(s).map(i=>`<div><span>${nm(i)}</span>${s.bots[i]?'<span class="note">Vote sealed</span>':`<div class="seg" role="group" aria-label="${nm(i)}"><button id="y${i}" data-a="ballot" data-i="${i}" data-v="1" aria-pressed="${ballots[i]===true}">Yes</button><button id="x${i}" data-a="ballot" data-i="${i}" data-v="0" aria-pressed="${ballots[i]===false}">No</button></div>`}</div>`).join('')}</div>
    <div class="row"><button class="go" id="count" data-a="count"${living(s).some(i=>!s.bots[i]&&ballots[i]===null)?' disabled':''}>Count the votes</button>${s.bots[s.pres]?'':'<button id="back" data-a="back">Pick someone else</button>'}</div>`;
  if(s.phase==='vote')return `<h2>${P} proposes ${C}</h2><p>The computers are voting.</p>`;
  if(s.phase==='strike')return `<h2>A general strike?</h2><p>${allBots()?'The computers are choosing.':STRIKE}</p>${allBots()?'':`<div class="votes">${living(s).map(i=>`<div><span>${nm(i)}</span>${s.bots[i]?'<span class="note">Choice sealed</span>':`<div class="seg wide" role="group" aria-label="${nm(i)}"><button id="y${i}" data-a="ballot" data-i="${i}" data-v="1" aria-pressed="${ballots[i]===true}">Strike</button><button id="x${i}" data-a="ballot" data-i="${i}" data-v="0" aria-pressed="${ballots[i]===false}">Work</button></div>`}</div>`).join('')}</div><button class="go" id="count" data-a="count"${living(s).some(i=>!s.bots[i]&&ballots[i]===null)?' disabled':''}>Count them</button>`}`;
  const bot=s.bots[actor()],o={nominate:[`${P} is President`,'choosing a Chancellor'],pres:[`${P} holds three tiles`,'discarding one'],chan:[`${C} holds two tiles`,'enacting one'],peek:[`${P} looks at the top three tiles`,'looking'],kill:[`${P} must execute someone`,'choosing'],veto:[`${C} asks for a veto`,'deciding'],korps:[`${P} may call the Freikorps`,'deciding'],agree:[`${P} wants the Freikorps to seize ${s.target>=0?nm(s.target):''}`,'deciding whether to agree']}[s.phase];
  if(bot)return `<h2>${o[0]}</h2><p>The computer is ${o[1]}.</p>${allBots()&&s.hand.length?`<div class="hand">${s.hand.map(t=>`<figure>${tile(t)}</figure>`).join('')}</div>`:''}`;
  if(s.phase==='nominate')return `<h2>${o[0]}</h2><p>Who should be Chancellor?</p><div class="choices">${eligible(s).map(i=>`<button id="c${i}" data-a="nominate" data-i="${i}">${nm(i)}</button>`).join('')}</div>`;
  if(s.phase==='korps')return `<h2>${o[0]}</h2><p>${KORPS()} ${C} has to agree.</p><div class="votes">${targets(s).map(i=>`<div><span>${nm(i)}</span><button id="k${i}" class="${sel===i?'sure':''}" data-a="korps" data-i="${i}">${sel===i?`Yes, propose ${nm(i)}`:'Seize'}</button></div>`).join('')}</div><button class="go" id="nokorps" data-a="korps" data-i="-1">Leave them out of it</button>`;
  if(s.phase==='agree')return `<h2>${o[0]}</h2><p>${C}, do you agree? ${KORPS()}</p><div class="row"><button class="go" id="gn" data-a="agree" data-v="0">Refuse</button><button id="gy" data-a="agree" data-v="1">Agree</button></div>`;
  if(s.phase==='kill')return `<h2>${o[0]}</h2><p>If it is Hitler, the Liberals win. The other roles stay secret.</p><div class="votes">${living(s).filter(i=>i!==s.pres).map(i=>`<div><span>${nm(i)}</span><button id="k${i}" class="${sel===i?'sure':''}" data-a="kill" data-i="${i}">${sel===i?`Yes, execute ${nm(i)}`:'Execute'}</button></div>`).join('')}</div>`;
  if(s.phase==='veto')return `<h2>${o[0]}</h2><p>${P}, do you agree? Both tiles would be discarded, and it counts as a failed government.</p><div class="row"><button class="go" id="vy" data-a="veto" data-v="1">Agree to the veto</button><button id="vn" data-a="veto" data-v="0">Refuse</button></div>`;
  return `<h2>${o[0]}</h2>`;
}
function game(){
  const s=st.s;return `<div class="game">${board()}<div class="side stack">${paper()}<section class="stack ${s.phase==='over'?'won '+s.winner:'panel'}" aria-live="polite">${s.log.some(e=>e.k!=='paper')&&(allBots()||!['vote','strike','over'].includes(s.phase))?news():''}${phonesOn()&&s.phase!=='over'?pStage():stageHTML()}
  ${allBots()&&s.phase!=='over'?`<div class="row"><button id="pause" data-a="pause">${st.paused?'Play':'Pause'}</button><button id="step" data-a="step"${st.paused?'':' disabled'}>One step</button><button id="fast" data-a="fast">${st.pace>500?'Faster':'Slower'}</button></div>`:''}</section>
  <section class="panel stack"><h3>History</h3>${history()}</section></div></div>`;
}
/* ---- private screens: always a cover first, then the secret ---- */
const roleInfo=(s,i)=>({r:s.roles[i],mate:partnerOf(s,i)<0?'':s.names[partnerOf(s,i)],...(s.party?{party:s.party[i],goal:s.goal[i]?GOALS[s.goal[i]].text:'',mates:matesOf(s,i).map(j=>[s.names[j],s.roles[j]]),two:s.cfg.press&&s.roles[i]==='F'}:{})});
function roleCard(i){
  if(B()){const[a,b,g]=roleText(roleInfo(st.s,i));return `<div class="secret"><h2>${a}</h2><p>${esc(b)}</p>${g?`<p><b>${esc(g)}</b></p>`:''}</div>`}
  const s=st.s,r=s.roles[i],m=partnerOf(s,i);
  return `<div class="secret"><h2>${r==='H'?'You are Hitler':r==='F'?'You are the Fascist':'You are a Liberal'}</h2><p>${r==='L'?'You know nobody else. Find Hitler, and get Liberal policies through.':m<0?'You are alone. Pass as a Liberal until three Fascist policies are out, then get elected Chancellor.':r==='H'?`${nm(m)} is your Fascist. Stay trusted, then get elected Chancellor after three Fascist policies.`:`${nm(m)} is Hitler. Get Hitler elected Chancellor after three Fascist policies.`}</p></div>`;
}
function cover(){
  const s=st.s;if(!s)return'';
  const gate=(i,sub,more='')=>`<div class="gate"><div class="stack" style="justify-items:start;gap:24px"><h2>Pass the laptop to ${nm(i)}</h2><p>${sub} Everyone else, look away.</p><button class="go" id="show" data-a="show">I'm ${nm(i)}, show me</button>${more}</div>${both()}</div>`;
  if(resume){
    /* An unplayed or hour-old game is probably a leftover, so a new deal is the main button. */
    const old=!s.log.length||Date.now()-(st.at||0)>36e5,b=[`<button class="${old?'':'go'}" id="resume" data-a="resume">Continue, same roles</button>`,`<button class="${old?'go':''}" id="newgame" data-a="again">New game, new roles</button>`];
    return `<h2>You have an unfinished game</h2><p>${s.log.length?`It stands at ${s.lib} ${pol('L')} and ${s.fas} ${pol('F')}.`:'Nobody has voted in it yet.'} Continuing keeps everyone's roles. A new game deals them again.</p><div class="row">${old?b.reverse().join(''):b.join('')}</div>`;
  }
  if(phonesOn())return'';
  if(peekRole>=0)return show?`${roleCard(peekRole)}<button class="go" id="hide" data-a="hiderole">Hide it</button>`:gate(peekRole,'You will see your role again.','<button id="cancel" data-a="hiderole">Cancel</button>');
  if(st.todo)return'';
  if(st.roleAt>=0)return show?`${roleCard(st.roleAt)}<button class="go" id="hide" data-a="roledone">Hide it</button>`:gate(st.roleAt,'You will see your secret role.',st.roleAt===nextHuman(-1)?'<button id="redeal" data-a="again">Shuffle the roles again</button>':'');
  if(!['pres','chan','peek'].includes(s.phase)||s.bots[actor()])return'';
  const i=actor();
  if(!show)return gate(i,s.phase==='pres'?'You drew three policy tiles.':s.phase==='chan'?`${nm(s.pres)} handed you two policy tiles.`:'You may look at the next three tiles.');
  if(s.phase==='peek')return `<h2>Next three tiles, in order</h2><div class="hand">${s.deck.slice(0,3).map(t=>`<figure>${tile(t)}${pol(t)}</figure>`).join('')}</div><button class="go" id="hide" data-a="peeked">Hide them</button>`;
  const p=s.phase==='pres';
  return `<h2>${p?'Discard one':'Enact one'}</h2><p>${p?`The other two go to ${nm(s.chan)}. No talking until the policy is out.`:'It goes on the board for all to see. The other is discarded in secret.'}</p><div class="hand" role="group" aria-label="Tiles">${s.hand.map((t,k)=>`<button id="t${k}" data-a="pick" data-i="${k}" aria-pressed="${sel===k}">${tile(t)}${pol(t)}</button>`).join('')}</div><button class="go" id="play" data-a="play"${sel<0?' disabled':''}>${p?'Discard it and hide':'Enact it'}</button>${!p&&mayVeto(s)?'<button id="askveto" data-a="askveto">Ask for a veto instead</button>':''}${!p&&s.vetoRefused?`<p>${nm(s.pres)} refused the veto, so you must enact one.</p>`:''}`;
}
function rulesHTML(){
  const c=st.s?st.s.cfg:cfgNow();
  if(c.theme)return `<div class="stack"><h2>${c.name}</h2><ul><li>The President proposes a Chancellor and everyone votes. A tie fails.</li><li>If elected, the President draws three tiles and discards one. The Chancellor enacts one of the other two.</li><li>The last elected Chancellor can't be Chancellor next time. With more than five players left, nor can the last President.</li><li>Every policy a government enacts moves the calendar toward the election on 19 January.</li><li>Three failed governments in a row enact the top tile. It gives no power and does not move the calendar.</li><li>Third Council policy: the President looks at the next three tiles.</li><li>Fourth and fifth Council policies: the President may call the Freikorps to seize a player, if the Chancellor agrees. A second call in the same game ends the Republic, and everyone loses.</li><li>After the fifth, the Chancellor may ask for a veto. If the President agrees, both tiles are discarded and it counts as a failed government.</li>${c.press?'<li>Headlines: once per game, plant an unsigned headline from your phone. It appears before the next President. Luxemburg can plant two. The computers believe headlines a little.</li>':''}${c.strike?'<li>General strike: after three failed governments, everyone secretly chooses to strike or work, and only the totals are shown. If more than half strike, no tile is enacted and the election is put off by one government. That works once per game.</li>':''}${c.rival?'<li>Rival allies: each Social Democrat and Liberal has a secret goal. The Coalition still wins or loses together.</li>':''}<li>A computer in office says out loud what it saw. A Spartacist one may lie.</li></ul>
  <h3>The Coalition wins</h3><p>With ${c.libNeed} Republic policies, when the election takes place, or when the Freikorps seize Liebknecht.</p><h3>The Spartacists win</h3><p>With ${c.fasNeed} Council policies, or when Liebknecht is elected Chancellor after three of them. They all know each other.</p><p>You may lie about anything you saw in private.</p><p class="note">${HISTORY}</p><button id="closer" data-a="closerules">Close</button></div>`;
  return `<div class="stack"><h2>${c.name}</h2><ul><li>The President proposes a Chancellor and everyone votes. A tie fails.</li><li>If elected, the President draws three tiles and discards one. The Chancellor enacts one of the other two.</li><li>Three failed governments in a row enact the top tile, and that tile gives no power.</li><li>The last elected Chancellor can't be Chancellor next time.</li><li>Third Fascist policy: the President looks at the next three tiles.</li><li>${c.powers[5]?'Fourth and fifth Fascist policies: the President executes a player.':'Fourth Fascist policy: the President executes a player.'}</li>${c.vetoAt?'<li>After the fifth, the Chancellor may ask for a veto. If the President agrees, both tiles are discarded and it counts as a failed government.</li>':''}<li>A computer in office says out loud what it saw. A Fascist one may lie.</li>${c.humanHitler&&(st.s?st.s.bots:sb()).some(Boolean)&&!(st.s?st.s.bots:sb()).every(Boolean)?'<li>Hitler is always a person, never the computer.</li>':''}</ul>
  <h3>Liberals win</h3><p>With ${c.libNeed} Liberal policies, or by executing Hitler.</p><h3>Fascists win</h3><p>With ${c.fasNeed} Fascist policies, or when Hitler is elected Chancellor after three of them.</p><p>You may lie about anything you saw in private.</p>${st.table?'<h3>Table mode</h3><p>On the table: boards, enacted tiles, signs'+(st.phones?'':', voting cards')+' and the tracker. In the app: roles, the draw pile'+(st.phones?', votes':'')+' and the computer. The app tells you what to place or move after every step.</p>':''}<button id="closer" data-a="closerules">Close</button></div>`;
}
