import React, { useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import { getCollection } from './li-collection.js';
import './long-chapters.css';
import EditorialHero from './EditorialHero.jsx';

const imageRoot = import.meta.env.BASE_URL + 'li/';
function usePassage(track, reading, update) {
  useLayoutEffect(() => {
    if (reading) return;
    const element = track.current;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let inView = false;
    let frame = 0;

    function paint() {
      frame = 0;
      if (!inView) return;
      const viewport = element.firstElementChild.getBoundingClientRect().height;
      const rect = element.getBoundingClientRect();
      const distance = -rect.top;
      const travel = rect.height - viewport;
      update(Math.max(0, Math.min(1, distance / Math.max(1, travel))), media.matches,
        Math.min(viewport, Math.max(0, viewport - rect.bottom)));
    }
    function requestPaint() {
      if (inView && !frame) frame = requestAnimationFrame(paint);
    }
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) {
        cancelAnimationFrame(frame);
        paint();
      }
    }, { rootMargin: '15% 0px' });
    const sizes = new ResizeObserver(requestPaint);
    visibility.observe(element);
    sizes.observe(element);
    window.addEventListener('scroll', requestPaint, { passive: true });
    media.addEventListener('change', requestPaint);
    return () => {
      cancelAnimationFrame(frame);
      visibility.disconnect();
      sizes.disconnect();
      window.removeEventListener('scroll', requestPaint);
      media.removeEventListener('change', requestPaint);
    };
  }, [reading, track, update]);
}

function ArchiveImage({ entry }) {
  return <img src={imageRoot + entry.file} alt={entry.alt} loading="lazy" decoding="async"
    width={entry.width} height={entry.height}
    style={{ '--lc-image-width': entry.width + 'px', '--lc-image-ratio': entry.width / entry.height }}/>;
}

function ChapterTitle({ chapter, lead, reading, english }) {
  const track = useRef(null);
  const heading = useRef(null);
  const update = useCallback((progress, reduced, uncover) => {
    const offset = !reduced && uncover > 0 ? 'translateY(' + uncover + 'px)' : 'none';
    track.current.style.setProperty('--lc-title-reveal', offset);
    if (heading.current) {
      heading.current.style.transform = reduced ? '' : 'scaleX(' + (.86 + .14 * progress).toFixed(4) + ')';
    }
  }, []);
  usePassage(track, reading, update);
  return <div className="lc-title-track" ref={track}>
    <div className="lc-title-card"><div className="lc-title-layout">
      <div className="lc-title-top"><span>{english ? 'CHAPTER ' + chapter.number : '第' + ({ I:'一', II:'二', III:'三', IV:'四' })[chapter.number] + '章'}</span></div>
      <div className="lc-title-middle">
        <h2 id={chapter.id + '-title'} aria-label={chapter.title} ref={heading}>
          {chapter.lines.map((line, index) => <span key={index} aria-hidden="true">{line}</span>)}
        </h2>
        <figure>{lead && <ArchiveImage entry={lead}/>}</figure>
      </div>
      <p className="lc-deck">{chapter.intro}</p>
    </div></div>
  </div>;
}

function ArchiveFigure({ entry, onOpen, english }) {
  return <figure className="lc-plate">
    <button type="button" onClick={() => onOpen(entry.id)} aria-label={(english ? 'Enlarge ' : '放大') + entry.title}>
      <ArchiveImage entry={entry}/>
    </button>
    <figcaption>{entry.title}</figcaption>
  </figure>;
}

function Passage({ section }) {
  return <div className="lc-passage">
    <h3>{section.heading}</h3>
    {section.paragraphs.map((text, index) => <p key={index}>{text}</p>)}
  </div>;
}

function ComparisonGallery({ anchor, sections, entries, onOpen, english }) {
  return <div className="lc-comparison">
    <div className="lc-comparison-anchor">
      <ArchiveFigure entry={anchor} onOpen={onOpen} english={english}/>
    </div>
    <div className="lc-comparison-pages">
      {sections.map((section, index) => <section key={index} className="lc-comparison-page">
        <Passage section={section}/>
        {section.item && <ArchiveFigure entry={entries.get(section.item)} onOpen={onOpen} english={english}/>}
      </section>)}
    </div>
  </div>;
}

export default function LongChapter({ chapter, children, afterStory, onOpen, language = 'zh', reading = false }) {
  const english = language === 'en';
  const entries = useMemo(() => new Map(getCollection(language).map(entry => [entry.id, entry])), [language]);
  const comparison = chapter.comparison;
  return <section id={chapter.id} aria-labelledby={chapter.id + '-title'} lang={english ? 'en' : 'zh-CN'}
    className={'lc-chapter' + (reading ? ' lc-reading' : '')}
    style={{ '--lc-color': chapter.color }}>
    <ChapterTitle chapter={chapter} lead={entries.get(chapter.leadItem)} english={english} reading={reading}/>
    <EditorialHero chapter={chapter} english={english} reading={reading} onOpen={onOpen}>{children}</EditorialHero>
    <article className="lc-essay" aria-label={chapter.title}>
      {chapter.sections.map((part, index) => {
        if (comparison && index >= comparison.start && index < comparison.start + comparison.count) {
          if (index !== comparison.start) return null;
          return <ComparisonGallery key={index} anchor={entries.get(comparison.anchor)} entries={entries}
            sections={chapter.sections.slice(index, index + comparison.count)} onOpen={onOpen} english={english}/>;
        }
        const entry = entries.get(part.item);
        return <React.Fragment key={index}>
          <section className={'lc-spread' + (index === 0 ? ' lc-opening-spread' : '') + (entry ? ' with-plate' : ' text-spread') + (index % 2 ? ' reversed' : '')}>
            <Passage section={part}/>
            {entry && <ArchiveFigure entry={entry} onOpen={onOpen} english={english}/>}
          </section>
          {index === 0 && afterStory}
        </React.Fragment>;
      })}
      <div className="lc-sources" aria-label={english ? 'Sources' : '史料出处'}>
        {chapter.sources.map(source => <a href={source.href} key={source.href} target="_blank" rel="noreferrer">{source.label}</a>)}
      </div>
    </article>
  </section>;
}
