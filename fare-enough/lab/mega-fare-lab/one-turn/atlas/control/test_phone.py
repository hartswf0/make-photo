"""Run python -B test_phone.py with Playwright Chromium. All radios are mocked."""
import os,threading
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

base=Path(__file__).resolve().parent
integrated=(base.parent/'hardware.html').exists()
class Server(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(base.parent if integrated else base),**kwargs)
    def log_message(self,*args):
        pass
    def do_GET(self):
        if integrated and self.path=='/':
            self.path='/hardware.html'
        if self.path!='/':
            return super().do_GET()
        body=b'<meta name="viewport" content="width=device-width,initial-scale=1"><div id="hardware"></div><script type="module" src="ui.mjs"></script>'
        self.send_response(200)
        self.send_header('Content-Type','text/html')
        self.end_headers()
        self.wfile.write(body)

mock="""
window.historyLog=[]
window.drop=false
window.watch={}
const service='c5f50001-8280-46da-89f4-6d8051e4aeef'
const uuid='c5f50002-8280-46da-89f4-6d8051e4aeef'
Object.defineProperty(navigator,'bluetooth',{value:{async requestDevice(options){
 let {name,services}=options.filters[0],k=name.slice(-1)
 if(services[0]!==service)throw Error('service')
 const radio=new EventTarget(),ch=new EventTarget()
 radio.id=name;radio.name=name
 const post=line=>{
  if(!radio.gatt.connected)return
  let buf=new TextEncoder().encode(line+'\\r\\n')
  for(const part of [buf.slice(0,3),buf.slice(3)]){
   ch.value=new DataView(new Uint8Array([1,...part]).buffer)
   ch.dispatchEvent(new Event('characteristicvaluechanged'))
  }
 }
 watch[k]={post,radio}
 ch.startNotifications=async()=>{setTimeout(()=>post('BOOT '+(window.wrong?'G':k)+'1'),10)}
 ch.writeValueWithResponse=async packet=>{
  if(packet[0]!==6)throw Error('opcode')
  const line=new TextDecoder().decode(packet.slice(1)).trim(),num=line.slice(1)
  historyLog.push([k,line])
  if(line[0]==='H')post('HELLO '+k+' '+num)
  if(line[0]==='P'&&!window.drop)post(line+(k==='L'?' 60':' 0 0'))
  if(k==='G'&&line==='C')post('CAL G')
  if(k==='L'&&/^C[59]$/.test(line)){
    watch[k].ratio=num
    post('CAL L'+(window.mismatch?'5':num))
  }
  if(line==='A')post('ARM '+k)
  if(line[0]==='R')post('READY '+num)
  if(line[0]===k){
    let stages=k==='L'?['RUN','DARK','PARK','CHECK']:['RUN','HELD','OPEN','SHUT','HOME','CHECK']
    stages.forEach((step,i)=>setTimeout(()=>post(step+' '+num+(step==='PARK'?(watch.L.ratio==='9'?' 5000':' 2000'):['HELD','OPEN','SHUT','HOME'].includes(step)?' 380 28':'')),20+i*17))
  }
 }
 radio.gatt={connected:false,async connect(){this.connected=true;return this},
 async getPrimaryService(id){
  if(id!==service)throw Error('uuid')
  return {async getCharacteristic(c){if(c!==uuid)throw Error('characteristic');return ch}}
 },
 disconnect(){this.connected=false;radio.dispatchEvent(new Event('gattserverdisconnected'))}}
 return radio
}}})
"""

def test():
    server=ThreadingHTTPServer(('127.0.0.1',0),Server)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
        s=browser.new_page(viewport={'width':390,'height':844})
        s.set_default_timeout(3500)
        errors=[]
        s.on('pageerror',lambda e:errors.append(str(e)))
        s.add_init_script(mock)
        def wait(label):
            s.wait_for_function('(a)=>document.querySelector("#hw-state")?.textContent===a',arg=label)
        def click(name):
            s.click('#hw-'+name)
        def start(ratio='5',mismatch=False,dry=False):
            s.goto('http://127.0.0.1:'+str(server.server_port)+'/')
            click('pairL');click('pairG')
            wait('Disarmed')
            assert s.is_disabled('#hw-cal')
            assert s.input_value('#hw-drive')==''
            click('aligned')
            assert s.is_disabled('#hw-cal')
            s.select_option('#hw-drive',ratio)
            assert not s.is_checked('#hw-aligned') and s.is_disabled('#hw-cal')
            if dry:
                click('dry')
            if mismatch:
                s.evaluate('window.mismatch=true')
                click('aligned');click('cal');wait('Locked')
                return
            click('aligned');click('cal');wait('Calibrated')
            assert s.evaluate("ratio=>historyLog.some(e=>e[0]==='L'&&e[1]==='C'+ratio)",ratio)
            click('guard');click('arm');wait('Bench armed')
            assert s.is_disabled('#hw-release') and s.is_disabled('#hw-lift')
        start()
        assert s.evaluate('document.body.scrollWidth<=innerWidth')
        if integrated:
            click('face')
            frame=s.frame_locator('#hw-overlay iframe')
            frame.locator('.choice').first.click()
            frame.locator('#preview').click()
            s.wait_for_selector('#hw-request')
            assert s.is_disabled('#hw-release') and s.is_disabled('#hw-lift')
            assert not s.locator('#hw-overlay iframe').count()
            assert s.evaluate("!historyLog.some(e=>/^[LG]1$/.test(e[1]))")
        for op in ['lift','release']:
            click('clear');click('empty' if op=='lift' else 'staged');click(op)
            wait('Inspect by eye')
            assert s.is_disabled('#hw-receipt')
            if op=='lift':
                assert '150 motor rpm' in s.inner_text('#hw-time')
            else:
                assert 'peak 28 mN·m est.' in s.inner_text('#hw-time')
                assert s.text_content('#hw-events').count('peak 28 mN·m est.')==4
            click('accepted');click('receipt');wait('Bench armed')
        assert '1 confirmed' in s.inner_text('#hw-count')
        import json
        click('count')
        with s.expect_download() as stream:
            click('export')
        ledger=json.loads(stream.value.path().read_text())
        assert ledger['confirmed']==1 and all(set(row)=={'phase','confirmed','text','t'} for row in ledger['ledger'])
        assert ledger['ledger'][-1]['text']=='One receipt confirmed'
        assert s.evaluate("historyLog.filter(e=>/^[LG]1$/.test(e[1])).length===2")
        click('stop');wait('Locked')
        s.wait_for_function("historyLog.filter(e=>e[1]==='X').length===2")
        start('9')
        click('clear');click('empty');click('lift');wait('Inspect by eye')
        assert '108 motor rpm' in s.inner_text('#hw-time') and '12.0 output rpm' in s.inner_text('#hw-time')
        click('accepted');click('receipt');wait('Bench armed')
        click('stop');wait('Locked')
        start('9',mismatch=True)
        start('9',dry=True)
        assert s.is_hidden('#hw-staged') and 'empty gates' in s.inner_text('#hw-release')
        click('clear');click('release');wait('Inspect by eye')
        assert 'empty mechanism' in s.inner_text('#hw-verify')
        click('accepted');click('receipt');wait('Bench armed')
        assert '0 confirmed' in s.inner_text('#hw-count')
        click('stop');wait('Locked')
        start();s.evaluate('window.drop=true');wait('Locked')
        start();s.evaluate("watch.G.radio.gatt.disconnect()");wait('Locked')
        s.wait_for_function("historyLog.some(e=>e[0]==='L'&&e[1]==='X')")
        start();s.evaluate("window.dispatchEvent(new Event('pagehide'))");wait('Locked')
        start();s.evaluate("watch.G.post('CHECK 2')");wait('Locked')
        s.reload();s.evaluate("window.wrong=true");click('pairL');wait('Locked')
        assert not errors,errors
        print('PASS · '+('hardware.html' if integrated else 'module')+', unloaded fixture, peak estimates, names, UUIDs, gear choice, 9:1 telemetry, ratio mismatch, split BLE packets, two roles, interlocks, ACKs, stop, lease loss, disconnect, pagehide, wrong role, unexpected phase')
        browser.close()
    server.shutdown()
if __name__=='__main__':
    test()
