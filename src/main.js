/* ---- render loop ---- */
/* Music starts with the room or the deal, on the laptop only. The button is remembered. */
let quiet=false;
const wantsMusic=()=>{if(quiet)return false;try{return localStorage.getItem('berlin-music')!=='off'}catch{return true}};
/* Colors, shapes and title of the current game. */
function dress(){document.body.dataset.theme=B()?'berlin':'classic';document.title=W().title;if(!me)document.querySelector('header h1').textContent=W().title}
const musicDue=()=>music&&!me&&!music.on&&st.view!=='setup'&&wantsMusic();
function render(){
  if(me)return renderPhone();
  dress();if(musicDue()&&(!navigator.userActivation||navigator.userActivation.hasBeenActive))music.play();
  const f=document.activeElement&&document.activeElement.id;
  document.body.dataset.view=st.view;$('app').innerHTML=st.view==='setup'?setup():st.view==='lobby'?lobby():tableOn()?table():game();
  $('tools').innerHTML=`${st.view==='setup'&&online?'<button id="joinb" data-a="joinmode">Join with a code</button>':''}${music?`<button id="musicb" data-a="music">${music.on?'Stop music':'Play music'}</button>${music.on?'<button id="nextb" data-a="song">Next song</button>':''}`:''}<button id="rulesb" data-a="rules">Rules</button>${st.view==='game'?`${phonesOn()?'<button id="roomb" data-a="room">Room</button>':''}${st.s.phase!=='over'&&!allBots()&&!phonesOn()?`<select id="forgot" aria-label="Forgot your role? Choose your name" style="width:auto"><option value="">Forgot role?</option>${st.s.roles.map((_,i)=>i).filter(i=>!st.s.bots[i]).map(i=>`<option value="${i}">${nm(i)}</option>`).join('')}</select>`:''}${st.s.phase!=='over'?`<button id="reshuffle" data-a="reshuffle">${sel===-8?'Yes, deal new roles':'Reshuffle roles'}</button>`:''}<button id="quit" data-a="quit">${sel===-9?'Yes, end this game':'End game'}</button>`:''}`;
  const c=st.view==='game'?cover():'';$('cover').hidden=!c;$('cover').innerHTML=c?`<div>${c}</div>`:'';
  $('app').inert=!!c;document.querySelector('header').inert=!!c;
  const e=(f&&$(f))||(c&&$('cover').querySelector('.go'));if(e)e.focus({preventScroll:true});
  if(!c)seenLog=st.s?st.s.log.length:0;
  save();clearTimeout(timer);push();wake();
  if(st.view==='game'&&!c&&!st.paused&&!st.todo&&(!phonesOn()||allReady())&&botTurn())timer=setTimeout(botGo,st.pace);
}
const botTurn=()=>{const s=st.s;return s.phase!=='over'&&(['vote','strike'].includes(s.phase)?allBots():s.bots[actor()])};
function botGo(){if(botTurn())move(s=>botStep(s,rng))}
function after(){show=false;sel=-1;ballots=st.s?st.s.roles.map(()=>null):[];render()}
const nextHuman=i=>{for(let k=i+1;k<st.s.roles.length;k++)if(!st.s.bots[k])return k;return-1};
/* Roles can be shuffled on the setup screen and wait in st.next. They count only for the same rules and seats. */
let mixes=0;
const mixKey=()=>JSON.stringify([st.mode,st.humanHitler,sb(),st.mode==='berlin'?st.seats:0]),drawRoles=()=>newGame(cfgNow(),[],sb(),rng).roles;
/* The people never all get the roles they had last game. If that cannot be (one person who is always Hitler), the
   computers' roles change instead. Lone Hitler is exempt: there it would clear the last Hitler. */
function nextRoles(names){
  const who=(r,all)=>names.map((n,i)=>all||!st.bots[i]?n+':'+r[i]:'').sort().join('|'),was=st.last||{};
  let r=st.next&&st.next.key===mixKey()?st.next.roles:drawRoles();
  if(st.mode!=='lone')for(const all of[false,true]){let k=0;while(k++<200&&who(r,all)===was[all?'all':'people'])r=drawRoles();if(k<=200)break}
  st.last={people:who(r,false),all:who(r,true)};st.next=null;mixes=0;return r;
}
function deal(){
  resume=false;peekRole=-1;
  const names=chairs().map(i=>st.names[i].trim()||label(i));
  names.forEach((n,i)=>{if(names.indexOf(n)<i)names[i]=`${n} ${i+1}`});
  st.s=newGame(cfgNow(),names,sb(),rng);st.s.roles=nextRoles(names);if(st.s.party)settle(st.s,rng);st.view='game';st.paused=false;st.step++;st.ready=[...st.s.bots];st.cast=st.s.roles.map(()=>null);st.roleAt=st.phones?-1:nextHuman(-1);st.flip=null;st.todo=tableOn()?firstChores():null;after();scrollTo(0,0);
}
/* With phones on the laptop cannot edit names, so a chair that changes hands starts without one. */
function setSeat(i,bot){if(st.phones&&st.bots[i]!==bot)st.names[i]='';st.bots[i]=bot;render()}
const A={
  human:d=>setSeat(d.i,false),bot:d=>setSeat(d.i,true),
  allbots:()=>{st.bots=sb().every(Boolean)?[false,false,false,false,true,false,false,false]:st.bots.map(()=>true);render()},
  mode:d=>{st.mode=d.m;st.fasTiles=preset().fasTiles;st.test=null;render()},
  test:()=>{const b=$('test');b.textContent=`Playing ${testGames().toLocaleString('en')} games`;b.disabled=true;setTimeout(()=>{const r=simulate({...cfgNow(),...(st.mode==='berlin'?{press:wants('press'),strike:wants('strike')}:{})},testGames(),Math.random);st.test={L:Math.round(100*r.L/(r.L+r.F)),N:r.N,n:r.n,votes:Math.round(r.rounds/r.n)};render()},30)},
  start:()=>{if(st.phones&&!sb().every(Boolean)){st.view='lobby';openRoom();render();scrollTo(0,0)}else deal()},
  begin:()=>{if(people().every(i=>st.tokens[i]))deal()},unlobby:()=>{closeRoom();st.view='setup';render()},
  up:d=>swapSeats(d.i,d.i-1),down:d=>swapSeats(d.i,d.i+1),
  music:()=>{const on=quiet=music.on;try{localStorage.setItem('berlin-music',on?'off':'on')}catch{}if(on)music.stop();else music.play();render()},
  song:()=>music.skip(),
  room:()=>{$('rules').innerHTML=roomHTML();$('rules').showModal()},
  free:d=>{const c=links[d.i];st.tokens[d.i]=null;if(!st.s)st.names[d.i]='';delete links[d.i];if(c){c.seat=-1;offer(c,'Your chair was freed on the laptop.')}render();if($('rules').open)$('rules').innerHTML=roomHTML()},
  nophones:()=>{st.phones=false;st.roleAt=allReady()?-1:nextHuman(-1);closeRoom();$('rules').close();after()},
  joinmode:()=>startPhone(''),again:deal,setup:()=>{if(st.phones){closeRoom()}st.view='setup';st.s=null;st.todo=st.flip=null;after()},
  mix:()=>{st.next={key:mixKey(),roles:drawRoles()};mixes++;render()},
  reshuffle:()=>{if(sel===-8)deal();else{sel=-8;render()}}, // same players and chairs, new roles and an empty board
  quit:()=>{if(st.s.phase==='over'||sel===-9)A.setup();else{sel=-9;render()}},
  resume:()=>{resume=false;render()},
  show:()=>{show=true;render()},hiderole:()=>{peekRole=-1;show=false;render()},
  roledone:()=>{st.roleAt=nextHuman(st.roleAt);show=false;render()},
  nominate:d=>move(s=>act(s,{t:'nominate',who:d.i},rng)),
  back:()=>{st.step++;st.cast=st.s.roles.map(()=>null);st.s.phase='nominate';st.s.chan=-1;after()},
  ballot:d=>{ballots[d.i]=d.v==='1';render()},
  count:()=>{const s=st.s,v=s.roles.map(()=>null);living(s).forEach(i=>v[i]=s.bots[i]?(s.phase==='strike'?botStrike(s,i):st.flip?st.flip[i]:botVote(s,i,rng)):ballots[i]);move(()=>act(s,{t:s.phase,votes:v},rng))},
  done:()=>{st.step++;st.todo=null;after()},
  flip:()=>{if(count)return;count=3;render();const step=()=>{if(!st.s||st.s.phase!=='vote'||!tableOn()){count=0;return}if(--count>0){render();setTimeout(step,900)}else reveal()};setTimeout(step,900)},
  result:d=>{if(sel!==d.i){sel=d.i;return render()}const f=st.flip||[];move(s=>act(s,{t:'vote',passed:d.i===1,said:living(s).filter(i=>s.bots[i]).map(i=>[i,f[i]])},rng))},
  tablemode:()=>{st.table=!st.table;st.todo=null;after()},
  pick:d=>{sel=d.i;render()},
  play:()=>{const i=sel;move(s=>act(s,{t:s.phase,i},rng))},
  askveto:()=>move(s=>act(s,{t:'chan',veto:true},rng)),veto:d=>move(s=>act(s,{t:'veto',agree:d.v==='1'},rng)),
  peeked:()=>move(s=>act(s,{t:'peek'},rng)),
  korps:d=>{if(d.i>=0&&sel!==d.i){sel=d.i;render()}else move(s=>act(s,{t:'korps',who:d.i},rng))},agree:d=>move(s=>act(s,{t:'agree',agree:d.v==='1'},rng)),
  kill:d=>{if(sel!==d.i){sel=d.i;render()}else move(s=>act(s,{t:'kill',who:d.i},rng))},
  pause:()=>{st.paused=!st.paused;render()},step:botGo,fast:()=>{st.pace=st.pace>500?300:1200;render()},
  rules:()=>{$('rules').innerHTML=rulesHTML();$('rules').showModal()},closerules:()=>$('rules').close()
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const d={...b.dataset};if('i' in d)d.i=+d.i;(me?PA:A)[d.a]?.(d)});
/* After a reload the music waits for any click. Fields are left alone, because drawing again would close an open list. */
if(music)document.addEventListener('click',e=>{if(me)return;music.wake();if(musicDue()&&!e.target.closest('input,select,dialog'))render()});
document.addEventListener('input',e=>{if(me)return;const m=/^n(\d)$/.exec(e.target.id);if(m){st.names[m[1]]=e.target.value;save()}});
document.addEventListener('change',e=>{if(me)return;const{id,value}=e.target;
  if(id==='ph'){st.phones=e.target.checked;render()}else if(id==='tm'){st.table=e.target.checked;render()}else if(id==='tiles'){st.fasTiles=+value;st.test=null;render()}else if(id==='seats'){st.seats=+value;st.fasTiles=preset().fasTiles;st.test=null;render()}else if(/^o-/.test(id)){st.opt={...st.opt,[id.slice(2)]:e.target.checked};st.test=null;render()}else if(id==='hh'){st.humanHitler=e.target.checked;render()}
  else if(id==='forgot'&&value!==''){peekRole=+value;show=false;render()}});
/* A reload brings the game back, always behind the cover screen. */
const load=d=>{let o=d&&d.view?d:null;if(!o)try{o=JSON.parse(localStorage.getItem(KEY))}catch{}if(o&&(o.mode==='berlin')!==(GAME==='berlin'))o=null; // the other game has its own page
  if(o&&o.view){if(!online)o.phones=false;if(o.s&&!('table' in o))o.table=false;st={...fresh(),...o};for(const[k,x]of[['names',''],['bots',false],['tokens',null]])while(st[k].length<8)st[k].push(x);seenLog=st.s?st.s.log.length:0;if(st.s)ballots=st.s.roles.map(()=>null);resume=st.view==='game'&&st.s.phase!=='over'}render()};
const inLink=location.hash.slice(1).toUpperCase();
if(/^[A-Z]{5}$/.test(inLink))startPhone(inLink);
else{let had;try{had=localStorage.getItem(KEY)}catch{}
  if(online&&!had&&matchMedia('(max-width:700px) and (pointer:coarse)').matches)startPhone('');
  else{load();if(st.phones&&st.view!=='setup'){openRoom();render()}}}
addEventListener('hashchange',()=>{const c=location.hash.slice(1).toUpperCase();if(/^[A-Z]{5}$/.test(c))location.reload()});
})();
