// Ask about Liwa (ask.html): a visitor types a question about trains, places, food or getting around, and
// gets a short answer drawn only from this app's data and the local businesses' own listings.
import { el, icon } from './dom.js';
import { drawBack } from './back.js';
import { t, setLanguage, language } from './words.js';
import { load, started, keepLang } from './store.js';
import { canListen, hearButton, hush, micButton, stopListening } from './speech.js';
import { QUESTION_MOST, askAvailable, askQuestion } from './ask.js';

const $ = id => document.getElementById(id);
const talk = []; // this visit's questions and answers, on screen only: nothing is saved
let busy = false;

const HEARS = { en: 'Your phone’s speech service hears you, not us.', ar: 'خدمة الصوت في هاتفك هي التي تسمعك، لا نحن.' };
const SAY = { en: 'Ask aloud', ar: 'اسأل بصوتك' };

function drawTalk() {
  hush();
  $('talk').replaceChildren(...talk.flatMap(turn => [
    el('li', { class: 'ask-q' }, el('span', { class: 'sr' }, `${t('ask.you')}: `), turn.question),
    el('li', { class: `ask-a${turn.answer ? '' : ' none'}` }, el('span', { class: 'sr' }, `${t('ask.guide')}: `),
      turn.answer ?? t('ask.cannot'), turn.answer && hearButton(turn.answer, turn.lang)),
  ]));
}

async function send(question) {
  question = question.trim();
  if (!question || busy) return;
  stopListening();
  if (question.length > QUESTION_MOST) { $('status').textContent = t('ask.tooLong'); return; }
  busy = true;
  $('send').disabled = true;
  $('status').classList.remove('wrong');
  $('status').textContent = t('ask.thinking');
  const lang = language(), before = talk.filter(turn => turn.answer).map(({ question, answer }) => ({ question, answer }));
  try {
    const answer = await askQuestion(question, lang, before);
    talk.push({ question, answer, lang });
    $('question').value = '';
    $('status').textContent = '';
    drawTalk();
    $('talk').lastElementChild?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  } catch (error) {
    $('status').classList.add('wrong');
    $('status').textContent = t({ offline: 'ask.off', busy: 'ask.busy', wrong: 'ask.tooLong' }[error.why] ?? 'ask.none');
  } finally {
    busy = false;
    $('send').disabled = false;
  }
}

function drawWords() {
  const html = document.documentElement;
  html.lang = language();
  html.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('ask.pageTitle')} · ${t('appName')}`;
  drawBack($('brand').parentNode, './');
  $('brand').querySelector('span').textContent = t('appName');
  const other = language() === 'en' ? 'ar' : 'en';
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  for (const key of ['kicker', 'title', 'lede', 'note']) $(key).textContent = t(`ask.${key}`);
  $('questionLabel').textContent = t('ask.label');
  $('question').placeholder = t('ask.placeholder');
  $('send').replaceChildren(icon('chat'), t('ask.send'));
  // the words land in the box: they read them, then press Ask
  const said = text => { $('question').value = text.slice(0, QUESTION_MOST); $('status').textContent = ''; $('status').classList.remove('wrong'); };
  stopListening();
  $('mic').replaceChildren(...[micButton({ label: SAY[language()], heard: said, done: text => { said(text); $('question').focus(); },
    trouble: words => { $('status').classList.add('wrong'); $('status').textContent = words; } })].filter(Boolean));
  $('hears').textContent = canListen() ? HEARS[language()] : '';
  $('tries').replaceChildren(...['try1', 'try2', 'try3'].map(key =>
    el('button', { class: 'chip', type: 'button', onclick: () => send(t(`ask.${key}`)) }, t(`ask.${key}`))));
  $('foot').replaceChildren(el('a', { class: 'link', href: `./?lang=${language()}` }, icon('train'), t('ask.back')));
  drawTalk();
}

async function start() {
  const params = new URLSearchParams(location.search);
  setLanguage(params.get('lang') ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  $('lang').addEventListener('click', () => {
    setLanguage(language() === 'en' ? 'ar' : 'en');
    keepLang(language());
    drawWords();
    $('lang').focus();
  });
  $('question').maxLength = QUESTION_MOST;
  $('form').addEventListener('submit', event => { event.preventDefault(); send($('question').value); });
  $('question').addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); send($('question').value); }
  });
  drawWords();
  started();
  if (!(await askAvailable())) {
    $('form').hidden = $('hears').hidden = $('tries').hidden = $('note').hidden = true;
    $('status').textContent = t(navigator.onLine === false ? 'ask.off' : 'ask.none');
  }
  document.body.dataset.ready = 'true';
}

start();
