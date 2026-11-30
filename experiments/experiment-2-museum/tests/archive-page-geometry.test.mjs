import test from 'node:test';
import assert from 'node:assert/strict';
import {layoutArchivePages} from '../src/components/archivePages.js';

test('shortening a long archive at its bottom keeps the new markers anchored to the chapter', t => {
  const win = {scrollY: 4200, innerHeight: 900, addEventListener() {}, removeEventListener() {}};
  const chapterY = 3000;
  const block = (top, height) => ({
    style: {removeProperty() {}},
    getBoundingClientRect() {
      const y = chapterY + top + (parseFloat(this.style.marginTop) || 0) - win.scrollY;
      return {top:y, bottom:y + height, height};
    }
  });
  const chapter = {
    ...block(0, 1800), isConnected:true,
    style: {setProperty() { win.scrollY = 3900; }, removeProperty() {}}
  };
  const footer = {...block(830, 170), querySelector:()=>null};
  const room = {
    ...block(225, 1400), closest:()=>chapter, querySelectorAll:()=>[],
    querySelector:selector=>selector === '.archive-room-source-notes' ? footer : null,
    addEventListener() {}, removeEventListener() {},
    style:{setProperty() {}, removeProperty() {}}
  };
  const doc = {
    querySelector:()=>block(0, 56), createElement:()=>({dataset:{},style:{}}),
    createDocumentFragment:()=>({children:[], append(child) { this.children.push(child); }})
  };
  for (const [name,value] of Object.entries({window:win, document:doc, cancelAnimationFrame(){},
    getComputedStyle:()=>({marginTop:'0px'}), MutationObserver:class {observe() {} disconnect() {}}})) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, {value, configurable:true});
    t.after(()=>descriptor ? Object.defineProperty(globalThis, name, descriptor) : delete globalThis[name]);
  }
  let anchors;
  const destroy = layoutArchivePages(room, {replaceChildren(fragment) { anchors = fragment?.children || []; }});
  const documentTops = anchors.map(anchor => room.getBoundingClientRect().top + win.scrollY + parseFloat(anchor.style.top));
  assert.deepEqual(documentTops, [chapterY, chapterY + win.innerHeight]);
  destroy();
});
