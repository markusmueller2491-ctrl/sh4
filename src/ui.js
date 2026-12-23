/* /ENGINE */
{
const $=id=>document.getElementById(id),KEY='sh4-v3';
try{localStorage.removeItem('sh4-v2')}catch{} // games saved before the reset of 2026-12-23
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rng=()=>{const u=new Uint32Array(1);crypto.getRandomValues(u);return u[0]/4294967296};
const TEAM={L:'Liberal',F:'Fascist',H:'Hitler'};
const fresh=()=>({view:'setup',mode:'five',fasTiles:PRESETS.five.fasTiles,humanHitler:true,table:true,phones:/^http/.test(location.protocol),code:'',tokens:[null,null,null,null,null],ready:[],cast:[],step:0,todo:null,flip:null,names:['','','','',''],bots:[false,false,false,false,true],s:null,roleAt:-1,pace:1200,paused:false,test:null});
let st=fresh(),show=false,sel=-1,peekRole=-1,resume=false,ballots=[],timer=0;
const save=()=>{if(!resume)st.at=Date.now();try{localStorage.setItem(KEY,JSON.stringify(st))}catch{}};
const nm=i=>esc(st.s.names[i]);
const cfgNow=()=>({...PRESETS[st.mode],fasTiles:st.fasTiles,humanHitler:st.humanHitler});
const chairs=()=>PRESETS[st.mode].roles.map((_,i)=>i),sb=()=>chairs().map(i=>st.bots[i]);
const label=i=>st.bots[i]?(sb().filter(Boolean).length>1?'Computer '+(i+1):'Computer'):'Player '+(i+1);
const allBots=()=>st.s&&st.s.bots.every(Boolean);
/* Policy tiles carry a shape as well as a colour, so they read without colour vision. */
const tile=t=>`<svg class="shape" viewBox="0 0 100 120" role="img" aria-label="${TEAM[t]} policy"><rect width="100" height="120" fill="#fffdf6"/><rect x="5" y="5" width="90" height="110" fill="none" stroke="${t==='L'?'#1f5fa8':'#c9301c'}" stroke-width="4"/>${t==='L'?'<circle cx="50" cy="60" r="29" fill="#1f5fa8"/><path d="M50 31a29 29 0 0 1 0 58z" fill="#174a84"/>':'<path d="M50 28 84 90H16z" fill="#c9301c"/><path d="M50 28 84 90H50z" fill="#9c2213"/>'}</svg>`;

/* The bare shape, for posters and small marks. */
const mark=t=>`<svg class="shape" viewBox="0 0 100 100" aria-hidden="true">${t==='L'?'<circle cx="50" cy="50" r="48"/>':'<path d="M50 6 98 94H2z"/>'}</svg>`;
const both=`<svg class="shape" viewBox="0 0 200 220" aria-hidden="true"><circle cx="82" cy="82" r="80" fill="#f7c325"/><path d="M122 60 200 218H44z" fill="#f8f1df"/></svg>`;
/* ---- table mode: the real board is public, the app keeps the secrets ---- */
const tableOn=()=>st.table&&!allBots();
const signTo=()=>{const s=st.s,n=s.names[s.pres];return s.bots[s.pres]?`Put the President sign at ${n}'s seat`:`Give the President sign to ${n}`};
/* Turn what just happened into things to do on the real table. */
function chores(b){
  const s=st.s,out={mark:'',steps:[],said:[]},add=x=>out.steps.push(x);
  if(s.phase==='over')return null;
  for(const e of s.log.slice(b.n)){
    if(e.k==='enact'||e.k==='chaos'){
      out.mark=e.tile;add(`Place a ${TEAM[e.tile]} tile on the board`);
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
  const count=(t,n,need)=>`<span class="count" style="fill:var(--${t==='L'?'lib':'fas'})">${mark(t)}${n} of ${need} ${TEAM[t]}</span>`;
  const body=s.phase==='over'?`<section class="won ${s.winner} stack">${stage()}</section>${seats()}`:`<section class="panel stack" aria-live="polite">${st.todo?(phonesOn()?voteStrip():'')+todo():phonesOn()?pStage():s.phase==='vote'?flipStage():stage()}</section>`;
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
  <div class="row"><button class="go" id="start" data-a="start">${!people?'Watch the bots play':st.phones?'Open the room':'Deal the roles'}</button><button id="allb" data-a="allbots">${people?'Make every seat a computer':'Back to four people'}</button><button id="mix" data-a="mix">Reshuffle roles</button></div>
  <div role="status">${mixes&&st.next&&st.next.key===mixKey()?`<p><b>Roles shuffled${mixes>1?` ${mixes} times`:''}.</b> They are dealt when the game starts.${st.mode==='five'&&(people>1||people===1&&!st.humanHitler)?` ${people>1?'The people never all get the same roles as last game.':'You never get the same role as last game.'}`:''}</p>`:''}</div>
  <label class="check" for="ph"><input type="checkbox" id="ph"${st.phones?' checked':''}${online?'':' disabled'}><span><b>Everyone plays on their own phone</b><br>${online?'Roles, votes and tiles go to the phones. The laptop stays put.':'Needs the web version of this page. This is a file on your laptop.'}</span></label>
  <label class="check" for="tm"><input type="checkbox" id="tm"${st.table?' checked':''}><span><b>Table mode: we have the physical game</b><br>The app tells you what to place and move on your own board.</span></label></section>
  <section class="panel stack"><h2>Which rules?</h2><div class="modes">
  <button id="m-five" data-a="mode" data-m="five" aria-pressed="${st.mode==='five'}"><b>Four people and the computer</b>The official 5-player game: 3 Liberals against 1 Fascist and Hitler, who know each other.</button>
  <button id="m-lone" data-a="mode" data-m="lone" aria-pressed="${st.mode==='lone'}"><b>Lone Hitler, no computer</b>House rules for four seats: 3 Liberals against Hitler alone. Easier for the Liberals.</button></div>
  <p>Liberals need ${c.libNeed} policies, Fascists need ${c.fasNeed}. There are ${c.libTiles} Liberal tiles.</p>
  <div class="pick"><label for="tiles">Fascist tiles in the deck</label><select id="tiles">${[9,10,11,12,13].map(n=>`<option value="${n}"${n===st.fasTiles?' selected':''}>${n}${n===PRESETS[st.mode].fasTiles?' (standard)':''}</option>`).join('')}</select></div>
  <label class="check" for="hh"><input type="checkbox" id="hh"${st.humanHitler?' checked':''}><span><b>Hitler is always a person</b><br>${people===chairs().length?'Only matters with a computer at the table.':people===0?'No people at the table, so any computer can be Hitler.':people===1?'You will be Hitler every game. The computers don\'t know that.':'The computer can still be the Fascist, but never Hitler.'}</span></label>
  <button id="test" data-a="test">Test these rules with 2,000 bot games</button>
  <div aria-live="polite" class="stack">${t?`<div class="odds"><span class="l" style="width:${t.L}%">Liberals ${t.L}%</span><span class="f" style="width:${100-t.L}%">Fascists ${100-t.L}%</span></div><p class="note">About ${t.votes} votes per game. Bots don't talk or bluff out loud, so use this to compare settings, not to predict your evening.</p>`:''}</div></section></div>`;
}
/* ---- public board ---- */
const tiles=(n,l)=>l===0?`${n} Fascist`:l===n?`${n} Liberal`:`${n-l} Fascist, ${l} Liberal`;
const speech=e=>`${st.s.names[e.who]} claims: “${e.drew===null?'I was handed':`I drew ${tiles(3,e.drew)} and passed`} ${tiles(2,e.got)}.”`;
const say=e=>({vote:()=>e.said?`${nm(e.p)} and ${nm(e.c)} were ${e.ok?'elected':'voted down'}.${e.said.map(([i,v])=>` ${nm(i)} voted ${v?'Ja':'Nein'}.`).join('')}`:`${nm(e.p)} and ${nm(e.c)} were ${e.ok?'elected':'voted down'}, ${e.yes.length} to ${e.no.length}. Yes: ${e.yes.map(nm).join(', ')||'nobody'}.`,
  enact:()=>`${nm(e.p)} and ${nm(e.c)} enacted a ${TEAM[e.tile]} policy.`,
  chaos:()=>`Three governments failed. The top tile was enacted: ${TEAM[e.tile]}.`,
  clear:()=>`${nm(e.c)} is confirmed not to be Hitler.`,
  peek:()=>`${nm(e.p)} looked at the top three tiles.`,
  veto:()=>e.ok?`${nm(e.c)} and ${nm(e.p)} vetoed both policies.`:`${nm(e.p)} refused the veto.`,
  claim:()=>esc(speech(e)),
  kill:()=>`${nm(e.p)} executed ${nm(e.who)}, who was ${e.h?'':'not '}Hitler.`})[e.k]();
function latest(){const l=st.s.log;let i=l.length-1;while(i>0&&l[i].k!=='vote')i--;return l.slice(Math.max(i,0))}
function tag(i,gov){
  const s=st.s,t=(c,x)=>`<span class="tag ${c}">${x}</span>`;
  if(s.phase==='over')return t(isFas(s.roles[i])?'F':'L',TEAM[s.roles[i]]);
  if(!s.alive[i])return t('off','Executed');
  if(i===s.pres)return t('full','President');
  if(i===s.chan&&gov)return t('full','Chancellor');
  if(i===s.lastChan&&s.phase==='nominate')return t('','Sits out');
  return s.bots[i]&&s.names[i]!=='Computer'?t('off','Computer'):'';
}
/* One headline for what just happened. Vote details live in the history. */
function news(){
  const l=latest(),e=[...l].reverse().find(x=>!['claim','clear','vote'].includes(x.k))||l[0],c=l.filter(x=>x.k==='claim');
  if(!e)return'';
  return `<div class="news" style="fill:var(--${e.tile==='L'?'lib':'fas'})">${e.tile?mark(e.tile):''}<p><b>${say(e)}</b>${c.map(x=>say(x)).join('<br>')}</p></div>`;
}
let seenLog=0;
function seats(){
  const s=st.s,gov=!['nominate','over'].includes(s.phase);
  return `<div class="seats" style="--n:${s.roles.length}">${s.roles.map((_,i)=>`<div class="seat${i===s.pres&&s.phase!=='over'?' p':''}${s.alive[i]?'':' dead'}"><b class="${s.names[i].length>9?'long':''}" title="${nm(i)}">${nm(i)}</b>${tag(i,gov)}${allBots()&&s.phase!=='over'?`<span class="tag ${isFas(s.roles[i])?'F':'L'}">${TEAM[s.roles[i]]}</span>`:''}</div>`).join('')}</div>`;
}
function history(){const s=st.s;return s.log.length?`<ol class="log" tabindex="0" aria-label="History">${[...s.log].reverse().map((e,i)=>`<li class="${i<latest().length?'now':''}">${say(e)}</li>`).join('')}</ol>`:'<p class="note">Votes and policies will be listed here.</p>'}
function board(){
  const s=st.s,c=s.cfg;
  const last=s.log.slice(seenLog).reverse().find(e=>e.tile),landed=last?last.tile:'';
  const track=(t,n,need)=>`<section class="track ${t}"><h3><span>${TEAM[t]} policies</span><span>${n} of ${need}</span></h3><div class="slots">${Array.from({length:need},(_,i)=>`<div class="slot${i<n?' on':''}${i===n-1&&landed===t?' new':''}">${i<n?tile(t):i===need-1?'Win':t==='F'?({peek:'Peek at 3 tiles',kill:'Execute'})[c.powers[i+1]]||'':''}</div>`).join('')}</div></section>`;
  return `<div class="stack">${seats()}
  ${track('L',s.lib,c.libNeed)}${track('F',s.fas,c.fasNeed)}
  <div class="meter"><span>Failed governments<span class="dots" role="img" aria-label="${s.tracker} of 3">${[0,1,2].map(i=>`<i class="${i<s.tracker?'on':''}"></i>`).join('')}</span></span><span>Deck: ${s.deck.length}</span><span>Discards: ${s.disc.length}</span></div>${allBots()||s.phase==='over'?'':'<div><button id="totable" data-a="tablemode">Switch to table mode</button></div>'}</div>`;
}
function actor(){const s=st.s;return s.phase==='chan'?s.chan:s.phase==='vote'?-1:s.pres}
function stage(){
  const s=st.s,P=nm(s.pres),C=s.chan>=0?nm(s.chan):'';
  if(s.phase==='over')return `${mark(s.winner)}<h2>${s.winner==='L'?'The Liberals win':'The Fascists win'}</h2><p>${esc(s.reason)}.</p><div class="row"><button class="go" id="again" data-a="again">Play again, same table</button><button id="toset" data-a="setup">Change players or rules</button></div>`;
  if(s.phase==='vote'&&!allBots())return `<h2>${P} proposes ${C}</h2><p>Talk it over. On three, all show thumbs up or down.${s.fas>=3?` If ${C} is Hitler, a yes loses the game for the Liberals.`:''}</p>
    <div class="votes">${living(s).map(i=>`<div><span>${nm(i)}</span>${s.bots[i]?'<span class="note">Vote sealed</span>':`<div class="seg" role="group" aria-label="${nm(i)}"><button id="y${i}" data-a="ballot" data-i="${i}" data-v="1" aria-pressed="${ballots[i]===true}">Yes</button><button id="x${i}" data-a="ballot" data-i="${i}" data-v="0" aria-pressed="${ballots[i]===false}">No</button></div>`}</div>`).join('')}</div>
    <div class="row"><button class="go" id="count" data-a="count"${living(s).some(i=>!s.bots[i]&&ballots[i]===null)?' disabled':''}>Count the votes</button>${s.bots[s.pres]?'':'<button id="back" data-a="back">Pick someone else</button>'}</div>`;
  if(s.phase==='vote')return `<h2>${P} proposes ${C}</h2><p>The computers are voting.</p>`;
  const bot=s.bots[actor()],o={nominate:[`${P} is President`,'choosing a Chancellor'],pres:[`${P} holds three tiles`,'discarding one'],chan:[`${C} holds two tiles`,'enacting one'],peek:[`${P} looks at the top three tiles`,'looking'],kill:[`${P} must execute someone`,'choosing'],veto:[`${C} asks for a veto`,'deciding']}[s.phase];
  if(bot)return `<h2>${o[0]}</h2><p>The computer is ${o[1]}.</p>${allBots()&&s.hand.length?`<div class="hand">${s.hand.map(t=>`<figure>${tile(t)}</figure>`).join('')}</div>`:''}`;
  if(s.phase==='nominate')return `<h2>${o[0]}</h2><p>Who should be Chancellor?</p><div class="choices">${eligible(s).map(i=>`<button id="c${i}" data-a="nominate" data-i="${i}">${nm(i)}</button>`).join('')}</div>`;
  if(s.phase==='kill')return `<h2>${o[0]}</h2><p>If it is Hitler, the Liberals win. The other roles stay secret.</p><div class="votes">${living(s).filter(i=>i!==s.pres).map(i=>`<div><span>${nm(i)}</span><button id="k${i}" class="${sel===i?'sure':''}" data-a="kill" data-i="${i}">${sel===i?`Yes, execute ${nm(i)}`:'Execute'}</button></div>`).join('')}</div>`;
  if(s.phase==='veto')return `<h2>${o[0]}</h2><p>${P}, do you agree? Both tiles would be discarded, and it counts as a failed government.</p><div class="row"><button class="go" id="vy" data-a="veto" data-v="1">Agree to the veto</button><button id="vn" data-a="veto" data-v="0">Refuse</button></div>`;
  return `<h2>${o[0]}</h2>`;
}
function game(){
  const s=st.s;return `<div class="game">${board()}<div class="side stack"><section class="stack ${s.phase==='over'?'won '+s.winner:'panel'}" aria-live="polite">${s.log.length&&(allBots()||!['vote','over'].includes(s.phase))?news():''}${phonesOn()&&s.phase!=='over'?pStage():stage()}
  ${allBots()&&s.phase!=='over'?`<div class="row"><button id="pause" data-a="pause">${st.paused?'Play':'Pause'}</button><button id="step" data-a="step"${st.paused?'':' disabled'}>One step</button><button id="fast" data-a="fast">${st.pace>500?'Faster':'Slower'}</button></div>`:''}</section>
  <section class="panel stack"><h3>History</h3>${history()}</section></div></div>`;
}
/* ---- private screens: always a cover first, then the secret ---- */
function roleCard(i){
  const s=st.s,r=s.roles[i],m=partnerOf(s,i);
  return `<div class="secret"><h2>${r==='H'?'You are Hitler':r==='F'?'You are the Fascist':'You are a Liberal'}</h2><p>${r==='L'?'You know nobody else. Find Hitler, and get Liberal policies through.':m<0?'You are alone. Pass as a Liberal until three Fascist policies are out, then get elected Chancellor.':r==='H'?`${nm(m)} is your Fascist. Stay trusted, then get elected Chancellor after three Fascist policies.`:`${nm(m)} is Hitler. Get Hitler elected Chancellor after three Fascist policies.`}</p></div>`;
}
function cover(){
  const s=st.s;if(!s)return'';
  const gate=(i,sub,more='')=>`<div class="gate"><div class="stack" style="justify-items:start;gap:24px"><h2>Pass the laptop to ${nm(i)}</h2><p>${sub} Everyone else, look away.</p><button class="go" id="show" data-a="show">I'm ${nm(i)}, show me</button>${more}</div>${both}</div>`;
  if(resume){
    /* An unplayed or hour-old game is probably a leftover, so a new deal is the main button. */
    const old=!s.log.length||Date.now()-(st.at||0)>36e5,b=[`<button class="${old?'':'go'}" id="resume" data-a="resume">Continue, same roles</button>`,`<button class="${old?'go':''}" id="newgame" data-a="again">New game, new roles</button>`];
    return `<h2>You have an unfinished game</h2><p>${s.log.length?`It stands at ${s.lib} Liberal and ${s.fas} Fascist.`:'Nobody has voted in it yet.'} Continuing keeps everyone's roles. A new game deals them again.</p><div class="row">${old?b.reverse().join(''):b.join('')}</div>`;
  }
  if(phonesOn())return'';
  if(peekRole>=0)return show?`${roleCard(peekRole)}<button class="go" id="hide" data-a="hiderole">Hide it</button>`:gate(peekRole,'You will see your role again.','<button id="cancel" data-a="hiderole">Cancel</button>');
  if(st.todo)return'';
  if(st.roleAt>=0)return show?`${roleCard(st.roleAt)}<button class="go" id="hide" data-a="roledone">Hide it</button>`:gate(st.roleAt,'You will see your secret role.',st.roleAt===nextHuman(-1)?'<button id="redeal" data-a="again">Shuffle the roles again</button>':'');
  if(!['pres','chan','peek'].includes(s.phase)||s.bots[actor()])return'';
  const i=actor();
  if(!show)return gate(i,s.phase==='pres'?'You drew three policy tiles.':s.phase==='chan'?`${nm(s.pres)} handed you two policy tiles.`:'You may look at the next three tiles.');
  if(s.phase==='peek')return `<h2>Next three tiles, in order</h2><div class="hand">${s.deck.slice(0,3).map(t=>`<figure>${tile(t)}${TEAM[t]}</figure>`).join('')}</div><button class="go" id="hide" data-a="peeked">Hide them</button>`;
  const p=s.phase==='pres';
  return `<h2>${p?'Discard one':'Enact one'}</h2><p>${p?`The other two go to ${nm(s.chan)}. No talking until the policy is out.`:'It goes on the board for all to see. The other is discarded in secret.'}</p><div class="hand" role="group" aria-label="Tiles">${s.hand.map((t,k)=>`<button id="t${k}" data-a="pick" data-i="${k}" aria-pressed="${sel===k}">${tile(t)}${TEAM[t]}</button>`).join('')}</div><button class="go" id="play" data-a="play"${sel<0?' disabled':''}>${p?'Discard it and hide':'Enact it'}</button>${!p&&mayVeto(s)?'<button id="askveto" data-a="askveto">Ask for a veto instead</button>':''}${!p&&s.vetoRefused?`<p>${nm(s.pres)} refused the veto, so you must enact one.</p>`:''}`;
}
function rulesHTML(){
  const c=st.s?st.s.cfg:cfgNow();
  return `<div class="stack"><h2>${c.name}</h2><ul><li>The President proposes a Chancellor and everyone votes. A tie fails.</li><li>If elected, the President draws three tiles and discards one. The Chancellor enacts one of the other two.</li><li>Three failed governments in a row enact the top tile, and that tile gives no power.</li><li>The last elected Chancellor can't be Chancellor next time.</li><li>Third Fascist policy: the President looks at the next three tiles.</li><li>${c.powers[5]?'Fourth and fifth Fascist policies: the President executes a player.':'Fourth Fascist policy: the President executes a player.'}</li>${c.vetoAt?'<li>After the fifth, the Chancellor may ask for a veto. If the President agrees, both tiles are discarded and it counts as a failed government.</li>':''}<li>A computer in office says out loud what it saw. A Fascist one may lie.</li>${c.humanHitler&&(st.s?st.s.bots:sb()).some(Boolean)&&!(st.s?st.s.bots:sb()).every(Boolean)?'<li>Hitler is always a person, never the computer.</li>':''}</ul>
  <h3>Liberals win</h3><p>With ${c.libNeed} Liberal policies, or by executing Hitler.</p><h3>Fascists win</h3><p>With ${c.fasNeed} Fascist policies, or when Hitler is elected Chancellor after three of them.</p><p>You may lie about anything you saw in private.</p>${st.table?'<h3>Table mode</h3><p>On the table: boards, enacted tiles, signs'+(st.phones?'':', voting cards')+' and the tracker. In the app: roles, the draw pile'+(st.phones?', votes':'')+' and the computer. The app tells you what to place or move after every step.</p>':''}<button id="closer" data-a="closerules">Close</button></div>`;
}
