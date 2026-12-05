import { hostOf, fmtClock, blockTitleOf, blockMessageOf } from './common.js';
import { t, list, initLang, applyDom, ruleDisplayName } from './i18n.js';

await initLang();
applyDom();

const raw = location.href.includes('?u=') ? location.href.slice(location.href.indexOf('?u=') + 3) : '';
const url = raw;
const host = hostOf(url) || url || t('blocked.thisSite');
document.getElementById('site').textContent = host;

const res = await chrome.runtime.sendMessage({ type: 'blockedHit', url }).catch(() => null);
const s = res?.settings || {};
document.getElementById('title').textContent = blockTitleOf(s);
document.getElementById('msg').textContent = blockMessageOf(s);
if (s.showQuote !== false) {
  const q = document.getElementById('quote');
  const quotes = list('quotes');
  q.textContent = quotes[Math.floor(Math.random() * quotes.length)];
  q.hidden = false;
}

const reasonEl = document.getElementById('reason');
const b = res?.block;
let timer;
if (!b) {
  reasonEl.textContent = t('blocked.noRule');
  const a = document.getElementById('goOn');
  if (/^https?:\/\//i.test(url)) { a.href = url; a.hidden = false; }
} else if (b.kind === 'limit') {
  reasonEl.textContent = t('blocked.limit', { n: b.minutes });
} else if (b.kind === 'focus') {
  const tick = () => {
    const left = (res.focus?.endAt || 0) - Date.now();
    reasonEl.textContent = t('blocked.focus', { left: fmtClock(left) });
    if (left <= 0) { clearInterval(timer); location.reload(); }
  };
  tick(); timer = setInterval(tick, 1000);
} else {
  reasonEl.textContent = t('blocked.rule', { name: ruleDisplayName(b.name) || t('blocked.unnamed') });
}

document.getElementById('newTab').onclick = async () => {
  const t = await chrome.tabs.getCurrent();
  chrome.tabs.update(t.id, { url: 'chrome://newtab/' });
};
document.getElementById('closeTab').onclick = async () => {
  const t = await chrome.tabs.getCurrent();
  chrome.tabs.remove(t.id);
};
