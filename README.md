# Forma Studio

An editorial studio website with original concept artwork, project navigation and a browser-local brief workflow.

**An independent portfolio project owned by Akshat Jagdev.** Forma and its three showcased brands are fictional creative concepts. This project demonstrates business-site composition, responsive detail and navigation. Created with AI-assisted development; the checked behavior and limitations are documented below.

![Forma Studio desktop screenshot](screenshots/desktop.png)

## Try it locally

Requires **Node.js 24 or newer**. No package installation, API key or account is needed.

```sh
git clone https://github.com/Akshat-Jagdev/forma-studio-web.git
cd forma-studio-web
npm start
```

Open **http://127.0.0.1:4173**. Stop with Ctrl+C. Set `PORT=4180 npm start` to choose a different port (PowerShell: `$env:PORT=4180; npm start`). The preview binds to loopback, not a public network interface.

## A quick walkthrough

Filter to Digital, open Arc Objects, then use Back to selected work. Create a brief using synthetic details. The receipt says it was saved in this browser; nothing is emailed. Clear it using the visible control.

## What this demonstrates

- Semantic HTML, CSS and JavaScript modules
- Original CSS brand artwork; no external assets
- Project filters, hash routes and local brief persistence

## Screenshots

Desktop, mobile (390px), and interaction images are captured from the running application using an isolated Chrome profile and synthetic data.

| Mobile | Working interaction |
|---|---|
| <img src="screenshots/mobile.png" width="220" alt="Forma Studio mobile layout"> | <img src="screenshots/interaction.png" width="660" alt="Forma Studio working interaction"> |

[Full-page desktop screenshot](screenshots/full-page.png)

## Verification and reproduction

```sh
npm test
npm run screenshots
```

The screenshot command starts its own local server and isolated Chrome/Chromium process, runs workflow assertions, captures PNGs and cleans up. Chrome must already be installed. It checks common macOS/Linux paths; set `CHROME_PATH` to another browser binary if needed. Node's native WebSocket client is used; no browser automation dependency is installed.

- 2 Node tests cover meaningful server/state behavior. Actual browser results: [qa/browser-report.json](qa/browser-report.json).
- Layout checks cover 1440px, 768px and 390px. Browser exceptions and missing images fail the run.
- [qa/design-report.json](qa/design-report.json) records measured main text/button contrast pairs. This is a limited check, not a full accessibility audit.
- [PLAN.md](PLAN.md) and [DESIGN.md](DESIGN.md) explain scope and visual choices.

## State and limitations

State is stored only in this browser and origin. It is not shared across users or devices. Use the visible clear/reset control to remove demo changes. There is no login, cloud backend, real email delivery or payment processing. Browser storage can be unavailable; the UI reports failure instead of claiming a successful save.

No real client engagement, endorsement, conversion gain, production security certification or revenue result is claimed. Tested in the recorded local Chrome environment; other browsers/platforms are not claimed verified.

## Ownership and license

Copyright © 2026 **Akshat Jagdev**. Original source and artwork: [MIT License](LICENSE). No client logos, private application correspondence, purchased assets or personal customer data are included.
