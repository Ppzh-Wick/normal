import React, { Fragment, useLayoutEffect, useRef, useState } from 'react';
import { getCollection } from './li-collection.js';
import './archive.css';

const batchSize = 12;
const imageBase = import.meta.env.BASE_URL + 'li/';

export default function ExhibitIndex({ onOpen, language = 'zh' }) {
  const english = language === 'en';
  const archive = getCollection(language);
  const [visible, setVisible] = useState(batchSize);
  const list = useRef(null);
  const cover = useRef(null);
  const pendingFocus = useRef(null);
  useLayoutEffect(() => {
    if (pendingFocus.current !== null) {
      list.current.querySelector('[data-entry="' + pendingFocus.current + '"]')?.focus({preventScroll:true});
      pendingFocus.current = null;
    }
  }, [visible]);
  const count = archive.length;
  const shown = Math.min(visible, count);
  const notes = english ? [
    'Drawings, books and photographs follow Li from the field to the classroom. Select an object to inspect it and read its source.',
    'A single river survives in several forms: in a drawing, on the cover of a report and in the pages that introduce it.',
  ] : [
    '从野外带回的观察，后来有的画成图，有的写进书，也有的走上讲台。点开一件展品，可以放大细看或追溯图像出处。',
    '同一条嘉陵江，在这里留下了几种不同的记录。一张图描绘了河岸，一本报告把沿途的发现保存在纸上。',
  ];
  return <section id="index" className="li-exhibit-index" aria-labelledby="li-exhibit-heading">
    <div className="li-index-cover" ref={cover}>
      <h2 id="li-exhibit-heading" tabIndex={-1} className={english ? 'li-index-en' : ''}>{english ? 'INDEX' : '展品索引'}</h2>
    </div>
    <div className="li-index-intro">
      <p className="li-index-total">{count} {english ? 'objects' : '件展品'}</p>
      <div className="li-index-deck">
        <p>{english ? 'Li Chengsan’s fieldwork and teaching, in drawings, published plates and photographs.' : '李承三的考察与教学，保存在这些手绘图、书页和照片里。'}</p>
        <a href="https://www.cdut.edu.cn/info/1061/22207.htm" target="_blank" rel="noreferrer">{english ? '[Visit the university archive ↗]' : '[查阅学校人物档案 ↗]'}</a>
      </div>
    </div>
    <div ref={list} className="li-index-grid">
      {archive.slice(0, shown).map((item, index) => <Fragment key={item.id}>
        {index === 0 && <p className="li-index-note">{notes[0]}</p>}
        {index === 2 && <p className="li-index-note">{notes[1]}</p>}
        <button data-entry={index} className="li-index-entry" type="button" onClick={() => onOpen(item.id)}
          aria-label={(english ? 'Open ' : '打开') + item.title} aria-haspopup="dialog">
          <span className="li-index-number" aria-hidden="true">[{String(index + 1).padStart(2, '0')}]</span>
          <span className="li-index-title">{item.title}</span>
          <span className="li-index-image"><img loading="lazy" decoding="async" src={imageBase + item.preview} alt="" /></span>
        </button>
      </Fragment>)}
    </div>
    <footer className="li-index-footer">
      <span aria-live="polite">{english ? shown + ' of ' + count + ' objects' : '已显示 ' + shown + ' / ' + count + ' 件'}</span>
      {shown < count ? <button type="button" onClick={event => {
        if (event.detail === 0 || shown + batchSize >= count) pendingFocus.current = shown;
        setVisible(Math.min(count, shown + batchSize));
      }}>{english ? '[Show more objects]' : '[显示更多展品]'}</button> :
        <button type="button" onClick={() => {
          setVisible(batchSize);
          cover.current.scrollIntoView({block:'start'});
          cover.current.querySelector('h2').focus({preventScroll:true});
        }}>{english ? '[Collapse index]' : '[收起展品]'}</button>}
      <a href="#index">{english ? '[Back to index]' : '[返回索引开头]'}</a>
    </footer>
  </section>;
}
