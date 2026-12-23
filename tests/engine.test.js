const fs=require('fs');const src=fs.readFileSync(require('path').join(__dirname,'../src/engine.js'),'utf8');
const M=new Function(src+';return{PRESETS,newGame,act,botStep,botVote,simulate,living,eligible,isFas,partnerOf,worlds}')();
const assert=require('assert');
function rngOf(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rng=rngOf(7);
function check(s){const c=s.cfg,all=[...s.deck,...s.disc,...s.hand];
 assert.equal(all.length+s.lib+s.fas,c.libTiles+c.fasTiles);assert.equal(all.filter(x=>x=='L').length+s.lib,c.libTiles);
 if(s.phase!='over'){assert(s.alive[s.pres]);assert(s.tracker<3);if(s.phase=='nominate'){assert(M.eligible(s).length>0);assert(s.deck.length>=3)}
  assert(s.lib<c.libNeed&&s.fas<c.fasNeed);assert(s.alive[s.roles.indexOf('H')])}
 else{const h=s.roles.indexOf('H');const ok=s.winner=='L'?(s.lib==c.libNeed||!s.alive[h]):(s.fas==c.fasNeed||(s.fas>=3&&s.chan==h));assert(ok)}}
// random legal play (fuzz), every rule combination
let games=0,steps=0,seen={};const cfgs=[];
for(const k of['five','lone'])for(const f of[9,10,11,12,13])cfgs.push([`${k} fas=${f}`,{...M.PRESETS[k],fasTiles:f}]);
for(const[,c]of cfgs)for(let g=0;g<8000;g++){const s=M.newGame(c,['A','B','C','D','E'],[],rng);games++;let n=0;
 while(s.phase!='over'){assert(++n<5000);steps++;seen[s.phase]=(seen[s.phase]||0)+1;const R=k=>Math.floor(rng()*k);let a;
  if(s.phase=='nominate'){const e=M.eligible(s);a={t:'nominate',who:e[R(e.length)]}}
  else if(s.phase=='vote'){const v=s.roles.map(()=>null);M.living(s).forEach(i=>v[i]=rng()<.6);a={t:'vote',votes:v}}
  else if(s.phase=='pres')a={t:'pres',i:R(3)};
  else if(s.phase=='chan')a=(c.vetoAt&&s.fas>=c.vetoAt&&!s.vetoRefused&&rng()<.5)?{t:'chan',veto:true}:{t:'chan',i:R(2)};else if(s.phase=='veto')a={t:'veto',agree:rng()<.5};
  else if(s.phase=='peek')a={t:'peek'};
  else{const o=M.living(s).filter(x=>x!=s.pres);a={t:'kill',who:o[R(o.length)]}}
  M.act(s,a,rng);check(s)}}
console.log('fuzz ok',games,'games',steps,'steps',seen);
// illegal moves rejected
const s=M.newGame(M.PRESETS.five,['A','B','C','D','E'],[],rng);assert.throws(()=>M.act(s,{t:'nominate',who:s.pres},rng));assert.throws(()=>M.act(s,{t:'chan',i:0},rng));
// deal fairness
const h=[0,0,0,0,0];for(let i=0;i<40000;i++)h[M.newGame(M.PRESETS.five,[],[],rng).roles.indexOf('H')]++;console.log('Hitler per seat',h);
for(const[n,c]of cfgs){const r=M.simulate(c,5000,rng);console.log(n.padEnd(24),'Lib',(100*r.L/r.n).toFixed(1)+'%',JSON.stringify(r.why),'votes',(r.rounds/r.n).toFixed(1),'chaos',(r.chaos/r.n).toFixed(2))}

for(const b of[[0,0,0,0,1],[0,1,1,1,1],[1,1,1,1,1]])for(const hh of[true,false]){const H=[0,0,0,0,0],F=[0,0,0,0,0];for(let i=0;i<30000;i++){const r=M.newGame({...M.PRESETS.five,humanHitler:hh},[],b.map(Boolean),rng).roles;H[r.indexOf('H')]++;F[r.indexOf('F')]++;if(hh&&b.includes(0))assert(!b[r.indexOf('H')])}
console.log('bots',b.join(''),'humanHitler',hh,'Hitler',H.map(x=>(x/300).toFixed(0)+'%').join(' '),'Fascist',F.map(x=>(x/300).toFixed(0)+'%').join(' '))}
// the deadlock attack: both fascists always vote No
{let L=0,el=0,n=20000,free=0;for(let g=0;g<n;g++){const s=M.newGame(M.PRESETS.five,['A','B','C','D','E'],[1,1,1,1,1],rng);while(s.phase!='over'){if(s.phase=='vote'){const v=s.roles.map((r,i)=>s.alive[i]?(M.isFas(r)?false:M.botVote(s,i,rng)):null);M.act(s,{t:'vote',votes:v},rng)}else M.botStep(s,rng)}if(s.winner=='L')L++;if(s.log.some(x=>x.k=='enact'))el++}
console.log('five, fascists always No: Liberals win',(100*L/n).toFixed(1)+'%, games with an elected government',(100*el/n).toFixed(1)+'%')}
