import { printPlate } from './field-print.js';
import { mountFieldGlass } from './field-glass.js';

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

  const finder = byId('plates');
  const fieldView = byId('field-view');
  const primary = byId('plate');
  const photo = byId('scene-image');
  const printImage = byId('print-image');
  const pair = byId('paired-plate');
  const pairImage = byId('pair-image');
  const look = byId('print-look');
  const compare = byId('compare');
  const tabs = Array.from(finder.querySelectorAll('.plate-tab'));
  const stops = finder.querySelector('.stops');
  const portrait = matchMedia('(orientation: portrait) and (max-width: 850px)');
  const defaultTab = () => portrait.matches ? tabs.find(t => t.dataset.group === 'road') : tabs[0];
  const refreshGlass = mountFieldGlass();
  let activeTab, selectedLook = '', pinned = false, comparing = false;
  let printJob = 0, printUrl = '', renderedKey = '';

  async function expose() {
    const token = ++printJob;
    const chosenLook = look.value;
    const key = activeTab.dataset.image + ':' + chosenLook;
    if (key === renderedKey && !printImage.hidden) return;
    // The first plate ships with five proofs from the theater shader for immediate display.
    const proof = activeTab === tabs[0] && chosenLook !== 'raw'
      ? './assets/field-index/prints/' + chosenLook + '.webp' : '';
    const currentProof = proof && printImage.getAttribute('src') === proof;
    if (!currentProof) printImage.hidden = true;
    renderedKey = '';
    if (chosenLook === 'raw') { refreshGlass(); return; }

    function show(renderer, url = '') {
      if (printUrl) URL.revokeObjectURL(printUrl);
      printUrl = url;
      printImage.dataset.renderer = renderer;
      printImage.hidden = false;
      renderedKey = key;
      refreshGlass();
    }
    if (proof) {
      try {
        if (!currentProof) printImage.src = proof;
        await printImage.decode();
        if (token === printJob) show('audition-proof');
        return;
      } catch {
        if (token !== printJob) return;
        printImage.hidden = true;
      }
    }
    let url;
    try {
      await photo.decode();
      if (token !== printJob) return;
      const result = await printPlate(photo, chosenLook);
      if (token !== printJob) return;
      url = URL.createObjectURL(result.blob);
      printImage.src = url;
      await printImage.decode();
      if (token !== printJob) return;
      show(result.renderer, url);
      url = null;
    } catch { /* Keep the source photograph if an exposure is unavailable. */ }
    finally { if (url) URL.revokeObjectURL(url); }
  }
  function savePlate() {
    const url = new URL(location.href);
    if (pinned) url.searchParams.set('plate',activeTab.dataset.group);
    else url.searchParams.delete('plate');
    if (selectedLook) url.searchParams.set('look',selectedLook);
    else url.searchParams.delete('look');
    if (comparing) url.searchParams.set('compare','1');
    else url.searchParams.delete('compare');
    if (url.href !== location.href) history.replaceState(null,'',url);
  }
  function alignStop() {
    // Move the horizontal route rail without moving the reader vertically.
    const item = activeTab.getBoundingClientRect();
    const rail = stops.getBoundingClientRect();
    if (item.left < rail.left) stops.scrollLeft += item.left-rail.left-8;
    else if (item.right > rail.right) stops.scrollLeft += item.right-rail.right+8;
  }
  function mapTo(data) {
    const link = byId('map-link');
    const tile = byId('map-image');
    const dot = link.querySelector('.map-point');
    link.href = data.map ? './atlas/?level='+encodeURIComponent(data.map) : './atlas/';
    const label = data.mapName ? 'Show '+data.mapName+' on the Archipelago map' : 'Open Archipelago map';
    link.setAttribute('aria-label',label);
    link.title = label;
    dot.hidden = !data.map;
    const zoom = data.map ? 2.2 : 1;
    tile.style.width = tile.style.height = (100*zoom)+'%';
    tile.style.left = (data.map ? 50-Number(data.mapX)*zoom : 0)+'%';
    tile.style.top = (data.map ? 50-Number(data.mapY)*zoom : 0)+'%';
  }
  function setFrame(frame, source, upright) {
    frame.classList.toggle('portrait',upright);
    if (upright) frame.style.setProperty('--source','url("'+source+'")');
    else frame.style.removeProperty('--source');
  }
  function showPair() {
    const data = activeTab.dataset;
    compare.setAttribute('aria-pressed',String(comparing));
    finder.classList.toggle('split-on',comparing);
    fieldView.classList.toggle('is-split',comparing);
    pair.hidden = !comparing;
    byId('pair-caption').hidden = byId('pair-note').hidden = !comparing;
    if (comparing) {
      if (pairImage.getAttribute('src') !== data.pair) pairImage.src = data.pair;
      pairImage.alt = data.pairAlt;
      setFrame(pair,data.pair,data.group==='road');
      byId('pair-caption').textContent = data.pairCaption;
      byId('pair-note').textContent = data.note;
    }
    byId('scene-description').textContent=data.description+(comparing ? ' Companion view. '+data.pairAlt : '');
    refreshGlass();
  }
  function fitRoadMap() {
    const w=fieldView.clientWidth, h=fieldView.clientHeight;
    const scale=Math.max(w/691,h/1313), radius=Math.min(65,Math.max(32,95*scale));
    const cx=(w-691*scale)/2+129*scale, cy=(h-1313*scale)/2+298*scale;
    finder.style.setProperty('--road-map-left',Math.max(6,Math.min(w-2*radius-6,cx-radius))+'px');
    finder.style.setProperty('--road-map-top',(cy-radius)+'px');
    finder.style.setProperty('--road-map-size',(radius*2)+'px');
  }
  function selectPlate(tab) {
    activeTab = tab;
    const data = tab.dataset;
    const upright = data.group==='road';
    finder.dataset.scene=data.group;
    setFrame(primary,data.image,upright);
    primary.classList.toggle('full-take',data.group==='night');
    if (data.group==='night') primary.style.setProperty('--source','url("'+data.image+'")');
    if (upright) fitRoadMap();
    if (photo.getAttribute('src') !== data.image) photo.src = data.image;
    byId('portrait-source')?.remove();
    photo.alt = data.description;
    byId('scene-entry').href = data.entry;
    byId('entry-label').textContent = data.action;
    byId('page-title').textContent = data.title;
    byId('scene-caption').textContent = data.caption;
    look.value = selectedLook || 'raw';
    const index = tabs.indexOf(tab)+1;
    byId('frame-count').textContent = String(index).padStart(2,'0')+' / '+tabs.length;
    byId('frame-count').setAttribute('aria-label','Expedition '+index+' of '+tabs.length);
    for (const t of tabs) t.setAttribute('aria-pressed',String(t===tab));
    mapTo(data); showPair(); expose(); alignStop();
  }
  function choose(tab) {
    pinned = true;
    selectPlate(tab);
    savePlate();
  }
  function step(delta) {
    const i=(tabs.indexOf(activeTab)+delta+tabs.length)%tabs.length;
    choose(tabs[i]);
  }
  function restorePlate() {
    const p=new URL(location.href).searchParams;
    const requested=tabs.find(t=>t.dataset.group===p.get('plate'));
    selectedLook=Array.from(look.options).some(o=>o.value===p.get('look')) ? p.get('look') : '';
    comparing=p.get('compare')==='1';
    pinned=!!(requested || selectedLook || comparing);
    // Historic links with only a comparison or shader refer to the Night Post take.
    selectPlate(requested || (pinned ? tabs[0] : defaultTab()));
  }
  if ('ResizeObserver' in window) new ResizeObserver(()=>{ if (activeTab?.dataset.group==='road') fitRoadMap(); }).observe(fieldView);
  portrait.addEventListener('change',()=>{
    if (!pinned && !byId('filters').contains(document.activeElement)) selectPlate(defaultTab());
    else refreshGlass();
  });
  look.addEventListener('change',()=>{
    pinned=true; selectedLook=look.value; expose(); savePlate();
    byId('lens').open=false; byId('lens').querySelector('summary').focus({preventScroll:true});
  });
  compare.addEventListener('click',()=>{pinned=true;comparing=!comparing;showPair();savePlate();});
  byId('prev-plate').addEventListener('click',()=>step(-1));
  byId('next-plate').addEventListener('click',()=>step(1));
  tabs.forEach((tab,i)=>{
    tab.addEventListener('click',()=>choose(tab));
    tab.addEventListener('keydown',e=>{
      const keys={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1};
      if (!(e.key in keys)) return;
      e.preventDefault(); const next=tabs[keys[e.key]]; choose(next); next.focus({preventScroll:true});
    });
  });
  let swipe;
  finder.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.pointerType==='mouse' || e.target.closest('a,button,summary,select,details,nav')) return;
    swipe={id:e.pointerId,x:e.clientX,y:e.clientY};
  },{passive:true});
  finder.addEventListener('pointerup',e=>{
    if (!swipe || swipe.id!==e.pointerId) return;
    const dx=e.clientX-swipe.x, dy=e.clientY-swipe.y;
    swipe=null; if (Math.abs(dx)>55 && Math.abs(dx)>1.5*Math.abs(dy)) step(dx<0?1:-1);
  },{passive:true});
  finder.addEventListener('pointercancel',()=>{swipe=null;});
  document.addEventListener('click',e=>{if (!e.target.closest('#lens')) byId('lens').open=false;});
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && byId('lens').open) {
      byId('lens').open=false; byId('lens').querySelector('summary').focus();
    }
  });
  const clean=byId('show-controls');
  function cleanView(on) {
    finder.classList.toggle('clear-view',on);
    byId('lens').open=false;
    clean.hidden=!on;
    if (on) clean.focus({preventScroll:true});
    else byId('lens').querySelector('summary').focus({preventScroll:true});
  }
  byId('clear-view').addEventListener('click',()=>cleanView(true));
  clean.addEventListener('click',()=>cleanView(false));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!clean.hidden) cleanView(false);});
  document.querySelector('.find-level').addEventListener('click',e=>{
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (location.hash!=='#levels') { const u=new URL(location.href);u.hash='levels';history.pushState(null,'',u); }
    byId('levels').scrollIntoView({block:'start'});
    query.focus({preventScroll:true});
  });
  document.querySelector('.wordmark').addEventListener('click',e=>{
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (location.hash!=='#plates') { const u=new URL(location.href); u.hash='plates'; history.pushState(null,'',u); }
    finder.scrollIntoView({block:'start'}); byId('page-title').focus({preventScroll:true});
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{
      document.documentElement.classList.toggle('in-index',!entry.isIntersecting);
    },{rootMargin:'-78px 0px 0px 0px'}).observe(finder);
  }
  window.addEventListener('popstate',restorePlate);
  restorePlate();
  const landing=new URL(location.href);
  if (!landing.hash && ['q','group','view','from','to','field','sort'].some(k=>landing.searchParams.has(k))) {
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
