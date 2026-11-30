// Scroll has already committed. Keep the outgoing section at the position the
// reader saw while CSS animates the two live sections above the document flow.
export function playChapterLayers(outgoing, incoming, oldTop) {
  if (!outgoing?.getAnimations || !incoming?.getAnimations || outgoing === incoming ||
      !outgoing.isConnected || !incoming.isConnected || !Number.isFinite(oldTop)) return null;

  let cleared = false;
  const clear = () => {
    if (cleared) return;
    cleared = true;
    delete outgoing.dataset.chapterLayer;
    delete incoming.dataset.chapterLayer;
    outgoing.style.removeProperty('--chapter-anchor-y');
    outgoing.style.removeProperty('--chapter-visible-y');
  };
  try {
    const offset = oldTop - outgoing.getBoundingClientRect().top;
    outgoing.style.setProperty('--chapter-anchor-y', offset + 'px');
    outgoing.style.setProperty('--chapter-visible-y', Math.max(0, -oldTop) + 'px');
    outgoing.dataset.chapterLayer = 'outgoing';
    incoming.dataset.chapterLayer = 'incoming';
    const animations = [...outgoing.getAnimations(), ...incoming.getAnimations()]
      .filter(animation => animation.animationName?.startsWith('chapter-layer-'));
    if (animations.length) {
      const finished = Promise.allSettled(animations.map(animation => animation.finished)).then(clear);
      return {finished, cancel: clear};
    }
  } catch {
    // A stylesheet or animation API can disappear during navigation.
  }
  clear();
  return null;
}
