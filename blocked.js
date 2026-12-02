import { hostOf, fmtClock } from './common.js';

const QUOTES = [
  '专注是对自己最好的投资。',
  '你现在的每一分钟，都在决定你将成为什么样的人。',
  '先完成，再完美。',
  '把时间花在重要的事上，而不是紧急的诱惑上。',
  '自律给你自由。',
  '真正的休息，是做完事情之后的心安理得。',
  '少刷一会儿，多做一点。',
  '今天的专注，是明天的底气。'
];

const raw = location.href.includes('?u=') ? location.href.slice(location.href.indexOf('?u=') + 3) : '';
const url = raw;
const host = hostOf(url) || url || '该网站';
document.getElementById('site').textContent = host;

const res = await chrome.runtime.sendMessage({ type: 'blockedHit', url }).catch(() => null);
const s = res?.settings || {};
if (s.blockTitle) document.getElementById('title').textContent = s.blockTitle;
document.getElementById('msg').textContent = s.blockMessage || '';
if (s.showQuote !== false) {
  const q = document.getElementById('quote');
  q.textContent = QUOTES[Math.floor(Math.random() * QUOTES.length)];
  q.hidden = false;
}

const reasonEl = document.getElementById('reason');
const b = res?.block;
let timer;
if (!b) {
  reasonEl.textContent = '当前没有规则拦截这个网站。';
  const a = document.getElementById('goOn');
  if (/^https?:\/\//i.test(url)) { a.href = url; a.hidden = false; }
} else if (b.kind === 'limit') {
  reasonEl.textContent = `今日 ${b.minutes} 分钟的使用额度已用完，明天再来吧。`;
} else if (b.kind === 'focus') {
  const tick = () => {
    const left = (res.focus?.endAt || 0) - Date.now();
    reasonEl.textContent = `专注模式进行中，还剩 ${fmtClock(left)}`;
    if (left <= 0) { clearInterval(timer); location.reload(); }
  };
  tick(); timer = setInterval(tick, 1000);
} else {
  reasonEl.textContent = `规则「${b.name || '未命名'}」正在生效`;
}

document.getElementById('newTab').onclick = async () => {
  const t = await chrome.tabs.getCurrent();
  chrome.tabs.update(t.id, { url: 'chrome://newtab/' });
};
document.getElementById('closeTab').onclick = async () => {
  const t = await chrome.tabs.getCurrent();
  chrome.tabs.remove(t.id);
};
