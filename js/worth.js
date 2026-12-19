// "What is it worth to you?": the owner types an average sale and picks how many of every 100 train visitors
// might come in. We multiply by our visitor estimate for the two weeks on the page. The two guesses are the
// owner's, not ours, so nothing here is a claim; they stay on this page and are never sent or kept.
import { el } from './dom.js';
import { t, language } from './words.js';

export const MOST_SALE = 10000;

// visitors × share × sale. sale: null until a real price is typed.
export function worth({ visitors, inHundred, sale }) {
  const customers = Math.round(visitors * inHundred / 100);
  const price = sale === '' || sale === null || sale === undefined ? NaN : Number(sale);
  return { customers, money: Number.isFinite(price) && price > 0 && price <= MOST_SALE ? Math.round(customers * price) : null };
}

const typed = { inHundred: 1, sale: '' }; // kept while the page is open, through a change of language

export function worthCard() {
  const number = n => n.toLocaleString(language() === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB');
  let visitors = 0;
  const share = el('output', { htmlFor: 'worth-share' });
  const answer = el('p', { class: 'worth-answer', role: 'status' });
  const show = () => {
    const { customers, money } = worth({ visitors, ...typed });
    share.textContent = t('worth.share', { n: typed.inHundred });
    slide.setAttribute('aria-valuetext', share.textContent);
    answer.replaceChildren(el('strong', {}, money === null ? t('worth.customers', { n: number(customers) }) : t('worth.money', { n: number(money) })),
      el('span', {}, money === null ? t('worth.typeSale') : t('worth.from', { n: number(customers) })));
  };
  const sale = el('input', { id: 'worth-sale', type: 'number', inputMode: 'decimal', min: '1', max: String(MOST_SALE), step: 'any', value: typed.sale,
    oninput: e => { typed.sale = e.currentTarget.value; show(); } });
  const slide = el('input', { id: 'worth-share', type: 'range', min: '1', max: '20', step: '1', value: String(typed.inHundred),
    oninput: e => { typed.inHundred = Number(e.currentTarget.value); show(); } });
  const node = el('section', { class: 'biz-wishes worth', 'aria-labelledby': 'worth-title' },
    el('h2', { id: 'worth-title' }, t('worth.title')),
    el('p', { class: 'quiet' }, t('worth.lede')),
    el('label', { htmlFor: 'worth-sale' }, t('worth.sale')), sale,
    el('label', { htmlFor: 'worth-share' }, t('worth.ask')), slide, share,
    answer,
    el('p', { class: 'worth-note' }, t('worth.note')));
  return { node, lang: language(), set(n) { visitors = n; show(); } };
}
