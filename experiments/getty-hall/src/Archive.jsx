import React, { useLayoutEffect, useRef, useState } from 'react';
import { getCollection } from './li-collection.js';
import './archive.css';

const imageBase = import.meta.env.BASE_URL + 'li/';

export function Archive({ initialId = 'jialing', onClose, language = 'zh' }) {
  const english = language === 'en';
  const archive = getCollection(language);
  const [index, setIndex] = useState(() => Math.max(0, archive.findIndex(entry => entry.id === initialId)));
  const [zoomWidth, setZoomWidth] = useState(0);
  const [info, setInfo] = useState(true);
  const item = archive[index];
  const dialog = useRef(null);
  const stage = useRef(null);
  const rail = useRef(null);
  const image = useRef(null);
  const drag = useRef(null);
  const afterDrag = useRef(false);

  useLayoutEffect(() => {
    const opener = document.activeElement;
    const element = dialog.current;
    element.showModal();
    document.documentElement.classList.add('viewing-li-archive');
    return () => {
      element.close();
      document.documentElement.classList.remove('viewing-li-archive');
      if (opener?.isConnected) opener.focus({preventScroll:true});
    };
  }, []);

  useLayoutEffect(() => {
    const area = stage.current;
    area.scrollLeft = zoomWidth ? (area.scrollWidth - area.clientWidth) / 2 : 0;
    area.scrollTop = zoomWidth ? (area.scrollHeight - area.clientHeight) / 2 : 0;
  }, [zoomWidth, item.id]);

  useLayoutEffect(() => {
    const strip = rail.current;
    const active = strip.children[index];
    const top = active.offsetTop;
    const bottom = top + active.offsetHeight;
    if (top < strip.scrollTop || bottom > strip.scrollTop + strip.clientHeight) {
      strip.scrollTop = top - (strip.clientHeight - active.offsetHeight) / 2;
    }
  }, [index]);

  function select(position) {
    if (position < 0 || position >= archive.length || position === index) return;
    setZoomWidth(0);
    setIndex(position);
  }
  function onKeyDown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey || (zoomWidth && stage.current.contains(event.target))) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      select(index + (event.key === 'ArrowRight' ? 1 : -1));
    }
  }
  function toggleZoom() {
    if (afterDrag.current) { afterDrag.current = false; return; }
    if (image.current.naturalWidth) setZoomWidth(zoomWidth ? 0 : Math.ceil(image.current.getBoundingClientRect().width * 1.85));
  }
  function startDrag(event) {
    afterDrag.current = false;
    if (!zoomWidth || event.pointerType === 'touch' || event.button !== 0) return;
    drag.current = {x:event.clientX, y:event.clientY, left:stage.current.scrollLeft, top:stage.current.scrollTop};
  }
  function moveDrag(event) {
    if (!drag.current) return;
    if (event.buttons !== 1) { drag.current = null; return; }
    const dx = event.clientX - drag.current.x, dy = event.clientY - drag.current.y;
    if (!afterDrag.current && Math.abs(dx) + Math.abs(dy) < 5) return;
    if (!afterDrag.current) event.currentTarget.setPointerCapture(event.pointerId);
    afterDrag.current = true;
    stage.current.scrollLeft = drag.current.left - dx;
    stage.current.scrollTop = drag.current.top - dy;
  }
  const itemCount = (index + 1) + ' / ' + archive.length;

  return <dialog ref={dialog} className={'li-archive-dialog' + (info ? '' : ' li-info-hidden')}
    aria-label={english ? 'Object viewer' : '展品查看器'} onKeyDown={onKeyDown}
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <button type="button" className="li-archive-close" autoFocus onClick={onClose}
      aria-label={english ? 'Close object viewer' : '关闭展品查看器'}>{english ? '[Close]' : '[关闭]'}</button>
    <dl id="li-object-info" className="li-archive-metadata" hidden={!info}>
      <div><dt>{english ? 'Title' : '名称'}</dt><dd>{item.title}</dd></div>
      {item.details.map(([name,value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
      <div><dt>{english ? 'Source' : '图像来源'}</dt><dd><a href={item.source[1]} target="_blank" rel="noreferrer">{item.source[0]}</a></dd></div>
    </dl>
    <nav ref={rail} className="li-archive-rail" aria-label={english ? 'Choose an object' : '选择展品'}>
      {archive.map((entry, position) => <button type="button" key={entry.id} title={entry.title}
        aria-label={entry.title} aria-current={index === position ? 'true' : undefined}
        onClick={() => select(position)}>
        <img alt="" src={imageBase + entry.thumb} draggable="false" />
      </button>)}
    </nav>
    <div ref={stage} className={'li-archive-stage' + (zoomWidth ? ' enlarged' : '')}
      onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={() => {drag.current = null;}}
      onPointerCancel={() => {drag.current = null;}} onLostPointerCapture={() => {drag.current = null;}}>
      <button type="button" className="li-archive-art" onClick={toggleZoom} aria-pressed={Boolean(zoomWidth)}
        aria-label={(english ? zoomWidth ? 'Reduce ' : 'Enlarge ' : zoomWidth ? '还原' : '放大') + item.title}
        title={english ? zoomWidth ? 'Fit to view' : 'Enlarge object' : zoomWidth ? '还原尺寸' : '放大展品'}
        style={zoomWidth ? {width:zoomWidth} : undefined}>
        <img ref={image} key={item.id} src={imageBase + item.file} alt={item.alt} draggable="false"/>
      </button>
    </div>
    <div className="li-archive-controls">
      <button type="button" onClick={() => select(index - 1)} disabled={index === 0}>{english ? '[Previous]' : '[上一件]'}</button>
      <output aria-label={english ? 'Current object' : '当前展品'} aria-live="polite">{itemCount}</output>
      <button type="button" onClick={() => select(index + 1)} disabled={index === archive.length - 1}>{english ? '[Next]' : '[下一件]'}</button>
      <button type="button" className="li-info-toggle" aria-expanded={info} aria-controls="li-object-info"
        onClick={() => setInfo(value => !value)}>{english ? info ? '[Hide details]' : '[Show details]' : info ? '[隐藏资料]' : '[显示资料]'}</button>
    </div>
  </dialog>;
}

export default Archive;
