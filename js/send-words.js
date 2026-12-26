// Words somebody sends themselves: the phone's own share sheet, or the words in a box to copy, with WhatsApp.
// Nothing goes through us.
import { el } from './dom.js';
import { language } from './words.js';
import { whatsappLink } from './messages.js';

export const SEND_WORDS = {
  en: { copied: 'Copied. Send it to someone.', copyIt: 'Copy this and send it to someone.', whatsapp: 'Open WhatsApp', message: 'Your message', sms: 'Text message' },
  ar: { copied: 'نُسخت الرسالة. أرسلها إلى شخص تعرفه.', copyIt: 'انسخ الرسالة وأرسلها إلى شخص تعرفه.', whatsapp: 'افتح واتساب', message: 'رسالتك', sms: 'رسالة نصية' },
};
export const sendWord = key => SEND_WORDS[language()][key];
export const smsLink = text => `sms:?&body=${encodeURIComponent(text)}`; // a text message goes through where there is no internet

// `into`: an empty box for the words, when there is no share sheet. `sent` runs once they were shared or copied, or WhatsApp opened.
export async function sendWords(text, into, sent = () => {}) {
  if (navigator.share) {
    try { await navigator.share({ text }); sent(); return; } catch (error) { if (error?.name === 'AbortError') return; }
  }
  const box = el('textarea', { readOnly: true, rows: 6, dir: 'auto', 'aria-label': sendWord('message'), value: text, oncopy: () => sent() });
  const said = el('p', {}, sendWord('copyIt'));
  into.replaceChildren(said, box, el('a', { class: 'link', href: whatsappLink('', text), target: '_blank', rel: 'noopener', onclick: () => sent() }, sendWord('whatsapp')));
  try { await navigator.clipboard.writeText(text); said.textContent = sendWord('copied'); sent(); } catch { box.select(); }
}
