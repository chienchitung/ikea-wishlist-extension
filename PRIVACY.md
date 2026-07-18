# Privacy Policy — IKEA Shopping List Helper

**Last updated: July 16, 2026**

IKEA Shopping List Helper ("the extension") is an independently built, unofficial browser extension and is not affiliated with, endorsed by, or connected to Inter IKEA Systems B.V. in any way.

## Summary

**This extension does not collect, transmit, sell, or share any of your data with anyone — including the developer.** Everything the extension stores lives only in your own browser, on your own device.

## What data the extension stores, and where

The extension uses the browser's built-in `chrome.storage.local` API to save, entirely on your device:

- **Your shopping list** — product names, prices, images, article numbers, product URLs, and the room category you assigned to each item.
- **Your settings** — the room categories you've customized, your chosen panel language, whether the extension is enabled or paused, and (optionally) a default email address you type in for the "email the list" feature.

None of this data is sent to the developer, to IKEA, or to any third party. There are no analytics, no tracking scripts, and no remote servers involved in how the extension operates. If you uninstall the extension or clear your browser's extension storage, this data is permanently deleted.

## How the extension accesses IKEA websites

The extension reads publicly visible product information (name, price, image, article number) directly from the IKEA web pages you are already viewing, and intercepts clicks on IKEA's own native favorite/heart button so it can offer a login-free "add to list" flow. This happens entirely within your browser — no product data or browsing activity is transmitted anywhere.

The extension only runs on official IKEA domains: `ikea.com.tw`, `ikea.com.hk`, `planner.ikea.com.tw`, `planner.ikea.com.hk`, `ikea.com` (and its ~45 country/language paths), `ikea.co.id`, and `ikea.cn`. It does not run on, read from, or send data to any other website.

## Email feature

The "Email the list" button opens your device's default email application with the list content pre-filled (via a standard `mailto:` link). The extension does not send email itself and has no access to your email account or messages.

## PDF export

The "Export PDF" feature opens a print-ready page in a new browser tab, which you can save as a PDF using your browser's own print dialog. This happens entirely on your device; no data is uploaded anywhere in the process.

## Children's privacy

The extension is a general-purpose shopping tool and is not directed at children. It does not knowingly collect any information from anyone, regardless of age, since it does not collect information at all.

## Changes to this policy

If this policy changes, the "Last updated" date above will be revised accordingly. Since the extension does not collect any contact information from users, individual notice of changes is not possible — please check this page periodically if you have concerns.

## Contact

For questions about this policy or the extension, please open an issue on the project's GitHub repository: https://github.com/chienchitung/ikea-wishlist-extension
