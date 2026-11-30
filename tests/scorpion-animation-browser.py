"""Record four original full browser sessions using actual game actions, not forced outcomes."""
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
OUT=ROOT/'scorpion-animation-evidence'
OUT.mkdir(exist_ok=True)
RAW=OUT/'raw'
RAW.mkdir(exist_ok=True)
CLIPS={'lunge':('claw-snap',380,'strike'), 'special':('tail-sting',640,'special'),
       'guard':('defensive-brace',1100,'guard'), 'win':('victory',1500,None)}
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(PWA)))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
records=[]
# QA observation only: forward the real call unchanged, sample RAF coverage,
# and record its real wall-clock interval. No direct pose or battle-state mutation.
OBSERVER="""() => {
  const arena=G3.Arena, old=arena.anim;
  window.__qaClips=[];
  arena.anim=function(side,kind){
    const duration={lunge:380,special:640,guard:1100,win:1500}[kind];
    let clip=null;
    if(side==='p' && duration && SWUI.battle && SWUI.battle.mode3d){
      clip={kind,at:performance.now(),duration,frames:0,finished:false};
      window.__qaClips.push(clip);
    }
    const result=old.call(this,side,kind);
    if(clip){
      const frame=now=>{
        clip.frames++;
        if(now-clip.at>=duration){clip.elapsed=now-clip.at;clip.finished=true;}
        else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }
    return result;
  };
}"""
def probe_video(p,clip):
    assert shutil.which('ffprobe') and shutil.which('ffmpeg'), 'Video decoder unavailable'
    info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration:stream=codec_type,width,height','-of','json',str(p)],text=True))
    streams=[s for s in info.get('streams',[]) if s.get('codec_type')=='video']
    assert len(streams)==1 and streams[0]['width']>0 and streams[0]['height']>0
    value=info.get('format',{}).get('duration','N/A')
    if value=='N/A':
        packets=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_packets','-show_entries','packet=pts_time,duration_time','-of','json',str(p)],text=True))['packets']
        duration=max(float(k['pts_time'])+float(k.get('duration_time','0')) for k in packets)
    else:
        duration=float(value)
    assert math.isfinite(duration) and duration>=clip['duration']/1000
    subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-i',str(p),'-map','0:v:0','-f','null','-'],check=True,timeout=60)
    return {'duration_seconds':duration,'width':streams[0]['width'],'height':streams[0]['height'],'decode':'PASS'}
def wait_turn(page):
    page.wait_for_function("SWUI.battle && !SWUI.battle.busy",timeout=25000)
def actual_move(page,move):
    page.locator('#moves [data-m="'+move+'"]').click(timeout=10000)
def capture(page,kind,name):
    page.wait_for_function("(k)=>window.__qaClips.some(c=>c.kind===k)",arg=kind,timeout=25000)
    # The entire interval is recorded, not just the peak. Screenshot is illustrative.
    page.wait_for_function("(k)=>{const c=window.__qaClips.find(x=>x.kind===k);return c && performance.now()-c.at>=c.duration*.45;}",arg=kind,timeout=10000)
    dest=OUT/(name+'.png')
    page.screenshot(path=str(dest))
    page.wait_for_function("(k)=>window.__qaClips.find(x=>x.kind===k).finished",arg=kind,timeout=10000)
    clip=page.evaluate("(k)=>window.__qaClips.find(x=>x.kind===k)",kind)
    assert clip['elapsed']>=clip['duration'] and clip['frames']>=2,clip
    assert page.evaluate("SWUI.battle && SWUI.battle.mode3d")
    return clip,dest
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
        for kind,(name,duration,move) in CLIPS.items():
            ctx=browser.new_context(viewport={'width':412,'height':760},device_scale_factor=1,is_mobile=True,has_touch=True,reduced_motion='no-preference',service_workers='allow',record_video_dir=str(RAW),record_video_size={'width':300,'height':554})
            errors=[]
            # A repeatable QA RNG sequence and fast event text pacing, with all
            # game actions still driven by their real UI and all motion enabled.
            ctx.add_init_script("""if(location.protocol==='http:'){
              let seed=123456789; Math.random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
              localStorage.setItem('swarmborn.settings.v1',JSON.stringify({sound:false,quality:'low',speed:'fast'}));
            }""")
            page=ctx.new_page()
            page.on('pageerror',lambda e:errors.append(str(e)))
            video=page.video
            try:
                page.goto(origin+'/index.html',wait_until='load',timeout=30000)
                page.wait_for_function("window.G3 && G3.ok && THREE.REVISION==='128'",timeout=20000)
                page.locator('#pname').fill('SWARMBORN QA')
                page.locator('[data-sp="scorpion"]').click()
                page.locator('#startBtn').click()
                canvas=page.locator('#pit canvas.gl')
                expect(canvas).to_be_visible(timeout=20000)
                assert canvas.evaluate("c=>{const g=c.getContext('webgl2')||c.getContext('webgl');return !!g&&!g.isContextLost()&&c.width>0&&c.height>0}")
                assert not page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
                page.wait_for_timeout(1800)
                page.evaluate(OBSERVER)
                if kind=='win':
                    for _ in range(35):
                        if page.locator('#doneBtn').is_visible():break
                        special=page.locator('#moves [data-m="special"]')
                        actual_move(page,'special' if special.is_enabled() else 'strike')
                        wait_turn(page)
                    expect(page.locator('#doneBtn')).to_be_visible()
                    expect(page.locator('#cover h1')).to_have_text('Victory')
                else:
                    actual_move(page,move)
                clip,shot=capture(page,kind,name)
                assert not errors,errors
                page.wait_for_timeout(250)
            finally:
                ctx.close()
            raw=Path(video.path())
            final=OUT/(name+'-session.webm')
            raw.rename(final)
            metadata=probe_video(final,clip)
            entry={'clip':name,'event':kind,'nominal_ms':duration,'observed_raf_interval_ms':round(clip['elapsed'],2),'raf_samples':clip['frames'],'video':final.name,'screenshot':shot.name,'video_probe':metadata}
            records.append(entry)
            print('PASS animation session '+name+' '+json.dumps(entry),flush=True)
        browser.close()
    assert len(records)==4
    files=[]
    for rec in records:
        for k in ['screenshot','video']:
            p=OUT/rec[k];data=p.read_bytes()
            assert 0<len(data)<=(350000 if k=='screenshot' else 1800000),f'evidence size gate {p.name}'
            files.append({'file':p.name,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()})
    assert sum(x['bytes'] for x in files)<=6500000
    report={'commit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),'sessions':records,'captures':files,'scope':'Real Chromium mobile emulation, normal motion, actual UI moves, repeatable QA RNG, fast event pacing, low graphics, unedited full sessions. No physical device or independent semantic approval.'}
    (OUT/'report.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
    print('SWB_ANIM_REPORT '+json.dumps(report,separators=(',',':')),flush=True)
    for item in files:
        payload=base64.b64encode((OUT/item['file']).read_bytes()).decode('ascii')
        count=(len(payload)+4095)//4096
        print(f"SWB_ANIM_V1 BEGIN {item['file']} {item['bytes']} {item['sha256']} {count}",flush=True)
        for i in range(count):print(f"SWB_ANIM_V1 PART {i+1} {payload[i*4096:(i+1)*4096]}",flush=True)
        print(f"SWB_ANIM_V1 END {item['file']}",flush=True)
finally:
    server.shutdown()
    server.server_close()
