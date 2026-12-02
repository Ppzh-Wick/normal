import React, {useEffect, useRef, useState} from 'react';
import './life-timeline.css';

const root = import.meta.env.BASE_URL + 'life-timeline/';
const version = '?v=timeline-3';
const edition = root + 'unsupported.html' + version + '#life';

function ReadingTimeline({english}) {
  const [records, setRecords] = useState([]);
  useEffect(() => {
    const controller = new AbortController();
    fetch(root + 'assets/cms/projects-dev.json?v=1967', {signal:controller.signal})
      .then(response => response.json())
      .then(items => setRecords(items.filter(item => item.recordType === 'year').sort((a,b) => a.year - b.year)))
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return <section id="life-timeline" className="lt-reading" lang="zh-CN">
    <details>
      <summary>{english ? 'Read the chronology in Chinese' : '按年份阅读生平'}</summary>
      {records.map(item => <article key={item.slug}><h3>{item.name}</h3><p>{item.description}</p></article>)}
      {records.length === 0 && <a href={edition}>查看全部年份</a>}
    </details>
  </section>;
}


function LiveTimeline({english, sound, blocked, onSoundChange}) {
  const host = useRef(null), frame = useRef(null), progress = useRef(0);
  const [mounted, setMounted] = useState(false), [visible, setVisible] = useState(false);
  const [loadState, setLoadState] = useState('loading'), [attempt, setAttempt] = useState(0);
  const [covered, setCovered] = useState(false), [interaction, setInteraction] = useState('passive');
  const [hidden, setHidden] = useState(document.hidden);
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const active = visible && !hidden && !covered && !blocked;
  const audible = sound && active;
  const ready = loadState === 'ready';

  function unavailable() {
    setInteraction('passive');
    setLoadState('failed');
  }

  function checkFrame(event) {
    // Browsers fire load even for an iframe error page. The bridge installs
    // this hook synchronously, before either the 3D scene or the reader is ready.
    if (!event.currentTarget.contentDocument?.defaultView?.liExhibitionFollowsHost) unavailable();
  }

  function retry() {
    host.current?.focus({preventScroll:true});
    setInteraction('passive');
    setLoadState('loading');
    setAttempt(current => current + 1);
  }

  function send(type, value) {
    frame.current?.contentWindow?.postMessage({source:'li-exhibition', type, value}, location.origin);
  }

  useEffect(() => {
    const node = host.current, preference = matchMedia('(prefers-reduced-motion: reduce)');
    const preload = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setMounted(true);
        preload.disconnect();
      }
    }, {rootMargin:'3200px 0px'});
    const visibility = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    const updateVisibility = () => setHidden(document.hidden);
    const motion = () => { setReduced(preference.matches); setLoadState('loading'); setInteraction('passive'); };
    const initialTravel = node.style.getPropertyValue('--lc-scene-travel');
    if (initialTravel) progress.current = Number(initialTravel);
    function travel(event) {
      progress.current = event.detail.progress;
      send('travel', progress.current);
    }
    function cover(event) {
      setCovered(event.detail.covered);
      if (event.detail.covered) send('release');
    }
    // The chapter track has stable bounds while the reveal clips and scales its iframe.
    preload.observe(node.closest('[data-life-travel]') || node);
    visibility.observe(node);
    node.addEventListener('li-scene-travel', travel);
    node.addEventListener('li-film-cover', cover);
    document.addEventListener('visibilitychange', updateVisibility);
    preference.addEventListener('change', motion);
    return () => {
      preload.disconnect(); visibility.disconnect();
      node.removeEventListener('li-scene-travel', travel);
      node.removeEventListener('li-film-cover', cover);
      document.removeEventListener('visibilitychange', updateVisibility);
      preference.removeEventListener('change', motion);
    };
  }, []);

  useEffect(() => {
    if (!mounted || loadState !== 'loading') return;
    // Slow connections can keep initializing while the visitor chooses how to continue.
    const timer = window.setTimeout(() => setLoadState(state => state === 'loading' ? 'slow' : state), 12000);
    return () => window.clearTimeout(timer);
  }, [mounted, loadState, attempt, reduced]);

  useEffect(() => { send('audio', audible); }, [audible]);
  useEffect(() => { send('active', active); }, [active]);
  useEffect(() => {
    if (interaction !== 'detail' || !visible || blocked || covered) return;
    // The exhibition header sits outside the iframe. A wheel gesture there
    // should also leave the visitor on the open year.
    function keepYearOpen(event) {
      if (event.ctrlKey) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    window.addEventListener('wheel', keepYearOpen, {capture:true, passive:false});
    return () => window.removeEventListener('wheel', keepYearOpen, true);
  }, [interaction, visible, blocked, covered]);
  useEffect(() => {
    function message(event) {
      if (event.origin !== location.origin || event.source !== frame.current?.contentWindow ||
          event.data?.source !== 'li-timeline') return;
      const {type, value} = event.data;
      const node = host.current;
      if (type === 'ready') {
        setLoadState('ready');
        send('active', active);
        send('travel', progress.current);
        send('audio', audible);
      } else if (type === 'unavailable') {
        unavailable();
      } else if (type === 'wheel') {
        // Carry wheel units and momentum into the exhibition's existing scroll handler.
        const wheel = new WheelEvent('wheel', {...value, bubbles:true, cancelable:true});
        if (node.dispatchEvent(wheel)) {
          const unit = wheel.deltaMode === 1 ? 16 : wheel.deltaMode === 2 ? innerHeight : 1;
          window.scrollBy({top:wheel.deltaY * unit, behavior:'instant'});
        }
      } else if (type === 'engaged') {
        // Gestures inside an iframe do not reach the host scroll controller.
        window.dispatchEvent(new Event('li-scroll-sync'));
        setInteraction('wall');
      } else if (type === 'detail') {
        setInteraction(current => value ? 'detail' : current === 'detail' ? 'wall' : current);
      } else if (type === 'release') {
        setInteraction('passive');
        if (Number.isFinite(value.progress)) {
          node.dispatchEvent(new CustomEvent('li-scene-seek', {bubbles:true, detail:{progress:value.progress}}));
          // A wheel may immediately follow the seek, before the native scroll event.
          window.dispatchEvent(new Event('li-scroll-sync'));
        }
        if (value.focus) node.focus({preventScroll:true});
      } else if (type === 'sound' && !blocked && visible) {
        onSoundChange?.(value);
      }
    }
    window.addEventListener('message', message);
    return () => window.removeEventListener('message', message);
  }, [audible, active, blocked, visible, onSoundChange]);

  return <section ref={host} id="life-timeline" className="lt-wall li-film" tabIndex={-1}
    aria-label={english ? 'Life timeline' : '生平时间线'}>
    {mounted && <>
      {loadState !== 'failed' && <iframe key={(reduced ? 'reading' : 'scene') + attempt} className="lt-frame" ref={frame}
        title={english ? 'Li Chengsan’s interactive timeline, in Chinese' : '李承三生平时间线'}
        src={reduced ? edition : root + 'index.html' + version} data-audible={audible} data-active={active}
        data-ready={ready || undefined} onLoad={checkFrame} tabIndex={ready ? undefined : -1}/>}
      <div className={'lt-loading' + (ready ? ' lt-loaded' : '')} aria-hidden={ready || undefined}>
        <img src={root + 'media/opening-preview.webp'} alt="" decoding="async"/>
        {!ready && <div className="lt-load-status">
          <span role="status">{loadState === 'failed'
            ? (english ? 'The timeline could not load.' : '时间线未能载入。')
            : (english ? 'Loading the timeline…' : '正在载入时间线…')}</span>
          {(loadState === 'slow' || loadState === 'failed') && <div className="lt-load-actions">
            <button type="button" onClick={retry}>{english ? 'Retry' : '重新载入'}</button>
            <a href={edition}>{english ? 'Read by year in Chinese' : '按年份阅读'}</a>
          </div>}
        </div>}
      </div>
    </>}
    {interaction === 'wall' && <button type="button" className="lt-return" onClick={() => send('return')}>
      {english ? '[ Back to the exhibition ]' : '[ 返回展览 ]'}
    </button>}
  </section>;
}

export default function LifeTimeline({language, reading=false, ...controls}) {
  return reading ? <ReadingTimeline english={language === 'en'}/> : <LiveTimeline english={language === 'en'} {...controls}/>;
}
