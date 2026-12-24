/* ENGINE */
/* ---------- Game engine: pure state in, state out. No DOM. ---------- */
const PRESETS={
  five:{name:'Four people and the computer',roles:['L','L','L','F','H'],libNeed:5,fasNeed:6,libTiles:6,fasTiles:11,powers:{3:'peek',4:'kill',5:'kill'},vetoAt:5},
  lone:{name:'Lone Hitler, no computer',roles:['L','L','L','H'],libNeed:5,fasNeed:5,libTiles:5,fasTiles:11,powers:{3:'peek',4:'kill'},vetoAt:0}
};
/* Berlin 1919: a second game on the same rules. Codes stay the same inside: L is the Coalition and its Republic policies,
   F the Council policies. Roles: F Luxemburg, G Jogiches (7 and 8 chairs), H Liebknecht. */
const BERLIN={5:{roles:['L','L','L','F','H'],fasTiles:14,election:8},6:{roles:['L','L','L','L','F','H'],fasTiles:13,election:8,start:1},
  7:{roles:['L','L','L','L','F','G','H'],fasTiles:11,election:8},8:{roles:['L','L','L','L','L','F','G','H'],fasTiles:14,election:8}};
const berlin=(n,o={})=>({name:`Berlin 1919, ${n} chairs`,theme:'berlin',libNeed:5,fasNeed:6,libTiles:6,powers:{3:'peek',4:'korps',5:'korps'},vetoAt:5,press:true,strike:false,rival:false,...BERLIN[n],...o});
const WORDS={
  classic:{title:'Secret Hitler for four',boss:'Hitler',side:{L:'Liberals',F:'Fascists'},pol:{L:'Liberal',F:'Fascist'},wins:{L:'The Liberals win',F:'The Fascists win'},role:{L:'Liberal',F:'Fascist',H:'Hitler'}},
  berlin:{title:'Berlin 1919',boss:'Liebknecht',side:{L:'Coalition',F:'Spartacists'},pol:{L:'Republic',F:'Council'},wins:{L:'The Coalition wins',F:'The Spartacists win',N:'Everyone loses'},role:{L:'Coalition',F:'Luxemburg',G:'Jogiches',H:'Liebknecht',S:'Social Democrat',D:'Liberal'}}
};
const words=cfg=>WORDS[cfg.theme||'classic'];
const isFas=r=>r!=='L';
function shuffle(a,rng){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function newGame(cfg,names,bots,rng){
  const deck=shuffle([...Array(cfg.libTiles).fill('L'),...Array(cfg.fasTiles).fill('F')],rng);
  const roles=shuffle([...cfg.roles],rng),people=roles.map((_,i)=>i).filter(i=>!bots[i]),h=roles.indexOf('H');
  /* Optional: Hitler is always a person. Bots are not told, so they reason as if anyone could be. */
  if(cfg.humanHitler&&people.length&&!people.includes(h)){const p=people[Math.floor(rng()*people.length)];[roles[h],roles[p]]=[roles[p],roles[h]]}
  const s={cfg,names,bots,roles,alive:roles.map(()=>true),deck,disc:[],lib:0,fas:0,
    tracker:0,pres:Math.floor(rng()*roles.length),chan:-1,lastChan:-1,phase:'nominate',hand:[],vetoRefused:false,
    log:[],gov:[],winner:null,reason:'',last:null};
  if(cfg.theme==='berlin'){s.fas=cfg.start||0;Object.assign(s,{lastPres:-1,terms:0,delay:0,struck:false,korps:0,target:-1,queue:[],print:[]});settle(s,rng)}
  return s;
}
/* Secret goals for the Coalition's rival parties. They count only when the Coalition wins. */
const led=(s,x)=>s.gov.filter(g=>g.tile==='L'&&s.party[g.c]===x).length;
const GOALS={
  leadS:{by:'S',text:'More Republic policies are enacted by Social Democrat Chancellors than by Liberal ones.',ok:s=>led(s,'S')>led(s,'D')},
  leadD:{by:'D',text:'At least as many Republic policies are enacted by Liberal Chancellors as by Social Democrat ones.',ok:s=>led(s,'D')>=led(s,'S')},
  calm:{by:'S',text:'Nobody ever calls the Freikorps.',ok:s=>!s.korps},
  office:{by:'S',text:'Enact a Republic policy as Chancellor.',ok:(s,i)=>s.gov.some(g=>g.c===i&&g.tile==='L')},
  ballot:{by:'D',text:'The Coalition wins through the election.',ok:s=>s.how==='vote'},
  order:{by:'D',text:'No more than three Council policies are enacted.',ok:s=>s.fas<=3}
};
/* Everything that follows from the roles. Runs again when the roles are dealt anew. */
function settle(s,rng){
  const co=shuffle(s.roles.map((_,i)=>i).filter(i=>!isFas(s.roles[i])),rng),free={S:[],D:[]};
  s.party=s.roles.map(()=>null);s.goal=s.roles.map(()=>null);
  co.forEach((i,k)=>s.party[i]=k%2?'D':'S');
  if(s.cfg.rival)for(const i of co){const x=s.party[i];if(!free[x].length)free[x]=shuffle(Object.keys(GOALS).filter(k=>GOALS[k].by===x),rng);s.goal[i]=free[x].pop()}
  s.papers=s.roles.map(r=>s.cfg.press?r==='F'?2:1:0);
}
/* Headlines carry no name. `print` remembers the author only so that a computer can ignore its own. */
const PAPERS={red:'X was seen with the Spartacists',loyal:'X is a true friend of the Republic',korps:'X has friends in the Freikorps',hides:'X knows more than they admit'};
function plant(s,by,kind,who){
  if(!s.cfg.press||s.phase==='over'||!s.alive[by]||!(s.papers[by]>0)||!Object.hasOwn(PAPERS,kind)||!s.alive[who])throw Error('Illegal move: headline');
  s.papers[by]--;s.queue.push({by,kind,who});return s;
}
/* A new edition comes out before each new President. Computers write theirs just in time. */
function edition(s,rng){
  for(const i of living(s))if(s.bots[i]&&s.papers[i]>0){const h=botPaper(s,i,rng);if(h)plant(s,i,h.kind,h.who)}
  for(const h of shuffle(s.queue,rng)){s.print.push(h);s.log.push({k:'paper',kind:h.kind,who:h.who})}
  s.queue=[];
}
/* Governments left until the election, this one included. */
const left=s=>s.cfg.election?s.cfg.election+s.delay-s.terms:99;
const living=s=>s.roles.map((_,i)=>i).filter(i=>s.alive[i]);
/* With more than five alive, the last President has to sit out as well. */
const eligible=s=>{const l=living(s);return l.filter(i=>i!==s.pres&&i!==s.lastChan&&!(l.length>5&&i===s.lastPres))};
const targets=s=>living(s).filter(i=>i!==s.pres&&i!==s.chan);
/* What a player is told at the start. The two Fascists know each other. */
const matesOf=(s,i)=>isFas(s.roles[i])?s.roles.map((_,j)=>j).filter(j=>j!==i&&isFas(s.roles[j])):[];
const partnerOf=(s,i)=>isFas(s.roles[i])?s.roles.findIndex((r,j)=>j!==i&&isFas(r)):-1;
const mayVeto=s=>s.cfg.vetoAt>0&&s.fas>=s.cfg.vetoAt&&!s.vetoRefused;
/* What a bot in office says aloud. Liberals tell the truth; a Fascist hides a Liberal tile it threw away. */
function claim(s,who,saw,got,t){
  let d=saw&&cnt(saw),g=cnt(got);
  if(isFas(s.roles[who])&&t==='F'){if(saw){if(g===0)d=0}else g=0}
  return{k:'claim',who,drew:saw?d:null,got:g};
}
function win(s,side,reason,how){s.winner=side;s.reason=reason;s.how=how;s.phase='over'}
function refill(s,rng){if(s.deck.length<3){s.deck=shuffle([...s.deck,...s.disc],rng);s.disc=[]}}
function nextPres(s,rng){
  if(left(s)<=0)return win(s,'L','The election of 19 January took place, and the Republic stands','vote');
  let p=s.pres;do p=(p+1)%s.roles.length;while(!s.alive[p]);s.pres=p;s.chan=-1;s.hand=[];s.vetoRefused=false;s.phase='nominate';
  if(s.cfg.press)edition(s,rng);
}
function enact(s,t,viaChaos,rng){
  t==='L'?s.lib++:s.fas++;s.tracker=0;s.last={tile:t,chaos:viaChaos};
  if(s.lib>=s.cfg.libNeed)return win(s,'L',`${s.lib} ${words(s.cfg).pol.L} policies enacted`,'lpol');
  if(s.fas>=s.cfg.fasNeed)return win(s,'F',`${s.fas} ${words(s.cfg).pol.F} policies enacted`,'fpol');
  refill(s,rng);
  if(viaChaos){s.lastChan=s.lastPres=-1;return nextPres(s,rng)}
  s.lastChan=s.chan;s.lastPres=s.pres;
  const pow=t==='F'?s.cfg.powers[s.fas]:null;
  if(pow)s.phase=pow;else nextPres(s,rng);
}
function failGov(s,rng){
  s.tracker++;
  if(s.tracker>=3){if(s.cfg.strike&&!s.struck){s.phase='strike';return}return chaos(s,rng)}
  nextPres(s,rng);
}
function chaos(s,rng){const t=s.deck.shift();s.log.push({k:'chaos',tile:t});return enact(s,t,true,rng)}
function act(s,a,rng){
  const need=(ok,m)=>{if(!ok)throw Error('Illegal move: '+m)};
  need(a.t===s.phase,a.t+' during '+s.phase);
  if(a.t==='nominate'){need(eligible(s).includes(a.who),'chancellor not eligible');s.chan=a.who;s.phase='vote'}
  else if(a.t==='vote'){
    /* Table mode counts real cards, so it reports only the outcome plus what the computers voted. */
    const l=living(s),byHand=typeof a.passed==='boolean',yes=byHand?0:l.filter(i=>a.votes[i]).length;
    need(byHand||l.every(i=>typeof a.votes[i]==='boolean'),'missing vote');
    const ok=byHand?a.passed:yes*2>l.length; // a tie fails
    s.log.push(byHand?{k:'vote',p:s.pres,c:s.chan,ok,said:a.said||[]}:{k:'vote',p:s.pres,c:s.chan,yes:l.filter(i=>a.votes[i]),no:l.filter(i=>!a.votes[i]),ok});
    if(!ok){s.last=null;failGov(s,rng);return s}
    if(s.fas>=3){if(s.roles[s.chan]==='H'){win(s,'F',`${s.names[s.chan]} is ${words(s.cfg).boss} and was elected Chancellor`,'elect');return s}
      s.gov.push({clear:s.chan});s.log.push({k:'clear',c:s.chan})}
    s.hand=s.deck.splice(0,3);s.phase='pres';
  }
  else if(a.t==='pres'){need(a.i>=0&&a.i<3,'tile');s.saw=[...s.hand];s.disc.push(s.hand.splice(a.i,1)[0]);s.phase='chan'}
  else if(a.t==='chan'){
    if(a.veto){need(mayVeto(s),'veto');s.phase='veto';return s}
    need(a.i===0||a.i===1,'tile');
    const got=[...s.hand],t=s.hand.splice(a.i,1)[0];s.disc.push(s.hand.pop());
    s.gov.push({p:s.pres,c:s.chan,saw:s.saw,got,tile:t});s.log.push({k:'enact',p:s.pres,c:s.chan,tile:t});if(s.cfg.election)s.terms++;
    if(s.bots[s.pres])s.log.push(claim(s,s.pres,s.saw,got,t));if(s.bots[s.chan])s.log.push(claim(s,s.chan,null,got,t));
    enact(s,t,false,rng);
  }
  else if(a.t==='veto'){
    s.log.push({k:'veto',p:s.pres,c:s.chan,ok:a.agree});
    if(a.agree){s.disc.push(...s.hand);s.hand=[];s.lastChan=s.chan;s.lastPres=s.pres;refill(s,rng);failGov(s,rng)}else{s.vetoRefused=true;s.phase='chan'}
  }
  else if(a.t==='peek'){s.log.push({k:'peek',p:s.pres});nextPres(s,rng)}
  else if(a.t==='kill'){
    need(s.alive[a.who]&&a.who!==s.pres,'target');s.alive[a.who]=false;
    const h=s.roles[a.who]==='H';s.log.push({k:'kill',p:s.pres,who:a.who,h});s.gov.push({clear:a.who});
    if(h)win(s,'L',`${s.names[a.who]} was Hitler and was executed`,'shot');else nextPres(s,rng);
  }
  /* The Freikorps: the President names someone or leaves them out of it (-1), and the Chancellor has to agree. */
  else if(a.t==='korps'){
    if(a.who===-1){s.log.push({k:'korps',p:s.pres,c:s.chan,who:-1});return nextPres(s,rng),s}
    need(targets(s).includes(a.who),'target');s.target=a.who;s.phase='agree';
  }
  else if(a.t==='agree'){
    const who=s.target;s.target=-1;
    if(!a.agree){s.log.push({k:'korps',p:s.pres,c:s.chan,who,ok:false});return nextPres(s,rng),s}
    s.korps++;const h=s.roles[who]==='H';
    if(s.korps>1){s.log.push({k:'korps',p:s.pres,c:s.chan,who,ok:true,fall:true});win(s,'N','The Freikorps were called a second time and took power','korps');return s}
    s.alive[who]=false;s.log.push({k:'korps',p:s.pres,c:s.chan,who,ok:true,h});s.gov.push({clear:who});
    if(h)win(s,'L',`${s.names[who]} was Liebknecht and was seized by the Freikorps`,'shot');else nextPres(s,rng);
  }
  /* Three failed governments: a strike by more than half stops the top tile and puts the election off, once per game. */
  else if(a.t==='strike'){
    const l=living(s);need(l.every(i=>typeof a.votes[i]==='boolean'),'missing choice');
    const n=l.filter(i=>a.votes[i]).length,ok=n*2>l.length;s.log.push({k:'strike',n,of:l.length,ok});
    if(ok){s.struck=true;s.delay++;s.tracker=0;s.lastChan=s.lastPres=-1;s.last=null;nextPres(s,rng)}else chaos(s,rng);
  }
  return s;
}
/* ---------- Bots: each keeps only what its seat could legally know. ---------- */
const SNEAK=.75; // how often Liberals expect a Fascist to play the Fascist tile when there is a choice
const oddsCache={};
function passOdds(fasPres,q){ // chance that the chancellor receives 0, 1 or 2 liberal tiles
  const key=q+(fasPres?'F':'L');if(oddsCache[key])return oddsCache[key];
  const d=[(1-q)**3,3*q*(1-q)**2,3*q*q*(1-q),q**3],k=fasPres?SNEAK:0;
  return oddsCache[key]=[d[0]+d[1]*k,d[1]*(1-k)+d[2]*k,d[2]*(1-k)+d[3]];
}
const playF=(got,fasChan)=>got===0?1:got===2?0:fasChan?SNEAK:0; // chance tile is F, given liberal tiles held
const cnt=a=>a.filter(x=>x==='L').length;
const RUMOR=1.2; // how much a headline moves a computer: a little
const dealCache={};
function deals(R){ // every distinct way the roles can be dealt
  const key=R.join('');if(dealCache[key])return dealCache[key];
  const out=[],seen=new Set();
  const perm=(pre,rest)=>{if(!rest.length){const k=pre.join('');if(!seen.has(k)){seen.add(k);out.push(pre)}return}
    rest.forEach((r,i)=>perm([...pre,r],rest.filter((_,j)=>j!==i)))};
  perm([],R);return dealCache[key]=out;
}
/* Without `me` this is the public view: what the table can work out from the policies alone. */
function worlds(s,me=-1){
  const out=deals(s.cfg.roles),q=s.cfg.libTiles/(s.cfg.libTiles+s.cfg.fasTiles);
  const mates=me<0?[]:matesOf(s,me),res=[];
  for(const w of out){
    if(me>=0&&w[me]!==s.roles[me])continue;
    if(mates.some(j=>w[j]!==s.roles[j]))continue;
    let p=1;
    for(const g of s.gov){
      if('clear' in g){if(w[g.clear]==='H')p=0;continue}
      const fp=isFas(w[g.p]),fc=isFas(w[g.c]),F=g.tile==='F';
      if(g.p===me){const f=playF(cnt(g.got),fc);p*=F?f:1-f}
      else if(g.c===me)p*=passOdds(fp,q)[cnt(g.got)];
      else{const o=passOdds(fp,q),f=o[0]+o[1]*playF(1,fc);p*=F?f:1-f}
    }
    if(s.print)for(const h of s.print)if(h.by!==me){if(h.kind==='red'&&isFas(w[h.who]))p*=RUMOR;else if(h.kind==='loyal'&&!isFas(w[h.who]))p*=RUMOR}
    if(p>0)res.push({w,p});
  }
  const t=res.reduce((a,x)=>a+x.p,0);
  if(!t)return out.filter(w=>me<0||w[me]===s.roles[me]).map(w=>({w,p:1})); // cannot happen unless a human bluffs past the model
  res.forEach(x=>x.p/=t);return res;
}
function outlook(s,ws,p,c){ // chance of a liberal tile, and chance the chancellor is Hitler
  const q=s.cfg.libTiles/(s.cfg.libTiles+s.cfg.fasTiles);let l=0,h=0;
  for(const{w,p:pr}of ws){const o=passOdds(isFas(w[p]),q);l+=pr*(o[2]+o[1]*(1-playF(1,isFas(w[c]))));if(w[c]==='H')h+=pr}
  return{l,h};
}
/* Average chance of a Liberal tile over every pair of these players. */
function average(s,ws,a){
  const q=s.cfg.libTiles/(s.cfg.libTiles+s.cfg.fasTiles),v=(p,c)=>{const o=passOdds(p,q);return o[2]+o[1]*(1-playF(1,c))},
    ff=v(true,true),mix=v(true,false)+v(false,true),ll=v(false,false),n=a.length;let sum=0;
  for(const{w,p}of ws){let f=0;for(const x of a)if(isFas(w[x]))f++;const l=n-f;sum+=p*(f*(f-1)*ff+f*l*mix+l*(l-1)*ll)}
  return n>1?sum/(n*(n-1)):0;
}
function liberalVote(s,me,ws){
  const{pres:p,chan:c}=s,o=outlook(s,ws,p,c);
  if(s.fas>=3&&o.h>(s.tracker===2?.4:.3))return false;
  if(left(s)===1)return s.fas<s.cfg.fasNeed-1||o.l>.4; // any safe government brings the election
  if(p===me)return true;
  if(s.tracker===2)return o.l>.33;
  return o.l>=average(s,ws,living(s).filter(x=>x!==me))-.04;
}
/* ---------- The Fascist side: earn trust early, take chances when they pay, stop hiding near the end. ---------- */
const stage=s=>s.lib>=s.cfg.libNeed-1||s.fas>=s.cfg.fasNeed-2||left(s)<=2?2:s.fas>=2||s.lib>=s.cfg.libNeed-2||left(s)<=4?1:0; // 0 early, 1 middle, 2 late
const chance=(ws,i,f)=>ws.reduce((a,x)=>a+(f(x.w[i])?x.p:0),0);
/* How the game would look to this seat if it really were a Liberal. */
function mask(s,me){const ws=worlds(s).filter(x=>x.w[me]==='L'),t=ws.reduce((a,x)=>a+x.p,0);return t?ws.map(x=>({w:x.w,p:x.p/t})):deals(s.cfg.roles).filter(w=>w[me]==='L').map((w,_,a)=>({w,p:1/a.length}))}
/* Liberals who handed this seat one tile of each and saw it enact the Fascist one: they know. */
const witnesses=(s,me)=>s.gov.filter(g=>g.c===me&&g.tile==='F'&&cnt(g.got)===1&&!isFas(s.roles[g.p])).map(g=>g.p);
/* Chance of getting rid of a Liberal tile when there is a choice. */
function sabotage(s,me,toss){
  const team=isFas(s.roles[toss?s.chan:s.pres]),t=stage(s),n=cnt(s.hand);
  if(toss&&n===2)return team?1:0; // a Liberal Chancellor enacts a Liberal tile anyway, so two of them buy trust for free
  if(s.lib>=s.cfg.libNeed-1||s.fas>=s.cfg.fasNeed-1)return 1; // this tile can decide the game
  const calm=s.roles[me]==='H'&&matesOf(s,me).length?.35:1,kill=s.cfg.powers[s.fas+1]==='kill';
  if(toss)return calm*(kill?1:[.8,.9,1][t])*(t<1&&chance(worlds(s),me,isFas)>.6?.5:1);
  if(team)return calm*[.6,.9,1][t];
  return calm*(kill?.15:[.15,.5,.5][t]); // the President will know, and may get to execute
}
function fascistVote(s,me,rng){
  const{pres:p,chan:c}=s,ally=x=>x!==me&&isFas(s.roles[x]),t=stage(s);
  if(s.fas>=3&&s.roles[c]==='H')return true; // wins the game
  if(left(s)===1)return s.fas>=s.cfg.fasNeed-1&&(isFas(s.roles[p])||isFas(s.roles[c])); // otherwise the election follows
  if(c===me||p===me)return true;
  const cover=liberalVote(s,me,mask(s,me));
  if(ally(p)||ally(c))return cover||rng()<[0,.3,.7][t];
  if(s.lib>=s.cfg.libNeed-1)return false; // a Liberal team would probably win now
  return cover&&rng()>=(s.tracker===2?[0,.5,.8]:[0,.2,.6])[t];
}
function botVote(s,me,rng){return isFas(s.roles[me])?fascistVote(s,me,rng):liberalVote(s,me,worlds(s,me))}
function botAct(s,rng){
  const pick=a=>a[Math.floor(rng()*a.length)],P=s.pres,C=s.chan;
  const best=(a,f)=>{let b=[],m=-1e9;for(const x of a){const v=f(x);if(v>m+1e-9){m=v;b=[x]}else if(v>m-1e-9)b.push(x)}return pick(b)};
  const choose=(me,toss)=>{ // index to discard (toss) or enact
    const wantF=isFas(s.roles[me])&&rng()<sabotage(s,me,toss),t=toss?(wantF?'L':'F'):(wantF?'F':'L'),i=s.hand.indexOf(t);return i<0?0:i};
  switch(s.phase){
    case'nominate':{const e=eligible(s);
      if(isFas(s.roles[P])){/* Name whoever a Liberal would. The partner gets a bonus that grows, and Hitler goes first once that wins and can pass. */
        const m=s.roles.indexOf('H'),t=stage(s),ws=mask(s,P);
        if(s.fas>=3&&e.includes(m)&&(t===2||chance(ws,m,r=>r==='H')<.4||rng()<.3))return{t:'nominate',who:m};
        return{t:'nominate',who:best(e,x=>{const o=outlook(s,ws,P,x);return(s.fas>=3?-o.h*3:0)+o.l+(isFas(s.roles[x])?[.03,.12,.5][t]:0)+rng()*.02})}}
      const ws=worlds(s,P);return{t:'nominate',who:best(e,x=>{const o=outlook(s,ws,P,x);return s.fas>=3?-o.h*3+o.l:o.l})}}
    case'pres':return{t:'pres',i:choose(P,true)};
    case'chan':if(mayVeto(s)&&s.hand.every(x=>x===(isFas(s.roles[C])?'L':'F')))return{t:'chan',veto:true};
      return{t:'chan',i:choose(C,false)};
    case'veto':return{t:'veto',agree:s.hand.every(x=>x===(isFas(s.roles[P])?'L':'F'))};
    case'peek':return{t:'peek'};
    case'korps':{const o=targets(s),lost=left(s)<=0;
      if(s.korps)return{t:'korps',who:isFas(s.roles[P])&&isFas(s.roles[C])&&lost?pick(o):-1}; // bring everyone down rather than lose
      if(isFas(s.roles[P])){const l=o.filter(x=>!isFas(s.roles[x])),ws=mask(s,P),w=witnesses(s,P);return{t:'korps',who:l.length?best(l,x=>(w.includes(x)?1:0)+chance(ws,x,isFas)):-1}}
      const ws=worlds(s,P),x=best(o,x=>chance(ws,x,r=>r==='H'));return{t:'korps',who:chance(ws,x,r=>r==='H')>=sure(s)?x:-1}}
    case'agree':{const x=s.target;
      if(s.korps)return{t:'agree',agree:isFas(s.roles[C])&&isFas(s.roles[P])&&left(s)<=0};
      if(isFas(s.roles[C]))return{t:'agree',agree:!isFas(s.roles[x])};
      const ws=worlds(s,C);return{t:'agree',agree:chance(ws,x,r=>r==='H')>=sure(s)-.05}}
    case'kill':{const o=living(s).filter(x=>x!==P);
      if(isFas(s.roles[P])){ // silence a witness first, else a Liberal the table already doubts
        const l=o.filter(x=>!isFas(s.roles[x])),ws=mask(s,P),w=witnesses(s,P);
        return{t:'kill',who:best(l.length?l:o,x=>(w.includes(x)?1:0)+chance(ws,x,isFas))}}
      const ws=worlds(s,P);return{t:'kill',who:best(o,x=>ws.reduce((a,v)=>a+(v.w[x]==='H'?v.p:0),0))}}
  }
}
const sure=s=>s.roles.length>6?.25:.3; // how sure a Coalition computer must be before it calls the Freikorps on someone
/* Strike or work: a strike stops a tile that is probably Council, but it also puts the election off. */
function botStrike(s,me){
  const near=s.fas>=s.cfg.fasNeed-2;
  return isFas(s.roles[me])?left(s)<=2&&!near:near||s.fas>s.lib;
}
function botPaper(s,me,rng){
  const o=living(s).filter(x=>x!==me);
  if(isFas(s.roles[me])){
    if(rng()>[.1,.35,.7][stage(s)])return null;
    const h=s.roles.indexOf('H');if(s.fas>=2&&h!==me&&s.alive[h]&&rng()<.3)return{kind:'loyal',who:h};
    const ws=mask(s,me);return{kind:'red',who:o.filter(x=>!isFas(s.roles[x])).map(x=>[chance(ws,x,isFas)+rng()*.02,x]).sort((a,b)=>b[0]-a[0])[0][1]};
  }
  const ws=worlds(s,me),[p,x]=o.map(x=>[chance(ws,x,isFas),x]).sort((a,b)=>b[0]-a[0])[0];
  return p>.75?{kind:'red',who:x}:null;
}
function botStep(s,rng){
  if(s.phase==='strike')return act(s,{t:'strike',votes:s.roles.map((_,i)=>s.alive[i]?botStrike(s,i):null)},rng);
  if(s.phase==='vote'){const v=s.roles.map(()=>null);living(s).forEach(i=>v[i]=botVote(s,i,rng));return act(s,{t:'vote',votes:v},rng)}
  return act(s,botAct(s,rng),rng);
}
function simulate(cfg,n,rng){
  const r={n,L:0,F:0,N:0,why:{lpol:0,shot:0,fpol:0,elect:0},rounds:0,chaos:0};
  for(let g=0;g<n;g++){
    const s=newGame(cfg,cfg.roles.map((_,i)=>'ABCDEFGH'[i]),cfg.roles.map(()=>true),rng);let k=0;
    while(s.phase!=='over'){if(++k>2000)throw Error('Game did not finish');botStep(s,rng)}
    r[s.winner]++;r.rounds+=s.log.filter(x=>x.k==='vote').length;r.chaos+=s.log.filter(x=>x.k==='chaos').length;
    r.why[s.how]=(r.why[s.how]||0)+1;
  }
  return r;
}
