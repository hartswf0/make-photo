import { printPlate } from './field-print.js?v=3bb9a5421758';
import { mountCamera } from './field-camera.js?v=5b1df14b6a8b';
import { mountFieldGlass } from './field-glass.js?v=9753e81a7333';

(() => {
  const byId = id => document.getElementById(id);
  const query = byId('query');
  const group = byId('group');
  const field = byId('date-key');
  const from = byId('date-from');
  const through = byId('date-to');
  const sort = byId('sort');
  const timeline = byId('chronology');
  const reset = byId('reset');
  const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit', timeZone: 'UTC' });
  const fullDate = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const monthNames = Array.from({ length: 12 }, (_, m) =>
    new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' }).format(Date.UTC(2020, m, 1)).toLowerCase());
  const dateObject = iso => new Date(iso + 'T12:00:00Z');
  const normalize = text => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const collections = Array.from(document.querySelectorAll('.collection'), section => {
    const key = section.dataset.group;
    const title = section.querySelector('h3').textContent;
    const list = section.querySelector('.entries');
    const entries = Array.from(list.children, li => {
      const link = li.querySelector('.entry-link');
      const tag = document.createElement('span');
      tag.className = 'group-label';
      tag.textContent = title;
      link.firstElementChild.prepend(tag);
      const text = normalize([link.textContent, li.dataset.alias, key].join(' '));
      return { li, title: link.querySelector('strong').textContent, time: li.querySelector('time'), text,
        added: li.dataset.added, updated: li.dataset.updated, key };
    });
    return { section, key, list, entries, count: section.querySelector('.group-count') };
  });
  const entries = collections.flatMap(c => c.entries);
  const years = new Set(entries.flatMap(e => [e.added.slice(0,4), e.updated.slice(0,4)]));
  let view = 'collections';
  let lastView = '';
  let editingQuery = false;

  function searchParts(value) {
    const dates = [];
    let text = normalize(value).replace(/,/g, ' ');
    // ISO dates, US numeric dates, and the month/day forms printed in the index.
    text = text.replace(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g, (_, month, day, year) => {
      dates.push(year + '-' + month.padStart(2,'0') + '-' + day.padStart(2,'0'));
      return ' ';
    });
    text = text.replace(/\b(\d{4}(?:-\d{2}(?:-\d{2})?)?)\b/g, (match, iso) => {
      if (iso.length === 4 && !years.has(iso)) return match;
      dates.push(iso);
      return ' ';
    });
    text = text.replace(/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b\.?(?:\s+(\d{1,2})(?:st|nd|rd|th)?\b)?/g, (_, name, day) => {
      const month = monthNames.findIndex(m => m.slice(0,3) === name.slice(0,3)) + 1;
      dates.push('-' + String(month).padStart(2,'0') + (day ? '-' + day.padStart(2,'0') : ''));
      return ' ';
    });
    return { dates, words: text.trim().split(/\s+/).filter(Boolean) };
  }

  function datePanel(open) {
    byId('date-panel').hidden = !open;
  }

  function restore() {
    const p = new URL(location.href).searchParams;
    query.value = p.get('q') || '';
    group.value = collections.some(c => c.key === p.get('group')) ? p.get('group') : '';
    field.value = p.get('field') === 'updated' ? 'updated' : 'added';
    const iso = /^\d{4}-\d{2}-\d{2}$/;
    from.value = iso.test(p.get('from')) ? p.get('from') : '';
    through.value = iso.test(p.get('to')) ? p.get('to') : '';
    sort.value = p.get('sort') === 'oldest' ? 'oldest' : 'newest';
    view = p.get('view') === 'dates' ? 'dates' : 'collections';
    editingQuery = false;
    datePanel(view === 'dates' || Boolean(from.value || through.value || field.value === 'updated'));
    render();
  }

  function save(replace = false) {
    const url = new URL(location.href);
    const state = { view: view === 'dates' ? view : '', q: query.value.trim(), group: group.value,
      field: field.value === 'added' ? '' : field.value, from: from.value, to: through.value,
      sort: view === 'dates' && sort.value === 'oldest' ? sort.value : '' };
    for (const [key, value] of Object.entries(state)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (url.href !== location.href) history[replace ? 'replaceState' : 'pushState'](null, '', url);
  }

  function daySection(day, items) {
    const section = document.createElement('section');
    section.className = 'day';
    const heading = document.createElement('h3');
    heading.className = 'day-heading';
    const time = document.createElement('time');
    time.dateTime = day;
    time.textContent = fullDate.format(dateObject(day));
    const count = document.createElement('small');
    count.textContent = items.length + (items.length === 1 ? ' entry' : ' entries');
    heading.append(time, count);
    const list = document.createElement('ul');
    list.className = 'daily-entries';
    for (const e of items) {
      e.li.hidden = false;
      list.append(e.li);
    }
    section.append(heading, list);
    return section;
  }

  function render() {
    const key = field.value;
    const invalid = Boolean(from.value && through.value && from.value > through.value);
    from.setAttribute('aria-invalid', String(invalid));
    through.setAttribute('aria-invalid', String(invalid));
    const { words, dates } = searchParts(query.value);
    const filtering = Boolean(query.value.trim() || group.value || from.value || through.value);
    const matches = entries.filter(e => {
      const date = e[key];
      return !invalid && (!group.value || group.value === e.key) && (!from.value || date >= from.value) &&
        (!through.value || date <= through.value) && dates.every(d => d[0] === '-' ? date.slice(4).startsWith(d) : date.startsWith(d)) &&
        words.every(w => e.text.includes(w));
    });
    const hit = new Set(matches);
    const byDate = view === 'dates';
    byId('collections').hidden = byDate;
    timeline.hidden = !byDate;
    byId('by-world').setAttribute('aria-pressed', String(!byDate));
    byId('by-date').setAttribute('aria-pressed', String(byDate));
    byId('sort-label').hidden = !byDate;
    for (const e of matches) {
      e.time.dateTime = e[key];
      e.time.textContent = shortDate.format(dateObject(e[key]));
      e.time.title = (key === 'added' ? 'Added ' : 'Updated ') + fullDate.format(dateObject(e[key]));
    }
    if (byDate) {
      const sections = new Map();
      const direction = sort.value === 'oldest' ? 1 : -1;
      matches.sort((a, b) => direction * a[key].localeCompare(b[key]) || a.title.localeCompare(b.title));
      for (const e of matches) {
        if (!sections.has(e[key])) sections.set(e[key], []);
        sections.get(e[key]).push(e);
      }
      timeline.replaceChildren(...Array.from(sections, ([day, items]) => daySection(day, items)));
    } else {
      for (const c of collections) {
        if (lastView === 'dates') c.list.replaceChildren(...c.entries.map(e => e.li));
        const n = c.entries.filter(e => hit.has(e)).length;
        c.section.hidden = !n;
        c.count.textContent = String(n);
        for (const e of c.entries) e.li.hidden = !hit.has(e);
      }
      if (lastView === 'dates') timeline.replaceChildren();
    }
    lastView = view;
    const n = matches.length;
    const families = new Set(matches.map(e => e.key)).size;
    const subject = key === 'added' ? 'date added' : 'last update';
    byId('status').textContent = invalid ? 'The end date must be on or after the start date.' :
      n + (n === 1 ? ' entry' : ' entries') + ' · ' + (byDate ? 'by ' + subject :
        families + (families === 1 ? ' collection' : ' collections'));
    byId('empty').hidden = n !== 0 || invalid;
    reset.hidden = !filtering && key === 'added' && (!byDate || sort.value === 'newest');
  }

  function changeView(next) {
    view = next;
    datePanel(view === 'dates' || Boolean(from.value || through.value || field.value === 'updated'));
    save();
    render();
  }
  byId('by-world').addEventListener('click', () => changeView('collections'));
  byId('by-date').addEventListener('click', () => changeView('dates'));
  query.addEventListener('input', () => {
    save(editingQuery);
    editingQuery = true;
    render();
  });
  query.addEventListener('blur', () => { editingQuery = false; });
  for (const control of [group, field, from, through, sort]) {
    control.addEventListener('change', () => { save(); render(); });
  }
  byId('filters').addEventListener('submit', event => { event.preventDefault(); save(true); render(); });
  reset.addEventListener('click', () => {
    byId('filters').reset();
    datePanel(view === 'dates');
    save();
    render();
    query.focus();
  });
  window.addEventListener('popstate', restore);
  restore();
  document.documentElement.classList.add('enhanced');

  const finder = byId('plates'), host = byId('field-view');
  const tabs = Array.from(finder.querySelectorAll('.plate-tab'));
  const lens = byId('lens'), more = byId('more-places');
  const shader = byId('print-look'), compare = byId('compare'), opener = byId('make-plate');
  const glass = mountFieldGlass(host);
  let selected, look='raw', comparing=false, focus='glass', ready=false, version=0, landingCamera=false;
  const loaded = new Map();
  const cachedPhoto = byId('scene-image');
  const session = () => ({...selected.dataset,key:selected.dataset.group,look:shader.selectedOptions[0].textContent,
    focus,comparing,ready,pair:selected.dataset.pairCaption});
  const camera=mountCamera(glass,session);
  function imageAt(path) {
    if(loaded.has(path))return loaded.get(path);
    const img=cachedPhoto.getAttribute('src')===path ? cachedPhoto : new Image();
    if(img!==cachedPhoto)img.src=path;
    const promise=img.decode().then(()=>img).catch(err=>{loaded.delete(path);throw err;});
    if(loaded.size>=12)loaded.delete(loaded.keys().next().value);
    loaded.set(path,promise);return promise;
  }
  async function renderTake() {
    const ticket=++version, data=selected.dataset, takeLook=look;
    ready=false;opener.disabled=true;
    host.setAttribute('aria-busy','true');
    function compose(main,companion) {
      const frame=(image,win,aim)=>({image,crop:win?win.split(' ').map(Number):[0,0,1,1],aim:Number(aim||.50)});
      const next=[frame(main,data.window,data.aim)];
      if(companion)next.push(frame(companion,data.pairWindow,data.pairAim));
      glass.setFrames(next);
    }
    try {
      const [photo, companion]=await Promise.all([imageAt(data.image),comparing?imageAt(data.pair).catch(()=>null):null]);
      if(ticket!==version)return;
      if(comparing && !companion){
        comparing=false;compare.setAttribute('aria-pressed','false');byId('pair-note').hidden=true;
        byId('scene-caption').textContent=data.caption;
        byId('scene-description').textContent=data.description+' The companion view is unavailable.';
        saveTake();
      }
      compose(photo,companion);
      if(takeLook!=='raw'){
        let proof;
        try {
          if(data.image==='./assets/field-index/rec-ppc.webp'){
            proof=await imageAt('./assets/field-index/prints/'+takeLook+'.webp');
          } else {
            const {blob}=await printPlate(photo,takeLook);
            if(ticket!==version)return;
            const url=URL.createObjectURL(blob);
            try{const img=new Image();img.src=url;await img.decode();proof=img;}finally{URL.revokeObjectURL(url);}
          }
          if(ticket===version)compose(proof,companion);
        } catch {
          if(ticket!==version)return;
          look='raw';shader.value='raw';saveTake();
          byId('scene-description').textContent=data.description+' The source photograph is shown.';
        }
      }
      if(ticket!==version)return;
      ready=true;opener.disabled=false;camera.position();
      if(landingCamera){landingCamera=false;camera.open();}
    } catch {
      if(ticket===version){
        byId('scene-description').textContent='The photograph could not load. The expedition is available through Enter.';
        byId('scene-caption').textContent='Photograph unavailable';
        host.classList.remove('ready');cachedPhoto.style.visibility='hidden';
      }
    } finally {
      if(ticket===version){host.removeAttribute('aria-busy');if(ready)cachedPhoto.style.visibility='';}
    }
  }

  function select(tab) {
    selected=tab;
    const d=tab.dataset;
    finder.dataset.scene=d.group;
    byId('scene-caption').textContent=comparing?d.caption+' / '+d.pairCaption:d.caption;
    byId('scene-description').textContent=d.description+(comparing?' '+d.pairAlt:'');
    byId('pair-note').textContent=d.note;byId('pair-note').hidden=!comparing;
    for(const t of tabs){
      const on=t===tab;t.dataset.active=String(on);t.setAttribute('aria-pressed',String(on));
      t.parentElement.querySelector('.stop-enter').hidden=!on;
    }
    const extra=more.contains(tab);
    byId('more-enter').hidden=!extra;byId('more-enter').href=d.entry;
    byId('more-enter').setAttribute('aria-label',d.action);
    byId('more-name').textContent=extra?d.title:'More places';
    const map=byId('map-link');
    map.href=d.map?'./atlas/?level='+encodeURIComponent(d.map):'./atlas/';
    map.setAttribute('aria-label',d.mapName?'Show '+d.mapName+' on the Archipelago map':'Open the Archipelago map');
    compare.setAttribute('aria-pressed',String(comparing));
    renderTake();
  }
  function saveTake() {
    const u=new URL(location.href);
    for(const [k,v] of Object.entries({plate:selected.dataset.group,look:look==='raw'?'':look,compare:comparing?'1':'',focus:focus==='glass'?'':focus})){
      if(v)u.searchParams.set(k,v);else u.searchParams.delete(k);
    }
    if(u.href!==location.href)history.replaceState(null,'',u);
  }
  function setFocus(next) {
    focus=next;glass.setFocus(next);
    document.querySelectorAll('[data-set-focus]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.setFocus===next)));
    camera.position();
  }
  function restoreTake() {
    const p=new URL(location.href).searchParams;
    look=[...shader.options].some(o=>o.value===p.get('look'))?p.get('look'):'raw';
    shader.value=look;comparing=p.get('compare')==='1';
    setFocus(p.get('focus')==='place'?'place':'glass');
    const key=p.get('plate') || (look!=='raw'||comparing?'night':'zones');
    select(tabs.find(t=>t.dataset.group===key)||tabs.find(t=>t.dataset.group==='zones'));
  }
  function choose(tab) {
    const wasMore=more.open && more.contains(tab);
    select(tab);saveTake();more.open=false;lens.open=false;
    if(wasMore)more.querySelector('summary').focus({preventScroll:true});
  }
  function modified(e) {return e.metaKey||e.ctrlKey||e.shiftKey||e.altKey;}
  tabs.forEach((tab,i)=>{
    tab.setAttribute('role','button');
    tab.addEventListener('click',e=>{if(!modified(e)){e.preventDefault();choose(tab);}});
    tab.addEventListener('keydown',e=>{
      if(e.key===' '){e.preventDefault();choose(tab);return;}
      const keys={ArrowDown:1,ArrowUp:-1,ArrowRight:1,ArrowLeft:-1};
      if(!(e.key in keys))return;
      e.preventDefault();
      const next=tabs[(i+keys[e.key]+tabs.length)%tabs.length];choose(next);
      if(more.contains(next))more.open=true;
      next.focus({preventScroll:true});
    });
  });
  for(const b of document.querySelectorAll('[data-set-focus]')){
    b.addEventListener('click',()=>{setFocus(b.dataset.setFocus);saveTake();});
  }
  shader.addEventListener('change',()=>{look=shader.value;renderTake();saveTake();});
  compare.addEventListener('click',()=>{comparing=!comparing;select(selected);saveTake();});
  function rainState() {
    byId('rain-state').textContent=glass.paused?'off':'on';
    byId('rain').setAttribute('aria-pressed',String(!glass.paused));
  }
  byId('rain').addEventListener('click',()=>{glass.setPaused(!glass.paused);rainState();});
  matchMedia('(prefers-reduced-motion:reduce)').addEventListener('change',e=>{glass.setPaused(e.matches);rainState();});
  rainState();
  for(const menu of [lens,more]){
    document.addEventListener('click',e=>{if(menu.open && !menu.contains(e.target))menu.open=false;});
    menu.addEventListener('keydown',e=>{if(e.key==='Escape' && menu.open){e.preventDefault();menu.open=false;menu.querySelector('summary').focus();}});
  }
  function goTo(hash,element) {
    const u=new URL(location.href);u.hash=hash;
    if(u.href!==location.href)history.pushState(null,'',u);
    byId(hash).scrollIntoView({block:'start'});element.focus({preventScroll:true});
  }
  document.querySelector('.find-level').addEventListener('click',e=>{
    if(modified(e))return;e.preventDefault();goTo('levels',query);
  });
  document.querySelectorAll('.back-glass,.wordmark,.page-foot a[href="#plates"]').forEach(a=>a.addEventListener('click',e=>{
    if(modified(e))return;e.preventDefault();goTo('plates',byId('page-title'));
  }));
  const routeKey=href=>{const u=new URL(href,location.href);return u.pathname.replace(/\/index\.html$/,'/')+u.search+u.hash;};
  const matched=new Map(tabs.map(t=>[routeKey(t.dataset.entry),t]));
  // The Archipelago take and the wagon take lead to the same walk. The map has its own register entry.
  matched.set(routeKey('./atlas/'),tabs.find(t=>t.dataset.group==='atlas'));
  matched.set(routeKey('./atlas/overworld.html'),tabs.find(t=>t.dataset.group==='road'));
  for(const {li,title} of entries){
    const tab=matched.get(routeKey(li.querySelector('.entry-link').href));
    if(!tab)continue;
    const button=document.createElement('button');button.type='button';button.className='index-preview';
    button.textContent='Preview';button.setAttribute('aria-label','Preview '+title+' on the glass');
    button.addEventListener('click',()=>{choose(tab);goTo('plates',byId('page-title'));});
    li.append(button);li.classList.add('has-preview');
  }
  let swipe;
  finder.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'||!e.isPrimary||e.target.closest('a,button,details,nav'))return;
    swipe={id:e.pointerId,x:e.clientX,y:e.clientY};
  },{passive:true});
  finder.addEventListener('pointerup',e=>{
    if(!swipe || swipe.id!==e.pointerId)return;
    const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;swipe=null;
    if(Math.abs(dx)>62 && Math.abs(dx)>Math.abs(dy)*1.7)choose(tabs[(tabs.indexOf(selected)+(dx<0?1:-1)+tabs.length)%tabs.length]);
  },{passive:true});
  finder.addEventListener('pointercancel',()=>{swipe=null;});
  landingCamera=location.hash==='#camera';
  window.addEventListener('popstate',restoreTake);
  restoreTake();
  const landing=new URL(location.href);
  if(!landing.hash && ['q','group','view','from','to','field','sort'].some(k=>landing.searchParams.has(k))){
    requestAnimationFrame(()=>byId('levels').scrollIntoView());
  }

  const screening = byId('screening');
  const frame = byId('film-frame');
  document.addEventListener('click', event => {
    if (!event.target.closest('.play-film')) return;
    const player = document.createElement('iframe');
    player.title = 'Cyan Jerikan Over Cosmic Addis · Music video';
    player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    player.allowFullscreen = true;
    player.referrerPolicy = 'strict-origin-when-cross-origin';
    player.src = 'https://www.youtube-nocookie.com/embed/ZZlDs10FCZk?autoplay=1';
    frame.replaceChildren(player);
    screening.showModal();
  });
  byId('close-film').addEventListener('click', () => screening.close());
  screening.addEventListener('click', event => { if (event.target === screening) screening.close(); });
  screening.addEventListener('close', () => frame.replaceChildren());
})();
