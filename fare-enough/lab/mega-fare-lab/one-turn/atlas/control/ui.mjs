// Standalone foreground controller. No pairing, camera or motion at page load.
const root=document.getElementById('hardware')
if (!root) throw Error('Provide #hardware before loading control/ui.mjs')
const service='c5f50001-8280-46da-89f4-6d8051e4aeef'
const characteristic='c5f50002-8280-46da-89f4-6d8051e4aeef'
const asset=file=>new URL(file,import.meta.url).href
const drives={'5':{leave:1700,early:650,late:9000},'9':{leave:2700,early:1200,late:12500}}
const roles=['L','G'], titles={L:'Lift',G:'Gates'}
const $=k=>root.querySelector('#hw-'+k)
const devices=roles.map(k=>`<div class="row">
<label>${titles[k]} hub<input id="hw-name${k}" value="ATLAS-${k}" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="20"></label>
<button id="hw-pair${k}">Pair ${titles[k].toLowerCase()}</button></div><div class="reading" id="hw-reading${k}">Disconnected</div>`).join('')
root.innerHTML=`
<style>
#hardware{--hw-ink:#222122;--hw-paper:#fff8ec;--hw-red:#ba1529;max-width:600px;box-sizing:border-box;margin:0 auto;color:var(--hw-ink);background:var(--hw-paper);font:15px/1.4 system-ui,sans-serif;border-radius:19px;padding:0 15px 18px}
#hardware *{box-sizing:border-box}#hardware [hidden]{display:none!important}
#hardware .strip,#hardware .row{display:flex;align-items:center;justify-content:space-between;gap:9px}
#hardware .strip{position:sticky;top:0;z-index:3;background:var(--hw-paper);padding:12px 0;border-bottom:1px solid #29232133}
#hardware .strip b{display:block;font-size:21px;letter-spacing:-.05em;line-height:1.2}
#hardware .strip small,#hardware .reading{font:600 12px/1.45 ui-monospace,monospace;color:#5d5145}
#hardware .row{align-items:flex-end;margin:14px 0 4px}
#hardware label{display:block;flex:1;min-width:0;font-weight:600;font-size:14px}
#hardware label:has([type=checkbox]){display:flex;align-items:flex-start;gap:9px;margin:14px 0}
#hardware [type=checkbox]{margin:1px 0 0;width:21px;height:21px;flex:none;accent-color:var(--hw-ink)}
#hardware select,#hardware input:not([type=checkbox]){display:block;width:100%;padding:9px 11px;font:700 16px/1.35 ui-monospace,monospace;border-radius:10px;border:1.5px solid #302c28;background:transparent;color:inherit;margin-top:4px;min-height:46px}
#hardware input:disabled{opacity:.78}
#hardware button{font:700 15px/1.1 system-ui,sans-serif;background:var(--hw-ink);color:var(--hw-paper);border-radius:12px;cursor:pointer;min-height:46px;padding:11px 15px;border:0;margin:0;touch-action:manipulation}
#hardware button:disabled{background:#e5dece;color:#696052;cursor:default}
#hardware button:not(:disabled):active{transform:scale(.975)}
#hardware #hw-stop{background:var(--hw-red);color:white;min-width:104px;font-size:17px}
#hardware #hw-stop:disabled{opacity:.56}
#hardware .action{display:block;width:100%;margin-top:11px;font-size:17px;min-height:52px}
#hardware p{margin:12px 0}
#hardware .line{border-top:1px solid #29232133;margin-top:14px;padding-top:1px}
#hardware #hw-note{line-height:1.35;font-size:17px;font-weight:650;letter-spacing:-.02em}
#hardware summary,#hardware a{font-weight:700;cursor:pointer;color:#8a1425}
#hardware details{margin-top:14px;font-size:14px;line-height:1.5}
#hardware ol{font-size:13px;padding:0 0 0 24px;font-family:ui-monospace,monospace;max-height:175px;overflow:auto}
#hardware .fault,#hardware .fault b{color:var(--hw-red)}
</style>
<div class="strip"><div><small>BENCH ONLY · 2 × 88009</small><b id="hw-state">Disconnected</b></div><button id="hw-stop" disabled>■ Stop both</button></div>
<p>Inert test balls only. Keep guards closed and power cutoffs within reach. Bluetooth cannot provide an emergency stop.</p>
<details id="hw-install"><summary>Install and align</summary>
<p>Use Pybricks 3.6.0. Save <a href="${asset('lift.py')}" download>lift.py</a> on ATLAS-L with a 21980 motor on A, 5∶1 or 9∶1 reduction and 26912 index sensor on B. Save <a href="${asset('release.py')}" download>release.py</a> on ATLAS-G with 26913 motors on A for front and B for rear.</p>
<p>Before connecting, validate the motor directions, limits and marker contrast on the unloaded guarded fixture. Set the constants in each file. With power isolated, align the single bright mark, front closed 3 mm off deck, rear raised 34 mm.</p>
<p>Close Pybricks Code and use this page over HTTPS on a supported foreground browser. Pair each idle hub by name, then press its physical button once to start its saved script. Keep this screen visible. The log shows estimated peak load for each moving gate motor. The lift lacks a torque sensor. <a href="${asset('README.md')}">Protocol and fault checks</a></p>
</details>
<div id="hw-pairs">${devices}</div>
<div id="hw-config" class="reading" hidden></div>
<div id="hw-time" class="reading" hidden></div>
<div class="line">
<p id="hw-note" role="status" aria-live="polite"></p>
<div id="hw-calibrate" hidden>
<label>Installed lift transmission
<select id="hw-drive" autocomplete="off">
<option value="">Choose installed gears…</option>
<option value="5">5∶1 · One stage</option>
<option value="9">9∶1 · Two stages</option>
</select></label>
<div id="hw-gear-note" class="reading">The two-stage drive reverses motor polarity.</div>
<label><input type="checkbox" id="hw-dry">Unloaded fixture test only. All compartments, lane and tray are empty.</label>
<label><input type="checkbox" id="hw-aligned">I verified the fixture, directions and optical thresholds. Both gates and the bright index are aligned.</label>
<button id="hw-cal" class="action" disabled>Set zero and check index</button></div>
<div id="hw-arming" hidden>
<label><input type="checkbox" id="hw-guard">Guards are closed, the tray is seated, and I can isolate both hubs.</label>
<button class="action" id="hw-arm" disabled>Arm both hubs</button></div>
<div id="hw-operate" hidden>
<button class="action" id="hw-face">Open visitor camera</button>
<div id="hw-overlay" hidden style="position:fixed;z-index:5;inset:0;background:#191b1d">
<div class="row" style="padding:6px 10px;margin:0"><button id="hw-end">Back</button><button id="hw-cut" style="background:#bd1124">■ Stop both</button></div></div>
<p id="hw-request" hidden role="status">One ball requested. Inspect the lane and tray before releasing. <button id="hw-decline">Cancel request</button></p>
<label><input type="checkbox" id="hw-clear"><span id="hw-guard-text">I see closed guards, a seated empty tray and no moving parts.</span></label>
<label id="hw-empty-label"><input type="checkbox" id="hw-empty">The feed lane is empty. It can accept another lift.</label>
<button class="action" id="hw-lift" disabled>Index lift once</button>
<label id="hw-staged-label"><input type="checkbox" id="hw-staged">I see one ball seated at the front stop, with no obstruction or overflow.</label>
<button class="action" id="hw-release" disabled>Release one</button></div>
<div id="hw-inspect" hidden>
<label><input type="checkbox" id="hw-accepted"><span id="hw-verify"></span></label>
<button class="action" id="hw-receipt" disabled>Confirm inspection</button>
<button class="action" id="hw-reject">Stop · missing, double or jam</button></div>
<div id="hw-lock" hidden><p>Use both physical stops and isolate power. Inspect the lane and cup. Realign and restart the programs before pairing again. A pending delivery is unknown.</p><button class="action" id="hw-reset">Clear phone session</button></div>
</div>
<details><summary id="hw-count">Session log · 0 confirmed</summary><button id="hw-export">Save session JSON</button><ol id="hw-events"></ol></details>`
const links=new Map()
let dry=false,ratio='',phase='PAIR',session=0,pairing='',confirmed=0,active='',timer=0,stopTimer=0
const enc=new TextEncoder(),now=()=>performance.now()
const supported=window.isSecureContext&&!!navigator.bluetooth?.requestDevice
const labels={PAIR:'Pair hubs',ALIGN:'Disarmed',CAL:'Checking zero',ZERO:'Calibrated',ARM:'Arming',READY:'Bench armed',LIFT:'Indexing lift',GATE:'Cycling gates',CHECK:'Inspect by eye',RECEIPT:'Acknowledging',FAULT:'Locked'}
const ledger=[]
let visitor=null
function closeVisitor(){
 visitor?.remove();visitor=null
 $('overlay').hidden=true
}
$('end').onclick=closeVisitor
$('cut').onclick=()=>abort('Operator stop')
$('face').onclick=()=>{
 if(dry||visitor||phase!=='READY'||!fresh())return
 for(const id of ['empty','staged','clear'])$(id).checked=false
 $('request').hidden=true
 visitor=document.createElement('iframe')
 visitor.allow="camera 'self'; microphone 'none'";visitor.title='Visitor camera'
 visitor.style='width:100%;height:calc(100% - 58px);border:0;display:block'
 visitor.src='phone.html?bench'
 $('overlay').append(visitor);$('overlay').hidden=false
 controls()
}
addEventListener('message',e=>{
 if(!visitor||e.source!==visitor.contentWindow||e.origin!==location.origin)return
 if(e.data?.type==='rise-close'){closeVisitor();controls();return}
 if(e.data?.type!=='rise-request'||phase!=='READY'||dry)return
 closeVisitor();$('request').hidden=false;controls()
})
$('decline').onclick=()=>{$('request').hidden=true}
$('export').onclick=()=>{
 const link=document.createElement('a')
 link.download='Rise-bench-'+Date.now()+'.json'
 const data={format:'Rise bench 1',ratio,dry,phase,confirmed,ledger}
 link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
function log(text){
 ledger.push({t:Math.round(now()),phase,confirmed,text})
 const li=document.createElement('li');li.textContent=text
 const list=$('events');list.prepend(li)
 if(list.children.length>40)list.lastElementChild.remove()
}
function show(next,note){
 phase=next
 if(next!=='READY')closeVisitor()
 if(['PAIR','FAULT','GATE'].includes(next))$('request').hidden=true
 $('face').hidden=dry||!$('request').hidden
 $('state').textContent=labels[phase]
 $('install').hidden=$('pairs').hidden=!['PAIR','ALIGN','FAULT'].includes(phase)
 $('state').classList.toggle('fault',phase==='FAULT')
 if(note)$('note').textContent=note
 for(const [name,on] of Object.entries({calibrate:phase==='ALIGN',arming:phase==='ZERO',operate:phase==='READY',inspect:phase==='CHECK',lock:phase==='FAULT'}))$(name).hidden=!on
 if(phase!=='READY')for(const k of ['empty','staged','clear'])$(k).checked=false
 if(phase!=='CHECK')$('accepted').checked=false
 for(const k of roles){
  $('pair'+k).disabled=!supported||phase!=='PAIR'||!!pairing||links.has(k)
  $('name'+k).disabled=phase!=='PAIR'||!!pairing||links.has(k)
 }
 $('stop').disabled=phase==='FAULT'||(!links.size&&!pairing)
 $('note').classList.toggle('fault',phase==='FAULT')
 controls()
}
$('drive').onchange=()=>{
 $('aligned').checked=false
 $('gear-note').textContent=$('drive').value==='9'?'Reversed polarity · 5 s at 108 motor rpm':$('drive').value==='5'?'Single mesh · 2 s at 150 motor rpm':'The two-stage drive reverses motor polarity.'
 controls()
}
function controls(){
 $('face').hidden=dry||!$('request').hidden
 $('cal').disabled=phase!=='ALIGN'||!drives[$('drive').value]||!$('aligned').checked
 $('arm').disabled=phase!=='ZERO'||!$('guard').checked
 $('lift').disabled=phase!=='READY'||!!visitor||!$('clear').checked||(!dry&&!$('empty').checked)
 $('release').disabled=phase!=='READY'||!!visitor||!$('clear').checked||(!dry&&!$('staged').checked)
 $('receipt').disabled=phase!=='CHECK'||!$('accepted').checked
}
for(const item of root.querySelectorAll('[type=checkbox]'))item.onchange=()=>{
 if(item===$('dry'))$('aligned').checked=false
 if(item.checked&&item===$('empty'))$('staged').checked=false
 if(item.checked&&item===$('staged'))$('empty').checked=false
 controls()
}
const current=x=>x.epoch===session&&links.get(x.role)===x&&phase!=='FAULT'
function write(x,line){
 const payload=new Uint8Array([6,...enc.encode(line+'\n')])
 x.tx=x.tx.then(()=>{
  if(!current(x))return
  if(document.hidden||!x.device.gatt.connected)throw Error()
  return x.channel.writeValueWithResponse(payload)
 }).catch(()=>{if(current(x))abort(titles[x.role]+' write failed')})
}
function abort(reason){
 if(phase==='FAULT')return
 log('Locked · '+reason);++session;clearInterval(timer);pairing=''
 show('FAULT',reason+'. No automatic retry.')
 log('STOP · '+reason)
 $('reset').disabled=true
 for(const x of links.values()){
  $('reading'+x.role).textContent='Stop requested · verify locally'
  // Invalidate queued motion before scheduling X behind any in-flight GATT operation.
  x.tx.then(async()=>{
   try{if(x.channel&&x.device.gatt.connected)await x.channel.writeValueWithResponse(Uint8Array.of(6,88))}
   catch{}finally{x.device.gatt.disconnect()}
  })
 }
 stopTimer=setTimeout(()=>{for(const x of links.values())x.device.gatt.disconnect();$('reset').disabled=false},950)
}
function expect(x,states,limit){
 x.expected=states;x.until=now()+limit
}
function pulse(){
 const t=now()
 for(const x of links.values()){
  if(!current(x))continue
  if(x.until&&t>x.until)return abort(titles[x.role]+' phase timeout')
  if(!x.ok)continue
  if(t-x.last>570)return abort(titles[x.role]+' heartbeat lost')
  if(!x.pending&&t-x.sent>=160){
   x.sent=t;x.pending='P'+(++x.pulses);write(x,x.pending)
  }
 }
}
function fresh(){
 if(document.hidden||roles.some(k=>!links.get(k)?.ok||!links.get(k)?.pulses||now()-links.get(k).last>355)){
  abort('Both live acknowledgements are required');return false
 }
 return true
}
function received(x,msg){
 if(!current(x))return
 const k=x.role,title=titles[k]
 if(msg.startsWith('FAULT '))return abort(title+' fault · '+msg.slice(6,30))
 if(msg.startsWith('P')&&/^P\d+ /.test(msg)){
  const [token,...values]=msg.split(' ')
  if(!x.ok||token!==x.pending||values.length!==(k==='L'?1:2)||values.some(v=>!/^[-]?\d+$/.test(v)))return abort(title+' invalid heartbeat')
  x.last=now();x.pending=''
  $('reading'+k).textContent=k==='L'?'Index reflection '+values[0]+'%':'Front '+values[0]+'° · Rear '+values[1]+'°'
  if(phase==='PAIR'&&roles.every(role=>links.get(role)?.received||role===k)&&links.size===2)show('ALIGN','Verify fixture positions. No motion is enabled.')
  x.received=true
  return
 }
 const timed=/^(PARK|HELD|OPEN|SHUT|HOME) (\d+) (\d+)(?: (\d+))?$/.exec(msg)
 if(!timed&&/^(PARK|HELD|OPEN|SHUT|HOME) /.test(msg))return abort('Missing travel time')
 if(timed){
  const [,op,seq,ms,load]=timed
  if((op==='PARK')!==(load===undefined))return abort('Incorrect load report')
  if(!ratio||+ms<(op==='PARK'?drives[ratio].early:230)||+ms>(op==='PARK'?drives[ratio].late:800))return abort('Timing outside bounds')
  msg=op+' '+seq
  const value=op==='PARK'?'Lift · '+ms+' ms to marker · '+(60000/ms).toFixed(1)+' output rpm · '+Math.round(60000*Number(ratio)/ms)+' motor rpm est.':(['OPEN','SHUT'].includes(op)?'Front':'Rear')+' · '+op.toLowerCase()+' in '+ms+' ms · peak '+load+' mN·m est.'
  $('time').hidden=false;$('time').textContent=value;log(value)
 }
 if(!x.expected.length||msg!==x.expected[0])return abort(title+' unexpected response')
 log(k+' · '+msg);x.expected.shift()
 if(msg==='BOOT '+k+'1'){
  const nonce=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000)
  expect(x,['HELLO '+k+' '+nonce],2200);write(x,'H'+nonce);return
 }
 if(msg.startsWith('HELLO ')){
  x.ok=true;x.until=0;x.last=now()
  $('reading'+k).textContent='Program linked'
  show('PAIR','Start both paired programs with their hub buttons.')
  pulse();return
 }
 if(x.expected.length){
  x.until=now()+(msg.startsWith('DARK')?drives[ratio].late+300:1100)
  if(k==='L'&&msg.startsWith('RUN '))x.until=now()+drives[ratio].leave+300
  $('note').textContent=title+' · '+msg.toLowerCase()
  return
 }
 x.until=0
 if(phase==='CAL'||phase==='ARM'){
  if(roles.some(role=>links.get(role).expected.length))return
  if(phase==='CAL')show('ZERO','Both programs acknowledged calibration. Check guards before arming.')
  else show('READY','Choose one action after inspecting the lane.')
 }else if((phase==='LIFT'||phase==='GATE')&&active===k){
  $('verify').textContent=dry?'I observed the empty mechanism return to its correct home with no interference.':k==='L'?'Lift stopped on its marker. I checked the lane and see no spill or jam.':'I observed exactly one ball arrive in the tray and both stops return home.'
  show('CHECK',dry?'Inspect unloaded travel and home. No receipt will be counted.':k==='L'?'Inspect the new queue. The index sees only the shaft.':'Check the catch. There is no tray or ball counter.')
 }else if(phase==='RECEIPT'&&active===k){
  if(!dry&&k==='G')$('count').textContent='Session log · '+(++confirmed)+' confirmed'
  log(dry?'Empty check':k==='L'?'Index inspected':'One receipt confirmed');x.seq++;active=''
  show('READY','Inspection logged. Check the tray and queue before the next action.')
 }else abort('Unexpected state')
}
function notification(x,v){
 if(!current(x)||!v.byteLength||v.getUint8(0)!==1)return
 for(let i=1;i<v.byteLength&&current(x);i++){
  const byte=v.getUint8(i)
  if(byte===13)continue
  if(byte===10){const line=x.buf;x.buf='';received(x,line)}
  else if(byte<32||byte>126||x.buf.length>=60)return abort('Invalid hub message')
  else x.buf+=String.fromCharCode(byte)
 }
}
async function pair(k){
 if(pairing||links.has(k)||phase!=='PAIR'||!supported)return
 const name=$('name'+k).value.trim(),epoch=session
 if(!name||$('nameL').value.trim()===$('nameG').value.trim())return show('PAIR','Use two different hub names.')
 pairing=k;show('PAIR','Choose '+name+' in the Bluetooth dialog.')
 try{
  const device=await navigator.bluetooth.requestDevice({filters:[{name,services:[service]}]})
  if(epoch!==session)return
  if(device.name!==name||[...links.values()].some(x=>x.device.id===device.id))return abort('Wrong or repeated hub')
  const x={device,role:k,epoch,seq:1,tx:Promise.resolve(),pulses:0,sent:-1000,buf:'',ok:false}
  links.set(k,x)
  if(!timer)timer=setInterval(pulse,40)
  device.addEventListener('gattserverdisconnected',()=>{if(current(x))abort(titles[k]+' disconnected')})
  expect(x,['BOOT '+k+'1'],12000)
  const gatt=await device.gatt.connect()
  if(!current(x)){gatt.disconnect();return}
  const srv=await gatt.getPrimaryService(service)
  if(!current(x))return
  x.channel=await srv.getCharacteristic(characteristic)
  if(!current(x))return
  x.channel.addEventListener('characteristicvaluechanged',e=>notification(x,e.target.value))
  await x.channel.startNotifications()
  if(!current(x)||x.ok||x.expected[0]!=='BOOT '+k+'1')return
  x.until=now()+60000
  $('reading'+k).textContent='Press the '+name+' hub button once'
  show('PAIR','Start the saved '+titles[k].toLowerCase()+' program with its hub button.')
 }catch(e){
  if(epoch!==session)return
  if(e.name==='NotFoundError'&&!links.has(k))show('PAIR','Selection cancelled.')
  else abort(titles[k]+' connection failed')
 }finally{if(epoch===session){pairing='';show(phase)}}
}
for(const k of roles)$('pair'+k).onclick=()=>pair(k)
function both(command,phaseName){
 if(!fresh())return
 if(command==='C'){
  ratio=$('drive').value
  if(!drives[ratio])return abort('Select an installed drive')
  dry=$('dry').checked
  $('empty-label').hidden=$('staged-label').hidden=dry
  $('release').textContent=dry?'Test empty gates once':'Release one'
  $('guard-text').textContent=dry?'I see closed guards, a stationary empty mechanism and a seated empty tray.':'I see closed guards, a seated empty tray and no moving parts.'
  $('config').hidden=false
  $('config').textContent=(dry?'UNLOADED · ':'')+'Lift '+ratio+'∶1 · '+(ratio==='9'?'two stages':'one stage')
 }
 show(phaseName,'Waiting for both hubs.')
 for(const k of roles){
  const x=links.get(k),suffix=command==='C'&&k==='L'?ratio:''
  expect(x,[phaseName+' '+k+suffix],1400);write(x,command+suffix)
 }
}
$('cal').onclick=()=>{if(!$('cal').disabled)both('C','CAL')}
$('arm').onclick=()=>{if(!$('arm').disabled)both('A','ARM')}
function command(k){
 if(visitor||phase!=='READY'||!fresh())return
 active=k
 const x=links.get(k),s=x.seq
 const steps=k==='L'?['RUN','DARK','PARK','CHECK']:['RUN','HELD','OPEN','SHUT','HOME','CHECK']
 expect(x,steps.map(v=>v+' '+s),1200)
 show(k==='L'?'LIFT':'GATE','Waiting for '+titles[k].toLowerCase()+' acknowledgement.')
 write(x,k+s)
}
$('lift').onclick=()=>{if(!$('lift').disabled)command('L')}
$('release').onclick=()=>{if(!$('release').disabled)command('G')}
$('receipt').onclick=()=>{
 if($('receipt').disabled||!fresh())return
 const x=links.get(active)
 show('RECEIPT','Returning the inspected mechanism to standby.')
 expect(x,['READY '+x.seq],1200)
 write(x,'R'+x.seq)
}
$('stop').onclick=()=>abort('Operator stop')
$('reject').onclick=()=>abort('Inspection failed')
$('reset').onclick=()=>{
 clearTimeout(stopTimer);timer=0;links.clear();active='';confirmed=0
 ledger.length=0;dry=false;ratio=$('drive').value='';$('drive').onchange();$('config').hidden=true
 $('time').hidden=true;$('events').replaceChildren();$('count').textContent='Session log · 0 confirmed'
 for(const k of roles)$('reading'+k).textContent='Disconnected'
 for(const c of root.querySelectorAll('[type=checkbox]'))c.checked=false
 show('PAIR','Power-cycle and realign both mechanisms before pairing.')
}
const leave=()=>{if(links.size||pairing)abort('Foreground lost')}
document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()})
document.addEventListener('freeze',leave)
window.addEventListener('pagehide',leave)
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&links.size)abort('Operator stop')})
show('PAIR',supported?'Pair each idle hub, then press its button to start the saved program.':'Bluetooth unavailable here. Use a compatible browser on HTTPS. Controls are locked.')
