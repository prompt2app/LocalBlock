import { getState, hostOf, uid, fmtClock, focusActive, parseEntry, escapeHtml } from './common.js';

const QUICK_NAME = '快速拦截';
const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
const host = hostOf(tab?.url || '');
const hostEl = document.getElementById('host');
const blockBtn = document.getElementById('blockBtn');

async function renderSite() {
  if (!host) {
    hostEl.textContent = '当前页面不是网站';
    blockBtn.disabled = true;
    return;
  }
  hostEl.textContent = host;
  const { rules } = await getState(['rules']);
  const exists = rules.some(r => (r.sites || []).some(s => parseEntry(s)?.type === 'domain' && parseEntry(s).value === host));
  blockBtn.disabled = exists;
  blockBtn.textContent = exists ? '已在拦截规则中' : '拦截此网站';
}

blockBtn.onclick = async () => {
  const { rules } = await getState(['rules']);
  let r = rules.find(x => x.name === QUICK_NAME);
  if (!r) {
    r = { id: uid(), name: QUICK_NAME, enabled: true, sites: [], schedule: { mode: 'always', days: [0, 1, 2, 3, 4, 5, 6], start: '09:00', end: '18:00' } };
    rules.push(r);
  }
  r.enabled = true;
  r.sites.push(host);
  await chrome.storage.local.set({ rules });
  await chrome.runtime.sendMessage({ type: 'apply' });
  renderSite();
};

let timer;
async function renderFocus() {
  clearInterval(timer);
  const { focus, settings } = await getState(['focus', 'settings']);
  const box = document.getElementById('focusBox');
  if (focusActive(focus)) {
    box.innerHTML = `<div class="label">专注模式进行中</div><div class="clock" id="clock"></div>
      ${settings.passwordHash ? '<div class="muted">已设密码保护，需在设置页结束专注</div>' : '<button class="btn w100" id="stop">提前结束</button>'}`;
    const c = box.querySelector('#clock');
    const tick = () => {
      const left = focus.endAt - Date.now();
      c.textContent = fmtClock(left);
      if (left <= 0) renderFocus();
    };
    tick(); timer = setInterval(tick, 1000);
    box.querySelector('#stop')?.addEventListener('click', async () => {
      await chrome.storage.local.set({ focus: { ...focus, endAt: 0, startedAt: 0 } });
      renderFocus();
    });
  } else {
    box.innerHTML = `<div class="label">专注计时器</div>
      <div class="row"><input class="input" type="number" id="mins" min="1" max="600" value="${escapeHtml(focus.minutes || 25)}">
      <span class="muted" style="align-self:center">分钟</span>
      <button class="btn primary" id="start" style="flex:1">开始专注</button></div>`;
    box.querySelector('#start').onclick = async () => {
      const m = Math.max(1, Math.min(600, parseInt(box.querySelector('#mins').value, 10) || 25));
      const now = Date.now();
      await chrome.storage.local.set({ focus: { ...focus, minutes: m, startedAt: now, endAt: now + m * 60000 } });
      renderFocus();
    };
  }
}

document.getElementById('openOptions').onclick = () => chrome.runtime.openOptionsPage();
renderSite();
renderFocus();
