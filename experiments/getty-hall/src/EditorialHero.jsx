import React, { useLayoutEffect, useRef } from 'react';

import { getCollection } from './li-collection.js';

const clamp = value => Math.max(0, Math.min(1, value));

function PosterTitle({ lines, english }) {
  const artwork = useRef(null);
  useLayoutEffect(() => {
    const ctx = document.createElement('canvas').getContext('2d');
    if (!ctx) return;
    const rows = Array.from(artwork.current.querySelectorAll('svg'));
    function fitRows() {
      for (const row of rows) {
        const text = row.firstElementChild;
        const style = getComputedStyle(text);
        ctx.font = style.fontWeight + ' 100px ' + style.fontFamily;
        const metrics = ctx.measureText(text.textContent);
        const left = metrics.actualBoundingBoxLeft;
        const ascent = metrics.actualBoundingBoxAscent;
        const width = left + metrics.actualBoundingBoxRight;
        const height = ascent + metrics.actualBoundingBoxDescent;
        if (width > 0 && height > 0) {
          row.setAttribute('viewBox', [-left - 1.3, -ascent - 1.3, width + 2.6, height + 2.6].join(' '));
        }
      }
    }
    fitRows();
    document.fonts?.addEventListener('loadingdone', fitRows);
    return () => document.fonts?.removeEventListener('loadingdone', fitRows);
  }, [lines]);
  return <h3 className="lc-editorial-title" aria-label={lines.join(english ? ' ' : '')}>
    <span className="lc-editorial-outer">
      <span className="lc-editorial-pin">
        <svg ref={artwork} className="lc-editorial-ink" viewBox="0 0 1511 408" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          {lines.map((line, i) => <svg key={i} x="0" y={i * 208} width="1511" height="200" viewBox="0 -90 500 100" preserveAspectRatio="none">
            <text x="0" y="0">{english ? line.toUpperCase() : line}</text>
          </svg>)}
        </svg>
      </span>
    </span>
  </h3>;
}

export default function EditorialHero({ chapter, english, reading, onOpen, children }) {
  const track = useRef(null), sheet = useRef(null), film = useRef(null), resume = useRef(null);
  const covered = useRef(false), imageWindow = useRef(null);
  const hold = useRef(null);
  const timeline = chapter.id === 'life-chapter';
  const interactive = timeline || chapter.id === 'people-chapter';
  const plate = getCollection(english ? 'en' : 'zh').find(entry => entry.id === chapter.heroItem);
  const sceneName = { 'people-chapter': ['关系图谱','map'], 'life-chapter': ['时间线','timeline'], 'campus-chapter': ['影像','film'], 'memory-chapter': ['老照片','photographs'] }[chapter.id];
  useLayoutEffect(() => {
    if (reading) return;
    const block = track.current, paper = sheet.current, stage = film.current;
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const scene = stage.firstElementChild;
    const marker = hold.current;
    let near = false, frame = 0;
    let lastTravel, fullScene;
    const notifyFilm = value => {
      if (covered.current === value) return;
      covered.current = value;
      stage.querySelector('.li-film')?.dispatchEvent(new CustomEvent('li-film-cover', { detail: { covered: value } }));
    };
    function paint() {
      frame = 0;
      if (!near) return;
      const reduced = preference.matches;
      const distance = -block.getBoundingClientRect().top;
      const start = marker?.offsetTop;
      const length = marker?.offsetHeight;
      const inHold = timeline && !reduced && length > 0 && distance >= start && distance <= start + length;
      if (timeline && !reduced && length > 0) {
        const travel = clamp((distance - start) / length);
        if (lastTravel !== travel) {
          lastTravel = travel;
          scene.style.setProperty('--lc-scene-travel', String(travel));
          scene.dispatchEvent(new CustomEvent('li-scene-travel', {detail:{progress:travel}}));
        }
      }
      // Between the reveal and the exit only the years move. Leave the
      // stationary chapter sheet and its full-screen frame alone.
      if (inHold && fullScene) return;
      const height = stage.offsetHeight;
      if (!height) return;
      const top = paper.getBoundingClientRect().top;
      const imageBounds = imageWindow.current.getBoundingClientRect();
      const imagePass = clamp((height-imageBounds.top)/(height+imageBounds.height));
      const entrance = clamp((height - top) / height);
      let exit = reduced ? 0 : clamp(1.5 - top / height);
      let arrival = reduced ? 1 : clamp(distance / height);
      if (timeline && fullScene !== inHold) {
        fullScene = inHold;
        stage.toggleAttribute('data-full-scene', inHold);
      }
      if (marker && !reduced && start > 0 && length > 0) {
        const entry = clamp((distance / start - .20) / .80);
        arrival = entry * entry * (3 - 2 * entry);
        exit = clamp((distance - start - length) / height);
        stage.style.setProperty('--lc-scene-inset', (40 * (1 - arrival)).toFixed(3) + '%');
        stage.style.setProperty('--lc-scene-scale', (1 - .25 * (1 - arrival) - .30 * exit).toFixed(5));
        stage.style.setProperty('--lc-scene-opacity', (1 - .40 * (1 - arrival) - .80 * exit).toFixed(4));
      }
      // The original lettering travels from the bottom edge to 70vh above the top.
      const stretch = clamp((height - top) / (1.7 * height));
      const finalY = .3 * (1 - (innerWidth * 110 / 1800) / height);
      const s = reduced ? 1 : 2 + (Math.max(.12, finalY) - 2) * stretch;
      // The editorial page opens from its right edge as the reader reaches the first plate.
      const reveal = clamp((-top / height - 1) / 2);
      const w = reduced ? 1 : .87 + .13 * (.5 - .5 * Math.cos(Math.PI * reveal));
      paper.style.setProperty('--lc-ink-scale', s.toFixed(5));
      imageWindow.current.style.setProperty('--plate-shift', (reduced ? 0 : -10 + 10*imagePass).toFixed(3)+'%');
      block.parentElement.style.setProperty('--lc-paper-scale', w.toFixed(6));
      block.style.setProperty('--lc-film-shade', Math.max(.45 * (1-arrival), .8 * exit).toFixed(4));
      block.style.setProperty('--lc-film-scale', (1 - .3 * exit).toFixed(5));
      block.style.setProperty('--lc-transport-opacity', (1 - exit).toFixed(4));
      const rail = clamp((entrance - .17) / .32);
      resume.current.style.left = (50 - 43.5 * rail) + '%';
      stage.inert = (marker ? arrival < .98 : arrival <= .001) || exit >= .99;
      resume.current.hidden = reduced || entrance < .16 || w > .90;
      notifyFilm(exit >= .99);
    }
    function seek(event) {
      if (!marker || preference.matches || !Number.isFinite(event.detail?.progress)) return;
      const y = scrollY + block.getBoundingClientRect().top + marker.offsetTop + marker.offsetHeight * clamp(event.detail.progress);
      window.scrollTo({top: y, behavior:'instant'});
    }
    const queue = () => { if (near && !frame) frame = requestAnimationFrame(paint); };
    const visibility = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      if (near) queue();
      else if (entry.boundingClientRect.bottom <= 0) block.parentElement.style.setProperty('--lc-paper-scale', '1');
    }, { rootMargin: '230% 0px' });
    const geometry = new ResizeObserver(queue);
    visibility.observe(block);geometry.observe(stage);geometry.observe(paper);
    window.addEventListener('scroll', queue, { passive: true });
    if (timeline) scene.addEventListener('li-scene-seek', seek);
    preference.addEventListener('change', queue);
    return () => {
      cancelAnimationFrame(frame);visibility.disconnect();geometry.disconnect();
      window.removeEventListener('scroll', queue);preference.removeEventListener('change', queue);
      scene.removeEventListener('li-scene-seek', seek);
      block.parentElement?.style.removeProperty('--lc-paper-scale');
    };
  }, [reading, timeline]);
  function returnToFilm() {
    const target = film.current?.querySelector('.li-film');
    const y = track.current.getBoundingClientRect().top + window.scrollY + (hold.current?.offsetTop ?? film.current.offsetHeight);
    window.scrollTo({top:y, behavior:'instant'});
    if (!target) {
      const scene = film.current.querySelector('section[id]');
      film.current.inert = false;
      scene?.setAttribute('tabindex', '-1');
      scene?.focus({preventScroll:true});
      return;
    }
    film.current.inert = false;
    covered.current = false;
    target.dispatchEvent(new CustomEvent('li-film-cover', { detail: { covered: false } }));
    target.setAttribute('tabindex', '-1');target.focus({ preventScroll: true });
    target.dispatchEvent(new CustomEvent('li-resume-film', { bubbles: true }));
  }
  const title = <PosterTitle lines={chapter.posterLines} english={english}/>;
  const image = <figure className="lc-hero-plate">
    <button type="button" ref={imageWindow} onClick={() => onOpen(plate.id)} aria-label={(english ? 'Enlarge ' : '放大') + plate.title}>
      <img src={import.meta.env.BASE_URL + 'li/' + plate.file} loading="lazy" decoding="async"
        width={plate.width} height={plate.height} alt={plate.alt}/>
    </button>
    <figcaption>{plate.title}</figcaption>
  </figure>;
  if (reading) return <>{children}<header className="lc-editorial-reading" id={chapter.id + '-essay'}>{title}<p>{chapter.posterIntro}</p>{image}</header></>;
  return <div className="lc-story-track" ref={track} data-life-travel={timeline ? '' : undefined} data-interactive-scene={interactive ? '' : undefined}>
    {interactive && <div className="lc-scene-hold" aria-hidden="true" ref={hold}/>}
    <div className="lc-sticky-story" data-header-tone="dark">
      <div className="lc-film-holder" ref={film}>{children}</div>
      <button className="lc-resume" type="button" ref={resume} hidden onClick={returnToFilm}>{english ? '[ Resume '+sceneName[1]+' ]' : '[ 回到'+sceneName[0]+' ]'}</button>
    </div>
    <header className="lc-sheet" ref={sheet} id={chapter.id + '-essay'}>
      <div className="lc-sheet-fade" aria-hidden="true"/>
      {title}
      <p className="lc-editorial-description">{chapter.posterIntro}</p>
      {image}
    </header>
  </div>;
}
