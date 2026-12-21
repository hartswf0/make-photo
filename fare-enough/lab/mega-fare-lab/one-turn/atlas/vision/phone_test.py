from pathlib import Path
import os, threading, sys
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
os.chdir(Path(__file__).resolve().parents[2])
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 s=b.new_page(device_scale_factor=1 if os.getenv('SNAPS') else .5)
 s.on('response',lambda r:print(r.status,r.url,flush=True) if r.status>=400 else None)
 s.on('pageerror',lambda e:print('error',e,flush=True))
 s.on('console',lambda m:print(m.type,m.text[:200],flush=True) if m.type=='error' else None)
 s.goto('http://127.0.0.1:'+str(server.server_port)+'/atlas/phone.html')
 s.set_default_timeout(60000)
 for w,h in [(844,390),(390,844),(1280,820),(667,375),(568,320),(915,412),(375,667),(320,568),(740,360),(1024,600),(1180,820)]:
  s.set_viewport_size({'width':w,'height':h})
  size=s.evaluate('[document.body.scrollWidth,document.body.scrollHeight]')
  print(w,h,size,flush=True)
  assert size==[w,h]
  if os.getenv('SNAPS'):s.screenshot(path='atlas/vision/phone%d.png'%w)
 s.set_viewport_size({'width':844,'height':390})
 s.click('.choice')
 s.click('#privacy')
 s.click('#okay')
 s.evaluate("Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:()=>Promise.reject(new DOMException('Unavailable','NotAllowedError'))}})")
 s.click('#toggle')
 s.wait_for_function('document.querySelector("#note").textContent.includes("declined")')
 assert s.locator('.choice[aria-pressed=true]').count()==1
 s.evaluate("""()=>{
   window.released=false
   navigator.mediaDevices.getUserMedia=()=>new Promise(resolve=>{
    window.grant=()=>resolve({getTracks:()=>[{stop(){window.released=true}}]})
   })
 }""")
 s.click('#toggle')
 s.click('#toggle')
 s.evaluate('grant()')
 s.wait_for_function('window.released')
 assert s.locator('#camera').evaluate('(v)=>v.srcObject===null')
 if '--fixture' in sys.argv:
  s.route('**/atlas/?demo&embed',lambda r:r.fulfill(content_type='text/html',body="""<script>setTimeout(()=>parent.postMessage({type:'caught'},location.origin),500)</script>"""))
 s.click('#preview')
 assert s.locator('iframe').count()==1
 s.evaluate("window.postMessage({type:'caught'},location.origin)")
 s.wait_for_timeout(100)
 assert s.locator('#filmStatus').text_content()!='One ball caught'
 s.wait_for_function('document.querySelector("#filmStatus").textContent==="One ball caught"',timeout=90000)
 print('Caught',flush=True)
 s.click('#dismiss')
 assert s.locator('iframe').count()==0
 assert s.locator('.choice[aria-pressed=true]').count()==0
 print('Dismissed and cleared',flush=True)
 s.evaluate('''()=>{
   window.msgs=[]
   addEventListener('message',e=>window.msgs.push(e.data))
   document.body.insertAdjacentHTML('afterbegin','<iframe width="844" height="390" src="phone.html?bench"></iframe>')
 }''')
 panel=s.frame_locator('iframe')
 panel.locator('.choice').first.click()
 assert panel.locator('a.hardware,a.id[href]').count()==0
 assert panel.locator('#preview').inner_text().strip()=='Request one ball'
 panel.locator('#preview').click()
 s.wait_for_function('window.msgs.length>0')
 assert not panel.locator('.choice[aria-pressed=true]').count()
 assert not panel.locator('iframe').count()
 panel.locator('.hardware').click()
 s.wait_for_function('window.msgs.length>1')
 assert s.evaluate('msgs')==[{'type':'rise-request'},{'type':'rise-close'}]
 print('Bench request and close messages passed',flush=True)
 b.close()
server.shutdown()
