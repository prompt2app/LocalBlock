// 界面多语言：中文 / English / 日本語。
// 语言来自 settings.language（'auto' | 'zh' | 'en' | 'ja'），auto 时跟随浏览器界面语言；
// 找不到的 key 依次回退到英文、中文。

export const LANGS = ['zh', 'en', 'ja'];
export const LANG_NAMES = { zh: '中文', en: 'English', ja: '日本語' };
const HTML_LANG = { zh: 'zh-CN', en: 'en', ja: 'ja' };

const M = {
  zh: {
    'app.local': '本地运行',
    'app.zhName': '本地拦截',
    'app.localOffline': '● 本地运行 · 不上传数据',
    'app.footer': 'LocalBlock · 完全本地运行，只在检查新版本时访问官网，不上传任何数据；点「反馈问题」提交时才发送你填写的内容到 prompt2app.cn',
    'side.foot': '所有数据只保存在本机浏览器里，不需要账号；只在检查新版本时访问官网，不上传任何数据。只有点「反馈问题」并提交时，才会把你填写的内容发送到 prompt2app.cn。',
    'feedback.button': '反馈问题',
    'lang.label': '语言',
    'lang.auto': '跟随浏览器',
    'nav.rules': '拦截规则',
    'nav.limits': '每日限制',
    'nav.focus': '专注计时器',
    'nav.stats': '统计信息',
    'nav.password': '密码保护',
    'nav.blockpage': '自定义拦截页面',
    'nav.backup': '备份与恢复',
    'options.title': 'LocalBlock 本地拦截',
    'update.title': '新版本 {v} 可用',
    'update.download': '下载新版',
    'update.changelog': '更新内容',
    'update.skip': '跳过此版本',
    'update.howto': '下载 zip 解压覆盖原来的文件夹，再到 {ext} 点「重新加载」，规则和数据都会保留。',

    'common.save': '保存',
    'common.saved': '已保存',
    'common.cancel': '取消',
    'common.edit': '编辑',
    'common.delete': '删除',
    'common.add': '添加',
    'common.minutes': '分钟',
    'common.perDay': '分钟/天',
    'common.noData': '暂无数据',
    'common.today': '今天',
    'common.times': '{n} 次',

    'rules.sub': '按目的、习惯或时间整理您要拦截的网站。每条规则都有自己的时间表。',
    'rules.emptyTitle': '还没有规则。',
    'rules.emptyText': '创建您的第一条规则，开始拦截分散注意力的网站。',
    'rules.new': '＋ 创建新规则',
    'rules.create': '创建新规则',
    'rules.off': '已停用',
    'rules.active': '生效中',
    'rules.focusBlock': '专注中拦截',
    'rules.outside': '不在时间段',
    'rules.unnamed': '未命名规则',
    'rules.siteCount': '{n} 个网站',
    'rules.noSites': '还没有添加网站',
    'rules.confirmDelete': '删除规则「{name}」？',
    'rules.edit': '编辑规则',
    'rules.name': '规则名称',
    'rules.namePh': '例如：上班不刷视频',
    'rules.sites': '要拦截的网站',
    'rules.sitesPh': '每行一个，例如：\nbilibili.com\ndouyin.com\nyoutube.com/shorts\n游戏',
    'rules.hint1': '· 填域名会同时拦截所有子域名（weibo.com 也拦 m.weibo.com）',
    'rules.hint2': '· 可带路径，只拦截某个频道：youtube.com/shorts',
    'rules.hint3': '· 不含「.」的视为关键词：网址里包含该词就拦截',
    'rules.when': '生效时间',
    'rules.always': '始终生效',
    'rules.custom': '按时间表',
    'rules.days': '星期',
    'rules.time': '时间段',
    'rules.to': '至',
    'rules.timeHint': '开始和结束相同表示全天；结束早于开始表示跨夜（如 22:00 至 07:00）。',
    'rules.errNoSite': '请至少填写一个网站',
    'rules.errBad': '无法识别：{list}',
    'rules.errNoDay': '请至少选择一天',
    'rules.quickName': '快速拦截',
    'rules.focusName': '专注模式',

    'sched.everyday': '每天',
    'sched.weekdays': '工作日',
    'sched.weekend': '周末',
    'sched.noDays': '未选日期',
    'sched.allDay': '全天',
    'sched.daysPrefix': '周',
    'sched.daySep': '、',
    'entry.keyword': '关键词「{v}」',

    'limits.sub': '给网站设置每天可用的时长，用完自动拦截，第二天零点恢复。只统计浏览器在前台、您正在使用的时间。',
    'limits.usedUp': '今日已用完',
    'limits.used': '今日已用 {used} / {min} 分钟',
    'limits.add': '添加限制',
    'limits.sitePh': '网站域名，如 bilibili.com',
    'limits.empty': '还没有每日限制。',
    'limits.errDomain': '请填写域名，例如 bilibili.com',
    'limits.errExists': '这个网站已经有限制了',

    'focus.sub': '开始专注后，所有已启用规则里的网站都会被拦截（不管时间表），再加上下面的「专注时额外拦截」。',
    'focus.stop': '结束专注',
    'focus.start': '开始专注',
    'focus.extra': '专注时额外拦截',
    'focus.extraPh': '每行一个网站，只在专注期间拦截',
    'focus.confirmStop': '确定提前结束专注？',

    'stats.sub': '只在本机统计，保留最近 60 天。',
    'stats.todayBlocked': '今日拦截次数',
    'stats.weekBlocked': '近 7 天拦截次数',
    'stats.todayUsage': '今日上网时长',
    'stats.topUsage': '今日使用时长 Top 10',
    'stats.topBlocked': '近 7 天被拦截最多的网站',
    'stats.clear': '清空统计数据',
    'stats.confirmClear': '清空所有统计数据？',
    'stats.unknownHost': '未知',

    'pw.sub': '设置后，打开设置页需要输入密码，专注模式也只能在设置页里提前结束。防止冲动时随手关掉规则。',
    'pw.current': '当前密码',
    'pw.newOrEmpty': '新密码（留空表示取消密码）',
    'pw.set': '设置密码',
    'pw.again': '再输入一次',
    'pw.update': '更新',
    'pw.enable': '启用密码保护',
    'pw.hint': '提示：密码只保存哈希值在本机。忘记密码只能在 chrome://extensions 移除插件重装（规则会丢失，建议先在「备份与恢复」导出）。',
    'pw.errWrong': '当前密码不正确',
    'pw.errMismatch': '两次输入不一致',
    'pw.errEmpty': '请输入密码',
    'pw.doneSet': '密码已设置',
    'pw.doneRemoved': '已取消密码保护',
    'lock.title': '设置已加锁',
    'lock.ph': '输入密码',
    'lock.unlock': '解锁',
    'lock.wrong': '密码不正确',

    'bp.sub': '访问被拦截网站时看到的页面。',
    'bp.title': '标题',
    'bp.msg': '提示语',
    'bp.quote': '显示一句随机激励语',
    'bp.preview': '预览',
    'bp.defaultHint': '标题留空会用默认标题；提示语清空就不显示。没改过的默认文字会跟随界面语言。',

    'backup.sub': '把规则导出成 JSON 文件保存，换电脑或重装插件后再导入。',
    'backup.export': '导出',
    'backup.exportDesc': '包含拦截规则、每日限制、专注额外网站和拦截页设置（不含密码和统计）。',
    'backup.exportBtn': '导出备份文件',
    'backup.import': '导入',
    'backup.importDesc': '导入会覆盖当前的规则和设置。',
    'backup.notBackup': '不是 LocalBlock 的备份文件',
    'backup.confirmImport': '导入 {rules} 条规则、{limits} 条限制？当前规则会被覆盖。',
    'backup.imported': '导入成功',
    'backup.failed': '导入失败：{e}',

    'popup.site': '当前网站',
    'popup.notSite': '当前页面不是网站',
    'popup.block': '拦截此网站',
    'popup.already': '已在拦截规则中',
    'popup.focusing': '专注模式进行中',
    'popup.pwLocked': '已设密码保护，需在设置页结束专注',
    'popup.stopEarly': '提前结束',
    'popup.timer': '专注计时器',
    'popup.openOptions': '打开设置',

    'blocked.pageTitle': '已拦截 - LocalBlock 本地拦截',
    'blocked.defaultTitle': '这个网站已被拦截',
    'blocked.defaultMsg': '先把手头的事做完，再回来也不迟。',
    'blocked.thisSite': '该网站',
    'blocked.noRule': '当前没有规则拦截这个网站。',
    'blocked.limit': '今日 {n} 分钟的使用额度已用完，明天再来吧。',
    'blocked.focus': '专注模式进行中，还剩 {left}',
    'blocked.rule': '规则「{name}」正在生效',
    'blocked.unnamed': '未命名',
    'blocked.newTab': '打开新标签页',
    'blocked.closeTab': '关闭此标签页',
    'blocked.goOn': '规则已结束，继续访问 →',

    'notify.focusEndTitle': '专注时间结束',
    'notify.focusEndMsg': '干得好！休息一下吧。',

    'dur.lt1': '不到 1 分钟',
    'dur.zero': '0 分钟',
    'dur.hm': '{h} 小时 {m} 分',
    'dur.m': '{m} 分钟'
  },

  en: {
    'app.local': 'Runs locally',
    'app.zhName': '',
    'app.localOffline': '● Runs locally · No data uploaded',
    'app.footer': 'LocalBlock · Runs entirely on your device. Only visits prompt2app.dev to check for new versions and uploads no data; only "Send feedback" sends what you type to prompt2app.cn',
    'side.foot': 'All data stays in this browser on your device. No account; it only visits the official site to check for new versions and uploads no data. Only when you submit "Send feedback" is what you typed sent to prompt2app.cn.',
    'feedback.button': 'Send feedback',
    'lang.label': 'Language',
    'lang.auto': 'Follow browser',
    'nav.rules': 'Block rules',
    'nav.limits': 'Daily limits',
    'nav.focus': 'Focus timer',
    'nav.stats': 'Statistics',
    'nav.password': 'Password protection',
    'nav.blockpage': 'Block page',
    'nav.backup': 'Backup & restore',
    'options.title': 'LocalBlock Settings',
    'update.title': 'Version {v} is available',
    'update.download': 'Download',
    'update.changelog': 'What’s new',
    'update.skip': 'Skip this version',
    'update.howto': 'Unzip the download over your existing folder, then click Reload at {ext}. Your rules and data are kept.',

    'common.save': 'Save',
    'common.saved': 'Saved',
    'common.cancel': 'Cancel',
    'common.edit': 'Edit',
    'common.delete': 'Delete',
    'common.add': 'Add',
    'common.minutes': 'min',
    'common.perDay': 'min/day',
    'common.noData': 'No data yet',
    'common.today': 'Today',
    'common.times': '{n}×',

    'rules.sub': 'Group the sites you want to block by purpose, habit or time. Each rule has its own schedule.',
    'rules.emptyTitle': 'No rules yet.',
    'rules.emptyText': 'Create your first rule to start blocking distracting sites.',
    'rules.new': '＋ New rule',
    'rules.create': 'New rule',
    'rules.off': 'Off',
    'rules.active': 'Active',
    'rules.focusBlock': 'Blocked by focus',
    'rules.outside': 'Outside schedule',
    'rules.unnamed': 'Untitled rule',
    'rules.siteCount': '{n} sites',
    'rules.noSites': 'No sites added yet',
    'rules.confirmDelete': 'Delete rule “{name}”?',
    'rules.edit': 'Edit rule',
    'rules.name': 'Rule name',
    'rules.namePh': 'e.g. No videos during work',
    'rules.sites': 'Sites to block',
    'rules.sitesPh': 'One per line, e.g.\nyoutube.com\nreddit.com\nyoutube.com/shorts\ngames',
    'rules.hint1': '· A domain also blocks all its subdomains (reddit.com also blocks old.reddit.com)',
    'rules.hint2': '· Add a path to block just one section: youtube.com/shorts',
    'rules.hint3': '· Entries without a “.” are keywords: any URL containing the word is blocked',
    'rules.when': 'When',
    'rules.always': 'Always',
    'rules.custom': 'On a schedule',
    'rules.days': 'Days',
    'rules.time': 'Time range',
    'rules.to': 'to',
    'rules.timeHint': 'Same start and end means all day; an end earlier than the start runs overnight (e.g. 22:00 to 07:00).',
    'rules.errNoSite': 'Add at least one site',
    'rules.errBad': 'Not recognized: {list}',
    'rules.errNoDay': 'Pick at least one day',
    'rules.quickName': 'Quick block',
    'rules.focusName': 'Focus mode',

    'sched.everyday': 'Every day',
    'sched.weekdays': 'Weekdays',
    'sched.weekend': 'Weekends',
    'sched.noDays': 'No days selected',
    'sched.allDay': 'all day',
    'sched.daysPrefix': '',
    'sched.daySep': ', ',
    'entry.keyword': 'Keyword “{v}”',

    'limits.sub': 'Give a site a daily time budget. When it runs out the site is blocked until midnight. Only time spent with the browser in front and in use counts.',
    'limits.usedUp': 'Used up today',
    'limits.used': 'Used today: {used} / {min} min',
    'limits.add': 'Add a limit',
    'limits.sitePh': 'Domain, e.g. youtube.com',
    'limits.empty': 'No daily limits yet.',
    'limits.errDomain': 'Enter a domain, e.g. youtube.com',
    'limits.errExists': 'This site already has a limit',

    'focus.sub': 'While focusing, the sites in all enabled rules are blocked (ignoring schedules), plus the “Also block while focusing” list below.',
    'focus.stop': 'End focus',
    'focus.start': 'Start focus',
    'focus.extra': 'Also block while focusing',
    'focus.extraPh': 'One site per line, blocked only during focus',
    'focus.confirmStop': 'End focus early?',

    'stats.sub': 'Counted only on this device. The last 60 days are kept.',
    'stats.todayBlocked': 'Blocked today',
    'stats.weekBlocked': 'Blocked in the last 7 days',
    'stats.todayUsage': 'Time online today',
    'stats.topUsage': 'Top 10 sites by time today',
    'stats.topBlocked': 'Most blocked sites in the last 7 days',
    'stats.clear': 'Clear statistics',
    'stats.confirmClear': 'Clear all statistics?',
    'stats.unknownHost': 'Unknown',

    'pw.sub': 'With a password, opening settings requires it, and focus mode can only be ended early from settings — so you can’t switch rules off on a whim.',
    'pw.current': 'Current password',
    'pw.newOrEmpty': 'New password (leave empty to remove the password)',
    'pw.set': 'Set a password',
    'pw.again': 'Enter it again',
    'pw.update': 'Update',
    'pw.enable': 'Turn on password protection',
    'pw.hint': 'Only a hash of the password is stored on this device. If you forget it, the only way out is to remove and reinstall the extension at chrome://extensions (your rules will be lost — export them in “Backup & restore” first).',
    'pw.errWrong': 'Current password is incorrect',
    'pw.errMismatch': 'The passwords don’t match',
    'pw.errEmpty': 'Enter a password',
    'pw.doneSet': 'Password set',
    'pw.doneRemoved': 'Password protection removed',
    'lock.title': 'Settings are locked',
    'lock.ph': 'Password',
    'lock.unlock': 'Unlock',
    'lock.wrong': 'Incorrect password',

    'bp.sub': 'The page you see when you visit a blocked site.',
    'bp.title': 'Title',
    'bp.msg': 'Message',
    'bp.quote': 'Show a random motivational quote',
    'bp.preview': 'Preview',
    'bp.defaultHint': 'Leave the title empty to use the default. Clear the message to hide it. Unchanged default text follows the interface language.',

    'backup.sub': 'Export your rules to a JSON file and import them on another computer or after reinstalling.',
    'backup.export': 'Export',
    'backup.exportDesc': 'Includes block rules, daily limits, focus-only sites and block page settings (not the password or statistics).',
    'backup.exportBtn': 'Export backup file',
    'backup.import': 'Import',
    'backup.importDesc': 'Importing replaces your current rules and settings.',
    'backup.notBackup': 'Not a LocalBlock backup file',
    'backup.confirmImport': 'Import {rules} rules and {limits} limits? Your current rules will be replaced.',
    'backup.imported': 'Imported',
    'backup.failed': 'Import failed: {e}',

    'popup.site': 'Current site',
    'popup.notSite': 'This page isn’t a website',
    'popup.block': 'Block this site',
    'popup.already': 'Already blocked',
    'popup.focusing': 'Focus mode is on',
    'popup.pwLocked': 'Password on · end it in settings',
    'popup.stopEarly': 'End early',
    'popup.timer': 'Focus timer',
    'popup.openOptions': 'Open settings',

    'blocked.pageTitle': 'Blocked - LocalBlock',
    'blocked.defaultTitle': 'This site is blocked',
    'blocked.defaultMsg': 'Finish what you’re working on first — it’ll still be here later.',
    'blocked.thisSite': 'This site',
    'blocked.noRule': 'No rule is blocking this site right now.',
    'blocked.limit': 'Today’s {n}-minute allowance is used up. Come back tomorrow.',
    'blocked.focus': 'Focus mode is on — {left} left',
    'blocked.rule': 'Rule “{name}” is active',
    'blocked.unnamed': 'Untitled',
    'blocked.newTab': 'Open a new tab',
    'blocked.closeTab': 'Close this tab',
    'blocked.goOn': 'The rule has ended — continue →',

    'notify.focusEndTitle': 'Focus time is over',
    'notify.focusEndMsg': 'Nice work! Take a break.',

    'dur.lt1': 'under 1 min',
    'dur.zero': '0 min',
    'dur.hm': '{h} h {m} min',
    'dur.m': '{m} min'
  },

  ja: {
    'app.local': 'ローカルで動作',
    'app.zhName': '',
    'app.localOffline': '● ローカル · データ送信なし',
    'app.footer': 'LocalBlock · 完全にローカルで動作。新しいバージョンの確認時のみ公式サイトにアクセスし、データは送信しません。「フィードバック」を送信した時だけ、入力内容を prompt2app.cn に送ります',
    'side.foot': 'データはすべてこのブラウザ内にだけ保存されます。アカウント不要。新しいバージョンの確認時のみ公式サイトにアクセスし、データは送信しません。「フィードバック」を送信した時だけ、入力した内容を prompt2app.cn に送ります。',
    'feedback.button': 'フィードバック',
    'lang.label': '言語',
    'lang.auto': 'ブラウザに合わせる',
    'nav.rules': 'ブロックルール',
    'nav.limits': '1 日の利用制限',
    'nav.focus': '集中タイマー',
    'nav.stats': '統計情報',
    'nav.password': 'パスワード保護',
    'nav.blockpage': 'ブロックページの設定',
    'nav.backup': 'バックアップと復元',
    'options.title': 'LocalBlock 設定',
    'update.title': '新しいバージョン {v} があります',
    'update.download': 'ダウンロード',
    'update.changelog': '更新内容',
    'update.skip': 'このバージョンをスキップ',
    'update.howto': 'zip を元のフォルダーに上書きで展開し、{ext} で「再読み込み」を押してください。ルールとデータはそのまま残ります。',

    'common.save': '保存',
    'common.saved': '保存しました',
    'common.cancel': 'キャンセル',
    'common.edit': '編集',
    'common.delete': '削除',
    'common.add': '追加',
    'common.minutes': '分',
    'common.perDay': '分/日',
    'common.noData': 'データはまだありません',
    'common.today': '今日',
    'common.times': '{n} 回',

    'rules.sub': 'ブロックしたいサイトを目的・習慣・時間帯ごとにまとめます。ルールごとにスケジュールを設定できます。',
    'rules.emptyTitle': 'ルールはまだありません。',
    'rules.emptyText': '最初のルールを作成して、集中を妨げるサイトをブロックしましょう。',
    'rules.new': '＋ 新しいルール',
    'rules.create': '新しいルール',
    'rules.off': 'オフ',
    'rules.active': '有効',
    'rules.focusBlock': '集中中のためブロック',
    'rules.outside': '時間外',
    'rules.unnamed': '名前のないルール',
    'rules.siteCount': '{n} 件のサイト',
    'rules.noSites': 'サイトはまだ追加されていません',
    'rules.confirmDelete': 'ルール「{name}」を削除しますか？',
    'rules.edit': 'ルールを編集',
    'rules.name': 'ルール名',
    'rules.namePh': '例：仕事中は動画を見ない',
    'rules.sites': 'ブロックするサイト',
    'rules.sitesPh': '1 行に 1 つ。例：\nyoutube.com\nx.com\nyoutube.com/shorts\nゲーム',
    'rules.hint1': '・ドメインを入力するとサブドメインもすべてブロックします（x.com なら mobile.x.com も）',
    'rules.hint2': '・パスを付けると特定のページだけをブロックできます：youtube.com/shorts',
    'rules.hint3': '・「.」を含まないものはキーワード扱いになり、URL にその語が含まれるとブロックします',
    'rules.when': '有効な時間',
    'rules.always': '常に有効',
    'rules.custom': 'スケジュールで指定',
    'rules.days': '曜日',
    'rules.time': '時間帯',
    'rules.to': '〜',
    'rules.timeHint': '開始と終了が同じなら終日、終了が開始より早いと日をまたぎます（例：22:00 〜 07:00）。',
    'rules.errNoSite': 'サイトを 1 つ以上入力してください',
    'rules.errBad': '認識できません：{list}',
    'rules.errNoDay': '曜日を 1 つ以上選んでください',
    'rules.quickName': 'クイックブロック',
    'rules.focusName': '集中モード',

    'sched.everyday': '毎日',
    'sched.weekdays': '平日',
    'sched.weekend': '週末',
    'sched.noDays': '曜日未選択',
    'sched.allDay': '終日',
    'sched.daysPrefix': '',
    'sched.daySep': '・',
    'entry.keyword': 'キーワード「{v}」',

    'limits.sub': 'サイトごとに 1 日に使える時間を設定します。使い切ると自動でブロックされ、翌日 0 時に元に戻ります。ブラウザが前面にあり、実際に使っている時間だけを数えます。',
    'limits.usedUp': '今日は使い切りました',
    'limits.used': '今日の利用 {used} / {min} 分',
    'limits.add': '制限を追加',
    'limits.sitePh': 'ドメイン（例：youtube.com）',
    'limits.empty': '1 日の利用制限はまだありません。',
    'limits.errDomain': 'ドメインを入力してください（例：youtube.com）',
    'limits.errExists': 'このサイトにはすでに制限があります',

    'focus.sub': '集中を始めると、有効なすべてのルールのサイトがスケジュールに関係なくブロックされます。下の「集中中だけブロック」のサイトも加わります。',
    'focus.stop': '集中を終了',
    'focus.start': '集中を開始',
    'focus.extra': '集中中だけブロック',
    'focus.extraPh': '1 行に 1 サイト。集中中だけブロックします',
    'focus.confirmStop': '集中を途中で終了しますか？',

    'stats.sub': 'この端末内だけで集計し、直近 60 日分を保存します。',
    'stats.todayBlocked': '今日のブロック回数',
    'stats.weekBlocked': '直近 7 日のブロック回数',
    'stats.todayUsage': '今日のネット利用時間',
    'stats.topUsage': '今日の利用時間 トップ 10',
    'stats.topBlocked': '直近 7 日でよくブロックされたサイト',
    'stats.clear': '統計データを消去',
    'stats.confirmClear': '統計データをすべて消去しますか？',
    'stats.unknownHost': '不明',

    'pw.sub': '設定すると、設定ページを開くときにパスワードが必要になり、集中モードも設定ページからしか途中終了できなくなります。衝動的にルールをオフにするのを防ぎます。',
    'pw.current': '現在のパスワード',
    'pw.newOrEmpty': '新しいパスワード（空欄でパスワードを解除）',
    'pw.set': 'パスワードを設定',
    'pw.again': 'もう一度入力',
    'pw.update': '更新',
    'pw.enable': 'パスワード保護を有効にする',
    'pw.hint': 'パスワードはハッシュ値だけをこの端末に保存します。忘れた場合は chrome://extensions で拡張機能を削除して再インストールするしかありません（ルールは失われるので、先に「バックアップと復元」でエクスポートしておいてください）。',
    'pw.errWrong': '現在のパスワードが正しくありません',
    'pw.errMismatch': '2 回の入力が一致しません',
    'pw.errEmpty': 'パスワードを入力してください',
    'pw.doneSet': 'パスワードを設定しました',
    'pw.doneRemoved': 'パスワード保護を解除しました',
    'lock.title': '設定はロックされています',
    'lock.ph': 'パスワードを入力',
    'lock.unlock': 'ロック解除',
    'lock.wrong': 'パスワードが正しくありません',

    'bp.sub': 'ブロックしたサイトにアクセスしたときに表示されるページです。',
    'bp.title': 'タイトル',
    'bp.msg': 'メッセージ',
    'bp.quote': 'ランダムな励ましの言葉を表示する',
    'bp.preview': 'プレビュー',
    'bp.defaultHint': 'タイトルを空欄にすると既定のタイトルになり、メッセージを空にすると表示しません。変更していない既定の文は表示言語に合わせて切り替わります。',

    'backup.sub': 'ルールを JSON ファイルに書き出しておけば、別のパソコンや再インストール後に読み込めます。',
    'backup.export': 'エクスポート',
    'backup.exportDesc': 'ブロックルール、1 日の利用制限、集中中だけブロックするサイト、ブロックページの設定を含みます（パスワードと統計は含みません）。',
    'backup.exportBtn': 'バックアップファイルを書き出す',
    'backup.import': 'インポート',
    'backup.importDesc': 'インポートすると現在のルールと設定は上書きされます。',
    'backup.notBackup': 'LocalBlock のバックアップファイルではありません',
    'backup.confirmImport': 'ルール {rules} 件と制限 {limits} 件をインポートしますか？現在のルールは上書きされます。',
    'backup.imported': 'インポートしました',
    'backup.failed': 'インポートに失敗しました：{e}',

    'popup.site': '現在のサイト',
    'popup.notSite': 'このページはウェブサイトではありません',
    'popup.block': 'このサイトをブロック',
    'popup.already': 'ブロックルールに追加済み',
    'popup.focusing': '集中モード中',
    'popup.pwLocked': 'パスワード保護中のため設定ページで終了',
    'popup.stopEarly': '途中で終了',
    'popup.timer': '集中タイマー',
    'popup.openOptions': '設定を開く',

    'blocked.pageTitle': 'ブロック済み - LocalBlock',
    'blocked.defaultTitle': 'このサイトはブロックされています',
    'blocked.defaultMsg': '今やっていることを先に終わらせましょう。戻ってくるのはそれからでも遅くありません。',
    'blocked.thisSite': 'このサイト',
    'blocked.noRule': '現在このサイトをブロックしているルールはありません。',
    'blocked.limit': '今日の利用時間 {n} 分を使い切りました。また明日どうぞ。',
    'blocked.focus': '集中モード中、残り {left}',
    'blocked.rule': 'ルール「{name}」が有効です',
    'blocked.unnamed': '名前なし',
    'blocked.newTab': '新しいタブを開く',
    'blocked.closeTab': 'このタブを閉じる',
    'blocked.goOn': 'ルールは終了しました。閲覧を続ける →',

    'notify.focusEndTitle': '集中時間が終わりました',
    'notify.focusEndMsg': 'お疲れさまでした！少し休憩しましょう。',

    'dur.lt1': '1 分未満',
    'dur.zero': '0 分',
    'dur.hm': '{h} 時間 {m} 分',
    'dur.m': '{m} 分'
  }
};

// 曜日名（下标 0 = 星期日）与拦截页激励语
const LISTS = {
  zh: {
    days: ['日', '一', '二', '三', '四', '五', '六'],
    quotes: [
      '专注是对自己最好的投资。',
      '你现在的每一分钟，都在决定你将成为什么样的人。',
      '先完成，再完美。',
      '把时间花在重要的事上，而不是紧急的诱惑上。',
      '自律给你自由。',
      '真正的休息，是做完事情之后的心安理得。',
      '少刷一会儿，多做一点。',
      '今天的专注，是明天的底气。'
    ]
  },
  en: {
    days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    quotes: [
      'Focus is the best investment you can make in yourself.',
      'Every minute you spend now shapes who you become.',
      'Done is better than perfect.',
      'Spend your time on what matters, not on what’s merely tempting.',
      'Discipline gives you freedom.',
      'Real rest is the peace of mind that comes after the work is done.',
      'Scroll a little less, do a little more.',
      'Today’s focus is tomorrow’s confidence.'
    ]
  },
  ja: {
    days: ['日', '月', '火', '水', '木', '金', '土'],
    quotes: [
      '集中は、自分への一番の投資です。',
      '今の 1 分 1 分が、これからの自分をつくります。',
      'まず終わらせる。完璧はそのあとで。',
      '目先の誘惑ではなく、大切なことに時間を使いましょう。',
      '自律が自由をくれる。',
      '本当の休息は、やることを終えたあとの安心感です。',
      'スクロールを少し減らして、少しだけ前に進もう。',
      '今日の集中が、明日の自信になる。'
    ]
  }
};

// 旧版本（只有中文时）存进 settings 的默认文字：等同于「使用默认」
export const LEGACY_DEFAULT_TITLE = '这个网站已被拦截';
export const LEGACY_DEFAULT_MSG = '先把手头的事做完，再回来也不迟。';

let cur = 'zh';

export function detectLang(pref) {
  if (LANGS.includes(pref)) return pref;
  let ui = 'en';
  try { ui = (globalThis.chrome?.i18n?.getUILanguage?.() || globalThis.navigator?.language || 'en'); } catch { /* ignore */ }
  ui = String(ui).toLowerCase();
  if (ui.startsWith('zh')) return 'zh';
  if (ui.startsWith('ja')) return 'ja';
  return 'en';
}

export function setLang(l) { cur = LANGS.includes(l) ? l : 'en'; }
export function lang() { return cur; }

export function t(key, vars) {
  let s = M[cur]?.[key] ?? M.en[key] ?? M.zh[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
  return s;
}

export function list(name) { return (LISTS[cur] || LISTS.en)[name]; }

/** 所有语言下的同一个 key（例如识别旧数据里的「快速拦截」规则名） */
export function allLangs(key) { return LANGS.map(l => M[l][key]).filter(Boolean); }

/** 插件自己起的规则名（「快速拦截」）按当前语言显示；用户自己起的名字原样 */
export function ruleDisplayName(name) {
  return allLangs('rules.quickName').includes(name) ? t('rules.quickName') : name;
}

/** 读取 settings.language 并设置当前语言 */
export async function initLang() {
  try {
    const { settings } = await chrome.storage.local.get('settings');
    setLang(detectLang(settings?.language));
  } catch { setLang(detectLang()); }
  return cur;
}

/** 把页面里带 data-i18n / data-i18n-ph / data-i18n-title 的元素换成当前语言 */
export function applyDom(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  if (root === document) {
    document.documentElement.lang = HTML_LANG[cur];
    const tk = document.documentElement.dataset.i18nTitle;
    if (tk) document.title = t(tk);
  }
}

// 校验用：各语言 key 集合
export const _MESSAGES = M;
export const _LISTS = LISTS;
