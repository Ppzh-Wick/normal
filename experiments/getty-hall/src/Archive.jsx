import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { drawTitle } from './lettering.js';
import './archive.css';

const photoBase = import.meta.env.BASE_URL + 'photos/';
const creditUrl = photoBase + 'sources.json';
const chapters = [
  ['opening', 'Introduction', 'Prologue'],
  ['interior', 'Ship in the Box', 'Chapter I'],
  ['exterior', 'Sails of Steel', 'Chapter II'],
  ['organ', 'Bouquet of Sound', 'Chapter III'],
  ['conclusion', 'A Place to Gather', 'Conclusion'],
  ['index', 'Index', 'Highlights'],
];

export const items = [
  ['exterior', 'Walt Disney Concert Hall'],
  ['construction', 'Steel frame under construction'],
  ['auditorium', 'Inside the auditorium'],
  ['stage', 'The stage and organ'],
  ['lobby', 'Geometry of the lobby'],
  ['skin', 'The steel exterior'],
  ['street', 'The hall at street level'],
  ['organ', 'The concert organ'],
  ['district', 'The hall from City Hall'],
].map(([id, title]) => ({ id, title, image: photoBase + id + '.jpg' }));

const number = index => String(index + 1).padStart(2, '0');
let creditRequest;

function useCredits() {
  const [credits, setCredits] = useState(null);
  useEffect(() => {
    let active = true;
    if (!creditRequest) {
      creditRequest = fetch(creditUrl).then(response => {
        if (!response.ok) throw new Error('Photo attribution unavailable');
        return response.json();
      }).then(entries => Object.fromEntries(entries.map(entry => [entry.file, entry])))
        .catch(() => {
          creditRequest = undefined;
          return null;
        });
    }
    creditRequest.then(result => { if (active) setCredits(result); });
    return () => { active = false; };
  }, []);
  return credits;
}

function LetterBand({ word, widths, className }) {
  const band = useRef(null);
  useLayoutEffect(() => {
    Array.from(band.current.children).forEach((cell, index) => {
      drawTitle(cell, [word[index]]);
    });
  }, [word]);
  return <div ref={band} role="img" aria-label={word} className={'gh-letter-band ' + className}
    style={{ gridTemplateColumns: widths.map(width => width + 'fr').join(' ') }}>
    {Array.from(word, (_, index) => <span key={index} aria-hidden="true" />)}
  </div>;
}

function handleChapter(event, id, navigate) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigate(id);
}

export function Menu({ navigate, close }) {
  const reading = new URL(window.location.href);
  reading.searchParams.set('reading', '1');
  return <div className="gh-menu">
    <div className="gh-menu-tools gh-mono">
      <a href={reading.href}>[Accessible version]</a>
      <div>
        <a href="#credits" onClick={event => handleChapter(event, 'credits', navigate)}>[Acknowledgments]</a>
        <button type="button" onClick={close}>[Close]</button>
      </div>
    </div>
    <nav className="gh-chapter-nav" aria-label="Exhibition chapters">
      {chapters.map(([id, title, label]) =>
        <a key={id} href={'#' + id} onClick={event => handleChapter(event, id, navigate)}>
          <span>{title}</span><small className="gh-mono">{label}</small>
        </a>
      )}
    </nav>
    <LetterBand word="CHAPTERS" widths={[1.5, .83, .76, .85, 1.23, 1.81, 1.49, .66]} className="gh-menu-type" />
  </div>;
}

function SourceLink({ href, children }) {
  return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
}

function Credits({ credits }) {
  return <section className="gh-photo-credits" id="credits" aria-labelledby="photo-credits-title">
    <h2 id="photo-credits-title">Photograph credits</h2>
    <ol>
      {items.map((item, index) => {
        const credit = credits?.[item.id + '.jpg'];
        return <li key={item.id}>
          <span className="gh-mono">[{number(index)}]</span>
          <div><strong>{item.title}</strong>{credit &&
            <p>{credit.creator} · {credit.year} · <SourceLink href={credit.licenseUrl}>{credit.license}</SourceLink>
              {' · '}<SourceLink href={credit.source}>Original photograph</SourceLink></p>}
            {credit && <p className="gh-credit-changes">{credit.changes}</p>}
          </div>
        </li>;
      })}
    </ol>
    <div className="gh-film-credits">
      <p>This independent technical study follows the exhibition design of <SourceLink href="https://gehry.getty.edu/">Getty’s Sculpting Harmony</SourceLink>.</p>
      <p>Aerial footage by BellVideo, CC BY-SA 3.0. The chapter films are photographic edits using the images credited above.</p>
      <div className="gh-mono"><a href={import.meta.env.BASE_URL + 'media/prologue-source.json'}>Aerial footage and film credits</a>
        <a href={creditUrl}>Photo source records</a></div>
    </div>
  </section>;
}

export function Archive({ openItem }) {
  const credits = useCredits();
  return <div className="gh-index">
    <div className="gh-index-poster">
      <LetterBand word="INDEX" widths={[.53, 4.52, 1.8, 2.88, 1.18]} className="gh-index-type" />
    </div>
    <div className="gh-index-intro">
      <div className="gh-mono">09 photographs<br />2001–2019</div>
      <h2>Walt Disney Concert Hall in nine photographs, from its steel frame to the organ above the stage.</h2>
    </div>
    <div className="gh-gallery">
      {items.map((item, index) =>
        <button key={item.id} type="button" className="gh-gallery-item gh-mono"
          aria-label={'Open photograph ' + number(index) + ', ' + item.title} onClick={() => openItem(index)}>
          <span className="gh-item-num">[{number(index)}]</span>
          <span className="gh-item-name">{item.title}</span>
          <span className="gh-item-mat"><img src={item.image} alt="" loading="lazy" decoding="async" /></span>
        </button>
      )}
    </div>
    <Credits credits={credits} />
  </div>;
}

export function Detail({ index, setIndex, close }) {
  const credits = useCredits();
  const [details, setDetails] = useState(true);
  const strip = useRef(null);
  const selected = items[index];
  const record = credits?.[selected.id + '.jpg'];
  const step = direction => setIndex((index + direction + items.length) % items.length);

  useEffect(() => {
    const keydown = event => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        setIndex((index + (event.key === 'ArrowLeft' ? -1 : 1) + items.length) % items.length);
      }
    };
    document.addEventListener('keydown', keydown);
    return () => document.removeEventListener('keydown', keydown);
  }, [index, setIndex]);

  useEffect(() => {
    const rail = strip.current;
    const current = rail.children[index];
    // Restrict scrolling to the thumbnail rail; the document retains its archive position.
    if (current.offsetTop < rail.scrollTop || current.offsetTop + current.offsetHeight > rail.scrollTop + rail.clientHeight) {
      rail.scrollTop = current.offsetTop - rail.clientHeight / 2 + current.offsetHeight / 2;
    }
  }, [index]);

  return <div className={'gh-detail' + (details ? ' gh-with-metadata' : '')}>
    <div className="gh-detail-actions gh-mono">
      <button type="button" aria-expanded={details} aria-controls="gh-photo-metadata" onClick={() => setDetails(!details)}>
        {details ? '[Hide details −]' : '[Show details +]'}
      </button>
      <button type="button" onClick={close}>[Close]</button>
    </div>
    <dl className="gh-metadata gh-mono" id="gh-photo-metadata" hidden={!details}>
      <div><dt>Title</dt><dd>{selected.title}</dd></div>
      <div><dt>Creator</dt><dd>{record?.creator || '…'}</dd></div>
      <div><dt>Date</dt><dd>{record?.year || '…'}</dd></div>
      <div><dt>Medium</dt><dd>Photograph</dd></div>
      <div><dt>Image dimensions</dt><dd>{record ? record.width + ' × ' + record.height + ' px' : '…'}</dd></div>
      <div><dt>Source</dt><dd>{record && <SourceLink href={record.source}>Wikimedia Commons ↗</SourceLink>}</dd></div>
      <div><dt>License</dt><dd>{record && <SourceLink href={record.licenseUrl}>{record.license} ↗</SourceLink>}</dd></div>
    </dl>
    <nav className="gh-detail-rail" aria-label="Photographs" ref={strip}>
      {items.map((item, position) => <button key={item.id} type="button"
        onClick={() => setIndex(position)} aria-current={position === index ? 'true' : undefined}
        aria-label={'Photograph ' + number(position) + ', ' + item.title}>
        <img src={item.image} alt="" decoding="async" />
      </button>)}
    </nav>
    <figure className="gh-detail-frame"><img key={selected.id} src={selected.image}
      alt={record?.description || selected.title} decoding="async" /></figure>
    <footer className="gh-detail-footer gh-mono">
      <span aria-live="polite">{number(index)} / {number(items.length - 1)} · {selected.title}</span>
      <div><button type="button" onClick={() => step(-1)} aria-label="Previous photograph">[Prev]</button>
        <button type="button" onClick={() => step(1)} aria-label="Next photograph">[Next]</button></div>
    </footer>
  </div>;
}
