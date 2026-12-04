import { printPlate } from './field-print.js';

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
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'expand';
    list.id = 'entries-' + key;
    more.setAttribute('aria-controls', list.id);
    section.append(more);
    const entries = Array.from(list.children, li => {
      li.style.setProperty('--swatch', section.style.getPropertyValue('--swatch'));
      const link = li.querySelector('.entry-link');
      const tag = document.createElement('span');
      tag.className = 'group-label';
      tag.textContent = title;
      link.firstElementChild.prepend(tag);
      const text = normalize([link.textContent, li.dataset.alias, key].join(' '));
      return { li, title: link.querySelector('strong').textContent, time: li.querySelector('time'), text,
        added: li.dataset.added, updated: li.dataset.updated, key };
    });
    more.addEventListener('click', () => {
      if (expanded.has(key)) expanded.delete(key);
      else expanded.add(key);
      render();
    });
    return { section, key, list, entries, more, count: section.querySelector('.group-count') };
  });
  const entries = collections.flatMap(c => c.entries);
  const years = new Set(entries.flatMap(e => [e.added.slice(0,4), e.updated.slice(0,4)]));
  const expanded = new Set();
  const previewLength = 4;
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
        const open = filtering || expanded.has(c.key);
        c.entries.forEach((e, i) => { e.li.hidden = !hit.has(e) || (!open && i >= previewLength); });
        c.more.hidden = filtering || n <= previewLength;
        c.more.setAttribute('aria-expanded', String(open));
        c.more.textContent = open ? 'Show fewer' : 'Show ' + (n - previewLength) + ' more';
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

  // A photograph stays visible even before the optional wet-glass renderer loads.
  const plate = byId('plate');
  const photo = byId('scene-image');
  const tabs = Array.from(document.querySelectorAll('.plate-tab'));
  const printImage = byId('print-image');
  const look = byId('print-look');
  const compare = byId('compare');
  const pair = byId('paired-plate');
  const table = document.querySelector('.light-table');
  let activeTab = tabs[0];
  let selectedLook = '';
  let printJob = 0;
  let printUrl = '';
  let renderedKey = '';
  let comparing = false;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let raining = !motion.matches;
  let onScreen = plate.getBoundingClientRect().bottom > 0;
  let requestingGlass = false;
  let glass;
  const beads = [
    [.18,.19,5,8], [.27,.71,3,6], [.40,.37,5,9], [.54,.77,6,13],
    [.62,.18,4,7], [.67,.45,7,12], [.76,.68,5,11], [.82,.24,6,11],
    [.88,.84,5,9], [.92,.51,8,14], [.96,.32,3,6]
  ];
  let driftTimer = 0;
  function placeBeads() {
    if (!glass) return;
    const { width, height } = plate.getBoundingClientRect();
    const t = motion.matches ? 0 : performance.now() / 1000;
    glass.setBodies(beads.map(([x,y,rx,ry], id) => ({
      id, x: (x + Math.sin(t * .22 + id) * .003) * width,
      y: ((y + t * (.019 + (id % 3) * .009)) % 1.15 - .05) * height,
      rx, ry, vy: 5 + (id % 4) * 2, kind: 'water', opacity: .84
    })));
  }
  function animateGlass() {
    clearInterval(driftTimer);
    driftTimer = 0;
    if (glass && raining && onScreen && !document.hidden && !motion.matches) {
      driftTimer = setInterval(placeBeads, 95);
    }
  }
  function startGlass() {
    const create = window.RainModules?.['./fluid-glass.js']?.createFluidGlass;
    if (!raining || !onScreen || document.hidden || !photo.complete || !photo.naturalWidth || glass) return;
    if (!create) {
      if (requestingGlass) return;
      requestingGlass = true;
      const script = document.createElement('script');
      script.src = './night-post/rain/engine.js';
      script.onload = startGlass;
      document.head.append(script);
      return;
    }
    try {
      glass = create(byId('wet-glass'), { image: () => printImage.hidden || !printImage.naturalWidth ? photo : printImage, position: { x: .5, y: .54 }, reducedMotion: motion.matches });
      glass.setMode('rain');
      glass.setIntensity(.65);
      placeBeads();
      animateGlass();
    } catch { /* Streaks and the underlying still remain available. */ }
  }
  function weather() {
    plate.classList.toggle('raining', raining);
    plate.classList.toggle('out-of-frame', !onScreen || document.hidden);
    byId('rain').setAttribute('aria-pressed', String(raining));
    byId('rain-state').textContent = raining ? 'on' : 'off';
    if (glass) glass.setReducedMotion(motion.matches || !raining || !onScreen || document.hidden);
    else startGlass();
    animateGlass();
  }
  // Sparse, deterministic streaks fall in the active world's plate color.
  const streaks = document.querySelector('.rain-streaks');
  for (let i = 0; i < 42; i++) {
    const drop = document.createElement('i');
    drop.style.setProperty('--x', ((i * 37) % 109) + '%');
    drop.style.setProperty('--length', (19 + i * 7 % 33) + 'px');
    drop.style.setProperty('--alpha', String(.29 + i * 3 % 29 / 100));
    drop.style.setProperty('--duration', (1.1 + i * 13 % 70 / 100) + 's');
    drop.style.setProperty('--delay', (-i * .47) + 's');
    streaks.append(drop);
  }
  byId('rain').addEventListener('click', () => { raining = !raining; weather(); });
  motion.addEventListener('change', () => { raining = !motion.matches; weather(); });
  document.addEventListener('visibilitychange', weather);
  photo.addEventListener('load', () => { startGlass(); placeBeads(); });
  printImage.addEventListener('load', placeBeads);
  if ('ResizeObserver' in window) new ResizeObserver(placeBeads).observe(plate);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; weather(); }).observe(plate);
  }
  for (const type of ['pointermove','pointerleave']) plate.addEventListener(type, event => {
    if (!glass || !raining || motion.matches || event.pointerType === 'touch') return;
    const rect = plate.getBoundingClientRect();
    glass.setPointer({ x: event.clientX - rect.left, y: event.clientY - rect.top, dx: event.movementX, dy: event.movementY, active: type === 'pointermove' });
  });
  plate.addEventListener('pointerdown', event => {
    if (!glass || !raining || motion.matches) return;
    const rect = plate.getBoundingClientRect();
    glass.burst(event.clientX - rect.left, event.clientY - rect.top, 'water');
  });

  const inkByLook = { jerikan: '#56e8ff', silver: '#e3e6ec', cyanotype: '#80cbff', risograph: '#f4b579', cave: '#ff845b' };
  const strips = {
    jerikan: ['#121a25','#34404c','#23698a','#34c9f2','#e5f9fc'],
    silver: ['#10141a','#444444','#85837e','#c3bdb5','#faf5e9'],
    cyanotype: ['#061432','#153366','#31669b','#85b2c7','#ededd7'],
    risograph: ['#251f3f','#5f4881','#b06e64','#e8b077','#ffedc4'],
    cave: ['#160f34','#59286f','#c53d4c','#fa9b3a','#ffefae']
  };
  function ink() {
    const colors = strips[look.value] || ['#152024', activeTab.dataset.ink, '#f5f2ea'];
    document.querySelector('.tone-wedge').style.setProperty('--inks', 'linear-gradient(90deg,' + colors.join(',') + ')');
    plate.style.setProperty('--plate-ink', inkByLook[look.value] || activeTab.dataset.ink);
  }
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
    if (chosenLook === 'raw') return;

    function show(renderer, url = '') {
      if (printUrl) URL.revokeObjectURL(printUrl);
      printUrl = url;
      printImage.dataset.renderer = renderer;
      printImage.hidden = false;
      renderedKey = key;
      placeBeads();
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
    if (activeTab === tabs[0]) url.searchParams.delete('plate');
    else url.searchParams.set('plate', activeTab.dataset.group);
    if (selectedLook) url.searchParams.set('look', selectedLook);
    else url.searchParams.delete('look');
    if (comparing) url.searchParams.set('compare', '1');
    else url.searchParams.delete('compare');
    if (url.href !== location.href) history.replaceState(null, '', url);
  }
  function showPair() {
    const data = activeTab.dataset;
    compare.setAttribute('aria-pressed', String(comparing));
    table.classList.toggle('comparing', comparing);
    pair.hidden = !comparing;
    byId('pair-note').hidden = !comparing;
    if (!comparing) return;
    const image = byId('pair-image');
    image.alt = data.pairAlt;
    image.src = data.pair;
    byId('pair-caption').textContent = data.pairCaption;
    byId('pair-note').textContent = data.note;
  }
  function selectPlate(tab) {
    activeTab = tab;
    const data = tab.dataset;
    if (photo.getAttribute('src') !== data.image) photo.src = data.image;
    photo.alt = data.description;
    byId('scene-entry').href = data.entry;
    byId('scene-entry').textContent = data.action;
    byId('scene-caption').textContent = data.caption;
    look.value = selectedLook || (tab === tabs[0] ? 'jerikan' : 'raw');
    tabs.forEach(t => t.setAttribute('aria-pressed', String(t === tab)));
    ink();
    showPair();
    expose();
  }
  function restorePlate() {
    const p = new URL(location.href).searchParams;
    selectedLook = Array.from(look.options).some(o => o.value === p.get('look')) ? p.get('look') : '';
    comparing = p.get('compare') === '1';
    selectPlate(tabs.find(t => t.dataset.group === p.get('plate')) || tabs[0]);
  }
  look.addEventListener('change', () => { selectedLook = look.value; ink(); expose(); savePlate(); });
  compare.addEventListener('click', () => { comparing = !comparing; showPair(); savePlate(); });
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => { selectPlate(tab); savePlate(); });
    tab.addEventListener('keydown', event => {
      const move = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 };
      if (!(event.key in move)) return;
      event.preventDefault();
      const next = tabs[move[event.key]];
      selectPlate(next);
      savePlate();
      next.focus();
    });
  });
  window.addEventListener('popstate', restorePlate);
  restorePlate();
  weather();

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
