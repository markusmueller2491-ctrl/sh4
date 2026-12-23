"""One laptop and four phones play full games over real WebRTC, using a local PeerServer.
Run: python3 tests/phones_e2e.py [games]. Set CHROME to use an installed Chrome."""
import random,json,subprocess,time,shutil,collections,sys,re,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'));os.makedirs('tests/out/site',exist_ok=True)
from playwright.sync_api import sync_playwright
random.seed(5);shutil.copy('index.html','tests/out/site/index.html')
ps=[subprocess.Popen(['node_modules/.bin/peerjs','--host','127.0.0.1','--port','9100','--path','/'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL),subprocess.Popen([sys.executable,'-m','http.server','8123','-d','tests/out/site'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)]
time.sleep(4)
INIT="""window.PEER_OPTS={host:'127.0.0.1',port:9100,path:'/',config:{iceServers:[]}};window.__got=[];const jp=JSON.parse;JSON.parse=function(t,...a){const v=jp(t,...a);if(v&&v.kind&&v.kind!=='pong')window.__got.push(v);return v}"""
N=int(sys.argv[1]) if len(sys.argv)>1 else 6
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--disable-features=WebRtcHideLocalIpsWithMdns'])
    errs=[];mk=lambda **k:(lambda c:(c.add_init_script(INIT),c)[1])(b.new_context(**k))
    H=mk(viewport={'width':1366,'height':700}).new_page();H.on('pageerror',lambda e:errs.append('host '+str(e)));H.goto('http://localhost:8123/')
    H.screenshot(path='tests/out/h_setup.png');H.click('#start');H.wait_for_function("!document.querySelector('[role=status]')",timeout=15000);code=H.inner_text('.code');H.screenshot(path='tests/out/h_lobby.png')
    names=['Mia','Tom','Ana','Leo'];ph=[]
    for i,n in enumerate(names):
        pg=mk(viewport={'width':375,'height':700},has_touch=True,is_mobile=True).new_page();pg.on('pageerror',lambda e,i=i:errs.append(f'phone{i} {e}'))
        if i==0:pg.goto('http://localhost:8123/');pg.screenshot(path='tests/out/p_code.png');pg.fill('#codein',code.lower());pg.click('#codego')
        else:pg.goto(f'http://localhost:8123/#{code}')
        pg.wait_for_selector('#myname',timeout=20000);pg.fill('#myname',n)
        if i==1:
            assert pg.is_disabled('#sit0');pg.screenshot(path='tests/out/p_sit.png')
        pg.click(f'#sit{i}');pg.wait_for_function("document.body.dataset.kind==='wait'",timeout=8000);ph.append(pg)
    H.wait_for_selector('#begin:enabled');H.screenshot(path='tests/out/h_ready.png');print('4 phones joined room',code)
    S=lambda:json.loads(H.evaluate("localStorage.getItem('sh4-v3')"));seen=set();wins=collections.Counter();msgs=0
    def shot(pg,n):
        if n not in seen:seen.add(n);pg.wait_for_timeout(250);pg.screenshot(path='tests/out/'+n+'.png');assert pg.evaluate('document.documentElement.scrollWidth-innerWidth')<=0,n
    def leak(final):
        global msgs
        s=S()['s'];R=s['roles']
        for i,pg in enumerate(ph):
            for v in pg.evaluate("window.__got.splice(0)"):
                msgs+=1
                if 'role' in v:
                    assert v['role']['r']==R[i],'wrong role';m=[j for j in range(5) if j!=i and R[j]!='L'] if R[i]!='L' else []
                    assert v['role']['mate']==(s['names'][m[0]] if m else ''),'mate leak'
                if v['kind']!='over':
                    t=json.dumps({k:x for k,x in v.items() if k not in('role','todo')});assert '"r"' not in t and '"L"' not in t.replace(json.dumps(v.get('tiles')),''),t
                    assert 'all' not in v
                if v['kind'] in('tiles','peek'):assert v['name']==names[i]
    H.click('#begin');dropped=False;reloaded=False
    for g in range(N):
        for k in range(3000):
            st=S();s=st['s']
            if s['phase']=='over':break
            acted=False
            for i,pg in enumerate(ph):
                kd=pg.evaluate("document.body.dataset.kind");vis=lambda q:(lambda e:e if e and e.is_visible() and e.is_enabled() else None)(pg.query_selector(q))
                try:
                    if kd=='todo' and i==k%4:shot(pg,'p_todo');vis('#pdone') and pg.click('#pdone',timeout=800);acted=True
                    elif kd=='role':
                        if vis('#pshow'):pg.click('#pshow',timeout=800);shot(pg,'p_role')
                        elif vis('#pready'):pg.click('#pready',timeout=800)
                        acted=True
                    elif kd=='vote' and vis('#pja'):
                        if pg.evaluate("!document.querySelector('.jn [aria-pressed=true]')"):
                            shot(pg,'p_vote');pg.click('#pja' if random.random()<.65 else '#pnein',timeout=800);acted=True
                            if i==1:shot(H,'h_vote')
                    elif kd=='pick':shot(pg,'p_pick');shot(H,'h_pick');random.choice(pg.query_selector_all('.choices button')).click(timeout=800);acted=True
                    elif kd in('tiles','peek'):
                        if vis('#pshow'):shot(pg,'p_gate');pg.click('#pshow',timeout=800)
                        elif vis('#ppeeked'):shot(pg,'p_peek');pg.click('#ppeeked',timeout=800)
                        elif vis('#pveto') and random.random()<.7:pg.click('#pveto',timeout=800)
                        elif vis('#pplay'):shot(pg,'p_tiles');shot(H,'h_tiles');pg.click('#pplay',timeout=800)
                        else:random.choice(pg.query_selector_all('.hand button')).click(timeout=800)
                        acted=True
                    elif kd=='veto':shot(pg,'p_veto');pg.click(random.choice(['#pvy','#pvn']),timeout=800);acted=True
                except Exception as e:
                    if 'Timeout' not in str(e) and 'not attached' not in str(e):raise
            if g==1 and not dropped and s['lib']+s['fas']>=2:  # a phone reloads mid-game and must get its own seat back
                dropped=True;ph[2].reload();ph[2].wait_for_function("document.body.dataset.kind",timeout=25000);assert ph[2].inner_text('header h1')=='Ana';print('phone reload: got its seat back')
            if g==1 and dropped and not reloaded and s['lib']+s['fas']>=3: # the laptop reloads mid-game
                reloaded=True;r0=s['roles'];H.reload();H.click('#resume');t=time.time()
                H.wait_for_function("document.querySelector('.check-board[role=status]')?.innerText.includes('All phones connected')",timeout=90000);assert S()['s']['roles']==r0;print('laptop reload: all phones back after',round(time.time()-t),'s')
            H.wait_for_timeout(40 if acted else 150)
        else:raise Exception('stuck '+json.dumps(st)[:900]+str([x.evaluate("document.body.dataset.kind") for x in ph]))
        for pg in ph:pg.wait_for_function("document.body.dataset.kind==='over'",timeout=5000)
        leak(True);wins[s['winner']]+=1;shot(ph[0],'p_over');shot(H,'h_over');H.click('#again');H.wait_for_timeout(200)
        for pg in ph:pg.evaluate("window.__got.splice(0)")
    # cheating attempts and fallback
    x=S();H.click('#roomb');H.screenshot(path='tests/out/h_room.png');H.click('#nophones');assert H.is_visible('#done');H.click('#done');assert H.is_visible('#show');print('fallback to laptop-only works, same roles:',S()['s']['roles']==x['s']['roles'])
    print('games',N,dict(wins),'| messages checked for leaks',msgs,'| screens',len(seen),'| errors',errs)
finally:
  for q in ps:q.kill()
