// 后台：把当前生效的拦截条目写成 declarativeNetRequest 动态规则（浏览器原生拦截，不依赖网络），
// 并在本地统计每个网站的使用时长，用于每日限额。
import {
  getState, computeBlocks, entryRegex, entryMatches, findBlock,
  dayKey, hostOf, limitUsedSeconds, parseEntry, focusActive
} from './common.js';
import { t, initLang } from './i18n.js';
import { UPDATE_ALARM, UPDATE_KEYS, checkForUpdate, ensureUpdateAlarm } from './update.js';

const BLOCK_PAGE = chrome.runtime.getURL('blocked.html');
const KEEP_DAYS = 60;

// 串行队列，避免并发改规则/统计时互相覆盖
let queue = Promise.resolve();
function serial(fn) {
  const p = queue.then(fn);
  queue = p.catch(e => console.error('[LocalBlock]', e));
  return p;
}

// ---------- 应用拦截规则 ----------
async function applyNow() {
  const state = await getState();
  const blocks = computeBlocks(state, new Date());
  const seen = new Set();
  const addRules = [];
  let id = 1;
  for (const b of blocks) {
    const regex = entryRegex(b.entry);
    if (seen.has(regex)) continue;
    seen.add(regex);
    const r = await chrome.declarativeNetRequest.isRegexSupported({ regex, isCaseSensitive: false });
    if (!r.isSupported) { console.warn('[LocalBlock] 不支持的规则', regex, r.reason); continue; }
    addRules.push({
      id: id++,
      priority: 1,
      action: { type: 'redirect', redirect: { regexSubstitution: BLOCK_PAGE + '?u=\\0' } },
      condition: { regexFilter: regex, isUrlFilterCaseSensitive: false, resourceTypes: ['main_frame'] }
    });
  }
  const old = await chrome.declarativeNetRequest.getDynamicRules();
  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: old.map(r => r.id), addRules });

  // 已经打开的标签页也立即拦截
  if (blocks.length) {
    const tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] });
    for (const t of tabs) {
      if (t.url && blocks.some(b => entryMatches(b.entry, t.url))) {
        chrome.tabs.update(t.id, { url: BLOCK_PAGE + '?u=' + t.url }).catch(() => {});
      }
    }
  }

  // 专注模式：徽标显示剩余分钟，并安排结束提醒
  const f = state.focus;
  if (focusActive(f)) {
    const left = Math.ceil((f.endAt - Date.now()) / 60000);
    chrome.action.setBadgeBackgroundColor({ color: '#e53935' });
    chrome.action.setBadgeText({ text: left + 'm' });
    const a = await chrome.alarms.get('focusEnd');
    if (!a || Math.abs(a.scheduledTime - f.endAt) > 1000) chrome.alarms.create('focusEnd', { when: f.endAt });
  } else {
    chrome.action.setBadgeText({ text: '' });
    chrome.alarms.clear('focusEnd');
  }
}
const apply = () => serial(applyNow);

// ---------- 使用时长统计 ----------
async function activeHost() {
  const win = await chrome.windows.getLastFocused({}).catch(() => null);
  if (!win || !win.focused) return '';
  const [tab] = await chrome.tabs.query({ active: true, windowId: win.id });
  if (!tab) return '';
  const host = hostOf(tab.url || '');
  if (!host) return '';
  const idle = await chrome.idle.queryState(120);
  // 离开电脑就不计时；但正在播放声音（看视频）仍然算
  if (idle !== 'active' && !tab.audible) return '';
  return host;
}

async function retrackNow() {
  const { track } = await chrome.storage.session.get('track');
  const now = Date.now();
  let needApply = false;
  if (track && track.host && track.since) {
    const sec = Math.min((now - track.since) / 1000, 150); // 防止休眠后一次性记入过长时间
    if (sec > 0) {
      const state = await getState(['stats', 'limits']);
      const day = dayKey();
      const stats = state.stats;
      const d = (stats[day] ||= { blocked: {}, usage: {} });
      d.usage ||= {};
      // 记录前后是否越过某条限额
      const lims = state.limits.filter(l => l.enabled).map(l => parseEntry(l.site)).filter(e => e && e.type === 'domain'
        && (track.host === e.value || track.host.endsWith('.' + e.value)));
      const before = lims.map(e => limitUsedSeconds(stats, e.value, day));
      d.usage[track.host] = (d.usage[track.host] || 0) + sec;
      lims.forEach((e, i) => {
        const lim = state.limits.find(l => parseEntry(l.site)?.value === e.value);
        if (lim && before[i] < lim.minutes * 60 && limitUsedSeconds(stats, e.value, day) >= lim.minutes * 60) needApply = true;
      });
      pruneStats(stats);
      await chrome.storage.local.set({ stats });
    }
  }
  const host = await activeHost();
  await chrome.storage.session.set({ track: { host, since: now } });
  if (needApply) await applyNow();
}
const retrack = () => serial(retrackNow);

function pruneStats(stats) {
  const keys = Object.keys(stats).sort();
  while (keys.length > KEEP_DAYS) delete stats[keys.shift()];
}

async function recordBlocked(url) {
  const host = hostOf(url) || '?';
  const state = await getState(['stats']);
  const day = dayKey();
  const d = (state.stats[day] ||= { blocked: {}, usage: {} });
  d.blocked ||= {};
  d.blocked[host] = (d.blocked[host] || 0) + 1;
  pruneStats(state.stats);
  await chrome.storage.local.set({ stats: state.stats });
}

// ---------- 事件 ----------
async function ensureTick() {
  const a = await chrome.alarms.get('tick');
  if (!a) chrome.alarms.create('tick', { periodInMinutes: 1 });
}

chrome.runtime.onInstalled.addListener(() => { ensureTick(); apply(); checkForUpdate(); });
chrome.runtime.onStartup.addListener(() => { ensureTick(); apply(); checkForUpdate(); });
ensureTick();
ensureUpdateAlarm();

chrome.alarms.onAlarm.addListener(async (a) => {
  if (a.name === 'tick') { await retrack(); await apply(); }
  if (a.name === UPDATE_ALARM) await checkForUpdate();
  if (a.name === 'focusEnd') {
    await apply();
    await initLang();
    chrome.notifications.create('focusEnd', {
      type: 'basic', iconUrl: 'icons/icon128.png',
      title: t('notify.focusEndTitle'), message: t('notify.focusEndMsg')
    });
  }
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.rules || changes.limits || changes.focus) apply();
  // 调试：改了检查地址就立即检查一次
  if (changes[UPDATE_KEYS.url]) checkForUpdate();
});

chrome.tabs.onActivated.addListener(() => retrack());
chrome.tabs.onUpdated.addListener((tabId, info, tab) => {
  if (tab.active && (info.url || info.status === 'complete' || 'audible' in info)) retrack();
});
chrome.windows.onFocusChanged.addListener(() => retrack());
chrome.idle.setDetectionInterval(120);
chrome.idle.onStateChanged.addListener(() => retrack());

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg?.type === 'blockedHit') {
      await serial(() => recordBlocked(msg.url));
      const state = await getState();
      sendResponse({ block: findBlock(state, msg.url), focus: state.focus, settings: { ...state.settings, passwordHash: undefined } });
    } else if (msg?.type === 'check') {
      const state = await getState();
      sendResponse({ block: findBlock(state, msg.url) });
    } else if (msg?.type === 'apply') {
      await apply();
      sendResponse({ ok: true });
    }
  })();
  return true;
});
