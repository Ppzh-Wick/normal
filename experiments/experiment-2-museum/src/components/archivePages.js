// Each entry is a continuous piece of the reading order. A range lets a title,
// its illustration and its controls share one page without reparenting them.
function archiveUnits(room, available) {
  const units = [];
  const add = (first, last = first) => { if (first && last) units.push({first, last}); };
  const one = selector => room.querySelector(selector);
  const list = selector => room.querySelectorAll(selector).forEach(node => add(node));

  add(one('.archive-room-biography > aside'));
  list('.archive-room-chapter');
  add(one('.archive-room-eras'));
  list('.archive-room-events > article');
  add(one('.archive-room-places'));
  add(one('.archive-room-toolbar'), one('.archive-room-results'));
  list('.archive-room-work-list > article, .archive-room-empty');
  const gallery = one('.archive-gallery');
  if (gallery) {
    const index = one('.archive-gallery-index');
    const controls = one('.archive-gallery-controls');
    const taller = index.getBoundingClientRect().bottom > controls.getBoundingClientRect().bottom ? index : controls;
    if (taller.getBoundingClientRect().bottom - gallery.getBoundingClientRect().top > available) {
      add(gallery);
    } else {
      add(gallery, taller);
      add(one('.archive-gallery-provenance'));
    }
  }
  add(one('.archive-room-panel > .archive-room-note'));
  list('.archive-room-report-list > article');
  add(one('.archive-room-actions'));
  const footer = one('.archive-room-source-notes');
  if (footer.querySelector('details[open]')) {
    add(footer, footer.querySelector('summary'));
    list('.archive-room-source-notes details > p, .archive-room-source-notes li, .archive-room-source-directory > div');
  } else {
    add(footer);
  }
  return units;
}

export function layoutArchivePages(room, markers) {
  const chapter = room.closest('.archive-is-open');
  const changedMargins = new Set();
  const tallUnits = new Map();
  let scheduled = 0;
  let disposed = false;
  let openingSummary = null;

  function clearBreaks() {
    for (const [node, originalTabIndex] of tallUnits) {
      delete node.dataset.archiveOverflow;
      if (originalTabIndex === null) node.removeAttribute('tabindex');
      else node.setAttribute('tabindex', originalTabIndex);
    }
    tallUnits.clear();
    for (const node of changedMargins) node.style.removeProperty('margin-top');
    changedMargins.clear();
  }

  function arrange() {
    scheduled = 0;
    if (disposed || !chapter.isConnected) return;
    const chapterTop = chapter.getBoundingClientRect().top + window.scrollY;
    // Clearing breaks after a long archive was read may clamp scrollY while
    // the shorter result list is laid out. Read in document coordinates.
    const offset = (node, edge) => node.getBoundingClientRect()[edge] + window.scrollY - chapterTop;
    const size = window.innerHeight;
    const header = document.querySelector('.masthead').getBoundingClientRect().height;
    const inset = Math.ceil(header) + 18;
    const foot = 18;
    clearBreaks();
    const available = Math.max(1, size - inset - foot);
    room.style.setProperty('--archive-page-capacity', available + 'px');
    let page = 0;

    for (const {first, last} of archiveUnits(room, available)) {
      if (first === last && first.getBoundingClientRect().height > available) {
        // An exceptionally tall record remains intact, with native scrolling
        // available to both a wheel reader and a keyboard reader.
        tallUnits.set(first, first.getAttribute('tabindex'));
        first.tabIndex = 0;
        first.dataset.archiveOverflow = '';
      }
      const start = offset(first, 'top');
      const end = offset(last, 'bottom');
      if (end <= (page + 1) * size - foot + 1) continue;
      const nextStart = (page + 1) * size + inset;
      const gap = Math.max(0, nextStart - start);
      const margin = parseFloat(getComputedStyle(first).marginTop) || 0;
      first.style.marginTop = margin + gap + 'px';
      changedMargins.add(first);
      // A previous sibling may have a collapsing margin of its own.
      const shortfall = nextStart - offset(first, 'top');
      if (shortfall > 1) first.style.marginTop = margin + gap + shortfall + 'px';
      page++;
    }

    chapter.style.setProperty('--archive-paged-height', (page + 1) * size + 'px');
    const roomOffset = offset(room, 'top');
    const anchors = document.createDocumentFragment();
    for (let i = 0; i <= page; i++) {
      const anchor = document.createElement('span');
      anchor.dataset.readingSheet = '';
      anchor.style.top = (i * size - roomOffset) + 'px';
      anchors.append(anchor);
    }
    markers.replaceChildren(anchors);
    // If opening a record sent it to the next sheet, keep the disclosure the
    // reader just activated in view. Passive repagination preserves position.
    if (openingSummary?.parentElement?.open && room.contains(openingSummary) &&
        !document.querySelector('dialog:modal')) {
      const record = openingSummary.closest('.archive-room-events article') || openingSummary;
      const rect = record.getBoundingClientRect();
      if (rect.top < header || rect.bottom > size) {
        const targetPage = Math.min(page, Math.floor(offset(openingSummary, 'top') / size));
        window.scrollTo({top:chapterTop + targetPage * size, behavior:'instant'});
      }
    }
    openingSummary = null;
  }

  const schedule = () => {
    if (!disposed && !scheduled) scheduled = requestAnimationFrame(arrange);
  };
  // Filtering, selecting a new image, expanding a record, or a font loading
  // can change the next break. None of this work runs in the wheel handler.
  const mutation = new MutationObserver(records => {
    if (records.some(record => !markers.contains(record.target))) schedule();
  });
  mutation.observe(room, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['open']});
  const rememberOpening = event => {
    const summary = event.target.closest?.('summary');
    openingSummary = summary && !summary.parentElement.open ? summary : null;
  };
  window.addEventListener('resize', schedule);
  room.addEventListener('click', rememberOpening);
  room.addEventListener('load', schedule, true);
  document.fonts?.addEventListener('loadingdone', schedule);
  arrange();
  return () => {
    disposed = true;
    cancelAnimationFrame(scheduled);
    mutation.disconnect();
    window.removeEventListener('resize', schedule);
    room.removeEventListener('click', rememberOpening);
    room.removeEventListener('load', schedule, true);
    document.fonts?.removeEventListener('loadingdone', schedule);
    clearBreaks();
    chapter.style.removeProperty('--archive-paged-height');
    room.style.removeProperty('--archive-page-capacity');
    markers.replaceChildren();
  };
}
