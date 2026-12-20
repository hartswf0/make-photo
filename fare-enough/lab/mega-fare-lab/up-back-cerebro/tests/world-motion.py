"""Run python tests/world-motion.py with ffmpeg and Playwright. Chrome loops 20 s of real ASL footage as a camera. Both real models run with the game. FPS counts world-to-screen draw submissions."""
import subprocess
import base64
import hashlib
import json
import os
import sys
import tempfile
import threading
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

bundle = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/'
models = 'https://storage.googleapis.com/mediapipe-models/'
hand = models + 'hand_landmarker/hand_landmarker/float16/1/'
face = models + 'face_detector/blaze_face_short_range/float16/1/'
images = 'https://storage.googleapis.com/mediapipe-assets/'
assets = {
    'vision_bundle.mjs': (bundle, 'e77f281f9619150d937023c355bae170e9120e3b9e43f1e23a2a7bee07197669'),
    'wasm/vision_wasm_internal.js': (bundle, '9440cf0cc0cea21800e31581ec32aeedcc5fbf9df4509796bbc7d3f99e52ab9c'),
    'wasm/vision_wasm_internal.wasm': (bundle, 'f82a8e6c05e08a44cc9f9e7ec5f845935bcbb1b1500ebe8c2f4812fb4e2917dc'),
    'hand_landmarker.task': (hand, 'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1'),
    'blaze_face_short_range.tflite': (face, 'b4578f35940bf5a1a655214a1cce5cab13eba73c1297cd78e1a04c2380b0152f'),
    'woman_hands.jpg': (images, '70cbeb38e198c9862202e0979c21a99b40ca980d3e7b250176c85b1636a40f12'),
}
root = Path(__file__).resolve().parent.parent
game = (root/os.getenv('GAME','bucket-bet.html')).read_text()
rgba = '--rgba' in sys.argv
with tempfile.TemporaryDirectory() as tmp:
    files = Path(os.getenv('VISION_FIXTURES', root/'fixtures'))
    data = {}
    for name, (host, digest) in assets.items():
        f = files/name
        if not f.exists():
            f.parent.mkdir(parents=True,exist_ok=True)
            with urllib.request.urlopen(host+name,timeout=60) as response:
                f.write_bytes(response.read(16000000))
        raw = f.read_bytes()
        assert hashlib.sha256(raw).hexdigest() == digest, name
        data['/'+name] = raw

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.path=self.path.split('?')[0]
        if self.path not in data:
            return self.send_error(404)
        kind = 'text/html' if self.path=='/' else 'text/javascript' if self.path.endswith('js') else 'application/wasm' if self.path.endswith('.wasm') else 'application/octet-stream'
        self.send_response(200)
        self.send_header('Content-Type',kind)
        self.end_headers()
        self.wfile.write(data[self.path])

    def log_message(self,*args):
        pass

with ThreadingHTTPServer(('127.0.0.1',0),Handler) as server, sync_playwright() as pw:
    base = f'http://127.0.0.1:{server.server_port}/'
    for host in (bundle, hand, face):
        game = game.replace(host,base)
    data['/'] = game.encode()
    threading.Thread(target=server.serve_forever,daemon=True).start()
    movie=files/'asl.y4m'
    if not movie.exists():
        # Fuzheado, ASL demonstration by Travis Dougherty, CC BY-SA 3.0
        # https://commons.wikimedia.org/wiki/File:American_Sign_Language_demo_-_Travis_Dougherty.ogv
        # https://creativecommons.org/licenses/by-sa/3.0/
        src=files/'asl.ogv'
        if not src.exists():
            urllib.request.urlretrieve("https://upload.wikimedia.org/wikipedia/commons/6/64/American_Sign_Language_demo_-_Travis_Dougherty.ogv",src)
        assert hashlib.sha256(src.read_bytes()).hexdigest()=='9130e2a5d01c31a2da08f2e0d1c96f74ae86f72a8abff18d441bb05023bcc3ef'
        subprocess.run(['ffmpeg','-v','error','-i',str(src),'-t','20','-vf','scale=640:480,fps=24','-an','-pix_fmt','yuv420p',str(movie)],check=True)
    b = pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--use-angle='+os.getenv('ANGLE','swiftshader'),'--enable-unsafe-swiftshader','--disable-dev-shm-usage','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+str(movie.absolute())])
    pg = b.new_page(viewport={'width':640,'height':400})
    pg.on('pageerror',lambda e: print('ERROR',e,flush=True))
    pg.goto(base+'?rig=dig',wait_until='domcontentloaded',timeout=65000)
    pg.evaluate("""() => {
      const {api,renderer,scene}=yard, f=api.fingers,render=renderer.render, step=api.mouseArm.step;
      let frames=0,world=false,physics=0,prev=0,base=0,started=0;
      let hand=0,face=0,hgood=0,fgood=0,low=10,high=-10,both=0,slack=0,n=0,gestures=0;
      let ready=[],ages=[],costs=[],eyes=[],tris=0;
      const perf=()=>performance.now(),rate=(n,t)=>+(n/t).toFixed(2);
      const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info'),gpu=info&&gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
      renderer.render=function(s,...args){
        const v=render.call(this,s,...args);
        if(s===scene){world=true;tris=this.info.render.triangles}
        if(started&&world&&!this.getRenderTarget()){frames++;world=false}
        return v
      }
      api.mouseArm.step=function(...a){if(started)physics++;return step.apply(this,a)};
      const Native=Worker;
      window.Worker=class extends Native{
        constructor(...a){super(...a);queueMicrotask(()=>this.addEventListener('message',({data:m})=>{
          if(m.ready)ready.push(m.k);
          if(!m.cost||!m.time||ready.length<2)return;
          if(!started){started=perf();prev=f.stats.accepted;return}
          const age=perf()-m.time,ok=f.stats.accepted>prev;prev=f.stats.accepted;
          ages.push(age);if(m.cost.gesture!=null)costs.push(m.cost.gesture);
          n++;if(m.head){face++;if(ok)fgood++;eyes.push(m.head.l.x)}
          if(m.hands?.length){hand++;if(ok)hgood++;if(m.hands.length===2)both++;
           for(const h of m.hands){low=Math.min(low,h[8].x);high=Math.max(high,h[8].x)}
          }
          if(ok&&m.gesture)gestures++;
        }))}
      };
      const p95=a=>a.length?+a.slice().sort((a,b)=>a-b)[Math.ceil(.95*a.length)-1].toFixed(2):null;
      window.stats=()=>{const t=started?(perf()-started)/1000:0;return {gpu,ready,active:f.active,seconds:+t.toFixed(3),frames,physics,tris,renderFPS:rate(frames,t),replies:n,hand,face,both,hgood,fgood,gestures,handHz:rate(hgood,t),headHz:rate(fgood,t),fingerRange:hand?high-low:0,eyeRange:face?Math.max(...eyes)-Math.min(...eyes):0,ageP95:p95(ages),recognitionP95:p95(costs),stats:f.stats}};
      f.start('both')
    }""")
    print('started',flush=True)
    for i in range(32):
        pg.wait_for_timeout(3000)
        r=pg.evaluate("stats()")
        print(json.dumps(r),flush=True)
        if not r['active'] or r['seconds']>=float(os.getenv("DURATION",20)): break
    pg.evaluate('yard.api.fingers.stop()')
    b.close()
    server.shutdown()
    assert r['active'] and r['frames']>0 and r['physics'] and r['hand']>1 and r['face'] and r['fingerRange']>.02
