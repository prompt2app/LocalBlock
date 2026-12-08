// 新版本提醒的单元测试：在仓库根目录运行 node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseVersion, compareVersions, isNewer, parseLatest, pickLang, notesFor,
  pendingUpdate, downloadUrl, safeUrl, checkForUpdate, LATEST_URL, UPDATE_KEYS
} from '../update.js';
import { _MESSAGES, LANGS } from '../i18n.js';

test('parseVersion', () => {
  assert.deepEqual(parseVersion('1.10.0'), [1, 10, 0]);
  assert.deepEqual(parseVersion('v2'), [2]);
  assert.deepEqual(parseVersion(' 1.2.3.4 '), [1, 2, 3, 4]);
  for (const bad of ['', '1.', '.1', '1..2', '1.2.3.4.5', '1.0-beta', 'abc', '1e3', null, undefined, 1.2, {}]) {
    assert.equal(parseVersion(bad), null, String(bad));
  }
});

test('compareVersions：按数字比较，不按字符串', () => {
  assert.equal(compareVersions('1.10.0', '1.9.0'), 1);
  assert.equal(compareVersions('1.9.0', '1.10.0'), -1);
  assert.equal(compareVersions('1.1', '1.1.0'), 0);
  assert.equal(compareVersions('1.1.0.1', '1.1'), 1);
  assert.equal(compareVersions('2.0.0', '10.0.0'), -1);
  assert.equal(compareVersions('v1.2.0', '1.2.0'), 0);
  assert.equal(compareVersions('garbage', '1.0.0'), null);
  assert.equal(isNewer('1.1.1', '1.1.0'), true);
  assert.equal(isNewer('1.1.0', '1.1.0'), false);
  assert.equal(isNewer('nope', '1.1.0'), false);
});

const SAMPLE = {
  slug: 'localblock', name: 'LocalBlock', version: '1.2.0', date: '2026-12-07',
  notes: { zh: ['一', '二', '三', '四'], en: ['one', 'two'], ja: ['いち'] },
  page: { zh: 'https://prompt2app.dev/zh/apps/localblock', en: 'https://prompt2app.dev/en/apps/localblock', ja: 'https://prompt2app.dev/ja/apps/localblock' },
  downloads: { extension: 'https://prompt2app.dev/dl/localblock-1.2.0.zip' }
};

test('parseLatest：正常数据', () => {
  const p = parseLatest(SAMPLE);
  assert.equal(p.version, '1.2.0');
  assert.equal(p.date, '2026-12-07');
  assert.deepEqual(p.notes.en, ['one', 'two']);
  assert.equal(p.page.ja, 'https://prompt2app.dev/ja/apps/localblock');
  assert.equal(p.downloads.extension, 'https://prompt2app.dev/dl/localblock-1.2.0.zip');
});

test('parseLatest：不合法数据', () => {
  for (const bad of [null, 'x', [], {}, { version: '' }, { version: 'latest' }, { version: 3 }]) {
    assert.equal(parseLatest(bad), null, JSON.stringify(bad));
  }
  // 字段缺失或类型不对：只丢掉坏的部分
  const p = parseLatest({ version: '1.2.0', notes: { en: 'not-a-list', zh: [1, '  ', 'ok'] }, page: 'https://x.dev/p', downloads: 7 });
  assert.deepEqual(p.notes, { zh: ['ok'] });
  assert.deepEqual(p.page, { en: 'https://x.dev/p' });
  assert.deepEqual(p.downloads, {});
});

test('parseLatest：丢弃危险链接和奇怪的 key', () => {
  const p = parseLatest(JSON.parse(`{"version":"1.2.0",
    "page":{"zh":"javascript:alert(1)","en":"http://evil.example/","ja":"https://ok.dev/","__proto__":"https://x.dev/"},
    "notes":{"__proto__":["polluted"],"en":["fine"]},
    "downloads":{"extension":"data:text/html,hi"}}`));
  assert.deepEqual(p.page, { ja: 'https://ok.dev/' });
  assert.deepEqual(p.notes, { en: ['fine'] });
  assert.deepEqual(p.downloads, {});
  assert.equal({}.polluted, undefined);
  assert.equal(safeUrl('http://127.0.0.1:8000/x.zip'), 'http://127.0.0.1:8000/x.zip');
});

test('notesFor / pickLang / downloadUrl', () => {
  const p = parseLatest(SAMPLE);
  assert.deepEqual(notesFor(p, 'zh'), ['一', '二', '三']);
  assert.deepEqual(notesFor(p, 'ko'), ['one', 'two']); // 没有的语言回退英文
  assert.deepEqual(notesFor({ notes: {} }, 'zh'), []);
  assert.equal(pickLang({ zh: 'z' }, 'ja'), 'z');
  assert.equal(downloadUrl(p, 'zh'), SAMPLE.downloads.extension);
  assert.equal(downloadUrl({ ...p, downloads: {} }, 'ja'), SAMPLE.page.ja); // 没有 zip 直链用介绍页
});

test('pendingUpdate：新版、同版、跳过', () => {
  const p = parseLatest(SAMPLE);
  assert.equal(pendingUpdate(p, undefined, '1.1.0'), p);
  assert.equal(pendingUpdate(p, undefined, '1.2.0'), null);
  assert.equal(pendingUpdate(p, undefined, '1.10.0'), null);
  assert.equal(pendingUpdate(p, '1.2.0', '1.1.0'), null);           // 跳过了这一版
  assert.equal(pendingUpdate(p, '1.1.5', '1.1.0'), p);              // 跳过的是更早的版本
  assert.equal(pendingUpdate(null, undefined, '1.1.0'), null);
});

function fakeChrome(initial = {}, manifest = { version: '1.1.0' }) {
  const store = { ...initial };
  globalThis.chrome = {
    runtime: { getManifest: () => manifest },
    storage: { local: {
      get: async (k) => Object.fromEntries([].concat(k).filter(x => x in store).map(x => [x, store[x]])),
      set: async (o) => { Object.assign(store, o); }
    } }
  };
  return store;
}

test('checkForUpdate：纯 GET 固定地址，成功后保存', async () => {
  const store = fakeChrome();
  const calls = [];
  const info = await checkForUpdate(async (url, opts) => { calls.push([url, opts]); return { ok: true, json: async () => SAMPLE }; });
  assert.equal(info.version, '1.2.0');
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], LATEST_URL);
  assert.ok(!calls[0][0].includes('?'));
  assert.equal(calls[0][1].method, 'GET');
  assert.equal(calls[0][1].credentials, 'omit');
  assert.equal(calls[0][1].body, undefined);
  assert.equal(store[UPDATE_KEYS.info].version, '1.2.0');
});

test('checkForUpdate：调试地址覆盖', async () => {
  fakeChrome({ [UPDATE_KEYS.url]: 'http://127.0.0.1:8000/latest.json' });
  let seen;
  await checkForUpdate(async (url) => { seen = url; return { ok: true, json: async () => SAMPLE }; });
  assert.equal(seen, 'http://127.0.0.1:8000/latest.json');
});

test('checkForUpdate：404、断网、坏 JSON 都静默失败且不覆盖旧数据', async () => {
  const old = { version: '1.1.5' };
  for (const f of [
    async () => ({ ok: false, status: 404, json: async () => ({}) }),
    async () => { throw new TypeError('Failed to fetch'); },
    async () => ({ ok: true, json: async () => { throw new SyntaxError('bad'); } }),
    async () => ({ ok: true, json: async () => ({ version: 'oops' }) })
  ]) {
    const store = fakeChrome({ [UPDATE_KEYS.info]: old });
    assert.equal(await checkForUpdate(f), null);
    assert.equal(store[UPDATE_KEYS.info], old);
  }
});

test('i18n：每种语言都有更新提醒的文案', () => {
  for (const l of LANGS) {
    for (const k of ['update.title', 'update.download', 'update.changelog', 'update.skip', 'update.howto']) {
      assert.ok(_MESSAGES[l][k], `${l} ${k}`);
    }
    assert.ok(_MESSAGES[l]['update.title'].includes('{v}'));
    assert.ok(_MESSAGES[l]['update.howto'].includes('{ext}'));
  }
});

test('从应用商店装的（manifest 有 update_url）不检查、不提醒：商店会自动更新', async () => {
  fakeChrome({}, { version: '1.1.0', update_url: 'https://clients2.google.com/service/update2/crx' });
  let called = false;
  assert.equal(await checkForUpdate(async () => { called = true; return { ok: true, json: async () => SAMPLE }; }), null);
  assert.equal(called, false);
});
