// Keep the boarding halt when changing train games or stepping back into the atlas.
const station = new URLSearchParams(location.search).get('from');
if (station) {
  for (const link of document.querySelectorAll('[data-halt-link]')) {
    const url = new URL(link.href);
    url.searchParams.set(link.dataset.haltLink, station);
    link.href = url.href;
    link.hidden = false;
  }
}
