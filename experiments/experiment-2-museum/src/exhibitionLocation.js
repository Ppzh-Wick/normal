export const readExhibitionHash = () => typeof window === 'undefined' ? '' : window.location.hash;

export function subscribeToExhibitionLocation(listener) {
  const events = ['popstate', 'hashchange', 'exhibition:locationchange'];
  events.forEach(event => window.addEventListener(event, listener));
  return () => events.forEach(event => window.removeEventListener(event, listener));
}

// The History API emits no event on pushState or replaceState. Notify the
// reader immediately so it follows the same URL on clicks, Back and deep links.
export function writeExhibitionHash(hash, mode = 'push') {
  if (location.hash === hash) return;
  if (mode === 'replace') history.replaceState(history.state, '', hash);
  else history.pushState(null, '', hash);
  window.dispatchEvent?.(new Event('exhibition:locationchange'));
}
