// 公共逻辑：存储结构、规则解析、时间表判断。所有数据只存在 chrome.storage.local。

export const DEFAULTS = {
  rules: [],   // {id, name, enabled, sites: [], schedule: {mode:'always'|'custom', days:[0-6], start:'09:00', end:'18:00'}}
  limits: [],  // {id, site, minutes, enabled}
  focus: { endAt: 0, startedAt: 0, minutes: 25, sites: [] },
  settings: {
    passwordHash: '',
    blockTitle: '这个网站已被拦截',
    blockMessage: '先把手头的事做完，再回来也不迟。',
    showQuote: true
  },
  stats: {}    // { 'YYYY-MM-DD': { blocked: {host: n}, usage: {host: seconds} } }
};
export const STATE_KEYS = Object.keys(DEFAULTS);

export async function getState(keys = STATE_KEYS) {
  const got = await chrome.storage.local.get(keys);
  const out = {};
  for (const k of keys) {
    const d = structuredClone(DEFAULTS[k]);
    const v = got[k];
    if (v === undefined) out[k] = d;
    else if (d && typeof d === 'object' && !Array.isArray(d) && k !== 'stats') out[k] = { ...d, ...v };
    else out[k] = v;
  }
  return out;
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function dayKey(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function hostOf(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
    return u.hostname.replace(/^www\./, '').toLowerCase();
  } catch { return ''; }
}

// 解析用户输入的一行：域名 / 域名+路径 / 关键词
export function parseEntry(raw) {
  const orig = String(raw || '').trim().toLowerCase();
  if (!orig) return null;
  let s = orig.replace(/^[a-z][a-z0-9+.-]*:\/\//, '').replace(/^\*\./, '').replace(/^www\./, '');
  s = s.replace(/[?#].*$/, '').replace(/\/+$/, '');
  if (!s) return null;
  const slash = s.indexOf('/');
  let host = slash < 0 ? s : s.slice(0, slash);
  if (!host.includes('.')) return { type: 'keyword', value: orig };
  host = host.replace(/:\d+$/, '');
  if (slash < 0) return { type: 'domain', value: host };
  return { type: 'path', value: host, path: s.slice(slash) };
}

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function entryRegex(e) {
  if (e.type === 'domain') return `^https?://([^/?#]*\\.)?${esc(e.value)}(:[0-9]+)?([/?#].*)?$`;
  if (e.type === 'path') return `^https?://([^/?#]*\\.)?${esc(e.value)}(:[0-9]+)?${esc(e.path)}([/?#].*)?$`;
  // 关键词：非 ASCII 字符在 URL 里是百分号编码的
  const kw = /^[\x00-\x7f]*$/.test(e.value) ? e.value : encodeURIComponent(e.value);
  return `^https?://.*${esc(kw)}.*$`;
}

export function entryMatches(e, url) {
  try {
    if (new RegExp(entryRegex(e), 'i').test(url)) return true;
    if (e.type === 'keyword') return decodeURIComponent(url).toLowerCase().includes(e.value);
  } catch { /* ignore */ }
  return false;
}

export function entryLabel(e) {
  if (!e) return '';
  if (e.type === 'keyword') return `关键词「${e.value}」`;
  if (e.type === 'path') return e.value + e.path;
  return e.value;
}

const toMin = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };

export function ruleActiveNow(rule, now = new Date()) {
  if (!rule.enabled) return false;
  const sc = rule.schedule;
  if (!sc || sc.mode !== 'custom') return true;
  const days = sc.days || [];
  const day = now.getDay();
  const mins = now.getHours() * 60 + now.getMinutes();
  const s = toMin(sc.start), e = toMin(sc.end);
  if (s === e) return days.includes(day);
  if (s < e) return days.includes(day) && mins >= s && mins < e;
  if (mins >= s) return days.includes(day);           // 跨夜：前半段
  if (mins < e) return days.includes((day + 6) % 7);   // 跨夜：后半段算前一天
  return false;
}

export function scheduleText(rule) {
  const sc = rule.schedule;
  if (!sc || sc.mode !== 'custom') return '始终生效';
  const names = ['日', '一', '二', '三', '四', '五', '六'];
  const days = (sc.days || []).slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  let d = days.length === 7 ? '每天' : days.length ? '周' + days.map(i => names[i]).join('、') : '未选日期';
  if (days.length === 5 && [1, 2, 3, 4, 5].every(i => days.includes(i))) d = '工作日';
  if (days.length === 2 && days.includes(0) && days.includes(6)) d = '周末';
  const range = sc.start === sc.end ? '全天' : `${sc.start}–${sc.end}`;
  return `${d} ${range}`;
}

export function limitUsedSeconds(stats, site, day = dayKey()) {
  const usage = stats?.[day]?.usage || {};
  let sum = 0;
  for (const [h, sec] of Object.entries(usage)) {
    if (h === site || h.endsWith('.' + site)) sum += sec;
  }
  return sum;
}

export function focusActive(focus, now = Date.now()) {
  return !!focus && focus.endAt > now;
}

// 计算当前应该拦截的条目
export function computeBlocks(state, now = new Date()) {
  const list = [];
  const inFocus = focusActive(state.focus, now.getTime());
  for (const rule of state.rules || []) {
    if (!rule.enabled) continue;
    const active = ruleActiveNow(rule, now);
    if (!active && !inFocus) continue;
    for (const site of rule.sites || []) {
      const e = parseEntry(site);
      if (e) list.push({ entry: e, kind: active ? 'rule' : 'focus', name: rule.name });
    }
  }
  if (inFocus) {
    for (const site of state.focus.sites || []) {
      const e = parseEntry(site);
      if (e) list.push({ entry: e, kind: 'focus', name: '专注模式' });
    }
  }
  const today = dayKey(now);
  for (const lim of state.limits || []) {
    if (!lim.enabled) continue;
    const e = parseEntry(lim.site);
    if (!e || e.type !== 'domain') continue;
    if (limitUsedSeconds(state.stats, e.value, today) >= lim.minutes * 60) {
      list.push({ entry: e, kind: 'limit', name: e.value, minutes: lim.minutes });
    }
  }
  return list;
}

export function findBlock(state, url, now = new Date()) {
  return computeBlocks(state, now).find(b => entryMatches(b.entry, url)) || null;
}

export async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('localblock:' + text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export function fmtDuration(sec) {
  sec = Math.round(sec || 0);
  if (sec < 60) return sec > 0 ? '不到 1 分钟' : '0 分钟';
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  return h ? `${h} 小时 ${m} 分` : `${m} 分钟`;
}

export function fmtClock(ms) {
  const t = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  const p = n => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
}

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
