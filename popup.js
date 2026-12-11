import { getState, hostOf, uid, fmtClock, focusActive, parseEntry, escapeHtml } from './common.js';
import { t, initLang, applyDom, allLangs } from './i18n.js';
import { mountUpdateNotice } from './update-ui.js';

await initLang();
applyDom();
// 「快速拦截」规则：新建时打 quick 标记；旧数据按任一语言的规则名识别
const QUICK_NAMES = allLangs('rules.quickName');
const isQuick = r => r.quick || QUICK_NAMES.includes(r.name);
const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
const host = hostOf(tab?.url || '');
const hostEl = document.getElementById('host');
const blockBtn = document.getElementById('blockBtn');

async function renderSite() {
  if (!host) {
    hostEl.textContent = t('popup.notSite');
    blockBtn.disabled = true;
    return;
  }
  hostEl.textContent = host;
  const { rules } = await getState(['rules']);
  const exists = rules.some(r => (r.sites || []).some(s => parseEntry(s)?.type === 'domain' && parseEntry(s).value === host));
  blockBtn.disabled = exists;
  blockBtn.textContent = exists ? t('popup.already') : t('popup.block');
}

blockBtn.onclick = async () => {
  const { rules } = await getState(['rules']);
  let r = rules.find(isQuick);
  if (!r) {
    r = { id: uid(), name: t('rules.quickName'), quick: true, enabled: true, sites: [], schedule: { mode: 'always', days: [0, 1, 2, 3, 4, 5, 6], start: '09:00', end: '18:00' } };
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
    box.innerHTML = `<div class="label">${escapeHtml(t('popup.focusing'))}</div><div class="clock" id="clock"></div>
      ${settings.passwordHash ? `<div class="muted">${escapeHtml(t('popup.pwLocked'))}</div>` : `<button class="btn w100" id="stop">${escapeHtml(t('popup.stopEarly'))}</button>`}`;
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
    box.innerHTML = `<div class="label">${escapeHtml(t('popup.timer'))}</div>
      <div class="row"><input class="input" type="number" id="mins" min="1" max="600" value="${escapeHtml(focus.minutes || 25)}">
      <span class="muted" style="align-self:center">${escapeHtml(t('common.minutes'))}</span>
      <button class="btn primary" id="start" style="flex:1">${escapeHtml(t('focus.start'))}</button></div>`;
    box.querySelector('#start').onclick = async () => {
      const m = Math.max(1, Math.min(600, parseInt(box.querySelector('#mins').value, 10) || 25));
      const now = Date.now();
      await chrome.storage.local.set({ focus: { ...focus, minutes: m, startedAt: now, endAt: now + m * 60000 } });
      renderFocus();
    };
  }
}

document.getElementById('openOptions').onclick = () => chrome.runtime.openOptionsPage();
// 弹窗太小，反馈弹窗放到设置页里打开（options.html#feedback 会自动弹出）
document.getElementById('feedbackBtn').onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL('options.html#feedback') });
renderSite();
renderFocus();
mountUpdateNotice(document.getElementById('updateNotice'));
