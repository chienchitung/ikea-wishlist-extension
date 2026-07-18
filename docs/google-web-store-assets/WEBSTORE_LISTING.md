# Chrome Web Store Listing — Copy/Paste Content

Everything below is drafted in English, ready to paste into the Chrome Web Store Developer Dashboard (https://chrome.google.com/webstore/devconsole). Organized by which dashboard tab each piece goes into.

---

## 1. Package tab

Upload: `docs/google-web-store-assets/ikea-shopping-list-helper-v1.0.0.zip`

---

## 2. Store Listing tab

### Product name
```
IKEA Shopping List Helper
```

### Summary (short description, max 132 characters)
```
Favorite IKEA products across 64+ countries without logging in, organize by room, auto-total costs, and export to PDF or email.
```
(127 characters)

### Description (detailed)
```
IKEA Shopping List Helper lets you save products while browsing IKEA's official websites around the world, organize them by room, and keep a running total — all without creating an IKEA account or logging in.

HOW IT WORKS
Just use the heart icon that's already on every IKEA product page and product card. This extension intercepts that click and opens its own room picker instead of redirecting you to a login page. A floating "Add to shopping list" button also appears on product pages as a second, more visible entry point.

KEY FEATURES
• No login required — works immediately on any supported IKEA site
• 12 built-in room categories taken directly from IKEA's own "shop by room" menu (Bedroom, Living room, Kitchen, Outdoor, Dining, Office, Bathroom, Children's room, Gaming, Laundry, Hallway, Garage), fully customizable
• Automatic per-room and grand totals, matching the exact price precision shown on the official site — no forced rounding
• Bulk select and delete
• Export your list to a print-ready PDF, with an embedded plain-text backup you can restore from later if your list is accidentally cleared
• Email your list with one click
• Separate lists per market — items added on one country's site never mix with another
• 11-language panel (Traditional Chinese, Simplified Chinese, English, Japanese, Korean, German, French, Dutch, Spanish, Italian, Polish), automatically matched to the site you're visiting
• Works with IKEA Planner (BILLY, STORAGE ONE, and other custom designs)
• Duplicate-safe — the same product added from different pages is never added twice

SUPPORTED SITES
Official IKEA websites across 64+ countries, including:
- ikea.com.tw / ikea.com.hk / ikea.co.id (Taiwan / Hong Kong / Indonesia; same underlying system)
- IKEA's shared global platform at ikea.com, serving most supported countries (UK, Germany, USA, France, Japan, Australia, Canada, and more)
- ikea.cn (Mainland China)
- ikea.pr, ikea.com.do, ikea.gr, ikea.is, ikea.bg, ikea.com.tr, and ikea.com.cy (independent-market sites)
- planner.ikea.com.tw / planner.ikea.com.hk (IKEA Planner)

PRIVACY
This extension does not collect, transmit, or sell any of your data. Your shopping list and settings are stored only in your browser's local storage and never leave your device. See the full privacy policy for details.

This is an independently built, unofficial tool and is not affiliated with, endorsed by, or connected to Inter IKEA Systems B.V. in any way.
```

### Category
```
Shopping
```

### Language
```
English
```
(You can list the other 10 supported panel languages in the description if the dashboard offers a "languages supported" field — Traditional Chinese, Simplified Chinese, Japanese, Korean, German, French, Dutch, Spanish, Italian, Polish.)

---

## 3. Privacy practices tab

### Single purpose description
```
Lets users save IKEA products to a personal, room-organized shopping list while browsing IKEA's official websites, without requiring an IKEA account or login.
```

### Permission justifications

**`storage` permission:**
```
Used to save the user's shopping list (item names, prices, images, article numbers, room assignments) and preferences (custom room categories, panel language, default email for the "email list" feature, enabled/disabled state) locally via chrome.storage.local. This data is never transmitted anywhere — it stays entirely on the user's own device.
```

**Host permissions** (the official IKEA storefront and Planner domains listed in `manifest.json`):
```
This extension needs to read product data (name, price, image, article number) directly from IKEA's own web pages and to intercept clicks on IKEA's native favorite/heart button, so a shopping list can be built without redirecting the user to an IKEA login page. Every requested host is an official IKEA storefront or Planner tool. Together they cover IKEA websites in 64+ countries through www.ikea.com, the Taiwan, Hong Kong, Indonesia, mainland China, Puerto Rico, Dominican Republic, Greece, Iceland, Bulgaria, Turkey, and Cyprus storefronts, and the Taiwan/Hong Kong IKEA Planner. No non-IKEA websites are accessed.
```

### Are you using remote code?
```
No
```
(All JavaScript is packaged inside the extension; nothing is fetched or eval'd from a remote source.)

### Data collection disclosure
For every category the dashboard lists (Personally identifiable information, Health info, Financial and payment info, Authentication info, Personal communications, Location, Web history, User activity, Website content) — select **"Not collected"**. The extension never transmits any data off the user's device (see PRIVACY.md).

### Certifications (all should be checked/affirmed — all true for this extension)
```
☑ I do not sell or transfer user data to third parties, outside of the approved use cases.
☑ I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
☑ I do not use or transfer user data to determine creditworthiness or for lending purposes.
```

### Privacy policy URL
There are now two options, in order of polish:

1. **`privacy.html`** in the separate `ikea-wishlist-landing-site/` project directory (see the "Landing site" section below), styled to match the extension and available in all 11 languages. This now lives outside this repo, so it needs its own hosting — see the note below.
2. **`PRIVACY.md`** — works with zero extra setup the moment you've pushed this repo to GitHub (see the pending `git push -u origin main` from earlier), since GitHub renders `.md` files as public pages automatically:
```
https://github.com/chienchitung/ikea-wishlist-extension/blob/main/PRIVACY.md
```

Either satisfies the Chrome Web Store's requirement — use `PRIVACY.md` until the landing site is deployed somewhere, then switch to the nicer `privacy.html`.

---

## 4. Chrome Web Store assets

Upload-ready RGB PNG files and the extension ZIP are stored together in this folder:

- **Product-page screenshot** — `screenshot-product-page-extension-1280x800.png` (1280×800), captured from the extension running on IKEA Sweden in English.
- **PDF export screenshot** — `screenshot-pdf-export-1280x800.png` (1280×800), showing the exported item table and total.
- **Small promo tile** — `promo-small-440x280.png` (440×280).
- **Marquee promo tile** — `promo-marquee-1400x560.png` (1400×560).
- **Alternate marquee layout** — `promo-marquee-1280x800.png` (1280×800).
- **Icon** — `icons/icon128.png`, also declared in the extension manifest.
- **Extension package** — `ikea-shopping-list-helper-v1.0.0.zip`, with `manifest.json` at the ZIP root as required by the Chrome Web Store.

Run `python scripts/capture-web-store-assets.py` to regenerate the screenshots and promo artwork.
Run `python scripts/build-web-store-package.py` to regenerate the upload ZIP from the current manifest, background script, content scripts, and icons.

---

## 5. Support contact (optional but recommended)

The dashboard has an optional support email / homepage URL field. Reasonable options:
- Homepage: once the landing site (see "Landing site" below) is deployed somewhere, use that URL; otherwise `https://github.com/chienchitung/ikea-wishlist-extension` in the meantime.
- Support: an email address you're willing to have public, or point to GitHub Issues on the same repo.

---

## 6. Landing site (`ikea-wishlist-landing-site/`)

A full marketing site is already built (`index.html` and `privacy.html`), styled to match the extension's own panel (same colors, fonts, pill buttons) and available in all 11 panel languages with a language switcher. It now lives in its own project directory, **`ikea-wishlist-landing-site/`, as a sibling of this extension's folder — not inside it, and not part of this git repo.** It was previously served from a `docs/` folder inside this repo (for a GitHub Pages "deploy from `/docs`" setup); it was moved out at the user's request, so that setup no longer applies as-is.

To make it live now, options include: pushing `ikea-wishlist-landing-site/` as its own separate GitHub repo and enabling Pages from its root, or deploying it to any static host (Netlify, Vercel, Cloudflare Pages, etc.) — it's a plain static site with no build step.

**Before announcing it publicly**, update the "Get the extension" button links in `ikea-wishlist-landing-site/index.html` (currently pointing at the GitHub repo as a placeholder) to the real Chrome Web Store listing URL once the extension is approved and live.
