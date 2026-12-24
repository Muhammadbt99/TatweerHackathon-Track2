// "Get the app": this site on the phone's own home screen, opening full screen like any other app. No app store.
// Chrome and Edge can ask by themselves. Other browsers have no such button for a page to press, so we show the steps.
import { el, icon } from './dom.js';
import { t } from './words.js';

let offer = null;
addEventListener('beforeinstallprompt', event => { event.preventDefault(); offer = event; });
addEventListener('appinstalled', () => { offer = null; document.querySelector('.get-app')?.remove(); });

const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const phone = () => (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'iphone' : /Android/.test(navigator.userAgent) ? 'android' : 'computer');

function steps(app) {
  app.sheet(t('install.title'), el('ol', { class: 'install-steps' }, t(`install.${phone()}`).split('|').map(step => el('li', {}, step))));
  app.redoSheet = () => steps(app); // in the other language, if it changes while open
}

export function installItem(app) {
  if (installed()) return null;
  return el('li', { class: 'get-app' }, el('button', { type: 'button', onclick: async () => {
    if (offer) { const asked = offer; offer = null; await asked.prompt(); return; } // it can be used once
    steps(app);
  } }, icon('plus'), el('span', {}, t('install.link'))));
}
