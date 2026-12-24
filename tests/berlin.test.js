// Rules of Berlin 1919: random legal play with every table size and extra, then games between computers.
const fs=require('fs');const src=fs.readFileSync(require('path').join(__dirname,'../src/engine.js'),'utf8');
const M=new Function(src+';return{berlin,BERLIN,GOALS,PAPERS,newGame,act,plant,botStep,botVote,simulate,living,eligible,targets,isFas,matesOf,left}')();
const assert=require('assert');
function rngOf(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rng=rngOf(11),R=k=>Math.floor(rng()*k),names=n=>'ABCDEFGH'.slice(0,n).split('');
function check(s){
  const c=s.cfg,all=[...s.deck,...s.disc,...s.hand],h=s.roles.indexOf('H'),start=c.start||0;
  assert.equal(all.length+s.lib+s.fas-start,c.libTiles+c.fasTiles);assert.equal(all.filter(x=>x==='L').length+s.lib,c.libTiles);
  assert(s.papers.every(x=>x>=0));assert.equal(s.terms,s.log.filter(e=>e.k==='enact').length);
  assert.equal(s.delay,s.struck?1:0);assert(s.log.filter(e=>e.k==='strike'&&e.ok).length<=1);
  if(s.phase!=='over'){
    assert(s.alive[s.pres]&&s.alive[h]);assert(s.tracker<3||s.phase==='strike');assert(s.korps<2);assert(s.lib<c.libNeed&&s.fas<c.fasNeed);
    if(s.phase==='nominate'){assert(M.eligible(s).length>0);assert(s.deck.length>=3);assert(M.left(s)>0)}
    if(s.phase==='korps')assert(M.targets(s).length>0);
  }else assert({lpol:s.winner==='L'&&s.lib===c.libNeed,vote:s.winner==='L'&&M.left(s)<=0&&s.alive[h],shot:s.winner==='L'&&!s.alive[h],fpol:s.winner==='F'&&s.fas===c.fasNeed,elect:s.winner==='F'&&s.fas>=3&&s.chan===h,korps:s.winner==='N'&&s.korps===2}[s.how],s.how);
}
const seen={},ends={};let games=0;
for(const n of[5,6,7,8])for(let g=0;g<6000;g++){
  const o={press:rng()<.7,strike:rng()<.7,rival:rng()<.7},s=M.newGame(M.berlin(n,o),names(n),[],rng);let k=0;games++;
  const co=s.roles.filter(r=>!M.isFas(r)).length,S=s.party.filter(x=>x==='S').length,D=s.party.filter(x=>x==='D').length;
  assert.equal(S+D,co);assert(S-D===0||S-D===1);assert(s.goal.every((x,i)=>o.rival&&!M.isFas(s.roles[i])?M.GOALS[x].by===s.party[i]:x===null));
  while(s.phase!=='over'){
    assert(++k<5000);seen[s.phase]=(seen[s.phase]||0)+1;const l=M.living(s);
    if(o.press&&rng()<.1){const by=l[R(l.length)];if(s.papers[by])M.plant(s,by,Object.keys(M.PAPERS)[R(4)],l[R(l.length)])}
    const votes=q=>s.roles.map((_,i)=>s.alive[i]?rng()<q:null),t=s.phase;
    M.act(s,t==='nominate'?{t,who:(e=>e[R(e.length)])(M.eligible(s))}:t==='vote'?{t,votes:votes(.6)}:t==='strike'?{t,votes:votes(.5)}:t==='pres'?{t,i:R(3)}
      :t==='chan'?(s.fas>=5&&!s.vetoRefused&&rng()<.5?{t,veto:true}:{t,i:R(2)}):t==='veto'||t==='agree'?{t,agree:rng()<.6}:t==='korps'?{t,who:rng()<.3?-1:(e=>e[R(e.length)])(M.targets(s))}:{t},rng);check(s)}
  ends[s.how]=(ends[s.how]||0)+1;
}
console.log('berlin fuzz ok',games,'games',seen,ends);assert(['lpol','vote','shot','fpol','elect','korps'].every(x=>ends[x]>0));
// what may not happen
{const s=M.newGame(M.berlin(5),names(5),[],rng),F=s.roles.indexOf('F'),L=s.roles.indexOf('L');
  assert.equal(s.papers[F],2);M.plant(s,F,'red',L);M.plant(s,F,'red',L);assert.throws(()=>M.plant(s,F,'red',L));assert.throws(()=>M.plant(s,L,'nonsense',F));assert.throws(()=>M.act(s,{t:'korps',who:0},rng));
  assert(!('by' in(s.log[0]||{})));const e=M.eligible(s)[0];M.act(s,{t:'nominate',who:e},rng);M.act(s,{t:'vote',votes:s.roles.map(()=>false)},rng);
  assert.equal(s.log.filter(x=>x.k==='paper').length,2);assert(s.log.filter(x=>x.k==='paper').every(x=>!('by' in x)))}
// computers against each other, and the two ways to stall
for(const n of[5,6,7,8]){
  const N=n>6?250:1200,c=M.berlin(n,{strike:true,rival:true}),r=M.simulate(c,N,rng);
  const stall=fas=>{let w=0;for(let g=0;g<N/2;g++){const s=M.newGame(c,names(n),names(n).map(()=>true),rng);let k=0;while(s.phase!=='over'){assert(++k<3000);const me=i=>M.isFas(s.roles[i])===fas;
    if(s.phase==='vote')M.act(s,{t:'vote',votes:s.roles.map((_,i)=>s.alive[i]?me(i)?false:M.botVote(s,i,rng):null)},rng);else M.botStep(s,rng)}if((s.winner==='F')===fas&&s.winner!=='N')w++}return(200*w/N).toFixed(0)+'%'};
  console.log(n+' chairs: Coalition',(100*r.L/N).toFixed(0)+'%, Spartacists',(100*r.F/N).toFixed(0)+'%, everyone loses',(100*r.N/N).toFixed(1)+'%',JSON.stringify(r.why),'votes',(r.rounds/N).toFixed(1),'| always Nein wins: Coalition',stall(false)+', Spartacists',stall(true));
}
