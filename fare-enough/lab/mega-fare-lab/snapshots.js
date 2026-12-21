// Shared by the lab, CARVE and Up Back. Only load screenshots until Run is requested.
const Snapshots = (() => {
 const escapeText = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
 const label = i => i ? 'B' : 'A';
 function frame(item,i) {
  const name=escapeText(item.name);
  return `<button class="still-frame" data-inspect="${i}" aria-label="Enlarge ${name}">
    <img src="${escapeText(item.img)}" alt="${name} screenshot" fetchpriority="high">
    <svg viewBox="0 0 20 20" width="22" height="22" aria-hidden="true"><path d="M3 8V3h5m4 0h5v5M3 12v5h5m4 0h5v-5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>`;
 }
 function stepper(position,total,i) {
  const arrow=(d,caption)=>`<button data-step="${d}" data-side="${i}" aria-label="${d<0?'Previous':'Next'} version ${label(i)}">${caption}</button>`;
  return `<div class="stepper">${arrow(-1,'‹')}<strong>${position+1} / ${total}</strong>${arrow(1,'›')}</div>`;
 }
 const tools = '<div class="inspect-tools"><button data-inspect="split">Enlarge pair</button><button data-inspect="wipe"><svg width="20" height="18" viewBox="0 0 20 18" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M10 0v18M7 3H1v12h6m6-12h6v12h-6M6 6 3 9l3 3m8-6 3 3-3 3"/></svg>Slide A / B</button></div>';
 function bind(container,items,change) {
  container.addEventListener('click',e=>{
   const el=e.target.closest('[data-inspect],[data-step]');
   if(!el)return;
   if(el.hasAttribute('data-step')) change(+el.dataset.side,+el.dataset.step);
   else inspect(items(),el.dataset.inspect);
  });
 }
 function next(list,pair,i,dir) {
  let pos=list.indexOf(pair[i]);
  do {pos=(pos+dir+list.length)%list.length} while(list[pos]===pair[1-i]);
  return list[pos];
 }
 function inspect(items,initial) {
  const box=document.createElement('dialog');
  box.className='inspection';
  box.setAttribute('aria-label','Compare screenshots');
  const names=items.map(r=>escapeText(r.name));
  const tabs=[['split','Side by side'],['wipe','Slide'],['0','A'],['1','B']];
  box.innerHTML=`<div class="inspect-head"><div class="inspect-tabs">${tabs.map(([key,title])=>'<button data-mode="'+key+'">'+title+'</button>').join('')}</div>
   <button class="dismiss" aria-label="Close screenshots">×</button></div>
   <div class="inspect-names">${names.map((name,i)=>'<b>'+label(i)+' · '+name+'</b>').join('')}</div>
   <div class="stage"><div class="prints">${items.map((r,i)=>'<div><img draggable="false" alt="'+names[i]+'" src="'+escapeText(r.img)+'"></div>').join('')}
   <div class="seam"></div><input type="range" aria-label="Reveal screenshot A" value="50" min="0" max="100"></div></div>
   <div class="inspect-foot"><span></span><button class="zoom">2× zoom</button></div>`;
  const prints=box.querySelector('.prints'),range=box.querySelector('input'),zoom=box.querySelector('.zoom');
  let mode, enlarged=false,x=0,y=0,drag;
  function paint(){
   prints.style.setProperty('--crop',range.value+'%');
   prints.style.setProperty('--dx',x+'%');
   prints.style.setProperty('--dy',y+'%');
   prints.style.setProperty('--scale',enlarged?2:1);
   box.classList.toggle('magnified',enlarged);
   zoom.textContent=enlarged?'Fit':'2× zoom';
   box.querySelector('.inspect-foot span').textContent=mode==='wipe'?'Drag the divider':enlarged?'Drag to pan':'Select A or B for a full view';
  }
  function setMode(key){
   mode=key;box.dataset.mode=key;
   for(const el of box.querySelectorAll('[data-mode]')) el.setAttribute('aria-pressed',el.dataset.mode===key);
   range.hidden=mode!=='wipe';
   zoom.hidden=mode==='wipe';
   if(mode==='wipe'){x=y=0;enlarged=false}
   paint();
  }
  function resize(){
   const area=box.querySelector('.stage');
   prints.style.width=Math.min(area.clientWidth,area.clientHeight*(mode==='split'?32:16)/9)+'px';
  }
  range.oninput=paint;
  // Accept a drag anywhere on the image, even away from the handle.
  function reveal(e){
   const rect=range.getBoundingClientRect();
   range.value=Math.round(100*(e.clientX-rect.left)/rect.width);
   paint();
  }
  range.onpointerdown=e=>{
   e.preventDefault();
   range.setPointerCapture(e.pointerId);
   reveal(e);
  };
  range.onpointermove=e=>{if(range.hasPointerCapture(e.pointerId))reveal(e)};
  const clamp=v=>Math.min(50,Math.max(-50,v));
  prints.onpointerdown=e=>{
   if(!enlarged)return;
   drag={id:e.pointerId,left:e.clientX,top:e.clientY,x,y};
   prints.setPointerCapture(e.pointerId);
  };
  prints.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId)return;
   x=clamp(drag.x+(e.clientX-drag.left)*100*(mode==='split'?2:1)/prints.clientWidth);
   y=clamp(drag.y+(e.clientY-drag.top)*100/prints.clientHeight);
   paint();
  };
  prints.onlostpointercapture=()=>drag=null;
  zoom.onclick=()=>{enlarged=!enlarged;x=y=0;paint()};
  box.querySelector('.dismiss').onclick=()=>box.close();
  box.querySelectorAll('[data-mode]').forEach(el=>el.onclick=()=>{setMode(el.dataset.mode);resize()});
  document.body.append(box);
  const observer=new ResizeObserver(resize);
  observer.observe(box.querySelector('.stage'));
  const close=()=>box.close();
  window.addEventListener('hashchange',close);
  box.onclose=()=>{observer.disconnect();window.removeEventListener('hashchange',close);box.remove()};
  setMode(initial);
  box.showModal();resize();
  box.querySelector('[aria-pressed=true]').focus({preventScroll:true});
 }
 return {frame,stepper,tools,bind,next};
})();
