"""Run python tests/vision.py [--rgba] in a Chromium with WebGL.
A moving image fixture exercises the real worker, models and camera callbacks.
Only camera acquisition is replaced. Rendering is disabled to isolate inference.
Downloads pinned assets into a temporary directory or uses VISION_FIXTURES.
"""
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
game = (root/'bucket-bet.html').read_text()
rgba = '--rgba' in sys.argv
with tempfile.TemporaryDirectory() as tmp:
    files = Path(os.getenv('VISION_FIXTURES', tmp))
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
    b = pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    pg = b.new_page()
    errors=[]
    pg.on('pageerror',lambda e: errors.append(str(e)))
    if rgba:
        pg.add_init_script('window.VideoFrame=undefined')
    pg.add_init_script("""window.requestAnimationFrame=()=>17;
    window.received=[];window.sent=[];window.trace=[];
    const W=window.Worker;
    window.Worker=class extends W{
    constructor(...args){super(...args);this.addEventListener('message',e=>{const m=e.data;
    if(m.error||m.ready||Object.keys(m.fault||{}).length)trace.push(JSON.stringify(m).slice(0,240));
    if(m.time)received.push([performance.now()-m.time,m.hands?.length,!!m.head,m.cost?.hands||0,m.cost?.head||0])})}
    postMessage(m,t){if(m.time)sent.push([m.time,m.pixels?.byteLength||0]);super.postMessage(m,t)}};
    """)
    pg.goto(base,wait_until='domcontentloaded')
    pg.evaluate("""async src=>{
     const image=new Image();image.src=src;await image.decode();
     const c=document.createElement('canvas');c.width=640;c.height=480;const g=c.getContext('2d');
     const w=Math.min(640,480*image.width/image.height),h=w*image.height/image.width;
     window.tick=setInterval(()=>{g.fillRect(0,0,640,480);g.drawImage(image,(640-w)/2+Math.sin(performance.now()/450)*5,(480-h)/2,w,h)},33);
     Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>c.captureStream(30)}});
     yard.renderer.render=()=>{};yard.advance(.1);yard.draw(.04);await yard.api.fingers.start('both')
    }""",'data:image/jpeg;base64,'+base64.b64encode(data['/woman_hands.jpg']).decode())
    pg.wait_for_function("received.length>=65||!yard.api.fingers.active",polling=120,timeout=60000)

    report=pg.evaluate("""()=>{
    let f=yard.api.fingers,s=received.slice(5),avg=(i)=>Math.round(s.reduce((v,r)=>v+r[i],0)/s.length*10)/10;
    return {trace,mode:f.mode,active:f.active,info:document.getElementById('info').innerText,sent:sent.length,replies:received.length,handframes:s.filter(a=>a[1]).length,faceframes:s.filter(a=>a[2]).length,handMs:avg(3),faceMs:avg(4),avgMs:avg(0),maxMs:Math.max(...s.map(r=>r[0])),fps:((sent.length-1)*1000/(sent.at(-1)?.[0]-sent[0]?.[0])).toFixed(1),bytes:sent.reduce((n,row)=>n+row[1],0),cursor:!!f.cursor,stats:f.stats}
    }""")
    pg.evaluate("clearInterval(tick);yard.api.fingers.stop()")
    b.close()
    server.shutdown()
    print(json.dumps(report,indent=2))
    assert not errors,errors
    assert report['active'] and report['mode']=='both'
    assert report['handframes']>=30 and report['faceframes']>=1
    stats=report['stats']
    assert stats['accepted']>0 and stats['maxMs']<=180 and stats['inFlight']<=1
    assert stats['transport']=='RGBA' and stats['fallbackBytes']>0 if rgba else stats['transport']=='VideoFrame' and not report['bytes']
