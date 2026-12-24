/* ---- music: a street organ that plays workers' songs of the time. Only the Berlin 1919 page has it. ----
   No recordings: the app plays the notes itself. The melodies are old enough to be free to use.
   notes: midi:sixteenths, 0 is a rest. chords: name:beats. up: sixteenths before the first full bar.
   free: the bars differ in length, so the bass follows the chords instead of counting in fours. */
const SONGS=[ // the first one always opens
  {title:'Auf, auf zum Kampf',bpm:176,up:12,free:1,
   notes:'60:4 62:4 64:4 65:6 65:2 65:8 0:4 72:4 72:6 72:2 69:4 65:4 70:8 67:8 0:4 60:4 62:4 64:4 65:6 65:2 65:8 0:4 72:4 72:6 72:2 69:4 65:4 67:8 0:4 67:4 67:4 69:4 67:12 69:4 70:4 72:4 74:6 72:2 72:8 69:8 0:4 72:4 74:4 72:4 72:6 70:2 70:8 60:4 70:4 69:6 67:2 65:8 0:4 67:4 67:4 69:4 67:12 69:4 70:4 72:4 74:6 72:2 72:8 69:8 0:4 72:4 74:4 72:4 72:6 70:2 70:8 60:4 70:4 69:6 67:2 65:8 0:4',
   chords:'F:6 F:4 Gm:2 C7:2 C7:4 F:6 F:3 G7:1 C:6 C:4 C7:2 Bb:2 F:4 F:2 Bb:1 F:1 F:2 C7:2 C7:4 F:6 C:4 C7:2 Bb:2 F:4 F:2 Bb:1 F:1 F:2 C7:2 C7:4 F:3'},
  {title:'Die Internationale',bpm:108,up:4,
   notes:'62:4 67:6 66:2 69:2 67:2 62:2 59:2 64:8 60:4 64:4 69:6 67:2 66:2 64:2 62:2 60:2 59:8 0:4 62:4 67:6 66:2 69:2 67:2 62:2 59:2 64:8 60:4 69:2 67:2 66:4 69:4 72:4 66:4 67:8 0:4 71:2 69:2 66:6 66:2 64:2 66:2 67:2 64:2 66:8 62:4 61:2 62:2 64:6 64:2 69:6 67:2 66:8 0:4 69:4 69:6 66:2 62:2 62:2 61:2 62:2 71:8 67:2 64:2 66:2 67:2 66:4 69:4 67:4 64:4 62:8 0:4 71:3 69:1 67:8 62:6 59:2 64:8 60:4 69:3 67:1 66:8 64:6 62:2 62:8 0:4 62:4 71:6 71:2 69:4 62:4 67:8 66:6 66:2 64:6 63:2 64:4 69:4 69:8 0:4 71:3 69:1 67:8 62:6 59:2 64:8 60:4 69:3 67:1 66:8 64:6 62:2 71:8 0:4 71:4 74:6 74:2 72:4 71:4 69:4 71:4 72:4 0:2 72:2 71:6 67:2 69:6 66:2 67:8 0:4',
   chords:'G:4 C:4 D7:4 G:4 G:4 C:4 D7:4 G:4 D:4 D:4 A7:4 D:4 D:4 G:2 Em:2 D:2 A7:2 D7:4 G:4 C:4 D7:4 G:4 G:2 D:2 Em:2 B7:2 A7:4 D7:4 G:4 C:4 D7:4 G:4 G:4 Am:2 C:2 G:2 D7:2 G:3'},
  {title:'Brüder, zur Sonne, zur Freiheit',bpm:104,up:0,
   notes:'67:4 67:3 67:1 69:4 67:3 66:1 67:8 64:8 67:4 67:3 67:1 69:4 71:3 71:1 72:14 0:2 69:4 69:3 69:1 72:4 71:3 69:1 67:4 76:4 76:8 77:4 74:3 72:1 71:4 69:3 71:1 72:12 0:4 69:4 69:3 69:1 72:4 71:3 69:1 67:4 76:4 76:8 77:4 74:3 72:1 71:4 69:3 71:1 72:12 0:4',
   chords:'C:2 F:2 C:4 G:2 F:1 G7:1 C:4 F:4 C:4 Dm:2 G7:2 C:4 F:4 C:4 Dm:2 G7:2 C:4'},
  {title:'Warszawianka',bpm:108,up:0,
   notes:'74:4 74:3 72:1 70:4 70:3 69:1 67:4 67:3 66:1 67:4 70:4 69:4 74:3 75:1 74:2 72:2 70:2 69:2 67:2 69:2 70:2 72:2 74:8 74:4 74:3 74:1 79:4 74:3 74:1 70:4 70:3 69:1 67:4 70:4 69:4 74:3 75:1 74:2 72:2 70:2 69:2 67:4 70:3 69:1 67:4 65:4 70:4 70:3 70:1 65:4 70:3 70:1 72:4 72:3 72:1 65:4 72:4 72:4 72:3 72:1 77:2 75:2 74:2 72:2 74:4 74:3 74:1 74:8 74:4 74:3 74:1 79:4 74:2 72:2 70:4 70:3 69:1 67:4 70:4 69:4 74:3 75:1 74:2 72:2 70:2 69:2 67:4 70:3 69:1 67:8 70:4 70:3 70:1 65:4 70:3 70:1 72:4 72:3 72:1 65:4 72:4 72:4 72:3 72:1 77:2 75:2 74:2 72:2 74:4 74:3 74:1 74:8 74:4 74:3 74:1 79:4 74:2 72:2 70:4 70:3 69:1 67:4 70:4 69:4 74:3 75:1 74:2 72:2 70:2 69:2 67:4 70:3 69:1 67:8',
   chords:'Gm:4 Gm:4 D7:4 Gm:2 D:2 Gm:4 Gm:4 D7:4 Gm:2 F:2 Bb:4 F:4 F7:4 Bb:2 D:2 Gm:4 Gm:4 D7:4 Gm:4 Bb:4 F:4 F7:4 Bb:2 D:2 Gm:4 Gm:4 D7:4 Gm:4'},
  {title:'Bandiera rossa',bpm:104,up:6,
   notes:'60:2 65:3 67:1 69:3 69:1 69:4 69:3 67:1 65:3 67:1 69:4 69:4 69:3 69:1 70:3 69:1 69:4 67:4 67:3 70:1 69:3 67:1 67:4 65:4 0:2 60:2 65:3 67:1 69:3 69:1 69:4 69:3 67:1 65:3 67:1 69:4 69:4 69:3 69:1 70:3 69:1 69:4 67:4 67:3 70:1 69:3 67:1 65:12 0:4 69:4 69:3 69:1 69:2 65:2 67:2 69:2 70:4 69:4 67:8 67:4 67:3 67:1 67:2 64:2 65:2 67:2 69:4 67:4 65:8 69:4 69:3 69:1 69:2 65:2 67:2 69:2 70:4 72:4 74:6 74:2 72:3 72:1 72:2 72:2 72:2 74:2 72:2 70:2 69:4 67:4 65:8',
   chords:'F:4 F:4 F:1 C7:3 C7:1 F:3 F:4 F:4 F:1 C7:3 F:4 F:4 Bb:1 F:1 C7:2 C7:4 F:1 C7:1 F:2 F:2 F7:2 Bb:1 F:1 Bb:2 C7:4 F:1 C7:1 F:2'}
];
const music=(()=>{
  const ROOT={C:48,D:50,E:52,F:53,G:43,A:45,B:47};let ctx=null,out=null,timer=0,end=0,k=-1,bag=[];
  /* Plays one song into any audio context from time t and returns when it ends. */
  function render(c,dest,s,t){
    const step=15/s.bpm,pipe=c.createPeriodicWave(new Float32Array(8),new Float32Array([0,1,.42,.3,.12,.1,.04,.05])),reed=c.createPeriodicWave(new Float32Array(5),new Float32Array([0,1,.5,.16,.08]));
    const note=(m,at,len,vol,wave,off=0)=>{const o=c.createOscillator(),g=c.createGain(),b=at+Math.max(.06,len);o.setPeriodicWave(wave);o.frequency.value=440*2**((m-69)/12);o.detune.value=off;
      g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+.018);g.gain.setValueAtTime(vol,b-.03);g.gain.linearRampToValueAtTime(0,b);o.connect(g).connect(dest);o.start(at);o.stop(b+.02)};
    let x=t;
    for(const n of s.notes.split(' ')){const[m,d]=n.split(':').map(Number),len=d*step;if(m){note(m+12,x,len*.9,.2,pipe,3);note(m,x,len*.9,.16,pipe,-4)}x+=len}
    let y=t+s.up*step,beat=0;
    for(const h of s.chords.split(' ')){
      const[n,b]=h.split(':'),q=/^([A-G])(b?)(m?)(7?)$/.exec(n),r=ROOT[q[1]]-(q[2]?1:0),up=[r+12,r+(q[3]?15:16),q[4]?r+22:r+19];
      for(let i=0;i<+b;i++,beat++,y+=4*step)if(beat%2)for(const m of up)note(m,y,step*1.8,.055,pipe);else note((s.free?i%4>1:beat%4)?r+7-(r+7>52?12:0):r,y,step*3,.2,reed);
    }
    return Math.max(x,y);
  }
  /* The shaky wind of a street organ, loud enough to hear and soft enough to talk over. */
  function chain(c,dest){const g=c.createGain(),f=c.createBiquadFilter(),v=c.createGain(),l=c.createOscillator(),a=c.createGain();f.type='lowpass';f.frequency.value=3600;v.gain.value=.8;l.frequency.value=5.6;a.gain.value=.07;g.gain.value=1;l.connect(a).connect(g.gain);l.start();g.connect(f).connect(v).connect(dest);return g}
  /* Every song gets its own chain, so skipping can silence the notes that are already waiting. */
  function hush(){if(!out)return;const o=out;out=null;o.gain.setTargetAtTime(0,ctx.currentTime,.04);setTimeout(()=>o.disconnect(),300)}
  function next(){
    hush();out=chain(ctx,ctx.destination);
    if(!bag.length){bag=shuffle(SONGS.map((_,i)=>i),Math.random);if(k<0)bag=[0,...bag.filter(i=>i)];else if(bag[0]===k)bag.push(bag.shift())}
    k=bag.shift();end=render(ctx,out,SONGS[k],ctx.currentTime+.6)+1.6;label();
  }
  const label=()=>{const e=document.getElementById('song');if(e)e.textContent=api.title()};
  const api={render,chain,SONGS,get on(){return!!ctx},title:()=>!ctx||k<0?'':ctx.state==='running'?`Playing: ${SONGS[k].title}`:'Click anywhere to hear the music',
    skip(){if(ctx)next()},
    /* Browsers hold sound back until a click. Safari only lets it go during the click itself. */
    wake(){if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{})},
    play(){if(ctx||!window.AudioContext)return;ctx=new AudioContext();ctx.onstatechange=label;next();api.wake();timer=setInterval(()=>{if(ctx.state!=='running')api.wake();else if(ctx.currentTime>end)next()},1000)},
    stop(){if(!ctx)return;clearInterval(timer);const c=ctx;hush();ctx=null;setTimeout(()=>c.close().catch(()=>{}),300);label()}};
  return api;
})();
