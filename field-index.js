import { mountWaterSound } from './field-sound.js?v=bac48c4e1712';
import { listenToGlass } from './field-water.js?v=f721d901b2aa';
import { mountTrial, trialLabel } from './field-trial.js?v=43fc8ad02ecb';
import { mountFeed } from './field-feed.js?v=38b6f69afc07';
import { mountCamera } from './field-camera.js?v=bb8dff939486';
import { mountFieldGlass } from './field-glass.js?v=cf68ffec2247';

const id = key => document.getElementById(key);
const host = id('field-view'), levels = id('levels'), list = id('world-list');
const find = id('find'), lens = id('lens'), query = id('query'), group = id('group');
const order = id('order'), field = id('date-key'), from = id('date-from'), through = id('date-to');
const shader = id('print-look'), compare = id('compare'), opener = id('make-plate');
const screening = id('screening'), description = id('scene-description');
const normalize = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const rows = Array.from(list.children, li => {
  const link = li.querySelector('a'), title = link.querySelector('strong').textContent, d = li.dataset;
  const collection = Array.from(group.options).find(option => option.value === d.family)?.textContent;
  const text = normalize([title, d.caption, d.alias, d.canonical, d.note, d.family, collection].join(' '));
  return { ...d, li, link, title, text, detail:link.querySelector('small').textContent, time: li.querySelector('time') };
});
for (const {li} of rows) delete li.dataset.current;
const years = new Set(rows.flatMap(r => [r.added.slice(0,4), r.updated.slice(0,4)]));
const shortDate = new Intl.DateTimeFormat('en-US', { month:'short', day:'2-digit', timeZone:'UTC' });
const monthNames = Array.from({length:12}, (_,m) => new Intl.DateTimeFormat('en-US',{month:'long',timeZone:'UTC'}).format(Date.UTC(2020,m)).toLowerCase());
const sound = mountWaterSound(id('water-sound'),id('water-touch'));
const glass = mountFieldGlass(host,sound.note);
const tryButton = id('try-world');
const reduction = matchMedia('(prefers-reduced-motion: reduce)');
const limited = navigator.connection?.saveData;
let moving = !reduction.matches && !limited, motionChosen = false, focus = 'glass', look = 'raw', comparing = false;
let selected = null, visible = [], centers = [], sight = 0, lastTop = 0, pendingFrame = 0, restoring = false;
let landingCamera = false, inCamera = false, camera, feed, trial;

function save(replace = true) {
  if (restoring) return;
  const u = new URL(location.href);
  const values = { plate:selected && selected !== rows[0] ? selected.key : '', q:query.value.trim(), group:group.value,
    sort:order.value === 'worlds' ? '' : order.value, view:order.value === 'worlds' ? '' : 'dates',
    field:field.value === 'added' ? '' : field.value, from:from.value, to:through.value,
    look:look === 'raw' ? '' : look, compare:comparing ? '1' : '', focus:focus === 'glass' ? '' : focus };
  for (const [key,value] of Object.entries(values)) {
    if (value) u.searchParams.set(key,value); else u.searchParams.delete(key);
  }
  if (u.href !== location.href) history[replace ? 'replaceState' : 'pushState'](null,'',u);
}

function suspend() { feed.suspend(inCamera || screening.open || document.hidden,Boolean(trial?.active)); }
function session() {
  const place = trial?.holding ? trial.world : selected;
  return { title:place?.title, key:place?.key, caption:trial?.holding?(place?.caption?place.caption+' · '+(place.panorama?'360° film':'field clip'):(place?.title||'')):(place?.caption || place?.title),
    entry:place?.link.href, action:'Enter ' + place?.title, focus, comparing:trial?.holding?false:comparing, ready:trial?.holding || feed.ready,
    pair:place?.pairCaption, look:trial?.holding?'As captured':shader.selectedOptions[0].textContent };
}
camera = mountCamera(glass,session,on => {
  inCamera = on;
  if (!on) trial?.resumePhoto();
  suspend();
  if (!on && location.hash === '#camera') {
    const u = new URL(location.href); u.hash = ''; history.replaceState(null,'',u);
  }
});
feed = mountFeed(host,glass,state => {
  opener.disabled = !state.ready;
  if (state.failed && selected) {
    selected.link.querySelector('small').textContent = 'Preview unavailable';
    description.textContent = 'Preview unavailable. Enter ' + selected.title + ' through its name.';
  }
  if (!state.ready || !selected) return;
  if (state.look !== look || comparing !== state.compare) {
    look = state.look; comparing = state.compare; shader.value = look;
    compare.setAttribute('aria-pressed',String(comparing)); save();
  }
  description.textContent = [selected.title, selected.caption, comparing ? selected.pairCaption : ''].filter(Boolean).join(' · ');
  if (landingCamera) { landingCamera = false; camera.open(); }
});
trial = mountTrial({glass,sound,feed,openCamera:button=>camera.open(button),changed:suspend});
function enterTrial(route=true) {
  if(!selected || inCamera || screening.open || !trialLabel(selected)) return;
  find.open=false;lens.open=false;
  trial.open(selected,tryButton,route);
}
tryButton.addEventListener('click',e=>{
  if(e.defaultPrevented || performance.now()<blockClickUntil)return;
  sound.wake();enterTrial();
});
listenToGlass(levels,{
  point:e=>({x:e.clientX,y:e.clientY}),accept:t=>!trial.active && !t.closest('button,input,select,summary'),
  hold:()=>{ if(!find.open && !lens.open && !inCamera){blockClickUntil=performance.now()+350;drag=null;touch=null;enterTrial();} },
  wake:sound.wake,water:glass
});
function setFocus(value) {
  focus = value; glass.setFocus(value);
  for (const b of document.querySelectorAll('[data-set-focus]')) b.setAttribute('aria-pressed',String(b.dataset.setFocus === value));
  camera.position();
}
function setMotion(value) {
  moving = value; glass.setPaused(!value); feed.setMotion(value);
  id('motion-state').textContent = value ? 'on' : 'off';
  id('motion').setAttribute('aria-pressed', String(value));
}
function select(row, immediate = false, force = false) {
  if (selected === row && !force) return;
  if (selected) {
    selected.link.querySelector('small').textContent = selected.detail;
    delete selected.li.dataset.current;
    selected.link.removeAttribute('aria-current');
  }
  selected = row;
  if (row) {
    row.li.dataset.current = 'true';
    row.link.setAttribute('aria-current','true');
  }
  const label=trialLabel(row);
  tryButton.hidden=!label;
  if(label){
    tryButton.textContent=label;tryButton.setAttribute('aria-label',label+' · '+row.title);
    row.li.append(tryButton);
  }
  compare.hidden = !row?.pair;
  if (!row?.pair) comparing = false;
  compare.setAttribute('aria-pressed',String(comparing));
  lens.querySelector('.play-film').hidden = row?.source !== 'music-video.html';
  const map = id('map-link');
  map.href = row?.map ? './atlas/?level=' + encodeURIComponent(row.map) : './atlas/';
  map.setAttribute('aria-label',row?.mapName ? 'Show ' + row.mapName + ' on the Archipelago map' : 'Open the Archipelago map');
  if (row) id('plates').dataset.scene = row.key;
  else { delete id('plates').dataset.scene; description.textContent = ''; }
  if(centers.length && visible.length)measure();
  feed.show(row,look,comparing,immediate);
}

function searchParts(value) {
  const dates = [];
  let text = normalize(value).replace(/,/g, ' ');
  text = text.replace(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g, (_, m, d, y) => {
    dates.push(y + '-' + m.padStart(2,'0') + '-' + d.padStart(2,'0')); return ' ';
  });
  text = text.replace(/\b(\d{4}(?:-\d{2}(?:-\d{2})?)?)\b/g, (match, iso) => {
    if (iso.length === 4 && !years.has(iso)) return match;
    dates.push(iso); return ' ';
  });
  text = text.replace(/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b\.?(?:\s+(\d{1,2})(?:st|nd|rd|th)?\b)?/g, (_, name, day) => {
    const m = monthNames.findIndex(n => n.slice(0,3) === name.slice(0,3)) + 1;
    dates.push('-' + String(m).padStart(2,'0') + (day ? '-' + day.padStart(2,'0') : '')); return ' ';
  });
  return { dates, words:text.trim().split(/\s+/).filter(Boolean) };
}
function measure() {
  const top = levels.getBoundingClientRect().top, scroll = levels.scrollTop;
  centers = visible.map(row => {
    const r = row.li.getBoundingClientRect(); return r.top - top + scroll + r.height / 2;
  });
  sight = parseFloat(getComputedStyle(list).paddingTop) + parseFloat(getComputedStyle(rows[0].link).minHeight) / 2;
}
function centerAt(i, smooth = false) {
  if (!visible[i]) return;
  const top = Math.max(0,centers[i] - sight);
  levels.scrollTo({ top, behavior:smooth && moving ? 'smooth' : 'instant' });
  if (!smooth || !moving) lastTop = levels.scrollTop;
}
function render(key, force = false) {
  const dateKey = field.value, invalid = Boolean(from.value && through.value && from.value > through.value);
  from.setAttribute('aria-invalid',String(invalid)); through.setAttribute('aria-invalid',String(invalid));
  const { dates, words } = searchParts(query.value);
  visible = rows.filter(r => {
    const day = r[dateKey];
    return !invalid && (!group.value || r.family === group.value) && (!from.value || day >= from.value) &&
      (!through.value || day <= through.value) && words.every(w => r.text.includes(w)) &&
      dates.every(d => d[0] === '-' ? day.slice(4).startsWith(d) : day.startsWith(d));
  });
  if (order.value !== 'worlds') {
    const sign = order.value === 'newest' ? -1 : 1;
    visible.sort((a,b) => sign * a[dateKey].localeCompare(b[dateKey]));
  }
  const hits = new Set(visible), fragment = document.createDocumentFragment();
  for (const row of [...visible, ...rows.filter(r => !hits.has(r))]) {
    row.li.hidden = !hits.has(row);
    if (hits.has(row)) {
      row.time.dateTime = row[dateKey];
      row.time.textContent = shortDate.format(new Date(row[dateKey] + 'T12:00:00Z'));
    }
    fragment.append(row.li);
  }
  list.append(fragment);
  levels.classList.toggle('ordered',order.value !== 'worlds');
  list.hidden = !visible.length; id('empty').hidden = Boolean(visible.length);
  id('status').textContent = invalid ? 'End precedes start' : visible.length + (visible.length === 1 ? ' entry' : ' entries');
  id('clear-filters').hidden = !(query.value || group.value || order.value !== 'worlds' || from.value || through.value || field.value !== 'added');
  const chosen = visible.find(r => r.key === key) || visible[0] || null;
  select(chosen,true,force);
  if (chosen) { measure(); centerAt(visible.indexOf(chosen)); }
  else { centers = []; levels.scrollTop = 0; }
}
function restore() {
  restoring = true;
  const p = new URL(location.href).searchParams;
  query.value = p.get('q') || '';
  group.value = [...group.options].some(o => o.value === p.get('group')) ? p.get('group') : '';
  order.value = ['newest','oldest'].includes(p.get('sort')) ? p.get('sort') : p.get('view') === 'dates' ? 'newest' : 'worlds';
  field.value = p.get('field') === 'updated' ? 'updated' : 'added';
  from.value = p.get('from') || ''; through.value = p.get('to') || '';
  id('date-panel').open = Boolean(from.value || through.value || field.value === 'updated');
  shader.value = [...shader.options].some(o => o.value === p.get('look')) ? p.get('look') : 'raw';
  look = shader.value; comparing = p.get('compare') === '1';
  setFocus(p.get('focus') === 'place' ? 'place' : 'glass');
  landingCamera = location.hash === '#camera';
  render(p.get('plate') || (look !== 'raw' || comparing ? 'night' : ''),true);
  restoring = false;
  if(location.hash==='#play'){
    if(trialLabel(selected))enterTrial(false);
    else {const u=new URL(location.href);u.hash='';history.replaceState(null,'',u);}
  }
}

let sweep = null, touch = null, blockClickUntil = 0;
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
function trail(dy) {
  if (!dy || !moving || touch || drag?.moved || find.open || lens.open || inCamera) return;
  const w = glass.width, h = glass.height, now = performance.now(), dir = Math.sign(dy);
  if (!sweep || now - sweep.time > 235 || sweep.dir !== dir || sweep.distance >= h*.82) {
    const start = dir > 0 ? .13 : .87;
    sweep = { dir, distance:0, time:now, x:w*start, y:h*.58 };
  }
  sweep.distance += Math.abs(dy); sweep.time = now;
  const t = clamp(sweep.distance / (h*.82),0,1);
  const x = w * (dir > 0 ? .13+.74*t : .87-.74*t);
  const y = h * (.58 - .22*Math.sin(t*Math.PI) + .024*Math.sin(t*Math.PI*2));
  glass.wipe(sweep.x,sweep.y,x,y,.86);
  sweep.x = x; sweep.y = y;
}
function turnPreview(dx,dy) {
  const gain=2/Math.max(240,Math.min(levels.clientWidth,levels.clientHeight));
  feed.turn(-dx*gain,dy*gain);
}
function trackSideways(start, dx) {
  if (start < 0) return;
  const end = clamp(start + (dx < 0 ? 1 : -1), 0, visible.length-1);
  const fraction = Math.min(1, Math.abs(dx)/Math.min(180,levels.clientWidth*.44));
  levels.scrollTop = centers[start] + (centers[end]-centers[start])*fraction - sight;
}
function finishSideways(start, dx) {
  if (start < 0) return;
  const i = clamp(start + (Math.abs(dx)>55 ? (dx<0 ? 1 : -1) : 0),0,visible.length-1);
  centerAt(i); select(visible[i]); save();
}
function onScroll() {
  pendingFrame = 0;
  const y = levels.scrollTop;
  trail(y-lastTop); lastTop = y;
  if (!centers.length) return;
  const aim = y + sight;
  let a = 0, b = centers.length - 1;
  while (a < b) {
    const mid = (a+b) >> 1;
    if (aim > (centers[mid]+centers[mid+1])/2) a = mid+1; else b = mid;
  }
  if (selected !== visible[a]) { select(visible[a]); save(); }
}
levels.addEventListener('scroll',() => { if (!pendingFrame) pendingFrame = requestAnimationFrame(onScroll); },{passive:true});
levels.addEventListener('touchstart',e => {
  if (e.touches.length !== 1) { touch = null; return; }
  const t = e.touches[0];
  touch = { id:t.identifier, x:t.clientX, y:t.clientY, firstX:t.clientX, firstY:t.clientY, panorama:feed.canTurn, start:visible.indexOf(selected) };
},{passive:true});
levels.addEventListener('touchmove',e => {
  if (!touch || e.touches.length !== 1) { touch = null; return; }
  const t = e.touches[0]; if (t.identifier !== touch.id) return;
  if (moving) glass.wipe(touch.x,touch.y,t.clientX,t.clientY,1);
  const dx = t.clientX-touch.firstX, dy = t.clientY-touch.firstY;
  if (touch.horizontal || (Math.abs(dx)>12 && Math.abs(dx)>Math.abs(dy)*1.55)) {
    touch.horizontal = true;
    if (touch.panorama) turnPreview(t.clientX-touch.x,t.clientY-touch.y);
    else trackSideways(touch.start,dx);
  }
  touch.x = t.clientX; touch.y = t.clientY;
},{passive:true});
levels.addEventListener('touchend',e => {
  if (!touch) return;
  const t = Array.from(e.changedTouches).find(t => t.identifier === touch.id);
  const dx = (t?.clientX ?? touch.x) - touch.firstX, dy = (t?.clientY ?? touch.y) - touch.firstY;
  if (touch.horizontal || (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)*1.55)) {
    blockClickUntil = performance.now()+320;
    if (!touch.panorama) finishSideways(touch.start,dx);
  }
  touch = null;
},{passive:true});
levels.addEventListener('touchcancel',() => { touch = null; },{passive:true});
levels.addEventListener('click',e => { if (performance.now() < blockClickUntil) e.preventDefault(); },true);
let drag = null;
levels.addEventListener('pointerdown',e => {
  if (e.pointerType === 'touch' || e.button !== 0 || !e.isPrimary) return;
  drag = { id:e.pointerId, firstX:e.clientX, firstY:e.clientY, x:e.clientX, y:e.clientY,
    startTop:levels.scrollTop, panorama:feed.canTurn, start:visible.indexOf(selected), moved:false };
});
levels.addEventListener('pointermove',e => {
  if (!drag || drag.id !== e.pointerId || !(e.buttons & 1)) return;
  const dx = e.clientX-drag.firstX, dy = e.clientY-drag.firstY;
  if (!drag.moved && Math.hypot(dx,dy) < 7) return;
  if (!drag.moved) {
    drag.moved = true; drag.vertical = Math.abs(dy) > Math.abs(dx);
    levels.setPointerCapture(e.pointerId); levels.classList.add('wiping');
    window.getSelection()?.removeAllRanges();
  }
  if (moving) glass.wipe(drag.x,drag.y,e.clientX,e.clientY,1);
  if (drag.vertical) levels.scrollTop = drag.startTop - dy;
  else if (drag.panorama) turnPreview(e.clientX-drag.x,e.clientY-drag.y);
  else trackSideways(drag.start,dx);
  drag.x = e.clientX; drag.y = e.clientY;
  e.preventDefault();
});
function endDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = drag.x-drag.firstX;
  if (drag.moved && e.type === 'pointerup') {
    blockClickUntil = performance.now()+190;
    if (!drag.vertical && !drag.panorama) finishSideways(drag.start,dx);
  }
  drag = null; levels.classList.remove('wiping');
}
levels.addEventListener('pointerup',endDrag);
levels.addEventListener('pointercancel',endDrag);
levels.addEventListener('lostpointercapture',endDrag);
levels.addEventListener('selectstart',e => {if (drag) e.preventDefault();});
levels.addEventListener('keydown',e => {
  if (e.altKey || e.ctrlKey || e.metaKey || !visible.length) return;
  const i = visible.indexOf(selected);
  const keys = {ArrowDown:i+1,ArrowUp:i-1,Home:0,End:visible.length-1};
  if (!(e.key in keys)) return;
  e.preventDefault();
  const next = clamp(keys[e.key],0,visible.length-1);
  visible[next].link.focus({preventScroll:true}); centerAt(next);
  select(visible[next]); save();
});
// Ordinary taps look through the glass. The full expedition is an explicit link in the viewfinder.
list.addEventListener('click',e=>{
  if(e.defaultPrevented || e.button!==0 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey)return;
  const link=e.target.closest('.world-link');
  if(!link)return;
  const index=visible.findIndex(r=>r.link===link),next=visible[index];
  if(!trialLabel(next))return;
  e.preventDefault();
  if(selected!==next){select(next,true);centerAt(index);save();}
  sound.wake();enterTrial();
});
list.addEventListener('focusin',e => {
  if (!e.target.matches('.world-link:focus-visible')) return;
  const i = visible.findIndex(r => r.link === e.target);
  if (i !== -1) { centerAt(i); select(visible[i]); save(); }
});
function reflow() {
  if (!visible.length) return;
  measure(); centerAt(visible.indexOf(selected));
}
new ResizeObserver(reflow).observe(levels);
document.fonts?.ready.then(reflow);
window.addEventListener('popstate',()=>{if(!trial.historyChanged())restore();});

function filterChanged() { render(); save(); }
query.addEventListener('input',filterChanged);
for (const control of [group,order,field,from,through]) control.addEventListener('change',filterChanged);
function resetFilters() { id('filters').reset(); id('date-panel').open = false; filterChanged(); }
id('clear-filters').addEventListener('click',() => { resetFilters(); query.focus(); });
id('clear-empty').addEventListener('click',() => { resetFilters(); levels.focus(); });
id('filters').addEventListener('submit',e => {
  e.preventDefault(); find.open = false;
  (selected?.link || levels).focus({preventScroll:true});
});
for (const menu of [find,lens]) {
  menu.addEventListener('toggle',() => {
    if (!menu.open) return;
    (menu === find ? lens : find).open = false;
    if (menu === find) query.focus({preventScroll:true});
  });
  menu.addEventListener('keydown',e => {
    if (e.key === 'Escape') { e.preventDefault(); menu.open = false; menu.querySelector('summary').focus(); }
  });
}
document.addEventListener('pointerdown',e => {
  for (const menu of [find,lens]) if (menu.open && !menu.contains(e.target)) menu.open = false;
});
document.addEventListener('keydown',e => {
  if (e.key === '/' && !trial.active && !inCamera && !screening.open && !e.target.closest('input,select,textarea')) {
    e.preventDefault(); find.open = true; query.focus();
  }
});
for (const b of document.querySelectorAll('[data-set-focus]')) b.addEventListener('click',() => {setFocus(b.dataset.setFocus); save();});
shader.addEventListener('change',() => {look = shader.value; select(selected,true,true); save();});
compare.addEventListener('click',() => {comparing = !comparing; select(selected,true,true); save();});
id('motion').addEventListener('click',() => {motionChosen = true; setMotion(!moving);});
reduction.addEventListener('change',e => { if (!motionChosen) setMotion(!e.matches && !limited); });
document.addEventListener('visibilitychange',suspend);
document.querySelector('.play-film').addEventListener('click',() => {
  const player = document.createElement('iframe');
  player.title = 'Cyan Jerikan Over Cosmic Addis · Music video';
  player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  player.allowFullscreen = true; player.referrerPolicy = 'strict-origin-when-cross-origin';
  player.src = 'https://www.youtube-nocookie.com/embed/ZZlDs10FCZk?autoplay=1';
  id('film-frame').replaceChildren(player);
  lens.open = false; screening.showModal(); suspend();
});
id('close-film').addEventListener('click',() => screening.close());
screening.addEventListener('click',e => {if (e.target === screening) screening.close();});
screening.addEventListener('close',() => {id('film-frame').replaceChildren(); suspend();});
document.querySelector('.wordmark').addEventListener('click',e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  history.pushState(null,'',e.currentTarget.href); find.open = false; lens.open = false; restore();
});

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
document.documentElement.classList.add('enhanced');
setMotion(moving); restore();
