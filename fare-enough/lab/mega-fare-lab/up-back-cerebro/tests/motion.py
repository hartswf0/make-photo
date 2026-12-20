"""Run python tests/motion.py after building bucket-bet.html.

Same Chromium setup as tests/bucket-bet.py. Only camera capture and the vision
worker are fakes. The game's gesture states, ray picking, camera, tether,
ownership and press run against synthetic landmark frames.
"""
from pathlib import Path
import os

from playwright.sync_api import sync_playwright


GAME = Path(__file__).resolve().parent.parent / "bucket-bet.html"

MOCK = r"""
window.requestAnimationFrame = () => 42;
const fixture = window.motionFixture = {
  requests: 0, stops: 0, denied: false, loads: [], workers: []
};
Object.defineProperty(navigator, 'mediaDevices', {value: {
  async getUserMedia(options) {
    fixture.requests++;
    if (fixture.denied) throw new DOMException('Fixture denied', 'NotAllowedError');
    const track = {kind:'video', stop(){fixture.stops++}};
    return {getTracks:()=>[track], getVideoTracks:()=>[track]};
  }
}});
Object.defineProperty(HTMLMediaElement.prototype, 'srcObject', {writable:true, value:null});
HTMLMediaElement.prototype.play = async () => {};
HTMLMediaElement.prototype.pause = () => {};
Object.defineProperty(HTMLVideoElement.prototype,'readyState',{value:4});
Object.defineProperty(HTMLVideoElement.prototype,'videoWidth',{value:640});
Object.defineProperty(HTMLVideoElement.prototype,'videoHeight',{value:480});
HTMLVideoElement.prototype.requestVideoFrameCallback=fn=>{fixture.callback=fn;return 1};
HTMLVideoElement.prototype.cancelVideoFrameCallback=()=>{fixture.callback=null};
window.VideoFrame=class {close(){}};
// Run the actual recognition worker source synchronously against fixture time.
const blobText=new Map(), NativeBlob=Blob, nativeURL=URL.createObjectURL;
window.Blob=class extends NativeBlob{constructor(parts,options){super(parts,options);this.source=parts.join('')}};
URL.createObjectURL=b=>{const url=nativeURL.call(URL,b);blobText.set(url,b.source);return url};
window.MessageChannel=class {constructor(){
  this.port2={};this.port1={postMessage:v=>this.port2.onmessage({data:v})};
}};
window.Worker = class {
  constructor(url,opts){
    if(opts.name.includes('gestures')){
      const init=Function('postMessage','let onmessage;'+blobText.get(url)+';return onmessage;')(data=>this.onmessage({data}));
      this.postMessage=data=>init({data});
      fixture.recognizer=this;
    }else fixture.workers.push(this);
  }
  respond({data}){this.port.postMessage({m:data,s:data.s})}
  postMessage({type,k,time,seq,width,height,head,s,port}) {
    if(type==='bind'){this.port=port;return}
    if(!type){
      fixture.sent=(fixture.sent||0)+1;
      if(width*height>384*384)throw Error('Oversized frame');
      fixture.frame={time,seq,head,s};
    }
    if (type === 'load') {
      fixture.loads.push(k);
      queueMicrotask(() => this.onmessage({data:{ready:true,k}}));
    }
  }
  terminate(){this.terminated = true}
};
"""

CHECK = r"""
async () => {
  const y = window.yard, a = y.api, fingers = a.fingers, mock = window.motionFixture;
  const el = id => document.getElementById(id);
  function check(ok, label) {
    if (!ok) throw Error(label);
  }
  function clearView() {
    check(!document.querySelector('dialog[open],[aria-modal=true]:not([hidden])'),
          'Motion opened a modal');
    const tips = el('butterTips');
    check(!tips || !tips.getClientRects().length, 'Guide covers the game');
  }
  let now = performance.now();
  Object.defineProperty(performance,'now',{value:()=>now});
  y.renderer.render = () => {};
  function advance(dt) {
    y.advance(dt);
    y.draw(.04);
    y.dash.sync();
    clearView();
  }
  advance(.1);
  check(!mock.requests && !fingers.active, 'Camera should start only on demand');
  el('motion').click();
  clearView();
  await new Promise(resolve => setTimeout(resolve,0));
  check(mock.requests === 1 && fingers.active && fingers.mode === 'both',
        'One tap should start combined tracking');
  check(mock.workers.length === 1 && mock.loads.sort().join() === 'hands,head',
        'One vision worker must load both models');
  const worker = mock.workers[0];
  function frames(n, hands=[], lean=0, sides=['Left']) {
    for (let i=0; i<n; i++) {
      now += 40;
      const head = {l:{x:.40+lean,y:.5}, r:{x:.60+lean,y:.5}};
      mock.callback?.(now,{mediaTime:now/1000,captureTime:now});
      worker.respond({data:{...mock.frame,head:mock.frame.head?head:null,hands,sides}});
      advance(.04);
    }
  }

  frames(5);
  const offset = () => y.camera.projectionMatrix.elements[8];
  const baseline = offset();
  frames(12, [], .15);
  check(Math.abs(offset()-baseline) > .005, 'Head lean did not shift the frustum');
  el('centerHead').click();
  frames(4, [], .15);
  check(Math.abs(offset()-baseline) < .002, 'Recenter did not neutralize lean');
  check(!y.tether.held, 'Head movement alone picked a load');
  el('centerHead').click();
  frames(5);

  // Aim at the actual world geometry, independent of pixel density and orbit.
  const rect = y.renderer.domElement.getBoundingClientRect();
  const target = a.wall.panels.map(panel => {
    const q = panel.root.position.clone().project(y.camera);
    return {u:(1+q.x)/2, v:(1-q.y)/2};
  }).find(({u,v}) => u>0 && u<1 && v>0 && v<1 &&
    y.tether.peek(rect.left+u*rect.width,rect.top+v*rect.height)?.wallIndex != null);
  check(target, 'Fixture needs a visible, reachable wall panel');
  function hand(closed, u=target.u, v=target.v) {
    // Invert inspectionPoint. Distances are in normalized camera coordinates.
    const x = .85-(u-.08)*.70/.84, y = .12+(v-.08)*.76/.84;
    const points = Array.from({length:21},()=>({x,y,z:0}));
    const at = (i,dx,dy) => points[i] = {x:x+dx, y:y+dy, z:0};
    at(0,.03,.28); at(5,0,.15); at(9,.04,.14); at(17,.16,.16);
    at(4,closed?0:-.09,closed?0:.10); at(8,0,0);
    at(12,.08,-.02); at(16,.12,.01); at(20,.17,.035);
    return points;
  }
  const open = hand(false), pinch = hand(true);
  frames(12,[],-.15);
  check(a.scan.receiver==='press' && a.lane.target && !a.lane.target.m,
        'Could not see press before first touch');
  frames(30);
  frames(5,[pinch]);
  check(!y.tether.held,'Entering with closed fingers must not grab');
  frames(6,[open]);
  check(fingers.digits && !fingers.digits.index.pinch && !y.tether.held,
        'Open palm should only arm the grip');
  const send=()=>{now+=40;mock.callback(now,{mediaTime:now/1000,captureTime:now});return mock.frame};
  const respond=(frame,points)=>worker.respond({data:{...frame,head:null,hands:points,sides:['Left']}});
  const old=send(),count=mock.sent;
  for(let k=0;k<100;k++)mock.callback(now,{mediaTime:now/1000+k/10000,captureTime:now});
  check(mock.sent===count&&fingers.stats.inFlight===1,'Backlog generated more than one request');
  now+=410;respond(old,[pinch]);
  respond(old,[pinch]);
  check(!y.tether.held&&!fingers.cursor&&fingers.stats.late===1,'Late pinch reached the rig');
  frames(5,[open]);
  const current=send();
  respond(old,[pinch]);
  check(fingers.stats.inFlight===1,'Old reply retired a newer frame');
  respond(current,[pinch]);
  respond(current,[pinch]);
  check(!y.tether.held,'Single-frame pinch or duplicate reply grabbed');
  frames(5,[open]);
  const broken=structuredClone(open);broken[4].x=NaN;
  for(const bad of [[broken],[open.slice(0,18)],[open,open,open]]){
    respond(send(),bad);
    check(!fingers.cursor&&!y.tether.held,'Invalid landmarks reached gesture logic')
  }
  frames(4,[pinch]);
  check(!y.tether.held,'Re-entry already closed took a load');
  frames(5,[open]);
  const beforeCenter=send();fingers.center();respond(beforeCenter,[pinch]);
  check(!fingers.cursor&&!y.tether.held,'Pre-calibration reply crossed reset');
  frames(6,[open]);
  const second = hand(false, target.u>.5 ? .21 : .79, .47);
  frames(4,[second,open],0,['Right','Left']);
  check(Math.abs(fingers.digits.point.x-target.u)<.035,
        'Detector order changed the active hand');
  frames(4,[pinch,second],0,['Left','Right']);
  const load = y.tether.held;
  check(fingers.digits.index.pinch && load?.wallIndex != null, 'Pinch missed the panel');
  frames(6,[open]);
  check(y.tether.held===load && y.federal.lease(load).owner==='rig:2',
        'Short release should keep the panel on the digger');

  // Lose the hand mid-grip. A closed hand returning must not drop the load.
  frames(3,[pinch]);
  frames(11);
  check(!fingers.digits && y.tether.held===load, 'Lost hand left a stale grip');
  frames(17,[pinch]);
  frames(6,[open]);
  check(y.tether.held===load, 'Returning closed fired an unintended release');
  frames(18,[pinch]);
  frames(5,[open]);
  check(y.tether.held===load,'Holding a pinch too long dropped the panel');
  frames(3,[pinch]);
  const receiver=a.lane.target;
  check(receiver && !receiver.m,'No press to aim at');
  const px=(receiver.x-rect.left)/rect.width,py=(receiver.y-rect.top)/rect.height;
  function sweep(back=false){
    for(let j=1;j<=12;j++){
      const p=back?1-j/12:j/12;
      frames(1,[hand(true,target.u+(px-target.u)*p,target.v+(py-target.v)*p)]);
    }
  }
  sweep();
  check(a.lane.locked,'Aimed sweep did not lock');
  sweep(true);frames(8,[pinch]);
  check(!a.lane.locked,'Pulling back failed to cancel the pass');
  frames(5,[open]);
  check(y.tether.held===load,'Feint lost possession');
  frames(4,[pinch]);sweep();
  check(a.lane.locked,'Missing pass state before dropout');
  frames(1);frames(4,[open]);
  check(y.tether.held===load&&!a.lane.locked,'Loss committed a locked pass');
  frames(4,[pinch]);sweep();frames(6,[hand(false,px,py)]);
  check(!y.tether.held&&y.federal.lease(load).owner==='press','Opening after an aimed sweep failed');
  frames(10);
  y.pick(4);
  advance(2);
  const press = y.smasher;
  check(press.operator && !press.busy && press.count===1, 'Operator did not receive panel');
  frames(5,[open]);
  frames(4,[pinch]);
  check(press.busy, 'Press pinch failed');
  frames(5,[open]);
  advance(4);
  check(press.made===4, 'One panel should yield exactly four bricks');

  y.pick(2);advance(.1);
  frames(9);
  check(a.bet.pull(),'Second panel unavailable');
  advance(.1);
  const secondClosed=hand(true,target.u>.5?.21:.79,.47);
  frames(5,[open,secondClosed],0,['Left','Right']);
  check(y.tether.held,'Closed offhand on entry passed the load');
  frames(6,[second,open],0,['Right','Left']);
  frames(4,[open,secondClosed],0,['Left','Right']);
  check(!y.tether.held&&press.count===1,'Other hand did not send to the press');
  check(fingers.stats.invalid>=5&&fingers.stats.busySkips>=90,'Missing rejection counters');
  el('stopMotion').click();
  check(!mock.callback,'Frame callback leaked past stop');
  check(!fingers.active && worker.terminated && mock.recognizer.terminated && mock.stops===1,
        'Stop must release camera and vision worker');
  frames(2,[pinch],.15);
  check(!fingers.digits && !press.busy, 'Late worker reply restarted controls');
  mock.denied = true;
  await fingers.start('both');
  clearView();
  check(!fingers.active && mock.requests===2 && mock.workers.length===1,
        'Camera rejection left tracking active');
  y.pick(2);
  advance(.1);
  check(!press.operator, 'Manual controls unavailable after camera rejection');
  mock.denied=false;
  await fingers.start('both');
  await new Promise(r=>setTimeout(r,0));
  const next=mock.workers.at(-1),restarted=send();
  respond(restarted,[pinch]);
  check(fingers.stats.inFlight===1&&!fingers.cursor,'Old worker took over after restart');
  next.respond({data:{...restarted,head:null,hands:[open],sides:['Left']}});
  check(fingers.cursor&&!fingers.cursor.pinch,'New worker did not regain control');
  const stalled=send();
  now+=3800;
  await new Promise(r=>setTimeout(r,200));
  check(!fingers.active&&!mock.callback&&next.terminated&&mock.stops===2,'Stall did not shut down');
  next.respond({data:{...stalled,hands:[pinch]}});
  check(!fingers.cursor&&!y.tether.held,'Stalled input committed a gesture');
  return 'Rejected stale, duplicate, short, nonfinite and over-budget samples. Motion passed: lean, recenter, two hands, grip, recovery, feint, sweep, press, offhand pass, stop, denial';
}
"""


def main():
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv("CHROME_BIN"),
            args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"],
        )
        try:
            page = browser.new_page(viewport={"width": 1100, "height": 720})
            page.on("pageerror", lambda exc: errors.append(str(exc)))

            def reject_dialog(dialog):
                errors.append("Unexpected dialog " + dialog.message)
                dialog.dismiss()

            page.on("dialog", reject_dialog)
            page.route("https://**", lambda route: route.abort())
            page.add_init_script(MOCK)
            page.goto(GAME.as_uri() + "?rig=dig", wait_until="domcontentloaded")
            page.wait_for_function("!!window.yard", polling=100, timeout=30000)
            result = page.evaluate(CHECK)
            assert not errors, errors
            print(result)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
