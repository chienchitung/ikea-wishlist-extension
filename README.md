# IKEA Shopping List Helper (Chrome Extension)

**[English]** | [繁體中文](docs/readme/README.zh-TW.md) | [简体中文](docs/readme/README.zh-CN.md) | [日本語](docs/readme/README.ja.md) | [한국어](docs/readme/README.ko.md) | [Deutsch](docs/readme/README.de.md) | [Français](docs/readme/README.fr.md) | [Nederlands](docs/readme/README.nl.md) | [Español](docs/readme/README.es.md) | [Italiano](docs/readme/README.it.md) | [Polski](docs/readme/README.pl.md)

[![Version](https://img.shields.io/badge/version-1.0.0-0058A3)](manifest.json)
[![Chrome Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)](manifest.json)
[![Languages](https://img.shields.io/badge/languages-11-FBD914)](#features)
[![License: MIT](https://img.shields.io/badge/license-MIT-44A833)](LICENSE)

[Project website](https://ikea-shopping-list-helper.vercel.app/) · [Website source](https://github.com/chienchitung/ikea-shopping-list-helper-website)

Favorite items while browsing IKEA's official sites worldwide, organize them into room categories, and automatically total the cost — then export to PDF or send by email. **No IKEA account or login required.** Your list is stored locally in the browser (`chrome.storage.local`), scoped per market, and tied only to this Chrome profile.

> This is an unofficial, independently built helper tool and is not affiliated with, endorsed by, or connected to Inter IKEA Systems B.V. in any way.

## Demo

<p align="center">
  <img src="docs/assets/ikea-shopping-list-helper.gif" alt="IKEA Shopping List Helper: add a product, organize the list, and export it" width="960">
</p>

## Supported sites

Works across official IKEA websites in **64+ countries**, spanning IKEA's shared global platform and independent-market sites:

- [ikea.com.tw](https://www.ikea.com.tw/zh) / [ikea.com.hk](https://www.ikea.com.hk/zh) / [ikea.co.id](https://www.ikea.co.id/) — Taiwan / Hong Kong / Indonesia (same underlying system)
- **`www.ikea.com/{country}/{language}/`** — IKEA's shared global platform, serving most supported countries (including the UK, Germany, USA, France, Japan, Australia, Canada, and more). Live-verified on the UK, Germany, and Korea; other markets are assumed compatible but not individually confirmed.
- `ikea.pr`, `ikea.com.do`, `ikea.gr`, `ikea.is`, `ikea.bg`, `ikea.com.tr`, `ikea.com.cy` — independent-market sites. Product pages are supported through the floating add button; recognized native wishlist buttons and product cards are also intercepted.
- `planner.ikea.com.tw` / `planner.ikea.com.hk` — IKEA Planner (custom furniture combinations like BILLY or STORAGE ONE)
- `www.ikea.cn` — Mainland China. A third, entirely separate platform (own component system, own favorite-button behavior) — the main product-page favorite button is supported; card-level favoriting on listing/search pages hasn't been verified yet (see Known limitations).

Spain's island sites (`baleares.ikea.es` / `canarias.ikea.es`) still need separate verification and are not included yet.

## How to favorite an item

**Just use the site's own heart icon** — top-right corner of product cards, or next to the "Add to cart" button on a product page. No new button is added to the page itself.

Behind the scenes: on Taiwan/Hong Kong, clicking the native heart icon without being logged in normally redirects you to a login page. This extension **intercepts** that click (before the site's own handler runs) and opens its own "which room?" picker instead — no login needed, ever.

On product pages (not category/listing pages), a floating **"Add to shopping list"** button also appears in the bottom-right corner as a second, more visible entry point tied specifically to this extension's list.

- Product list / category / search results: click the heart on a card
- Single product page: click the heart next to "Add to cart", or the floating button
- Already-favorited item: click the heart again to move it to a different room or remove it

## Installation (load unpacked)

1. Go to `chrome://extensions`
2. Turn on "Developer mode" (top right)
3. Click "Load unpacked" and select this `ikea-wishlist-extension` folder
4. Visit any supported IKEA site — a vertical "Shopping List" tab appears on the right edge of the page

**After editing the code, reload the extension from `chrome://extensions` and refresh the page.**

## Features

| Feature | Notes |
|---|---|
| No login required | Native favorite-button clicks are intercepted before the site's own login redirect can fire |
| Room-based organization | 12 built-in rooms, taken directly from IKEA's own "shop by room" categories (Bedroom / Living room / Kitchen / Outdoor / Dining / Office / Bathroom / Children's room / Gaming / Laundry / Hallway / Garage), fully customizable in settings |
| Automatic totals | Per-room subtotal and grand total, updated live, decimal-accurate to whatever the official site displays (no forced rounding) |
| Bulk select & delete | Checkbox per item, "select all" (scoped to the currently filtered room), delete selected in one action |
| Export to PDF | Opens a print-ready page you can save as PDF, including an embedded text backup |
| Email the list | Opens your default mail app with the list pre-filled |
| Per-market lists | Items added on one IKEA market's site never mix with another market's list |
| Multi-language panel | Settings → panel language: pick from 11 languages (Traditional Chinese / Simplified Chinese / English / Japanese / Korean / German / French / Dutch / Spanish / Italian / Polish), pre-selected to match the site you're on — applies to the panel UI and PDF/email export text |
| Pause the extension | One toggle in settings restores the site's original heart-icon behavior |
| Restore from backup | Every exported PDF includes a plain-text backup block you can paste back in if your list is accidentally cleared |
| IKEA Planner support | A floating "Add to shopping list" button appears on Planner design pages, opening a manual-entry form (Planner doesn't expose reliable price/product data) |
| Duplicate-safe | Items are matched by article number when available, so the same product added from different pages won't be added twice |

## Known limitations

- Only the UK, Germany, and Korea have been live-verified on the global platform (`www.ikea.com/{country}/{language}/`); other markets on that platform are assumed compatible but unconfirmed.
- Greece, Bulgaria, and Cyprus protect live HTML inspection with anti-bot checks. Their current product/list content and URL patterns were verified, and product-page floating add is supported; native wishlist interception on every list-card variant remains best-effort.
- On `www.ikea.cn`, only the product-page favorite button is supported. Listing/search-result cards don't show a favorite icon while logged out (it may require being logged in or hovering) — this hasn't been verified.
- IKEA Planner designs don't expose a reliable price or parts list — only the design code and name are captured automatically; you enter the price yourself.
- Email sending uses a plain `mailto:` link (opens your own mail app) — there's no third-party service or attachment support.
- "Restore from backup" only recognizes this extension's own exported PDF backup text.

For detailed engineering notes, selector reasoning, and per-market findings (Traditional Chinese only), see [DEVELOPMENT.md](DEVELOPMENT.md).

## License

[MIT](LICENSE) — free to use, modify, and distribute. Note that the license covers this project's own source code only; it does not grant any rights to IKEA's name, logo, or trademarks (see [PRIVACY.md](PRIVACY.md) for the affiliation disclaimer).

## Project structure

```
ikea-wishlist-extension/
├── manifest.json
├── icons/
├── background/
│   └── service-worker.js   Toolbar icon click -> toggle panel
├── content/
│   ├── site-adapter.js     Per-site selectors and data extraction
│   ├── i18n.js             zh-TW / zh-CN / en / ja / ko / de / fr / nl / es / it / pl translation dictionaries
│   ├── storage.js          chrome.storage.local data layer
│   ├── panel.js            Side panel UI (Shadow DOM)
│   └── content-script.js    Mounts the panel, intercepts favorite clicks
└── docs/
    ├── assets/             Demo GIF, video, and poster
    ├── readme/             Localized README files
    └── google-web-store-assets/  Store listing copy, images, and upload ZIP
```
