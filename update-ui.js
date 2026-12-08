// 弹窗和设置页顶部的「新版本可用」提示
import { UPDATE_KEYS, getPendingUpdate, notesFor, pickLang, downloadUrl } from './update.js';
import { t, lang } from './i18n.js';
import { escapeHtml as h } from './common.js';

const EXT_PAGE = /\bEdg\//.test(globalThis.navigator?.userAgent || '') ? 'edge://extensions' : 'chrome://extensions';

/** 把提示渲染进 el（没有新版就隐藏）；返回刷新函数，切换语言后调用 */
export function mountUpdateNotice(el) {
  async function render() {
    const u = await getPendingUpdate().catch(() => null);
    if (!u) { el.hidden = true; el.innerHTML = ''; return; }
    const l = lang();
    const notes = notesFor(u, l);
    const dl = downloadUrl(u, l);
    const page = pickLang(u.page, l);
    const a = (href, cls, key) => `<a class="btn sm ${cls}" href="${h(href)}" target="_blank" rel="noopener noreferrer">${h(t(key))}</a>`;
    el.innerHTML = `<div class="upd-title">${h(t('update.title', { v: u.version }))}</div>
      ${notes.length ? `<ul>${notes.map(n => `<li>${h(n)}</li>`).join('')}</ul>` : ''}
      <div class="upd-how">${h(t('update.howto', { ext: EXT_PAGE }))}</div>
      <div class="upd-acts">${dl ? a(dl, 'primary', 'update.download') : ''}${page ? a(page, '', 'update.changelog') : ''}
        <button class="upd-skip" type="button">${h(t('update.skip'))}</button></div>`;
    el.querySelector('.upd-skip').onclick = () => chrome.storage.local.set({ [UPDATE_KEYS.skip]: u.version });
    el.hidden = false;
  }
  chrome.storage.onChanged.addListener((c, area) => {
    if (area === 'local' && (c[UPDATE_KEYS.info] || c[UPDATE_KEYS.skip])) render();
  });
  render();
  return render;
}
