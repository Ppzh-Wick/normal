import React, {useId, useLayoutEffect, useRef} from 'react';
import {dateWidths, latinWidths, mountCoverMotion, nameFont, nameStroke, nameWidths} from './cover-lettering.js';
import './opening-li.css';

const alphabet = new URL('../public/type/display-caps.svg', import.meta.url).href;
const river = import.meta.env.BASE_URL + 'li/jialing-1946.png';

// Trace along the successive terrace levels of the original drawing.
const terraces = [
  'M-110 335 Q110 380 255 329 T526 340 Q612 253 695 304 T970 278 Q1080 243 1380 240',
  'M-110 228 Q120 255 258 217 T530 219 Q668 180 790 217 T1030 190 Q1220 161 1380 165',
  'M-110 432 Q108 473 251 427 T521 442 Q650 390 776 406 T999 368 Q1120 340 1380 351',
  'M-110 109 Q140 128 290 114 T573 120 Q745 85 913 102 T1380 81',
  'M-110 554 Q120 565 300 539 T574 546 Q735 490 875 507 T1135 455 Q1285 437 1380 465',
];

function RiverDrawing({sketch}) {
  const mask = 'opening-terraces-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return <div className="li-intro-ink" aria-hidden="true">
    {sketch ? <svg viewBox="0 0 1269 604" width="1269" height="604" focusable="false">
      <defs><mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="1269" height="604">
        {terraces.map(d => <path key={d} d={d} stroke="white" strokeWidth="190"
          strokeLinecap="round" fill="none"/>)}
      </mask></defs>
      <image href={river} width="1269" height="604"/>
    </svg> : <img src={river} alt="" width="1269" height="604"/>}
  </div>;
}

function TitleLine({value, widths}) {
  return <span className="li-intro-line" aria-hidden="true">
    {Array.from(value, (character, i) => {
      const cjk = /[李承三]/.test(character);
      return <svg key={i} className="li-intro-letter" viewBox={cjk ? '-3 -86 106 96' : '0 0 100 100'}
        preserveAspectRatio="none" aria-hidden="true" focusable="false" style={{flexGrow:widths[i]}}>
        {cjk ? <text x="0" y="0" style={{font:nameFont}} stroke="currentColor"
          strokeWidth={nameStroke} strokeLinejoin="round" paintOrder="stroke fill">{character}</text> :
          character === '—' ? <rect x="0" y="44" width="100" height="12" rx="1"/> :
          character !== ' ' && <use href={alphabet + '#g' + character} width="100" height="100"/>}
      </svg>;
    })}
  </span>;
}

export default function Opening({language,reading}) {
  const ref = useRef(null), en = language === 'en';
  useLayoutEffect(() => {
    const node = ref.current;
    let mounted = true;
    // Fit the visible ink rather than the font's line box to preserve the poster edges.
    const fitName = () => {
      if (!mounted || en) return;
      const ctx = document.createElement('canvas').getContext('2d');
      if (!ctx) return;
      ctx.font = nameFont;
      node.querySelectorAll('.li-intro-letter text').forEach(text => {
        const m = ctx.measureText(text.textContent);
        if (!m.actualBoundingBoxAscent) return;
        const edge = nameStroke / 2;
        text.parentElement.setAttribute('viewBox', [
          -m.actualBoundingBoxLeft - edge, -m.actualBoundingBoxAscent - edge,
          m.actualBoundingBoxLeft + m.actualBoundingBoxRight + 2 * edge,
          m.actualBoundingBoxAscent + m.actualBoundingBoxDescent + 2 * edge,
        ].join(' '));
      });
    };
    fitName();
    document.fonts?.ready.then(fitName);
    const dispose = mountCoverMotion(node, {reading});
    return () => {mounted = false; dispose();};
  }, [en,reading]);
  return <section className={'li-full-cover'+(reading?' cover-flat':'')} id="opening" ref={ref} aria-labelledby="li-intro-name">
    <div className="li-intro-cover">
      <RiverDrawing sketch={!en}/>
      <h1 id="li-intro-name" className="li-intro-type" aria-label={(en?'Li Chengsan':'李承三')+'，1899—1967'}>
        <TitleLine value={en?'LI CHENGSAN':'李承三'} widths={en?latinWidths:nameWidths}/>
        <TitleLine value="1899—1967" widths={dateWidths}/>
      </h1>
    </div>
  </section>;
}
