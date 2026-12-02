import {
  getState, uid, dayKey, parseEntry, entryLabel, ruleActiveNow, scheduleText,
  limitUsedSeconds, focusActive, sha256, fmtDuration, fmtClock, escapeHtml as h
} from './common.js';

const view = document.getElementById('view');
const modalRoot = document.getElementById('modalRoot');
const DAY_NAMES = ['日', '一', '二', '三', '四', '五', '六'];
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
let state;
let current = 'rules';
let timer;
let unlocked = false;

const save = (key) => chrome.storage.local.set({ [key]: state[key] });
const lines = (t) => String(t || '').split(/[\n,，\s]+/).map(s => s.trim()).filter(Boolean);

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
    body = `<div class="empty"><div class="big">📂</div><h3>还没有规则。</h3>
      <p>创建您的第一条规则，开始拦截分散注意力的网站。</p>
      <button class="btn primary" data-act="new">＋ 创建新规则</button></div>`;
  } else {
    body = `<div class="toolbar"><button class="btn primary" data-act="new">＋ 创建新规则</button></div>` +
      rules.map(r => {
        const active = ruleActiveNow(r);
        const badge = !r.enabled ? '<span class="badge">已停用</span>'
          : active ? '<span class="badge on">生效中</span>'
          : inFocus ? '<span class="badge focus">专注中拦截</span>'
          : '<span class="badge">不在时间段</span>';
        const sites = (r.sites || []).map(s => `<span class="chip">${h(entryLabel(parseEntry(s)) || s)}</span>`).join('');
        return `<div class="card"><div class="card-head">
            <label class="switch"><input type="checkbox" data-act="toggle" data-id="${r.id}" ${r.enabled ? 'checked' : ''}><span></span></label>
            <h3>${h(r.name || '未命名规则')}</h3>${badge}
            <div class="card-actions"><button class="btn sm" data-act="edit" data-id="${r.id}">编辑</button>
            <button class="btn sm danger" data-act="del" data-id="${r.id}">删除</button></div></div>
          <div class="meta">🕘 ${h(scheduleText(r))} · ${r.sites?.length || 0} 个网站</div>
          <div class="chips">${sites || '<span class="meta">还没有添加网站</span>'}</div></div>`;
      }).join('');
  }
  view.innerHTML = `<h1>拦截规则</h1><p class="sub">按目的、习惯或时间整理您要拦截的网站。每条规则都有自己的时间表。</p>${body}`;
  view.onclick = async (e) => {
    const t = e.target.closest('[data-act]');
    if (!t || t.dataset.act === 'toggle') return;
    const r = state.rules.find(x => x.id === t.dataset.id);
    if (t.dataset.act === 'new') ruleModal();
    if (t.dataset.act === 'edit') ruleModal(r);
    if (t.dataset.act === 'del' && confirm(`删除规则「${r.name}」？`)) {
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
    <h2>${rule ? '编辑规则' : '创建新规则'}</h2>
    <div class="field"><label>规则名称</label><input class="input w100" id="rName" placeholder="例如：上班不刷视频" value="${h(r.name)}"></div>
    <div class="field"><label>要拦截的网站</label>
      <textarea class="input w100" id="rSites" rows="6" placeholder="每行一个，例如：&#10;bilibili.com&#10;douyin.com&#10;youtube.com/shorts&#10;游戏">${h((r.sites || []).join('\n'))}</textarea>
      <div class="hint">· 填域名会同时拦截所有子域名（weibo.com 也拦 m.weibo.com）<br>· 可带路径，只拦截某个频道：youtube.com/shorts<br>· 不含「.」的视为关键词：网址里包含该词就拦截</div></div>
    <div class="field"><label>生效时间</label>
      <div class="row"><label><input type="radio" name="mode" value="always" ${sc.mode !== 'custom' ? 'checked' : ''}> 始终生效</label>
      <label><input type="radio" name="mode" value="custom" ${sc.mode === 'custom' ? 'checked' : ''}> 按时间表</label></div></div>
    <div id="schedBox" ${sc.mode === 'custom' ? '' : 'hidden'}>
      <div class="field"><label>星期</label><div class="days">${DAY_ORDER.map(d =>
        `<label><input type="checkbox" value="${d}" ${sc.days?.includes(d) ? 'checked' : ''}>${DAY_NAMES[d]}</label>`).join('')}</div></div>
      <div class="field"><label>时间段</label><div class="row">
        <input class="input" type="time" id="rStart" value="${h(sc.start)}"> 至 <input class="input" type="time" id="rEnd" value="${h(sc.end)}"></div>
        <div class="hint">开始和结束相同表示全天；结束早于开始表示跨夜（如 22:00 至 07:00）。</div></div>
    </div>
    <div class="err" id="rErr"></div>
    <div class="foot"><button class="btn" id="rCancel">取消</button><button class="btn primary" id="rSave">保存</button></div>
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
    if (!sites.length) return (err.textContent = '请至少填写一个网站');
    if (bad.length) return (err.textContent = '无法识别：' + bad.join('、'));
    const mode = m.querySelector('input[name=mode]:checked').value;
    const days = [...m.querySelectorAll('.days input:checked')].map(i => +i.value);
    if (mode === 'custom' && !days.length) return (err.textContent = '请至少选择一天');
    r.name = m.querySelector('#rName').value.trim() || sites[0];
    r.sites = sites;
    r.schedule = { mode, days, start: m.querySelector('#rStart').value || '09:00', end: m.querySelector('#rEnd').value || '18:00' };
    const i = state.rules.findIndex(x => x.id === r.id);
    if (i >= 0) state.rules[i] = r; else state.rules.push(r);
    await save('rules');
    modalRoot.innerHTML = '';
    render();
    toast('已保存');
  };
  m.querySelector('#rName').focus();
}

// ---------------- 每日限制 ----------------
function viewLimits() {
  const today = dayKey();
  const list = state.limits.map(l => {
    const used = limitUsedSeconds(state.stats, parseEntry(l.site)?.value || l.site, today);
    const pct = Math.min(100, used / (l.minutes * 60) * 100);
    const over = used >= l.minutes * 60;
    return `<div class="card"><div class="card-head">
        <label class="switch"><input type="checkbox" data-act="toggle" data-id="${l.id}" ${l.enabled ? 'checked' : ''}><span></span></label>
        <h3>${h(l.site)}</h3>${over && l.enabled ? '<span class="badge focus">今日已用完</span>' : ''}
        <div class="card-actions">
          <input class="input" type="number" min="1" max="1440" value="${l.minutes}" data-act="min" data-id="${l.id}" style="width:80px;padding:5px 8px"> <span class="meta" style="margin:0">分钟/天</span>
          <button class="btn sm danger" data-act="del" data-id="${l.id}">删除</button></div></div>
      <div class="meta">今日已用 ${fmtDuration(used)} / ${l.minutes} 分钟</div>
      <div class="bar"><i class="${over ? 'over' : ''}" style="width:${pct}%"></i></div></div>`;
  }).join('');
  view.innerHTML = `<h1>每日限制</h1><p class="sub">给网站设置每天可用的时长，用完自动拦截，第二天零点恢复。只统计浏览器在前台、您正在使用的时间。</p>
    <div class="panel"><h2>添加限制</h2><div class="row">
      <input class="input" id="lSite" placeholder="网站域名，如 bilibili.com" style="flex:1;min-width:200px">
      <input class="input" id="lMin" type="number" min="1" max="1440" value="30" style="width:90px"> 分钟/天
      <button class="btn primary" id="lAdd">添加</button></div><div class="err" id="lErr"></div></div>
    <div style="max-width:760px">${list || '<div class="meta">还没有每日限制。</div>'}</div>`;
  view.querySelector('#lAdd').onclick = async () => {
    const e = parseEntry(view.querySelector('#lSite').value);
    const err = view.querySelector('#lErr');
    if (!e || e.type !== 'domain') return (err.textContent = '请填写域名，例如 bilibili.com');
    if (state.limits.some(l => parseEntry(l.site)?.value === e.value)) return (err.textContent = '这个网站已经有限制了');
    const minutes = Math.max(1, Math.min(1440, parseInt(view.querySelector('#lMin').value, 10) || 30));
    state.limits.push({ id: uid(), site: e.value, minutes, enabled: true });
    await save('limits'); render();
  };
  view.onclick = async (ev) => {
    const t = ev.target.closest('[data-act=del]');
    if (!t) return;
    state.limits = state.limits.filter(l => l.id !== t.dataset.id);
    await save('limits'); render();
  };
  view.onchange = async (ev) => {
    const t = ev.target;
    const l = state.limits.find(x => x.id === t.dataset.id);
    if (!l) return;
    if (t.dataset.act === 'toggle') l.enabled = t.checked;
    if (t.dataset.act === 'min') l.minutes = Math.max(1, Math.min(1440, parseInt(t.value, 10) || l.minutes));
    await save('limits'); render();
  };
}

// ---------------- 专注计时器 ----------------
function viewFocus() {
  const f = state.focus;
  const active = focusActive(f);
  view.innerHTML = `<h1>专注计时器</h1><p class="sub">开始专注后，所有已启用规则里的网站都会被拦截（不管时间表），再加上下面的「专注时额外拦截」。</p>
    <div class="panel">
      <div class="timer" id="clock">${active ? fmtClock(f.endAt - Date.now()) : fmtClock((f.minutes || 25) * 60000)}</div>
      ${active ? `<div class="presets"><button class="btn danger" id="fStop">结束专注</button></div>`
        : `<div class="presets">${[15, 25, 45, 60, 90].map(m => `<button class="btn" data-m="${m}">${m} 分钟</button>`).join('')}</div>
           <div class="presets"><input class="input" type="number" id="fMin" min="1" max="600" value="${f.minutes || 25}" style="width:90px"> 分钟
           <button class="btn primary" id="fStart">开始专注</button></div>`}
    </div>
    <div class="panel"><h2>专注时额外拦截</h2>
      <textarea class="input w100" id="fSites" rows="5" placeholder="每行一个网站，只在专注期间拦截">${h((f.sites || []).join('\n'))}</textarea>
      <div class="row" style="margin-top:10px"><button class="btn" id="fSave">保存</button></div></div>`;
  if (active) {
    timer = setInterval(() => {
      const left = f.endAt - Date.now();
      view.querySelector('#clock').textContent = fmtClock(left);
      if (left <= 0) render();
    }, 1000);
    view.querySelector('#fStop').onclick = async () => {
      if (!confirm('确定提前结束专注？')) return;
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
    await save('focus'); toast('已保存');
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
    days.push({ k, label: i === 0 ? '今天' : `${d.getMonth() + 1}/${d.getDate()}`, blocked: sum(st[k]?.blocked), usage: sum(st[k]?.usage) });
  }
  const weekBlocked = {};
  for (const d of days) for (const [hst, n] of Object.entries(st[d.k]?.blocked || {})) weekBlocked[hst] = (weekBlocked[hst] || 0) + n;
  const hlist = (obj, fmt, n = 10) => {
    const arr = Object.entries(obj || {}).sort((a, b) => b[1] - a[1]).slice(0, n);
    if (!arr.length) return '<div class="meta">暂无数据</div>';
    const max = arr[0][1] || 1;
    return `<div class="hlist">${arr.map(([k, v]) => `<div class="item"><span class="name" title="${h(k)}">${h(k)}</span>
      <span class="track"><i style="width:${v / max * 100}%"></i></span><span class="val">${fmt(v)}</span></div>`).join('')}</div>`;
  };
  const maxB = Math.max(1, ...days.map(d => d.blocked));
  view.innerHTML = `<h1>统计信息</h1><p class="sub">只在本机统计，保留最近 60 天。</p>
    <div class="kpis">
      <div class="kpi"><div class="l">今日拦截次数</div><div class="n">${sum(td.blocked)}</div></div>
      <div class="kpi"><div class="l">近 7 天拦截次数</div><div class="n">${days.reduce((a, d) => a + d.blocked, 0)}</div></div>
      <div class="kpi"><div class="l">今日上网时长</div><div class="n" style="font-size:22px">${fmtDuration(sum(td.usage))}</div></div>
    </div>
    <div class="panel" style="max-width:960px"><h2>近 7 天拦截次数</h2><div class="cols">${days.map(d =>
      `<div class="c"><b>${d.blocked}</b><i style="height:${d.blocked / maxB * 110}px"></i><span>${d.label}</span></div>`).join('')}</div></div>
    <div class="panel" style="max-width:960px"><h2>今日使用时长 Top 10</h2>${hlist(td.usage, fmtDuration)}</div>
    <div class="panel" style="max-width:960px"><h2>近 7 天被拦截最多的网站</h2>${hlist(weekBlocked, v => v + ' 次')}</div>
    <div class="panel" style="max-width:960px"><button class="btn danger" id="sClear">清空统计数据</button></div>`;
  view.querySelector('#sClear').onclick = async () => {
    if (!confirm('清空所有统计数据？')) return;
    state.stats = {}; await save('stats'); render();
  };
}

// ---------------- 密码保护 ----------------
function viewPassword() {
  const has = !!state.settings.passwordHash;
  view.innerHTML = `<h1>密码保护</h1><p class="sub">设置后，打开设置页需要输入密码，专注模式也只能在设置页里提前结束。防止冲动时随手关掉规则。</p>
    <div class="panel">
      ${has ? `<div class="field"><label>当前密码</label><input class="input w100" type="password" id="pOld"></div>` : ''}
      <div class="field"><label>${has ? '新密码（留空表示取消密码）' : '设置密码'}</label><input class="input w100" type="password" id="pNew"></div>
      <div class="field"><label>再输入一次</label><input class="input w100" type="password" id="pNew2"></div>
      <button class="btn primary" id="pSave">${has ? '更新' : '启用密码保护'}</button>
      <div class="err" id="pErr"></div>
      <div class="field"><div class="hint">提示：密码只保存哈希值在本机。忘记密码只能在 chrome://extensions 移除插件重装（规则会丢失，建议先在「备份与恢复」导出）。</div></div>
    </div>`;
  view.querySelector('#pSave').onclick = async () => {
    const err = view.querySelector('#pErr');
    const n1 = view.querySelector('#pNew').value, n2 = view.querySelector('#pNew2').value;
    if (has && (await sha256(view.querySelector('#pOld').value)) !== state.settings.passwordHash) return (err.textContent = '当前密码不正确');
    if (n1 !== n2) return (err.textContent = '两次输入不一致');
    if (!has && !n1) return (err.textContent = '请输入密码');
    state.settings.passwordHash = n1 ? await sha256(n1) : '';
    await save('settings');
    toast(n1 ? '密码已设置' : '已取消密码保护');
    render();
  };
}

// ---------------- 自定义拦截页面 ----------------
function viewBlockPage() {
  const s = state.settings;
  view.innerHTML = `<h1>自定义拦截页面</h1><p class="sub">访问被拦截网站时看到的页面。</p>
    <div class="panel">
      <div class="field"><label>标题</label><input class="input w100" id="bTitle" value="${h(s.blockTitle)}"></div>
      <div class="field"><label>提示语</label><textarea class="input w100" id="bMsg" rows="3">${h(s.blockMessage)}</textarea></div>
      <div class="field"><label><input type="checkbox" id="bQuote" ${s.showQuote ? 'checked' : ''}> 显示一句随机激励语</label></div>
      <div class="row"><button class="btn primary" id="bSave">保存</button><button class="btn" id="bPreview">预览</button></div>
    </div>`;
  view.querySelector('#bSave').onclick = async () => {
    state.settings.blockTitle = view.querySelector('#bTitle').value.trim() || '这个网站已被拦截';
    state.settings.blockMessage = view.querySelector('#bMsg').value;
    state.settings.showQuote = view.querySelector('#bQuote').checked;
    await save('settings'); toast('已保存');
  };
  view.querySelector('#bPreview').onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL('blocked.html?u=https://example.com/') });
}

// ---------------- 备份与恢复 ----------------
function viewBackup() {
  view.innerHTML = `<h1>备份与恢复</h1><p class="sub">把规则导出成 JSON 文件保存，换电脑或重装插件后再导入。</p>
    <div class="panel"><h2>导出</h2><p class="meta">包含拦截规则、每日限制、专注额外网站和拦截页设置（不含密码和统计）。</p>
      <button class="btn primary" id="eBtn">导出备份文件</button></div>
    <div class="panel"><h2>导入</h2><p class="meta">导入会覆盖当前的规则和设置。</p>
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
      if (data.app !== 'LocalBlock' || !Array.isArray(data.rules)) throw new Error('不是 LocalBlock 的备份文件');
      if (!confirm(`导入 ${data.rules.length} 条规则、${(data.limits || []).length} 条限制？当前规则会被覆盖。`)) return;
      state.rules = data.rules;
      state.limits = Array.isArray(data.limits) ? data.limits : [];
      state.focus = { ...state.focus, sites: data.focusSites || [] };
      state.settings = { ...state.settings, ...(data.settings || {}), passwordHash: state.settings.passwordHash };
      await chrome.storage.local.set({ rules: state.rules, limits: state.limits, focus: state.focus, settings: state.settings });
      toast('导入成功');
    } catch (ex) {
      err.textContent = '导入失败：' + ex.message;
    }
  };
}

const VIEWS = { rules: viewRules, limits: viewLimits, focus: viewFocus, stats: viewStats, password: viewPassword, blockpage: viewBlockPage, backup: viewBackup };

// ---------------- 密码锁 ----------------
function showLock() {
  const d = document.createElement('div');
  d.className = 'lock';
  d.innerHTML = `<div class="box"><img src="icons/icon128.png" alt=""><h2>设置已加锁</h2>
    <input class="input w100" type="password" id="lockPw" placeholder="输入密码">
    <div class="err" id="lockErr"></div><button class="btn primary w100" id="lockBtn">解锁</button></div>`;
  document.body.appendChild(d);
  const go = async () => {
    if ((await sha256(d.querySelector('#lockPw').value)) === state.settings.passwordHash) {
      unlocked = true; d.remove(); route();
    } else d.querySelector('#lockErr').textContent = '密码不正确';
  };
  d.querySelector('#lockBtn').onclick = go;
  d.querySelector('#lockPw').onkeydown = e => e.key === 'Enter' && go();
  d.querySelector('#lockPw').focus();
}

// ---------------- 启动 ----------------
state = await getState();
chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== 'local') return;
  state = await getState();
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
