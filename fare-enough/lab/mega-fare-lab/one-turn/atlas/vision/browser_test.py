"""Browser test with a public-domain photograph and a synthetic blank frame.
Set CHROMIUM to the browser executable. Requires Playwright for Python.
No photo, recording or browser profile is retained.
"""
import hashlib, os, subprocess, threading, sys
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
HERE=Path(__file__).parent.resolve()
os.chdir(HERE)
CACHE=HERE/'verify-cache'
assets={}
url='https://raw.githubusercontent.com/scikit-image/scikit-image/v0.22.0/skimage/data/astronaut.png'
sample=(CACHE/'astronaut.png').read_bytes() if (CACHE/'astronaut.png').exists() else subprocess.check_output(['curl','-fsSL',url])
assert hashlib.sha256(sample).hexdigest()=='88431cd9653ccd539741b555fb0a46b61558b301d4110412b5bc28b5e3ea6cb5'
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_GET(self):
  if self.path=='/fixture':
   self.send_response(200);self.send_header('Content-Type','image/png');self.end_headers();self.wfile.write(sample)
  elif self.path=='/phone.html':
   self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers()
   self.wfile.write((HERE.parent/'phone.html').read_bytes())
  elif self.path.startswith('/vision/'):
   self.path=self.path[7:];super().do_GET()
  elif self.path=='/':
   self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers()
   self.wfile.write(b'<video id="v" muted playsinline autoplay></video>')
  else:super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 proxy=os.getenv('HTTPS_PROXY') if '--live' in sys.argv else None
 browser=p.chromium.launch(proxy={'server':proxy,'bypass':'127.0.0.1'} if proxy else None,executable_path=os.getenv('CHROMIUM') or None,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for main in ([False,True] if '--live' not in sys.argv else [False]):
  page=browser.new_page()
  page.on('console',lambda m: print(m.type,m.text[:180],flush=True))
  page.on('pageerror',lambda e:print('pageerror',e,flush=True))
  page.on('worker',lambda w:print('worker',w.url,flush=True))
  outgoing=[]
  def route(r):
   u=r.request.url
   if u.startswith('https://'):
    n=u.rsplit('/',1)[-1];outgoing.append(n)
    assert r.request.method=='GET'
    assert n.startswith('vision_') or n in ('face_landmarker.task','face-api.esm.js','face_expression_model-weights_manifest.json','face_expression_model.bin')
    if '--live' not in sys.argv:
     if n not in assets:
      assets[n]=(CACHE/n).read_bytes() if (CACHE/n).exists() else subprocess.check_output(['curl','-fsSL',u])
     body=assets[n]
     mime='text/javascript' if n.endswith('js') else 'application/wasm' if n.endswith('wasm') else 'application/octet-stream'
     r.fulfill(body=body,headers={'access-control-allow-origin':'*'},content_type=mime)
     return
   r.continue_()
  page.route('**/*',route)
  page.goto('http://127.0.0.1:'+str(server.server_port)+'/')
  page.evaluate("""async()=>{
   window.module=await import('./vision.mjs');
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=360;
   const g=canvas.getContext('2d'),img=new Image();img.src='/fixture';await img.decode()
   window.mode=1;window.results=[]
   window.timer=setInterval(()=>{
    g.fillStyle='#101820';g.fillRect(0,0,512,360)
    if(mode===1)g.drawImage(img,110,0,230,230,76,0,360,360)
    if(mode===2)for(let x of [0,256])g.drawImage(img,110,0,230,230,x,52,256,256)
   },60)
   v.srcObject=canvas.captureStream(16); await v.play()
  }""")
  assert not outgoing
  page.evaluate('async main=>{window.stopReading=await module.createVision(v,r=>results.push(r),{mainThread:main,estimator:()=>window.estimator})}',main)
  assert len(outgoing)==4
  page.evaluate("""async()=>{
   const {startEstimator}=await import('./expression.mjs')
   window.estimates=[]
   window.estimator=startEstimator(s=>{estimates.push(s);console.log('estimate',s)})
  }""")
  page.wait_for_function('estimates.includes("Happy")||estimates.includes("Unavailable")',timeout=60000)
  assert page.evaluate('estimates.includes("Happy")')
  page.wait_for_function("results.some(r=>r.action)",timeout=15000)
  assert page.evaluate("results.filter(r=>r.action).length") == 1
  for mode,label in [(1,'Smile'),(2,'Multiple faces'),(0,'No face')]:
   page.evaluate('x=>{window.mode=x;results.length=0}',mode)
   page.wait_for_function('()=>results.length>=6',timeout=20000)
   out=page.evaluate('results')
   print(main,mode,out[-1],outgoing,flush=True)
   assert out[-1]['label']==label
   if mode!=1:assert page.evaluate('estimates.at(-1)')==label
  assert page.evaluate('results.filter(r=>r.action).length')==0
  page.evaluate('()=>{estimator.stop();stopReading();stopReading();results.length=0}')
  page.wait_for_timeout(600)
  assert page.evaluate('results')==[]
  assert page.evaluate('''()=>{return [localStorage.length,sessionStorage.length]}''')==[0,0]
  page.evaluate('()=>{clearInterval(timer);v.srcObject.getTracks().forEach(t=>t.stop())}')
  assert len(outgoing)==7,(main,outgoing)
  if '--live' not in sys.argv:
   page.evaluate('''async main=>{
    const ctrl=new AbortController()
    const pending=module.createVision(v,()=>{throw Error('Cancelled detector called back')},{mainThread:main,signal:ctrl.signal})
    ctrl.abort()
    try{await pending;throw Error('Cancelled detector initialized')}catch(e){if(e.name!=='AbortError')throw e}
   }''',main)
  if not main and '--live' not in sys.argv:
   outgoing.clear()
   page.set_viewport_size({'width':844,'height':390})
   page.goto('http://127.0.0.1:'+str(server.server_port)+'/phone.html')
   page.evaluate("""async()=>{
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=360
    const g=canvas.getContext('2d'),img=new Image();img.src='/fixture';await img.decode()
    window.timer=setInterval(()=>g.drawImage(img,110,0,230,230,76,0,360,360),60)
    window.stream=canvas.captureStream(16)
    navigator.mediaDevices.getUserMedia=async()=>stream
   }""")
   page.get_by_text('Sad',exact=True).click()
   assert not outgoing
   page.click('#toggle')
   page.wait_for_function('document.querySelector("#note").textContent.includes("Smile")')
   assert len(outgoing)==4
   page.click('#estimate')
   page.wait_for_function('document.querySelector("#estimate").textContent.includes("Happy")')
   assert page.locator('.choice[aria-pressed=true]').text_content()=='Sad'
   assert len(outgoing)==7
   page.click('#estimate')
   assert page.locator('#estimate').get_attribute('aria-pressed')=='false'
   page.click('#toggle')
   assert page.evaluate('stream.getTracks().every(t=>t.readyState==="ended")')
   assert page.evaluate('[localStorage.length,sessionStorage.length]')==[0,0]
   print('Independent estimate, self-report and opt-in passed')
  page.close()
 browser.close()
server.shutdown()
