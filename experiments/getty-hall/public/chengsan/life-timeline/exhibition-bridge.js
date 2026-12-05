// Bookmarks from the first edition can point beyond the end of Li's life.
(() => {
  const reader = location.pathname.endsWith('/unsupported.html');
  const prefix = reader ? '#y' : '#!/work/';
  const retired = new Set(['1998', 'note-6', '2002']);
  function restoreBookmark() {
    if (!location.hash.startsWith(prefix) || !retired.has(location.hash.slice(prefix.length))) return;
    history.replaceState(history.state, '', prefix + '1967');
    if (reader) document.getElementById('y1967')?.scrollIntoView();
  }
  restoreBookmark();
  window.addEventListener('hashchange', restoreBookmark);
})();

(() => {
let segmenter;
const ignored = new Set(['的','了','和','与','在','是','有','什么','哪里','哪','年','我','请','想','查','一下','看看','关于','介绍','查询','李承三','先生','生平','他']);

function normalize(value) {
  return String(value || '').normalize('NFKC').toLowerCase().trim();
}

function words(value) {
  if (typeof Intl.Segmenter !== 'function') return value.split(/\s+/).filter(Boolean);
  segmenter ||= new Intl.Segmenter('zh-CN', {granularity: 'word'});
  return [...new Set([...segmenter.segment(value)].filter(part => part.isWordLike && !ignored.has(part.segment))
    .map(part => part.segment))];
}

function searchable(project) {
  return {project, name:normalize(project.name), slug:project.slug, year:project.year,
    summary:normalize(project.shortCopy), body:normalize(project.description)};
}

function rank(entry, query, terms) {
  const {project} = entry;
  if (query === entry.slug || query === entry.name) return 2000;
  const year = query.match(/(?:18|19|20)\d{2}/)?.[0];
  if (year && project.recordType === 'year' && Number(year) >= entry.year && Number(year) <= (project.endYear || entry.year)) {
    return 1500;
  }
  let score = 0;
  if (entry.name.includes(query)) score += 80;
  if (entry.summary.includes(query)) score += 60;
  if (entry.body.includes(query)) score += 40;
  for (const term of terms) {
    if (entry.name.includes(term)) score += 12;
    if (entry.summary.includes(term)) score += 9;
    if (entry.body.includes(term)) score += 4;
  }
  return score;
}

function answer(content, thread, entries, bySlug) {
  const context = /^I'm looking at ([\w-]+)\.\s*/.exec(content);
  const query = normalize(context ? content.slice(context[0].length) : content);
  const current = bySlug.get(context?.[1]) || bySlug.get(thread.lastSlug);
  const mainEntries = entries.filter(entry => entry.project.recordType === 'year').sort((a,b) => a.year-b.year);
  const lastYear = mainEntries.at(-1).year;
  const requestedYear = query.match(/(?:^|\D)((?:18|19|20)\d{2})(?!\d)/)?.[1];
  if (Number(requestedYear) > lastYear) {
    thread.queue = [];
    return {slug:'', text:`生平时间线到 ${lastYear} 年结束。`};
  }
  let choice;
  if (current && /^(?:介绍一下|详细|详情|展开|更多|全文|讲讲|details?|more)[吧。！!？?\s]*$/.test(query)) {
    choice = current;
  } else if (/^(?:下一年|下一个年份|下一条|next year|next)[。！!？?\s]*$/.test(query)) {
    thread.queue = [];
    choice = current ? mainEntries.find(entry => entry.year > current.year) : mainEntries[0];
    if (current?.year === lastYear) return {slug:'', text:`${lastYear} 年是这条生平时间线的最后一年。`};
  } else if (/^(?:上一个年份|上一条|上一年|previous)[。！!？?\s]*$/.test(query)) {
    choice = current && mainEntries.filter(entry => entry.year < current.year).at(-1);
  } else if (thread.queue.length && /^(?:还有吗|还有呢|换一个|另一个|another)[。！!？?\s]*$/.test(query)) {
    choice = bySlug.get(thread.queue.shift());
  } else {
    const terms = words(query);
    const ranked = entries.map(entry => ({entry, score:rank(entry,query,terms)})).filter(x => x.score > 0)
      .sort((a,b) => b.score-a.score || Number(b.entry.project.recordType === 'year')-Number(a.entry.project.recordType === 'year') || a.entry.year-b.entry.year);
    choice = ranked[0]?.entry;
    thread.queue = ranked.slice(1).map(x => x.entry.slug);
  }
  if (!choice) return {slug:'',text:'没有找到相应条目。可以试试「1899年」「嘉陵江」或「石油地质」。'};
  thread.lastSlug = choice.slug;
  return {slug:choice.slug,text:choice.project.name + '　' + choice.project.description};
}


let searchIndex;
const thread = { lastSlug: '', queue: [] };
window.timelineSearch = async (message, current) => {
  searchIndex ||= fetch('assets/cms/projects-dev.json?v=1967').then(r => r.json()).then(projects => {
    const entries = projects.map(searchable).sort((a, b) => a.project.priority - b.project.priority || a.name.localeCompare(b.name));
    return { entries, bySlug: new Map(entries.map(entry => [entry.slug, entry])) };
  }).catch(error => { searchIndex = null; throw error; });
  const {entries, bySlug} = await searchIndex;
  return answer(current ? "I'm looking at " + current + ". " + message : message, thread, entries, bySlug);
};
})();

// The host owns the scroll journey. The archived scene still owns its menus,
// picking, archive search, sound, and detail camera when a visitor interacts.
(() => {
  if (window.parent === window) return;
  const tell = (type, value) => parent.postMessage({source:'li-timeline', type, value}, location.origin);
  const reading = location.pathname.endsWith('/unsupported.html');
  // Context loss on the scene canvas does not bubble. A fresh iframe on retry
  // recreates its GPU resources and receives the current exhibition position.
  if (!reading) document.addEventListener('webglcontextlost', event => {
    if (event.target.matches('#Stage canvas')) tell('unavailable');
  }, true);
  const clamp = value => Math.max(0, Math.min(1, value));
  let area, ready = false, engaged = false, progress = 0;
  let audioAllowed = frameElement?.dataset.audible === 'true', updatingAudio = false;
  let active = frameElement?.dataset.active !== 'false', suspended = false;
  let loadTimeLeft = 60000;
  let activeSince = active && !document.hidden ? performance.now() : null;
  const pausedHere = new Map();
  window.liExhibitionMuted = () => !audioAllowed;
  const extent = () => Math.max(0, (area?.scrollHeight || 0) - (area?.clientHeight || 0));
  const inYearDetail = () => !reading && !!window.AppState?.get('Work/project');
  window.liExhibitionFollowsHost = () => ready && !engaged && !inYearDetail();

  function paint() {
    if (ready && !suspended && !engaged) area.scrollTop = progress * extent();
  }
  function pauseVideo(video) {
    if (!(video instanceof HTMLVideoElement) || video.paused || video.ended) return;
    pausedHere.set(video, video.currentSrc);
    video.pause();
  }
  function syncActivity() {
    const pause = !active || document.hidden;
    if (!ready) {
      // A tab switch or leaving this chapter pauses the visitor's wait budget.
      const now = performance.now();
      if (activeSince !== null) loadTimeLeft -= now - activeSince;
      activeSince = pause ? null : now;
      return;
    }
    if (reading) return;
    if (pause === suspended) return;
    suspended = pause;
    if (pause) {
      window.Render.pause();
      document.querySelectorAll('video').forEach(pauseVideo);
      pauseVideo(window.AppState.get('ViewController/video')?.video?.video);
    } else {
      window.Render.resume();
      for (const [video, src] of pausedHere) {
        if (video.currentSrc === src && video.paused && !video.ended) video.play().catch(() => {});
      }
      pausedHere.clear();
      paint();
    }
  }
  document.addEventListener('visibilitychange', syncActivity);
  document.addEventListener('play', event => {if (suspended) pauseVideo(event.target);}, true);
  function engage() {
    if (ready && !engaged) {
      engaged = true;
      tell('engaged');
    }
  }
  function release({sync = true, focus = false} = {}) {
    if (!engaged) return;
    if (sync) progress = clamp(area.scrollTop / Math.max(1,extent()));
    engaged = false;
    if (!reading) {
      if (AppState.get('ViewController/contact')) AppState.set('ViewController/contact', false);
      if (AppState.get('Work/project')) AppState.set('ViewController/navigate', 'work');
    }
    tell('release', {progress:sync ? progress : null, focus});
  }

  function setAudio(allowed) {
    audioAllowed = !!allowed;
    if (reading || !ready || !!AppState.get('Global/audioEnabled') === audioAllowed) return;
    updatingAudio = true;
    AppState.set('Global/audioEnabled', audioAllowed);
    updatingAudio = false;
  }
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== parent || event.data?.source !== 'li-exhibition') return;
    const {type, value} = event.data;
    if (type === 'travel' && Number.isFinite(value)) {
      if (inYearDetail()) return;
      if (engaged && Math.abs(value-progress) > .0001) release({sync:false});
      progress = clamp(value);
      paint();
    } else if (type === 'active') {active = !!value; syncActivity();}
    else if (type === 'audio') setAudio(value);
    else if (type === 'release') release({sync:false});
    else if (type === 'return' && !inYearDetail()) release({focus:true});
  });

  window.addEventListener('pointerdown', engage, {capture:true, passive:true});
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && engaged && !inYearDetail()) {
      event.preventDefault();
      release({focus:true});
    } else if (event.key === 'Tab' || event.key === 'Enter') engage();
  }, true);
  window.addEventListener('wheel', event => {
    if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (inYearDetail()) return;
    if (reading && matchMedia('(prefers-reduced-motion: reduce)').matches) engage();
    if (engaged) {
      if (!reading && AppState.get('ViewController/contact')) return;
      const atStart = area.scrollTop <= 1 && event.deltaY < 0;
      const atEnd = area.scrollTop >= extent()-1 && event.deltaY > 0;
      if (!atStart && !atEnd) return;
      release();
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    tell('wheel', {deltaX:event.deltaX, deltaY:event.deltaY, deltaMode:event.deltaMode});
  }, {capture:true, passive:false});

  function attach() {
    area = reading ? document.scrollingElement : document.querySelector('.FXScroll');
    if (!area || (!reading && (!window.AppState?.get('Global/loadFinished') || !window.CMSData?.workPages?.length))) {
      if (activeSince === null || performance.now() - activeSince < loadTimeLeft) setTimeout(attach, 150);
      else if (!reading) location.replace(window._UNSUPPORTED_PAGE_);
      return;
    }
    ready = true;
    // Boundary transfer is explicit so scroll inside a card cannot also move its host.
    document.documentElement.style.overscrollBehaviorY = 'contain';
    area.style.overscrollBehaviorY = 'contain';
    if (!reading) {
      AppState.bind('Work/project', project => {
        if (project) engage();
        tell('detail', !!project);
      });
      setAudio(audioAllowed);
      AppState.bind('Global/audioEnabled', state => {
        if (!engaged || updatingAudio || !!state === audioAllowed) return;
        audioAllowed = !!state;
        tell('sound', audioAllowed);
      });
    }
    window.addEventListener('resize', paint);
    syncActivity();
    paint();
    tell('ready');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', attach, {once:true});
  else attach();
})();
