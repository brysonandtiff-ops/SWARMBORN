"""Runtime comparison using identical UI, viewport, camera settings, and QA fixture."""
import base64
import hashlib
import json
from pathlib import Path
import subprocess
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
import threading
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
PWA=ROOT/'pwa'
OUT=ROOT/'pwa-runtime-evidence'
OUT.mkdir(exist_ok=True)
BASE='c9905588ceae5d74c9fce3285ea9f98168d687fc'
temp=PWA/'__comparison-baseline.html'
assert not temp.exists()
temp.write_bytes(subprocess.check_output(['git','show',BASE+':pwa/index.html'],cwd=ROOT))
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(PWA)))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
fixture={"v":1,"player":"SWARMBORN QA","bugs":[{"id":1,"sp":"scorpion","level":1,"stage":0,"xp":0,"talents":{"power":0,"shell":0,"speed":0}}],"active":1,"amber":80,"onboarded":True,"tut":True,"nextId":2}
records=[]
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
        for label,filename in [('before','__comparison-baseline.html'),('after','index.html')]:
            ctx=browser.new_context(viewport={'width':412,'height':760},device_scale_factor=1,is_mobile=True,has_touch=True,reduced_motion='reduce',service_workers='block')
            errors=[]
            ctx.add_init_script("if(location.origin === "+json.dumps(origin)+"){localStorage.setItem('swarmborn.save.v1',"+json.dumps(json.dumps(fixture))+");}")
            page=ctx.new_page()
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(origin+'/'+filename+'#bug-1',wait_until='load')
            page.wait_for_function("window.G3 && G3.ok && THREE.REVISION === '128'",timeout=20000)
            canvas=page.locator('.detail-hero .v3d canvas')
            expect(canvas).to_be_visible(timeout=15000)
            assert canvas.evaluate("c=>{const g=c.getContext('webgl2')||c.getContext('webgl');return !!g&&!g.isContextLost()&&c.width>0&&c.height>0}")
            page.wait_for_timeout(700)
            assert not errors,errors
            dest=OUT/('scorpion-'+label+'.png')
            page.screenshot(path=str(dest))
            data=dest.read_bytes()
            records.append({'file':dest.name,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()})
            ctx.close()
        browser.close()
    assert records[0]['sha256']!=records[1]['sha256']
    print('PASS same-camera real WebGL scorpion comparison',json.dumps({'baseline':BASE,'candidate':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),'captures':records}),flush=True)
    for item in records:
        payload=base64.b64encode((OUT/item['file']).read_bytes()).decode('ascii')
        assert 0<item['bytes']<=350000
        count=(len(payload)+4095)//4096
        print(f"SWB_MODEL_V2 BEGIN {item['file']} {item['bytes']} {item['sha256']} {count}",flush=True)
        for i in range(count):print(f"SWB_MODEL_V2 PART {i+1} {payload[i*4096:(i+1)*4096]}",flush=True)
        print(f"SWB_MODEL_V2 END {item['file']}",flush=True)
finally:
    server.shutdown()
    server.server_close()
    temp.unlink(missing_ok=True)
