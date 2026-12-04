'use strict';

(() => {
  const byId = id => document.getElementById(id);
  const query = byId('query');
  const group = byId('group');
  const field = byId('date-key');
  const from = byId('date-from');
  const through = byId('date-to');
  const sort = byId('sort');
  const dateButton = byId('date-button');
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
    dateButton.setAttribute('aria-expanded', String(open));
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
        c.count.textContent = String(n).padStart(2,'0');
        const open = filtering || expanded.has(c.key);
        c.entries.forEach((e, i) => { e.li.hidden = !hit.has(e) || (!open && i >= previewLength); });
        c.more.hidden = filtering || n <= previewLength;
        c.more.setAttribute('aria-expanded', String(open));
        c.more.textContent = open ? 'Show fewer ↑' : 'Show ' + (n - previewLength) + ' more ↓';
      }
      if (lastView === 'dates') timeline.replaceChildren();
    }
    lastView = view;
    const n = matches.length;
    const families = new Set(matches.map(e => e.key)).size;
    const subject = key === 'added' ? 'date added' : 'last update';
    byId('status').textContent = invalid ? 'The end date must be on or after the start date.' :
      n + (n === 1 ? ' entry' : ' entries') + ' · ' + (byDate ? 'by ' + subject :
        families + (families === 1 ? ' collection' : ' collections') + ' · ' + (key === 'added' ? 'date added' : 'last updated'));
    byId('empty').hidden = n !== 0 || invalid;
    reset.hidden = !filtering && key === 'added' && (!byDate || sort.value === 'newest');
  }

  function changeView(next) {
    view = next;
    if (view === 'dates') datePanel(true);
    save();
    render();
  }
  byId('by-world').addEventListener('click', () => changeView('collections'));
  byId('by-date').addEventListener('click', () => changeView('dates'));
  document.querySelector('.nav-dates').addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    changeView('dates');
    if (location.hash !== '#levels') history.replaceState(null, '', location.pathname + location.search + '#levels');
    byId('levels').scrollIntoView();
    byId('by-date').focus({ preventScroll: true });
  });
  dateButton.addEventListener('click', () => datePanel(byId('date-panel').hidden));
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
  function placeBeads() {
    if (!glass) return;
    const { width, height } = plate.getBoundingClientRect();
    glass.setBodies(beads.map(([x,y,rx,ry], id) => ({ id, x: x * width, y: y * height, rx, ry, kind: 'water', opacity: .63 })));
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
      glass = create(byId('wet-glass'), { image: () => photo, position: { x: .5, y: .54 }, reducedMotion: motion.matches });
      glass.setMode('rain');
      glass.setIntensity(.48);
      placeBeads();
    } catch { /* Streaks and the underlying still remain available. */ }
  }
  function weather() {
    plate.classList.toggle('raining', raining);
    plate.classList.toggle('out-of-frame', !onScreen || document.hidden);
    byId('rain').setAttribute('aria-pressed', String(raining));
    byId('rain-state').textContent = raining ? 'on' : 'off';
    if (glass) glass.setReducedMotion(motion.matches || !raining || !onScreen || document.hidden);
    else startGlass();
  }
  // Sparse, deterministic streaks fall in the active world's plate color.
  const streaks = document.querySelector('.rain-streaks');
  for (let i = 0; i < 26; i++) {
    const drop = document.createElement('i');
    drop.style.setProperty('--x', ((i * 37) % 109) + '%');
    drop.style.setProperty('--length', (14 + i * 7 % 24) + 'px');
    drop.style.setProperty('--alpha', String(.24 + i * 3 % 23 / 100));
    drop.style.setProperty('--duration', (1.1 + i * 13 % 70 / 100) + 's');
    drop.style.setProperty('--delay', (-i * .47) + 's');
    streaks.append(drop);
  }
  byId('rain').addEventListener('click', () => { raining = !raining; weather(); });
  motion.addEventListener('change', () => { raining = !motion.matches; weather(); });
  document.addEventListener('visibilitychange', weather);
  photo.addEventListener('load', () => { startGlass(); placeBeads(); });
  if ('ResizeObserver' in window) new ResizeObserver(placeBeads).observe(plate);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; weather(); }).observe(plate);
  }
  for (const type of ['pointermove','pointerleave']) plate.addEventListener(type, event => {
    if (!glass || !raining || motion.matches || event.pointerType === 'touch') return;
    const rect = plate.getBoundingClientRect();
    glass.setPointer({ x: event.clientX - rect.left, y: event.clientY - rect.top, dx: event.movementX, dy: event.movementY, active: type === 'pointermove' });
  });
  weather();
  function selectPlate(tab) {
    const plateData = tab.dataset;
    photo.alt = plateData.description;
    photo.src = plateData.image;
    byId('scene-entry').href = plateData.entry;
    byId('scene-entry').firstElementChild.textContent = plateData.action;
    byId('scene-caption').textContent = plateData.caption;
    byId('frame-number').textContent = String(tabs.indexOf(tab) + 1).padStart(2,'0') + ' / ' + String(tabs.length).padStart(2,'0');
    plate.style.setProperty('--plate-ink', plateData.ink);
    tabs.forEach(t => t.setAttribute('aria-pressed', String(t === tab)));
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectPlate(tab));
    tab.addEventListener('keydown', event => {
      const move = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 };
      if (!(event.key in move)) return;
      event.preventDefault();
      const next = tabs[move[event.key]];
      selectPlate(next);
      next.focus();
    });
  });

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
