import {
  getState, uid, dayKey, parseEntry, entryLabel, ruleActiveNow, scheduleText,
  limitUsedSeconds, focusActive, sha256, fmtDuration, fmtClock, escapeHtml as h,
  blockTitleOf, blockMessageOf
} from './common.js';
import { t, list, lang, setLang, detectLang, applyDom, LANGS, LANG_NAMES, ruleDisplayName } from './i18n.js';
import { UPDATE_KEYS } from './update.js';
import { mountUpdateNotice } from './update-ui.js';
import P2AFeedback from './p2a-feedback.js';

const view = document.getElementById('view');
const modalRoot = document.getElementById('modalRoot');
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
let state;
let current = 'rules';
let timer;
let unlocked = false;

const save = (key) => chrome.storage.local.set({ [key]: state[key] });
const lines = (txt) => String(txt || '').split(/[\n,，\s]+/).map(s => s.trim()).filter(Boolean);

function toast(msg) {
  const d = document.createElement('div');
  d.className = 'toast'; d.textContent = msg;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 1800);
}

// ---------------- 路由 ----------------
function route() {
  current = (location.hash || '#rules').slice(1);
  if (!VIEWS[current]) current = 'rules';
  document.querySelectorAll('.nav a').forEach(a => a.classList.toggle('on', a.dataset.v === current));
  render();
}
function render() {
  clearInterval(timer);
  VIEWS[current]();
}

// ---------------- 拦截规则 ----------------
function viewRules() {
  const rules = state.rules;
  const inFocus = focusActive(state.focus);
  let body;
  if (!rules.length) {
    body = `<div class="empty"><div class="big">📂</div><h3>${h(t('rules.emptyTitle'))}</h3>
      <p>${h(t('rules.emptyText'))}</p>
      <button class="btn primary" data-act="new">${h(t('rules.new'))}</button></div>`;
  } else {
    body = `<div class="toolbar"><button class="btn primary" data-act="new">${h(t('rules.new'))}</button></div>` +
      rules.map(r => {
        const active = ruleActiveNow(r);
        const badge = !r.enabled ? `<span class="badge">${h(t('rules.off'))}</span>`
          : active ? `<span class="badge on">${h(t('rules.active'))}</span>`
          : inFocus ? `<span class="badge focus">${h(t('rules.focusBlock'))}</span>`
          : `<span class="badge">${h(t('rules.outside'))}</span>`;
        const sites = (r.sites || []).map(s => `<span class="chip">${h(entryLabel(parseEntry(s)) || s)}</span>`).join('');
        return `<div class="card"><div class="card-head">
            <label class="switch"><input type="checkbox" data-act="toggle" data-id="${h(r.id)}" ${r.enabled ? 'checked' : ''}><span></span></label>
            <h3>${h(ruleDisplayName(r.name) || t('rules.unnamed'))}</h3>${badge}
            <div class="card-actions"><button class="btn sm" data-act="edit" data-id="${h(r.id)}">${h(t('common.edit'))}</button>
            <button class="btn sm danger" data-act="del" data-id="${h(r.id)}">${h(t('common.delete'))}</button></div></div>
          <div class="meta">🕘 ${h(scheduleText(r))} · ${h(t('rules.siteCount', { n: r.sites?.length || 0 }))}</div>
          <div class="chips">${sites || `<span class="meta">${h(t('rules.noSites'))}</span>`}</div></div>`;
      }).join('');
  }
  view.innerHTML = `<h1>${h(t('nav.rules'))}</h1><p class="sub">${h(t('rules.sub'))}</p>${body}`;
  view.onclick = async (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || el.dataset.act === 'toggle') return;
    const r = state.rules.find(x => x.id === el.dataset.id);
    if (el.dataset.act === 'new') ruleModal();
    if (el.dataset.act === 'edit') ruleModal(r);
    if (el.dataset.act === 'del' && confirm(t('rules.confirmDelete', { name: ruleDisplayName(r.name) }))) {
      state.rules = state.rules.filter(x => x !== r);
      await save('rules'); render();
    }
  };
  view.onchange = async (e) => {
    if (e.target.dataset.act !== 'toggle') return;
    const r = state.rules.find(x => x.id === e.target.dataset.id);
    r.enabled = e.target.checked;
    await save('rules'); render();
  };
}

function ruleModal(rule) {
  const r = rule ? structuredClone(rule) : {
    id: uid(), name: '', enabled: true, sites: [],
    schedule: { mode: 'always', days: [1, 2, 3, 4, 5], start: '09:00', end: '18:00' }
  };
  const sc = r.schedule ||= { mode: 'always', days: [1, 2, 3, 4, 5], start: '09:00', end: '18:00' };
  modalRoot.innerHTML = `<div class="mask"><div class="modal">
    <h2>${h(rule ? t('rules.edit') : t('rules.create'))}</h2>
    <div class="field"><label>${h(t('rules.name'))}</label><input class="input w100" id="rName" placeholder="${h(t('rules.namePh'))}" value="${h(r.name)}"></div>
    <div class="field"><label>${h(t('rules.sites'))}</label>
      <textarea class="input w100" id="rSites" rows="6" placeholder="${h(t('rules.sitesPh')).replace(/\n/g, '&#10;')}">${h((r.sites || []).join('\n'))}</textarea>
      <div class="hint">${h(t('rules.hint1'))}<br>${h(t('rules.hint2'))}<br>${h(t('rules.hint3'))}</div></div>
    <div class="field"><label>${h(t('rules.when'))}</label>
      <div class="row"><label><input type="radio" name="mode" value="always" ${sc.mode !== 'custom' ? 'checked' : ''}> ${h(t('rules.always'))}</label>
      <label><input type="radio" name="mode" value="custom" ${sc.mode === 'custom' ? 'checked' : ''}> ${h(t('rules.custom'))}</label></div></div>
    <div id="schedBox" ${sc.mode === 'custom' ? '' : 'hidden'}>
      <div class="field"><label>${h(t('rules.days'))}</label><div class="days">${DAY_ORDER.map(d =>
        `<label><input type="checkbox" value="${d}" ${sc.days?.includes(d) ? 'checked' : ''}>${h(list('days')[d])}</label>`).join('')}</div></div>
      <div class="field"><label>${h(t('rules.time'))}</label><div class="row">
        <input class="input" type="time" id="rStart" value="${h(sc.start)}"> ${h(t('rules.to'))} <input class="input" type="time" id="rEnd" value="${h(sc.end)}"></div>
        <div class="hint">${h(t('rules.timeHint'))}</div></div>
    </div>
    <div class="err" id="rErr"></div>
    <div class="foot"><button class="btn" id="rCancel">${h(t('common.cancel'))}</button><button class="btn primary" id="rSave">${h(t('common.save'))}</button></div>
  </div></div>`;
  const m = modalRoot;
  m.querySelectorAll('input[name=mode]').forEach(i => i.onchange = () => {
    m.querySelector('#schedBox').hidden = m.querySelector('input[name=mode]:checked').value !== 'custom';
  });
  m.querySelector('#rCancel').onclick = () => (modalRoot.innerHTML = '');
  m.querySelector('#rSave').onclick = async () => {
    const sites = lines(m.querySelector('#rSites').value);
    const bad = sites.filter(s => !parseEntry(s));
    const err = m.querySelector('#rErr');
    if (!sites.length) return (err.textContent = t('rules.errNoSite'));
    if (bad.length) return (err.textContent = t('rules.errBad', { list: bad.join(t('sched.daySep')) }));
    const mode = m.querySelector('input[name=mode]:checked').value;
    const days = [...m.querySelectorAll('.days input:checked')].map(i => +i.value);
    if (mode === 'custom' && !days.length) return (err.textContent = t('rules.errNoDay'));
    r.name = m.querySelector('#rName').value.trim() || sites[0];
    r.sites = sites;
    r.schedule = { mode, days, start: m.querySelector('#rStart').value || '09:00', end: m.querySelector('#rEnd').value || '18:00' };
    const i = state.rules.findIndex(x => x.id === r.id);
    if (i >= 0) state.rules[i] = r; else state.rules.push(r);
    await save('rules');
    modalRoot.innerHTML = '';
    render();
    toast(t('common.saved'));
  };
  m.querySelector('#rName').focus();
}

// ---------------- 每日限制 ----------------
function viewLimits() {
  const today = dayKey();
  const cards = state.limits.map(l => {
    const used = limitUsedSeconds(state.stats, parseEntry(l.site)?.value || l.site, today);
    const pct = Math.min(100, used / (l.minutes * 60) * 100);
    const over = used >= l.minutes * 60;
    return `<div class="card"><div class="card-head">
        <label class="switch"><input type="checkbox" data-act="toggle" data-id="${h(l.id)}" ${l.enabled ? 'checked' : ''}><span></span></label>
        <h3>${h(l.site)}</h3>${over && l.enabled ? `<span class="badge focus">${h(t('limits.usedUp'))}</span>` : ''}
        <div class="card-actions">
          <input class="input" type="number" min="1" max="1440" value="${h(l.minutes)}" data-act="min" data-id="${h(l.id)}" style="width:80px;padding:5px 8px"> <span class="meta" style="margin:0">${h(t('common.perDay'))}</span>
          <button class="btn sm danger" data-act="del" data-id="${h(l.id)}">${h(t('common.delete'))}</button></div></div>
      <div class="meta">${h(t('limits.used', { used: fmtDuration(used), min: l.minutes }))}</div>
      <div class="bar"><i class="${over ? 'over' : ''}" style="width:${pct}%"></i></div></div>`;
  }).join('');
  view.innerHTML = `<h1>${h(t('nav.limits'))}</h1><p class="sub">${h(t('limits.sub'))}</p>
    <div class="panel"><h2>${h(t('limits.add'))}</h2><div class="row">
      <input class="input" id="lSite" placeholder="${h(t('limits.sitePh'))}" style="flex:1;min-width:200px">
      <input class="input" id="lMin" type="number" min="1" max="1440" value="30" style="width:90px"> ${h(t('common.perDay'))}
      <button class="btn primary" id="lAdd">${h(t('common.add'))}</button></div><div class="err" id="lErr"></div></div>
    <div style="max-width:760px">${cards || `<div class="meta">${h(t('limits.empty'))}</div>`}</div>`;
  view.querySelector('#lAdd').onclick = async () => {
    const e = parseEntry(view.querySelector('#lSite').value);
    const err = view.querySelector('#lErr');
    if (!e || e.type !== 'domain') return (err.textContent = t('limits.errDomain'));
    if (state.limits.some(l => parseEntry(l.site)?.value === e.value)) return (err.textContent = t('limits.errExists'));
    const minutes = Math.max(1, Math.min(1440, parseInt(view.querySelector('#lMin').value, 10) || 30));
    state.limits.push({ id: uid(), site: e.value, minutes, enabled: true });
    await save('limits'); render();
  };
  view.onclick = async (ev) => {
    const el = ev.target.closest('[data-act=del]');
    if (!el) return;
    state.limits = state.limits.filter(l => l.id !== el.dataset.id);
    await save('limits'); render();
  };
  view.onchange = async (ev) => {
    const el = ev.target;
    const l = state.limits.find(x => x.id === el.dataset.id);
    if (!l) return;
    if (el.dataset.act === 'toggle') l.enabled = el.checked;
    if (el.dataset.act === 'min') l.minutes = Math.max(1, Math.min(1440, parseInt(el.value, 10) || l.minutes));
    await save('limits'); render();
  };
}

// ---------------- 专注计时器 ----------------
function viewFocus() {
  const f = state.focus;
  const active = focusActive(f);
  view.innerHTML = `<h1>${h(t('nav.focus'))}</h1><p class="sub">${h(t('focus.sub'))}</p>
    <div class="panel">
      <div class="timer" id="clock">${active ? fmtClock(f.endAt - Date.now()) : fmtClock((f.minutes || 25) * 60000)}</div>
      ${active ? `<div class="presets"><button class="btn danger" id="fStop">${h(t('focus.stop'))}</button></div>`
        : `<div class="presets">${[15, 25, 45, 60, 90].map(m => `<button class="btn" data-m="${m}">${m} ${h(t('common.minutes'))}</button>`).join('')}</div>
           <div class="presets"><input class="input" type="number" id="fMin" min="1" max="600" value="${f.minutes || 25}" style="width:90px"> ${h(t('common.minutes'))}
           <button class="btn primary" id="fStart">${h(t('focus.start'))}</button></div>`}
    </div>
    <div class="panel"><h2>${h(t('focus.extra'))}</h2>
      <textarea class="input w100" id="fSites" rows="5" placeholder="${h(t('focus.extraPh'))}">${h((f.sites || []).join('\n'))}</textarea>
      <div class="row" style="margin-top:10px"><button class="btn" id="fSave">${h(t('common.save'))}</button></div></div>`;
  if (active) {
    timer = setInterval(() => {
      const left = f.endAt - Date.now();
      view.querySelector('#clock').textContent = fmtClock(left);
      if (left <= 0) render();
    }, 1000);
    view.querySelector('#fStop').onclick = async () => {
      if (!confirm(t('focus.confirmStop'))) return;
      state.focus = { ...f, endAt: 0, startedAt: 0 };
      await save('focus'); render();
    };
  } else {
    view.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
      view.querySelector('#fMin').value = b.dataset.m;
      view.querySelector('#clock').textContent = fmtClock(b.dataset.m * 60000);
    });
    view.querySelector('#fMin').oninput = (e) => view.querySelector('#clock').textContent = fmtClock((parseInt(e.target.value, 10) || 0) * 60000);
    view.querySelector('#fStart').onclick = async () => {
      const m = Math.max(1, Math.min(600, parseInt(view.querySelector('#fMin').value, 10) || 25));
      const now = Date.now();
      state.focus = { ...f, minutes: m, startedAt: now, endAt: now + m * 60000 };
      await save('focus'); render();
    };
  }
  view.querySelector('#fSave').onclick = async () => {
    const sites = lines(view.querySelector('#fSites').value).filter(s => parseEntry(s));
    state.focus = { ...state.focus, sites };
    await save('focus'); toast(t('common.saved'));
  };
}

// ---------------- 统计信息 ----------------
function viewStats() {
  const st = state.stats;
  const today = dayKey();
  const td = st[today] || {};
  const sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const k = dayKey(d);
    days.push({ k, label: i === 0 ? t('common.today') : `${d.getMonth() + 1}/${d.getDate()}`, blocked: sum(st[k]?.blocked), usage: sum(st[k]?.usage) });
  }
  const weekBlocked = {};
  for (const d of days) for (const [hst, n] of Object.entries(st[d.k]?.blocked || {})) weekBlocked[hst] = (weekBlocked[hst] || 0) + n;
  const hlist = (obj, fmt, n = 10) => {
    const arr = Object.entries(obj || {}).sort((a, b) => b[1] - a[1]).slice(0, n);
    if (!arr.length) return `<div class="meta">${h(t('common.noData'))}</div>`;
    const max = arr[0][1] || 1;
    const nm = k => (k === '?' || k === '未知') ? t('stats.unknownHost') : k;
    return `<div class="hlist">${arr.map(([k, v]) => `<div class="item"><span class="name" title="${h(nm(k))}">${h(nm(k))}</span>
      <span class="track"><i style="width:${v / max * 100}%"></i></span><span class="val">${fmt(v)}</span></div>`).join('')}</div>`;
  };
  const maxB = Math.max(1, ...days.map(d => d.blocked));
  view.innerHTML = `<h1>${h(t('nav.stats'))}</h1><p class="sub">${h(t('stats.sub'))}</p>
    <div class="kpis">
      <div class="kpi"><div class="l">${h(t('stats.todayBlocked'))}</div><div class="n">${sum(td.blocked)}</div></div>
      <div class="kpi"><div class="l">${h(t('stats.weekBlocked'))}</div><div class="n">${days.reduce((a, d) => a + d.blocked, 0)}</div></div>
      <div class="kpi"><div class="l">${h(t('stats.todayUsage'))}</div><div class="n" style="font-size:22px">${h(fmtDuration(sum(td.usage)))}</div></div>
    </div>
    <div class="panel" style="max-width:960px"><h2>${h(t('stats.weekBlocked'))}</h2><div class="cols">${days.map(d =>
      `<div class="c"><b>${d.blocked}</b><i style="height:${d.blocked / maxB * 110}px"></i><span>${h(d.label)}</span></div>`).join('')}</div></div>
    <div class="panel" style="max-width:960px"><h2>${h(t('stats.topUsage'))}</h2>${hlist(td.usage, v => h(fmtDuration(v)))}</div>
    <div class="panel" style="max-width:960px"><h2>${h(t('stats.topBlocked'))}</h2>${hlist(weekBlocked, v => h(t('common.times', { n: v })))}</div>
    <div class="panel" style="max-width:960px"><button class="btn danger" id="sClear">${h(t('stats.clear'))}</button></div>`;
  view.querySelector('#sClear').onclick = async () => {
    if (!confirm(t('stats.confirmClear'))) return;
    state.stats = {}; await save('stats'); render();
  };
}

// ---------------- 密码保护 ----------------
function viewPassword() {
  const has = !!state.settings.passwordHash;
  view.innerHTML = `<h1>${h(t('nav.password'))}</h1><p class="sub">${h(t('pw.sub'))}</p>
    <div class="panel">
      ${has ? `<div class="field"><label>${h(t('pw.current'))}</label><input class="input w100" type="password" id="pOld"></div>` : ''}
      <div class="field"><label>${h(has ? t('pw.newOrEmpty') : t('pw.set'))}</label><input class="input w100" type="password" id="pNew"></div>
      <div class="field"><label>${h(t('pw.again'))}</label><input class="input w100" type="password" id="pNew2"></div>
      <button class="btn primary" id="pSave">${h(has ? t('pw.update') : t('pw.enable'))}</button>
      <div class="err" id="pErr"></div>
      <div class="field"><div class="hint">${h(t('pw.hint'))}</div></div>
    </div>`;
  view.querySelector('#pSave').onclick = async () => {
    const err = view.querySelector('#pErr');
    const n1 = view.querySelector('#pNew').value, n2 = view.querySelector('#pNew2').value;
    if (has && (await sha256(view.querySelector('#pOld').value)) !== state.settings.passwordHash) return (err.textContent = t('pw.errWrong'));
    if (n1 !== n2) return (err.textContent = t('pw.errMismatch'));
    if (!has && !n1) return (err.textContent = t('pw.errEmpty'));
    state.settings.passwordHash = n1 ? await sha256(n1) : '';
    await save('settings');
    toast(n1 ? t('pw.doneSet') : t('pw.doneRemoved'));
    render();
  };
}

// ---------------- 自定义拦截页面 ----------------
function viewBlockPage() {
  const s = state.settings;
  // 没改过的标题/提示语显示当前语言的默认文字；保存时和默认文字相同就存成「默认」，换语言后跟着变
  view.innerHTML = `<h1>${h(t('nav.blockpage'))}</h1><p class="sub">${h(t('bp.sub'))}</p>
    <div class="panel">
      <div class="field"><label>${h(t('bp.title'))}</label><input class="input w100" id="bTitle" value="${h(blockTitleOf(s))}" placeholder="${h(t('blocked.defaultTitle'))}"></div>
      <div class="field"><label>${h(t('bp.msg'))}</label><textarea class="input w100" id="bMsg" rows="3">${h(blockMessageOf(s))}</textarea>
        <div class="hint">${h(t('bp.defaultHint'))}</div></div>
      <div class="field"><label><input type="checkbox" id="bQuote" ${s.showQuote ? 'checked' : ''}> ${h(t('bp.quote'))}</label></div>
      <div class="row"><button class="btn primary" id="bSave">${h(t('common.save'))}</button><button class="btn" id="bPreview">${h(t('bp.preview'))}</button></div>
    </div>`;
  view.querySelector('#bSave').onclick = async () => {
    const title = view.querySelector('#bTitle').value.trim();
    const msg = view.querySelector('#bMsg').value;
    state.settings.blockTitle = !title || title === t('blocked.defaultTitle') ? '' : title;
    // 提示语清空 = 不显示提示语（存 ''）；和默认文字一样 = 用默认（存 null，换语言跟着变）
    state.settings.blockMessage = msg.trim() === t('blocked.defaultMsg') ? null : msg;
    state.settings.showQuote = view.querySelector('#bQuote').checked;
    await save('settings'); toast(t('common.saved'));
  };
  view.querySelector('#bPreview').onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL('blocked.html?u=https://example.com/') });
}

// ---------------- 备份与恢复 ----------------
function viewBackup() {
  view.innerHTML = `<h1>${h(t('nav.backup'))}</h1><p class="sub">${h(t('backup.sub'))}</p>
    <div class="panel"><h2>${h(t('backup.export'))}</h2><p class="meta">${h(t('backup.exportDesc'))}</p>
      <button class="btn primary" id="eBtn">${h(t('backup.exportBtn'))}</button></div>
    <div class="panel"><h2>${h(t('backup.import'))}</h2><p class="meta">${h(t('backup.importDesc'))}</p>
      <input type="file" id="iFile" accept=".json,application/json"><div class="err" id="iErr"></div></div>`;
  view.querySelector('#eBtn').onclick = () => {
    const { passwordHash, ...settings } = state.settings;
    const data = { app: 'LocalBlock', version: 1, exportedAt: new Date().toISOString(), rules: state.rules, limits: state.limits, focusSites: state.focus.sites || [], settings };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = `localblock-backup-${dayKey()}.json`;
    a.click();
  };
  view.querySelector('#iFile').onchange = async (e) => {
    const err = view.querySelector('#iErr');
    try {
      const data = JSON.parse(await e.target.files[0].text());
      if (data.app !== 'LocalBlock' || !Array.isArray(data.rules)) throw new Error(t('backup.notBackup'));
      if (!confirm(t('backup.confirmImport', { rules: data.rules.length, limits: (data.limits || []).length }))) return;
      state.rules = data.rules;
      state.limits = Array.isArray(data.limits) ? data.limits : [];
      state.focus = { ...state.focus, sites: data.focusSites || [] };
      state.settings = { ...state.settings, ...(data.settings || {}), passwordHash: state.settings.passwordHash };
      await chrome.storage.local.set({ rules: state.rules, limits: state.limits, focus: state.focus, settings: state.settings });
      toast(t('backup.imported'));
    } catch (ex) {
      err.textContent = t('backup.failed', { e: ex.message });
    }
  };
}

const VIEWS = { rules: viewRules, limits: viewLimits, focus: viewFocus, stats: viewStats, password: viewPassword, blockpage: viewBlockPage, backup: viewBackup };

// ---------------- 密码锁 ----------------
function showLock() {
  const d = document.createElement('div');
  d.className = 'lock';
  d.innerHTML = `<div class="box"><img src="icons/icon128.png" alt=""><h2>${h(t('lock.title'))}</h2>
    <input class="input w100" type="password" id="lockPw" placeholder="${h(t('lock.ph'))}">
    <div class="err" id="lockErr"></div><button class="btn primary w100" id="lockBtn">${h(t('lock.unlock'))}</button></div>`;
  document.body.appendChild(d);
  const go = async () => {
    if ((await sha256(d.querySelector('#lockPw').value)) === state.settings.passwordHash) {
      unlocked = true; d.remove(); route();
    } else d.querySelector('#lockErr').textContent = t('lock.wrong');
  };
  d.querySelector('#lockBtn').onclick = go;
  d.querySelector('#lockPw').onkeydown = e => e.key === 'Enter' && go();
  d.querySelector('#lockPw').focus();
}

// ---------------- 语言 ----------------
function setupLang() {
  const sel = document.getElementById('langSel');
  const pref = LANGS.includes(state.settings.language) ? state.settings.language : 'auto';
  sel.innerHTML = [`<option value="auto">${h(t('lang.auto'))}</option>`,
    ...LANGS.map(l => `<option value="${l}">${h(LANG_NAMES[l])}</option>`)].join('');
  sel.value = pref;
  sel.onchange = async () => {
    state.settings.language = sel.value;
    setLang(detectLang(sel.value));
    await save('settings');
    applyDom();
    setupLang();
    renderUpdate();
    if (unlocked) render();
  };
}

// ---------------- 启动 ----------------
state = await getState();
setLang(detectLang(state.settings.language));
applyDom();
setupLang();
const renderUpdate = mountUpdateNotice(document.getElementById('updateNotice'));
// 反馈问题：只在点击提交时才发送内容到 prompt2app.cn；popup 里点「反馈问题」会带 #feedback 打开这里
const openFeedback = () => P2AFeedback.open({ app: 'localblock', version: chrome.runtime.getManifest().version, lang: lang(), theme: 'light' });
document.getElementById('ver').textContent = `v${chrome.runtime.getManifest().version}`;
document.getElementById('feedbackBtn').onclick = openFeedback;
if (location.hash === '#feedback') openFeedback();
chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== 'local') return;
  // 新版本提醒的存储变化由提示条自己处理，不用重绘页面
  if (Object.keys(changes).every(k => Object.values(UPDATE_KEYS).includes(k))) return;
  state = await getState();
  // 在别的设置页标签里改了语言：这里也跟着换
  const l = detectLang(state.settings.language);
  if (changes.settings && l !== lang()) { setLang(l); applyDom(); setupLang(); renderUpdate(); }
  if (!unlocked) return;
  if (modalRoot.innerHTML) return; // 正在编辑时不打断
  const keys = Object.keys(changes);
  // 统计每分钟都会更新，只在统计/限制页刷新；输入框有焦点时不刷新
  if (keys.length === 1 && keys[0] === 'stats' && !['stats', 'limits'].includes(current)) return;
  if (document.activeElement && view.contains(document.activeElement) && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  render();
});
window.addEventListener('hashchange', () => unlocked && route());
if (state.settings.passwordHash) showLock();
else { unlocked = true; route(); }
