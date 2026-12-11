# LocalBlock (本地拦截)

[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/mv3/)
[![Offline](https://img.shields.io/badge/100%25-Offline-16a34a)](#how-it-works)
[![No Tracking](https://img.shields.io/badge/No-Tracking-e53935)](#permissions)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

[中文](README.md) · **English** · [日本語](README.ja.md)

**Keywords**: Chrome website blocker, block websites, site blocker, BlockSite alternative, focus mode, Pomodoro timer, screen time limit, parental control, digital wellbeing, offline, privacy

A Chrome website blocker that runs **entirely locally**. No account and no data uploaded (only when you submit "Send feedback" is what you typed sent to prompt2app.cn); it only visits prompt2app.dev to check for new versions. Install it and it works, even when you're offline.

> **Why this exists**: BlockSite contacts its servers every time, which slows down some websites, and its settings page may not load on a poor connection. Password protection and custom block pages are also paid features. So this extension was built to be fully local: blocking is done directly by the browser engine without passing through any server, web pages don't slow down, and all features are free.

> ✨ This project was generated online with **[Prompt2App](https://prompt2app.dev)**: describe the software you want in one sentence, and AI writes the complete project and packages it. Want something similar? [Generate one from a sentence →](https://prompt2app.dev/create)

<!-- guide:start -->
## How to use

### Block rules with schedules
**Distracting sites, closed on a schedule.** `Create new rule` `Active`

![Block rules with schedules](screenshots/rules.en.png)

Group the sites to block by purpose. Each rule has its own schedule, where you can pick days and time ranges, including overnight. You can block a whole domain, a single channel, or a keyword in the URL.

1. In Chrome, open chrome://extensions, turn on "Developer mode", click "Load unpacked", and select the unzipped LocalBlock folder
2. Click the LocalBlock icon on the toolbar, then click "Open settings"
3. Click "Create new rule", fill in the site, and choose days and time ranges

### Edit rule
**Enter the site, pick the time, two steps and you're done.** `Edit` `Always on` `By schedule`

![Edit rule](screenshots/edit.en.png)

One site per line. Entering weibo.com also blocks its subdomains. To block just one channel, write youtube.com/shorts; a word without a dot is treated as a keyword and blocks any URL containing it.

1. Click "Edit" on the rule
2. One site or keyword per line
3. Choose "Always on", or "By schedule" and then check the days and set the time range

### The page shown when a site is blocked
**Pause for a moment before you start scrolling.** `Open new tab` `Close this tab`

![The page shown when a site is blocked](screenshots/blocked.en.png)

When you visit a blocked site, this reminder page appears and tells you which rule is in effect. Once the rule is off or the time range has passed, you can visit it normally.

1. Open a blocked site and you'll see the reminder page
2. Click "Open new tab" to do something else
3. The text on the reminder page can be edited under "Customize block page"

### Daily limits
**Set a daily allowance for each site.** `Add` `min/day`

![Daily limits](screenshots/limits.en.png)

Set the minutes per day a site can be used. When they run out it's blocked automatically, and resets at midnight the next day. Only the time of the tab you're actually viewing is counted.

1. Click "Daily limits" on the left
2. Enter the site domain, set the minutes, and click "Add"
3. Remote control, all in the toolbar

### Statistics
**How many blocked and how long used, clear at a glance.** `Statistics`

![Statistics](screenshots/stats.en.png)

See how many times blocking triggered today and over the last 7 days, how long you browsed today, and which sites you used most. Data stays on your computer, for the last 60 days.

1. Click "Statistics" on the left
2. See block counts for the last 7 days
3. Scroll down to "Top 10 usage today" to see where your time went

## More handy features

| Feature | How | Shortcut |
|---|---|---|
| Focus timer | Once focus starts, all rules take effect immediately regardless of the schedule. The toolbar icon shows the minutes remaining. | `Focus timer` |
| Block the current site in one click | Click the LocalBlock icon on the toolbar to block the current site directly. | `Toolbar icon` |
| Password protection | Add a password to the settings page so you can't turn off rules on a whim. | `Password protection` |
| Customize block page | You can edit the title and message on the block page. Write a line that reminds you. | `Customize block page` |
| Backup and restore | Back up rules and settings to a file, and restore them after switching computers or reinstalling the browser. | `Backup and restore` |
| Chinese, English and Japanese UI | It follows the browser language by default, and you can switch at the bottom left of the Settings page. The block page and notifications are translated too. | `Bottom left of the Settings page` |

<!-- guide:end -->

## Features

- **Block rules**: Group the sites you want to block by purpose. Each rule has its own schedule (always / selected weekdays + time range, including overnight ranges)
  - Enter a domain: blocks all of its subdomains too (`weibo.com` also blocks `m.weibo.com`)
  - With a path: blocks only a specific section, such as `youtube.com/shorts`
  - Keywords: an entry without a `.` is treated as a keyword and blocks any URL that contains it
- **Daily limits**: Set how many minutes per day a site can be used. It is blocked automatically once the limit is reached and resets at midnight. Only time when the browser is in the foreground and actively used is counted; playing audio also counts
- **Focus timer**: Once started, all enabled rules' sites are blocked (schedules are ignored). You can also specify extra sites that are blocked only during focus sessions
- **Statistics**: Block counts for today and the last 7 days, and time spent on each site. Kept for 60 days
- **Password protection**: Locks the settings page. During focus mode, the session can only be ended early from the settings page
- **Custom block page**: Title, message, and random motivational quotes
- **Backup and restore**: Export rules as JSON and import them when you switch computers
- Open tabs are blocked immediately when a rule takes effect
- **Interface language**: 中文 / English / 日本語. Follows the browser language by default and can be switched in settings

## Installation

1. Download this repository (`git clone`, or Code → Download ZIP and extract it)
2. Open `chrome://extensions` in Chrome and turn on "Developer mode" in the top right
3. Click "Load unpacked" and select this project folder
4. Click the LocalBlock icon in the toolbar to quickly block the current site or start focus mode. For full settings, click "Open settings"

Chromium-based browsers such as Edge and Brave also work.

## How it works

- Uses Manifest V3's `declarativeNetRequest` dynamic rules. The browser engine redirects requests directly to the local block page. It does not rely on a persistent background script and does not read web page content
- All data is stored in `chrome.storage.local`
- The background process checks schedules and limits every minute and updates rules when needed

## Permissions

| Permission | Purpose |
| --- | --- |
| declarativeNetRequest + all sites | Block and redirect to the block page |
| tabs | Read the current tab's URL for quick blocking, time tracking, and blocking already-open pages |
| storage | Save rules and statistics locally |
| alarms | Check schedules and limits every minute, and remind you when focus ends |
| idle | Don't count time when you've left the computer |
| notifications | Focus-end notifications |

## Directory

```
manifest.json   Extension configuration
background.js   Background: generates block rules, tracks time
common.js       Shared logic: rule parsing, schedule checks
options.*       Settings page
popup.*         Toolbar popup
blocked.*       Block page
styles.css      Styles for the settings page and popup
icons/          Icons
screenshots/    README screenshots (not included in the download package)
```

## License

MIT
