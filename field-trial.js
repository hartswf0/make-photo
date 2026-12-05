import { openRecording } from './field-recording.js?v=d09a5bf7df97';
import { listenToGlass } from './field-water.js?v=f721d901b2aa';

const films = new Set(['train-film','tex-film','night-trailer','night-film','cyan-film','highland-film','threshold-trailer','threshold-film']);
const studies = new Set(['studio','inverse','heroes','maps','weave','splats','worldtext','city','machinima','donkey-study','audition','contact','video-studio','ensemble','bust','pipeline','pour','handoff','hidmo','sanctuary']);
const skipIntro = new Set(['night','ahiya','ahiya-demo','ahiya-arrival','threshold','jerikan','hybrid']);
const startControls = {zones:'#begin',monolith:'#start','field-plates':'#begin',meadow:'#s-begin',pass:'#s-begin',reef:'#begin'};
const primaryCanvas = {highlands:'#land',atlas:'#c',zones:'#world',monolith:'#world',night:'#view',ahiya:'#view',upback:'#c',billy:'#c',hackberry:'#c',yard:'#c',heist:'#stage',rail:'#stage',spam:'#stage',racers:'#stage',mars:'#c',reef:'#glCanvas',weave:'#stage-wrap canvas',stage:'#canvas-wrap canvas'};
// These native games require WebGL. Keep software-rendered games and document-based studies playable.
const gpuWorlds=new Set(['zones','monolith','upback','billy','hackberry','yard','rail','heist','spam','racers','train-film','road','night','ahiya','ahiya-arrival','threshold','jerikan','hybrid','field-plates','meadow','pass','reef']);
let graphics;
function hasGraphics() {
  if(graphics!==undefined)return graphics;
  try {
    const probe=document.createElement('canvas');
    const gl=probe.getContext('webgl2') || probe.getContext('webgl');
    graphics=Boolean(gl);gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {graphics=false;}
  return graphics;
}
const id = name => document.getElementById(name);

export function trialLabel(row) {
  if (!row || row.key==='bible') return '';
  if (films.has(row.key)) return 'Watch here';
  if (row.key==='train-seeds' || row.key==='ledger') return 'Open here';
  if (studies.has(row.key)) return 'Try study';
  return 'Look around';
}
function findSurface(doc,key) {
  let winner=null, largest=0;
  const preferred=primaryCanvas[key] && doc.querySelector(primaryCanvas[key]);
  for(const el of preferred ? [preferred,...doc.querySelectorAll('canvas,video')] : doc.querySelectorAll('canvas,video')) {
    const rect=el.getBoundingClientRect();
    if(rect.width<110 || rect.height<70 || !el.getClientRects().length)continue;
    if(el.tagName==='VIDEO' && el.readyState<2)continue;
    if(el.tagName==='CANVAS' && (el.width<10 || el.height<10))continue;
    const style=doc.defaultView.getComputedStyle(el);
    if(style.visibility==='hidden' || Number(style.opacity)===0 || rect.bottom<=0 || rect.right<=0 || rect.left>=doc.documentElement.clientWidth || rect.top>=doc.documentElement.clientHeight)continue;
    if(el===preferred)return el;
    if(rect.width*rect.height>largest){largest=rect.width*rect.height;winner=el;}
  }
  return winner;
}

// Sample just after the world's renderer. Some WebGL worlds clear their buffer after presenting it.
async function photograph(world,source,valid) {
  const output=document.createElement('canvas'),probe=document.createElement('canvas');
  const iw=source.videoWidth||source.width,ih=source.videoHeight||source.height;
  const scale=Math.min(1,1900/Math.max(iw,ih));
  output.width=Math.max(1,Math.round(iw*scale));output.height=Math.max(1,Math.round(ih*scale));
  probe.width=12;probe.height=8;
  const g=output.getContext('2d'), measure=probe.getContext('2d',{willReadFrequently:true});
  return new Promise((resolve,reject)=>{
    let count=0,raf=0,finished=false;
    const timeout=setTimeout(()=>finish(null),1400);
    function finish(image) {
      if(finished)return;
      finished=true;clearTimeout(timeout);world.cancelAnimationFrame(raf);
      if(image)resolve(image);else reject(Error('No readable game frame'));
    }
    function sample() {
      if(!valid())return finish(null);
      try {
        g.clearRect(0,0,output.width,output.height);g.drawImage(source,0,0,output.width,output.height);
        measure.drawImage(output,0,0,12,8);
        const p=measure.getImageData(0,0,12,8).data;
        for(let i=0;i<p.length;i+=4)if(p[i+3]>20 && p[i]+p[i+1]+p[i+2]>12)return finish(output);
      } catch {return finish(null);}
      if(++count>=12)return finish(null);
      raf=world.requestAnimationFrame(sample);
    }
    raf=world.requestAnimationFrame(sample);
  });
}

export function mountTrial({glass,sound,openCamera,changed,resolveWorld}) {
  const dialog=id('field-trial'),mount=id('trial-frame'),plate=id('trial-plate'),message=id('trial-message'),retry=id('trial-retry');
  let frame=null, doc=null, row=null, here=null, cleanup=null, watch=0, bootWatch=0, boundDoc=null, timeout=0, generation=0, source=null, restorePhoto=null;
  let from='',owned=false,ignoreReturn='',returnTo=null,started=false,recording=false;

  function say(text,canRetry=false) {
    id('trial-status').textContent=text;message.hidden=!text;retry.hidden=!canRetry;
  }
  function stopFrame() {
    generation++;clearTimeout(timeout);clearInterval(watch);clearInterval(bootWatch);boundDoc=null;
    cleanup?.();cleanup=null;
    try { if(doc?.pointerLockElement)doc.exitPointerLock(); } catch {}
    if(restorePhoto){restorePhoto();restorePhoto=null;}
    frame?.remove();frame=null;doc=null;source=null;
    delete dialog.dataset.ready;
    recording=false;glass.setTrial(false);plate.hidden=true;plate.disabled=false;
  }
  function discover() {
    if(!doc || !row || restorePhoto)return;
    if(!source?.isConnected)source=findSurface(doc,here.key);
    if(source)glass.sampleFrom(source);
    plate.hidden=!source;
  }
  function loaded(f,ticket) {
    if(f!==frame || generation!==ticket || (boundDoc && boundDoc===f.contentDocument))return;
    cleanup?.();cleanup=null;source=null;plate.hidden=true;clearInterval(watch);
    let win;
    try {win=f.contentWindow;doc=f.contentDocument;} catch {doc=null;}
    if(!doc || !win) {
      say('Open this view in its own page.',true);return;
    }
    if(doc.location.href==='about:blank')return;
    if (/404|page not found/i.test(doc.title) && !doc.querySelector('canvas,video')) {
      say('This world could not load.',true);return;
    }
    if(doc.getElementById('world-list')){leave();return;}
    boundDoc=doc;clearTimeout(timeout);clearInterval(bootWatch);
    here=resolveWorld(doc.location.href) || row;
    id('trial-title').textContent=here.title;
    id('trial-enter').href=here.link.href;
    id('trial-enter').textContent=films.has(here.key)?'Open film':studies.has(here.key)?'Open study':'Open full page';
    // Use the native start action and the game's default loadout.
    if(!started) {
      const button=startControls[row.key] && doc.querySelector(startControls[row.key]);
      try {
        if(button && !button.disabled)button.click();
        if(row.key==='racers' && win.canRacers?.state?.phase!=='race')win.canRacers?.begin?.();
      } catch {}
      started=true;
    }
    dialog.dataset.ready='true';glass.setTrial(true);say('');
    const abort=new AbortController();
    const unbind=listenToGlass(doc,{
      point:e=>{const rect=f.getBoundingClientRect();return {x:rect.x+e.clientX,y:rect.y+e.clientY};},
      accept:target=>!target.closest?.('a,button,summary,input,select,textarea,[role=button]'),
      stamp:true,wake:sound.wake,water:glass,wipe:glass.wipe
    });
    doc.addEventListener('keydown',e=>{
      if(e.key==='Escape' && !e.repeat) {e.preventDefault();e.stopImmediatePropagation();leave();}
    },{capture:true,signal:abort.signal});
    cleanup=()=>{abort.abort();unbind();};
    // Keep keyboard movement in the world. Touch and pointer input pass to its native canvas.
    f.focus({preventScroll:true});
    discover();watch=setInterval(discover,950);
  }
  function load() {
    if(!row)return;
    stopFrame();started=false;
    const ticket=generation;
    if(gpuWorlds.has(row.key) && !hasGraphics()) {
      recording=true;say('Opening '+row.title+'…');
      const unbind=listenToGlass(mount,{
        point:e=>({x:e.clientX,y:e.clientY}),accept:()=>true,
        stamp:true,wake:sound.wake,water:glass,wipe:glass.wipe
      });
      const close=openRecording(mount,row,!glass.paused,view=>{
        if(ticket!==generation)return;
        if(!source){
          source=view;dialog.dataset.ready='true';glass.setTrial(true);
          view.focus({preventScroll:true});plate.hidden=false;
          say((row.clip && !glass.paused?'Field recording':'Field photograph')+' · drag to reframe');
        }
        glass.sampleFrom(view);
      },()=>say('This recording could not load.',true));
      cleanup=()=>{unbind();close();};return;
    }
    const f=document.createElement('iframe');
    frame=f;f.title=row.title+' · in-place session';
    f.allow='fullscreen; gamepad';f.allowFullscreen=true;
    const url=new URL(row.link.href);
    if(skipIntro.has(row.key))url.searchParams.set('skipIntro','1');
    say('Opening '+row.title+'…');
    f.addEventListener('load',()=>loaded(f,ticket));
    f.addEventListener('error',()=>{if(frame===f)say('This world could not load.',true);});
    timeout=setTimeout(()=>{if(frame===f&&!dialog.hasAttribute('data-ready'))say('Still opening '+row.title+'…',true);},12000);
    f.src=url.href;mount.replaceChildren(f);
    // A world's controls can be ready while optional sound and artwork are still downloading.
    bootWatch=setInterval(()=>{
      if(f!==frame)return;
      try {
        const win=f.contentWindow, page=f.contentDocument;
        if(!page || page.URL==='about:blank')return;
        const ready=page.readyState==='complete' || win.performance.getEntriesByType('navigation')[0]?.domContentLoadedEventEnd>0;
        if(ready || win.__HIGHLAND_EXPOSURE__)loaded(f,ticket);
      } catch {}
    },110);
  }
  function open(next,trigger,route=true) {
    if(!trialLabel(next) || dialog.open)return;
    row=here=next;returnTo=trigger;ignoreReturn='';
    const u=new URL(location.href);from=u.href;owned=route && u.hash!=='#play';
    if(owned){u.hash='play';history.pushState({...history.state,fieldTrial:true},'',u);}
    id('trial-title').textContent=row.title;
    id('trial-enter').href=row.link.href;id('trial-enter').textContent=films.has(row.key)?'Open film':studies.has(row.key)?'Open study':'Open full page';
    document.documentElement.classList.add('trial-open');
    dialog.showModal();changed();sound.setWorld(true);load();
  }
  function leave(navigate=true) {
    if(!row)return;
    const backTo=from,back=owned && navigate && history.state?.fieldTrial && location.hash==='#play';
    if(restorePhoto && id('camera').open)id('camera').close();
    row=here=null;stopFrame();
    document.documentElement.classList.remove('trial-open');
    if(dialog.open)dialog.close();
    say('');sound.setWorld(false);changed();
    returnTo?.focus({preventScroll:true});returnTo=null;
    if(back){ignoreReturn=backTo;history.back();}
    else if(navigate && location.hash==='#play'){
      const u=new URL(location.href);u.hash='';history.replaceState(null,'',u);
    }
    owned=false;
  }
  function historyChanged() {
    if(row && location.hash!=='#play') {
      const same=from.split('#')[0]===location.href.split('#')[0];
      leave(false);return same;
    }
    if(!row && ignoreReturn===location.href){ignoreReturn='';return true;}
    ignoreReturn='';return false;
  }
  plate.addEventListener('click',async()=>{
    if(!row || !source || plate.disabled)return;
    const ticket=generation;
    plate.disabled=true;
    try {
      if(doc?.pointerLockElement)doc.exitPointerLock();
      const image=await photograph(frame?.contentWindow || window,source,()=>generation===ticket && dialog.open);
      if(generation!==ticket)return;
      glass.setTrial(false);restorePhoto=glass.holdPhoto(image);
      say('');openCamera(plate);
    } catch {if(generation===ticket)say('This view could not be photographed.');}
    finally {if(generation===ticket)plate.disabled=false;}
  });
  function resumePhoto() {
    if(!restorePhoto)return;
    restorePhoto();restorePhoto=null;glass.setTrial(true);if(recording)glass.sampleFrom(source);else discover();
  }
  id('leave-trial').addEventListener('click',()=>leave());
  retry.addEventListener('click',load);
  dialog.addEventListener('cancel',e=>{e.preventDefault();leave();});
  dialog.addEventListener('close',()=>{if(!dialog.open && row)leave();});
  return {open,leave,historyChanged,resumePhoto,get active(){return Boolean(row);},get world(){return here;},get recording(){return recording;},get holding(){return Boolean(restorePhoto);}};
}
