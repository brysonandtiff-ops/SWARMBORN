"""Spider V2: matching-camera source comparison and real offline Web Trap session."""
import base64
import hashlib
import json
import math
import shutil
import subprocess
import threading
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
PWA=ROOT/'pwa'
OUT=ROOT/'spider-v2-evidence'
OUT.mkdir(exist_ok=True)
RAW=OUT/'raw'
RAW.mkdir(exist_ok=True)
BASE='f80e403b7e3ef0726b367bd1a42119ac7bc3e06d'
temp=PWA/'__spider_comparison_baseline.html'
assert not temp.exists()
temp.write_bytes(subprocess.check_output(['git','show',BASE+':pwa/index.html'],cwd=ROOT))
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(PWA)))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
fixture={"v":1,"player":"SWARMBORN QA","bugs":[{"id":1,"sp":"spider","level":1,"stage":0,"xp":0,"talents":{"power":0,"shell":0,"speed":0}}],"active":1,"amber":80,"onboarded":True,"tut":True,"nextId":2}
captures=[]
def record(p):
    data=p.read_bytes()
    captures.append({'file':p.name,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()})
def verify_canvas(page,selector):
    page.wait_for_function("window.G3 && G3.ok && THREE.REVISION==='128'",timeout=20000)
    canvas=page.locator(selector)
    expect(canvas).to_be_visible(timeout=20000)
    assert canvas.evaluate("c=>{const g=c.getContext('webgl2')||c.getContext('webgl');return !!g&&!g.isContextLost()&&c.width>0&&c.height>0}")
def settings(ctx):
    ctx.add_init_script("""if(location.protocol==='http:'){
      let seed=123456789;Math.random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
      localStorage.setItem('swarmborn.settings.v1',JSON.stringify({sound:false,quality:'low',speed:'fast'}));
    }""")
def probe(p):
    assert shutil.which('ffprobe') and shutil.which('ffmpeg')
    info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration:stream=codec_type,width,height','-of','json',str(p)],text=True))
    streams=[s for s in info['streams'] if s.get('codec_type')=='video']
    assert len(streams)==1 and streams[0]['width']>0 and streams[0]['height']>0
    value=info.get('format',{}).get('duration','N/A')
    if value=='N/A':
        packets=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_packets','-show_entries','packet=pts_time,duration_time','-of','json',str(p)],text=True))['packets']
        duration=max(float(k['pts_time'])+float(k.get('duration_time','0')) for k in packets)
    else:
        duration=float(value)
    assert math.isfinite(duration) and duration>1
    subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-i',str(p),'-map','0:v:0','-f','null','-'],check=True,timeout=60)
    return {'duration_seconds':duration,'width':streams[0]['width'],'height':streams[0]['height'],'decode':'PASS'}
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
        for label,filename in [('before',temp.name),('after','index.html')]:
            ctx=browser.new_context(viewport={'width':412,'height':760},device_scale_factor=1,is_mobile=True,has_touch=True,reduced_motion='reduce',service_workers='block')
            settings(ctx)
            errors=[]
            ctx.add_init_script("if(location.origin === "+json.dumps(origin)+"){localStorage.setItem('swarmborn.save.v1',"+json.dumps(json.dumps(fixture))+");}")
            page=ctx.new_page()
            page.on('pageerror',lambda e:errors.append(str(e)))
            try:
                page.goto(origin+'/'+filename+'#bug-1',wait_until='load')
                verify_canvas(page,'.detail-hero .v3d canvas')
                page.wait_for_timeout(700)
                assert not errors,errors
                dest=OUT/('spider-'+label+'.png')
                page.screenshot(path=str(dest))
                record(dest)
            finally:
                ctx.close()
        assert captures[0]['sha256']!=captures[1]['sha256']
        print('PASS matching-camera Spider V2 comparison',flush=True)
        ctx=browser.new_context(viewport={'width':412,'height':760},device_scale_factor=1,is_mobile=True,has_touch=True,reduced_motion='no-preference',service_workers='allow',record_video_dir=str(RAW),record_video_size={'width':300,'height':554})
        settings(ctx)
        errors=[]
        page=ctx.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        video=page.video
        try:
            page.goto(origin+'/index.html',wait_until='load')
            page.wait_for_function("navigator.serviceWorker.controller !== null",timeout=25000)
            ctx.set_offline(True)
            page.reload(wait_until='load',timeout=30000)
            page.wait_for_function("window.G3 && G3.ok && THREE.REVISION==='128'",timeout=20000)
            assert page.evaluate("navigator.onLine === false")
            page.locator('#pname').fill('SWARMBORN QA')
            page.locator('[data-sp="spider"]').click()
            page.locator('#startBtn').click()
            verify_canvas(page,'#pit canvas.gl')
            assert page.evaluate("SWUI.battle && SWUI.battle.mode3d && SWUI.battle.B.p.special.name === 'Web Trap'")
            page.wait_for_timeout(1800)
            page.locator('#moves [data-m="special"]').click(timeout=10000)
            page.wait_for_function("SWUI.battle && !SWUI.battle.busy && SWUI.battle.B.turn>=2",timeout=25000)
            state=page.evaluate("({hp:SWUI.battle.B.e.hp,max:SWUI.battle.B.e.maxHp,slow:SWUI.battle.B.e.slow,turn:SWUI.battle.B.turn,offline:!navigator.onLine})")
            assert state['hp']<state['max'] and state['slow']>0 and state['offline']
            assert not errors,errors
            verify_canvas(page,'#pit canvas.gl')
            dest=OUT/'spider-offline-web-trap.png'
            page.screenshot(path=str(dest))
            record(dest)
            page.wait_for_timeout(500)
        finally:
            ctx.close()
        raw=Path(video.path())
        session=OUT/'spider-offline-web-trap.webm'
        raw.rename(session)
        meta=probe(session)
        record(session)
        browser.close()
    print('PASS actual offline Spider Web Trap damages and slows enemy '+json.dumps(state),flush=True)
    assert len(captures)==4 and all(0<x['bytes']<=(1800000 if x['file'].endswith('.webm') else 350000) for x in captures)
    report={'baseline':BASE,'commit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),'captures':captures,'battle':state,'video_probe':meta,'scope':'Real Chromium software WebGL; identical viewport and fixed comparison settings; synthetic QA comparison save; actual offline UI battle with normal motion and low graphics. Not physical-device or independent art certification.'}
    print('SWB_SPIDER_REPORT '+json.dumps(report,separators=(',',':')),flush=True)
    for it in captures:
        payload=base64.b64encode((OUT/it['file']).read_bytes()).decode('ascii')
        count=(len(payload)+4095)//4096
        print(f"SWB_SPIDER_V2 BEGIN {it['file']} {it['bytes']} {it['sha256']} {count}",flush=True)
        for i in range(count):print(f"SWB_SPIDER_V2 PART {i+1} {payload[i*4096:(i+1)*4096]}",flush=True)
        print(f"SWB_SPIDER_V2 END {it['file']}",flush=True)
finally:
    server.shutdown()
    server.server_close()
    temp.unlink(missing_ok=True)
