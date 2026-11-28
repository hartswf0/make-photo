/* The soundtrack: a small radio any edition can carry. It streams albums from the MOTO halls (hartswf0.github.io/moto), listed in
   soundtrack/albums.json (every hall: name, hall page, tracks), and can also hand over to a score the edition plays itself.

     <script src="../soundtrack/soundtrack.js" data-album="firstwintera" data-score="MesaScore"></script>

   data-album  the album it opens on.
   data-score  the name of a global with { start(), mute(bool) }: the edition's own score. It is then the first choice, and the default.

   On screen it is one round button (#st .stb) that shows whether music is playing. Tapping it opens a panel (#stp): what is playing,
   back / pause / next, volume, and every album with a box to find one. Music is on by default: it starts on the first tap or key
   anywhere on the page, since no browser will play before one (and an iPhone only counts the end of a tap, so it listens for that too).
   A track that will not load is skipped. The last choice and volume are remembered for each edition.
   window.Soundtrack = { next, prev, toggle, pick(key), open(bool), audio }. */
(() => {
  "use strict";
  const me = document.currentScript, here = me.src.replace(/[^/]*$/, ""), want = me.dataset.album || "", scoreName = me.dataset.score || "", KEY = "soundtrack3:" + location.pathname;
  const css = `#st{position:fixed;left:max(12px,env(safe-area-inset-left,0px));bottom:calc(58px + env(safe-area-inset-bottom,0px));z-index:6}
  body.touch #st{bottom:auto;top:calc(84px + env(safe-area-inset-top,0px))}body.cinema #st{display:none}
  #st .stb{all:unset;box-sizing:border-box;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;cursor:pointer;background:rgba(18,14,12,.55);border:1px solid rgba(243,237,226,.3);color:#f3ede2;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
  #st .stb:focus-visible,#stp button:focus-visible,#stp input:focus-visible{outline:2px solid #f2a83a;outline-offset:2px}
  #st .eq{display:flex;gap:3px;align-items:flex-end;height:16px}#st .eq i{width:3px;height:4px;background:currentColor;border-radius:1px}
  #st.on .eq i{animation:steq .9s ease-in-out infinite alternate}#st.on .eq i:nth-child(2){animation-delay:-.3s}#st.on .eq i:nth-child(3){animation-delay:-.6s}#st.on .eq i:nth-child(4){animation-delay:-.15s}
  @keyframes steq{from{height:3px}to{height:16px}}@media (prefers-reduced-motion:reduce){#st.on .eq i{animation:none;height:11px}}
  #stp{position:fixed;inset:0;z-index:30;display:grid;align-items:end;justify-items:center;background:rgba(8,6,5,.5);color:#f3ede2;font:12px/1.4 ui-monospace,Menlo,Consolas,monospace;animation:stfade .2s}
  #stp[hidden]{display:none}@keyframes stfade{from{opacity:0}}@keyframes stup{from{transform:translateY(36px);opacity:0}}
  #stp .sheet{box-sizing:border-box;width:min(100%,460px);max-height:min(82vh,640px);display:grid;grid-template-rows:auto auto auto 1fr;gap:12px;padding:10px 18px calc(16px + env(safe-area-inset-bottom,0px));background:linear-gradient(rgba(34,26,21,.96),rgba(16,13,11,.99));border:1px solid rgba(243,237,226,.2);border-bottom:0;border-radius:22px 22px 0 0;box-shadow:0 -14px 50px rgba(0,0,0,.55);animation:stup .3s cubic-bezier(.2,.9,.3,1)}
  #stp .grab{width:40px;height:4px;border-radius:2px;background:rgba(243,237,226,.3);justify-self:center}
  #stp .now{display:grid;gap:3px;text-align:center}#stp .now small{letter-spacing:.16em;text-transform:uppercase;font-size:9px;color:rgba(243,237,226,.6)}#stp .now b{font:italic 400 20px/1.25 Georgia,serif;text-wrap:balance}#stp .now span{color:rgba(243,237,226,.7);font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #stp .ctl{display:grid;grid-template-columns:1fr auto auto auto 1fr;gap:14px;align-items:center}#stp .ctl input{grid-column:1/-1;width:100%;accent-color:#f2a83a;margin:2px 0 0}
  #stp button{all:unset;box-sizing:border-box;cursor:pointer;color:#f3ede2;text-align:center;transition:transform .12s,background .15s}#stp button:active{transform:scale(.92)}
  #stp .ctl button{width:48px;height:48px;border-radius:50%;border:1px solid rgba(243,237,226,.3);font:600 15px/48px ui-monospace,Menlo,monospace}#stp .ctl .pp{width:64px;height:64px;line-height:64px;font-size:20px;background:#f2a83a;border-color:#f2a83a;color:#1a120a}
  #stp .ctl .x{grid-column:5;justify-self:end;width:40px;height:40px;line-height:40px;border-color:transparent;color:rgba(243,237,226,.7);font-size:18px}#stp .ctl .sp{grid-column:1}
  #stp .lib{display:grid;grid-template-rows:auto 1fr;gap:8px;min-height:0}#stp .lib input{all:unset;box-sizing:border-box;width:100%;padding:10px 14px;border-radius:22px;background:rgba(243,237,226,.08);border:1px solid rgba(243,237,226,.16);font:12px/1.2 ui-monospace,Menlo,monospace;color:#f3ede2}#stp .lib input::placeholder{color:rgba(243,237,226,.45)}
  #stp ul{list-style:none;margin:0;padding:0;overflow-y:auto;-webkit-overflow-scrolling:touch;display:grid;gap:2px;align-content:start;min-height:120px}
  #stp li button{display:flex;width:100%;gap:10px;align-items:baseline;padding:11px 12px;border-radius:12px;text-align:left;font:italic 400 15px/1.25 Georgia,serif}#stp li button small{margin-left:auto;font:10px/1 ui-monospace,Menlo,monospace;color:rgba(243,237,226,.5);white-space:nowrap}
  #stp li button[aria-current="true"]{background:rgba(242,168,58,.18);color:#f7c877}
  @media (orientation:landscape) and (max-height:520px){#stp{justify-items:end;align-items:stretch}#stp .sheet{width:min(54vw,460px);max-height:none;height:100%;border-radius:22px 0 0 22px;border-bottom:1px solid rgba(243,237,226,.2);border-right:0;padding-top:14px}#stp .grab{display:none}}`;
  const el = document.createElement("div"); el.id = "st";
  el.innerHTML = `<button class="stb" type="button" aria-label="Music" aria-haspopup="dialog"><span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span></button>`;
  const pn = document.createElement("div"); pn.id = "stp"; pn.hidden = true; pn.setAttribute("role", "dialog"); pn.setAttribute("aria-label", "Music");
  pn.innerHTML = `<div class="sheet"><div class="grab"></div><div class="now"><small>Now playing</small><b>…</b><span></span></div>
    <div class="ctl"><span class="sp"></span><button data-a="prev" aria-label="Previous track">‹‹</button><button class="pp" data-a="toggle" aria-label="Play or pause">▶</button><button data-a="next" aria-label="Next track">››</button><button class="x" data-a="close" aria-label="Close">✕</button><input type="range" min="0" max="100" aria-label="Volume"></div>
    <div class="lib"><input type="search" placeholder="Find an album" aria-label="Find an album"><ul></ul></div></div>`;
  const stl = document.createElement("style"); stl.textContent = css; document.head.appendChild(stl); (document.body || document.documentElement).append(el, pn);
  const audio = new Audio(); audio.preload = "none"; let base = "", albums = [], cur = scoreName ? "score" : want, ti = 0, started = false, fails = 0, off = false, vol = .55;
  const NOW = pn.querySelector(".now b"), SUB = pn.querySelector(".now span"), PP = pn.querySelector(".pp"), UL = pn.querySelector("ul"), FIND = pn.querySelector(".lib input"), VOL = pn.querySelector('input[type="range"]');
  const score = () => scoreName && window[scoreName], album = () => albums.find(a => a.key === cur), esc = s => String(s).replace(/[<&"]/g, c => ({ "<": "&lt;", "&": "&amp;", '"': "&quot;" })[c]);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ k: cur, i: ti, v: vol, off })); } catch (e) { } };
  const playing = () => cur === "score" ? started && !off : !audio.paused;
  const show = () => { const a = album(); NOW.textContent = cur === "score" ? "The score" : a ? a.tracks[ti].t.replace(/^Someone Wrote My First Winter - /, "") : "…"; SUB.textContent = cur === "score" ? "Written for this world; it follows what you do" : a ? `${a.label} · ${ti + 1} of ${a.tracks.length}` : "";
    PP.textContent = playing() ? "❙❙" : "▶"; el.classList.toggle("on", playing()); for (const b of UL.querySelectorAll("button")) b.setAttribute("aria-current", b.dataset.k === cur); };
  const play = () => { const s = score(); audio.volume = vol; if (cur === "score") { audio.pause(); if (s) { s.start(); s.mute(off); } } else { if (s) s.mute(true); const a = album(); if (a) { const u = base + a.tracks[ti].u; if (audio.dataset.u !== u) { audio.src = u; audio.dataset.u = u; } if (!off) audio.play().catch(() => { }); } } show(); save(); };
  const list = () => { const q = FIND.value.trim().toLowerCase(); UL.innerHTML = ((scoreName && !q ? `<li><button data-k="score">The score<small>made for this world</small></button></li>` : "") + albums.filter(a => !q || a.label.toLowerCase().includes(q)).map(a => `<li><button data-k="${esc(a.key)}">${esc(a.label)}<small>${a.tracks.length} tracks</small></button></li>`).join("")) || `<li><button disabled>Nothing by that name</button></li>`; show(); };
  const step = d => { const a = album(); if (!a) return; ti = (ti + d + a.tracks.length) % a.tracks.length; off = false; play(); };
  const api = { audio, next() { step(1); }, prev() { step(-1); }, toggle() { started = true; off = !off; if (cur === "score") { const s = score(); if (s) { s.start(); s.mute(off); } } else if (off) audio.pause(); else play(); show(); save(); },
    pick(k) { cur = k; ti = 0; off = false; started = true; play(); }, open(on) { pn.hidden = on === false; if (!pn.hidden) { list(); const c = UL.querySelector('[aria-current="true"]'); if (c) c.scrollIntoView({ block: "center" }); } }, close() { pn.hidden = true; } };
  audio.addEventListener("ended", () => step(1)); audio.addEventListener("playing", () => { fails = 0; show(); }); audio.addEventListener("pause", show); audio.addEventListener("error", () => { if (started && cur !== "score" && ++fails < 4) step(1); });
  el.querySelector(".stb").addEventListener("click", () => { kick(); api.open(true); });
  pn.addEventListener("click", e => { if (e.target === pn) return api.close(); const b = e.target.closest("button"); if (!b) return; if (b.dataset.a) api[b.dataset.a](); else if (b.dataset.k) api.pick(b.dataset.k); });
  FIND.addEventListener("input", list); VOL.addEventListener("input", () => { vol = VOL.value / 100; audio.volume = vol; const s = score(); if (s && s.volume) s.volume(vol); save(); });
  for (const box of [el, pn]) for (const ev of ["pointerdown", "pointerup", "touchstart", "touchend", "keydown", "keyup", "wheel"]) box.addEventListener(ev, e => e.stopPropagation());
  addEventListener("keydown", e => { if (e.key === "Escape" && !pn.hidden) api.close(); });
  /* on by default: the first tap or key anywhere starts it, and it keeps trying on each one until something is really playing */
  const EVS = ["pointerdown", "pointerup", "touchend", "click", "keydown"], kick = () => { if (off) return done(); started = true; if (cur === "score" || !audio.paused) { if (cur === "score") play(); return done(); } play(); }, done = () => { for (const ev of EVS) removeEventListener(ev, kick, true); };
  for (const ev of EVS) addEventListener(ev, kick, true); audio.addEventListener("playing", done);
  fetch(here + "albums.json").then(r => r.json()).then(d => { base = d.base; albums = d.albums;
    try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s) { if (s.k === "score" ? scoreName : albums.some(a => a.key === s.k)) { cur = s.k; ti = s.i || 0; } if (typeof s.v === "number") vol = Math.max(0, Math.min(1, s.v)); off = !!s.off; } } catch (e) { }
    if (cur !== "score" && !album()) cur = albums.some(a => a.key === want) ? want : albums[0].key; const a = album(); if (a) ti = Math.min(ti, a.tracks.length - 1); VOL.value = Math.round(vol * 100); list(); if (started) play(); }).catch(() => { NOW.textContent = "Music unavailable"; });
  window.Soundtrack = api;
})();
