import { printPlate } from './field-print.js?v=3bb9a5421758';

function frame(image, window) {
  return { image, crop: window ? window.split(' ').map(Number) : [0, 0, 1, 1], aim: .5 };
}

// Keep the outgoing view on the glass until the next photograph has decoded.
// Only the place the reader settles on gets a moving feed.
export function mountFeed(host, glass, report) {
  const fallback = document.getElementById('scene-image');
  const pictures = new Map();
  let take = null, request = 0, timer, warmup, film, incoming;
  let moving = true, suspended = false, ready = false;

  function imageAt(url) {
    if (!url) return Promise.reject(Error('Missing source'));
    if (pictures.has(url)) return pictures.get(url);
    const image = fallback.getAttribute('src') === url ? fallback : new Image();
    if (image !== fallback) image.src = url;
    const decoded = image.decode().then(() => image).catch(error => {
      pictures.delete(url);
      throw error;
    });
    if (pictures.size >= 9) pictures.delete(pictures.keys().next().value);
    pictures.set(url, decoded);
    return decoded;
  }

  function discard(video) {
    if (!video) return;
    video.onloadeddata = video.onerror = null;
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.remove();
  }

  function canPlay() {
    return ready && moving && !suspended && take?.row.clip && take.look === 'raw' && !take.compare;
  }

  function playback() {
    clearTimeout(timer);
    if (!canPlay()) {
      film?.pause();
      if (incoming) { discard(incoming); incoming = null; }
      if (ready) host.dataset.playback = film ? 'paused' : 'still';
      return;
    }
    if (film) {
      const current = film;
      current.play().then(() => {
        if (current === film && canPlay()) host.dataset.playback = 'loop';
      }).catch(() => {});
      return;
    }
    if (incoming) return;
    const ticket = request;
    timer = setTimeout(() => {
      if (ticket !== request || !canPlay()) return;
      const video = document.createElement('video');
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.loop = true;
      video.preload = 'auto';
      video.setAttribute('playsinline', '');
      video.setAttribute('aria-hidden', 'true');
      video.className = 'feed-source';
      incoming = video;
      // Keep the decoder in the viewport for inline playback on mobile Safari.
      host.prepend(video);
      video.onerror = () => {
        if (incoming === video) { incoming = null; discard(video); }
      };
      video.onloadeddata = async () => {
        try {
          await video.play();
          if (ticket !== request || incoming !== video || !canPlay()) return;
          glass.setFilm(video);
          film = video;
          incoming = null;
          host.dataset.playback = 'loop';
        } catch {
          if (incoming === video) { incoming = null; discard(video); }
        }
      };
      video.src = take.row.clip;
      video.load();
    }, 220);
  }

  async function draw(ticket, row, look, compare) {
    let main, companion = null, actualLook = look;
    try {
      [main, companion] = await Promise.all([imageAt(row.still), compare ? imageAt(row.pair).catch(() => null) : null]);
      if (request !== ticket) return;
      if (look !== 'raw') {
        try {
          const { blob } = await printPlate(main, look);
          if (request !== ticket) return;
          const proof = new Image(), url = URL.createObjectURL(blob);
          try { proof.src = url; await proof.decode(); main = proof; }
          finally { URL.revokeObjectURL(url); }
        } catch { actualLook = 'raw'; }
      }
      if (request !== ticket) return;
      const frames = [frame(main, row.crop)];
      if (companion) frames.push(frame(companion, row.pairWindow));
      glass.setFrames(frames);
      discard(film);
      film = null;
      take = { row, look: actualLook, compare: Boolean(companion) };
      ready = true;
      host.dataset.view = row.key;
      host.dataset.playback = 'still';
      host.removeAttribute('aria-busy');
      report({ ready, look: actualLook, compare: Boolean(companion) });
      playback();
    } catch {
      if (request !== ticket) return;
      host.removeAttribute('aria-busy');
      host.dataset.playback = 'unavailable';
      report({ ready: false, failed: true });
    }
  }
  return {
    show(row, look, compare, immediate = false) {
      const ticket = ++request;
      ready = false;
      clearTimeout(timer); clearTimeout(warmup);
      film?.pause();
      if (incoming) { discard(incoming); incoming = null; }
      take = row ? { row, look, compare } : null;
      host.dataset.playback = row ? 'loading' : 'still';
      host.setAttribute('aria-busy', String(Boolean(row)));
      report({ ready: false });
      if (!row) return;
      // Native momentum can pass many names in one frame. Skip the intermediate downloads.
      if (immediate) draw(ticket, row, look, compare);
      else warmup = setTimeout(() => draw(ticket, row, look, compare), 62);
    },
    setMotion(on) { moving = on; playback(); },
    suspend(on) { suspended = on; playback(); },
    get ready() { return ready; }
  };
}
