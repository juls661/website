# SimplyJulian

[![Better Stack Badge](https://incidents.betterstack.com/status-badges/v1/monitor/35tcx.svg)](https://incidents.betterstack.com/?utm_source=status_badge)

Julian Grier’s personal website: a student exploring technology, AI and real estate photography. Built as a place for friends, new connections and future collaborators to learn about Julian and get in touch.

[Website](https://simplyjulian.works) · [Service status](https://status.simplyjulian.works) · [Contact Julian](mailto:contact@simplyjulian.works)

## What’s here

- Responsive About page and contact form in deep cobalt blue.
- Self-hosted fonts, keyboard navigation and reduced-motion support.
- Separate Terms, Privacy and security-processing choices before submitting.
- Cloudflare Turnstile loaded when a visitor chooses to send a valid form.
- Custom 404 page and a boxed **J** browser icon, including an Apple touch icon.
- Privacy, Terms, refund information and service-provider disclosures.

Release 1 is live at https://simplyjulian.works. This repository contains the static frontend; the Express/PostgreSQL backend and server configuration are maintained separately.

## Preview locally

From the repository root, run:

```bash
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [localhost:8080](http://127.0.0.1:8080). No frontend build step or npm install is required.

This previews the static pages. Sending a message requires the configured backend and a Turnstile-approved hostname. The production server supplies custom 404 routing; Python’s preview server uses its own missing-page response. Open `404.html` directly to preview its design.

## Repository map

| File or directory | Purpose |
| --- | --- |
| `index.html` | About page and contact form |
| `styles.css`, `tokens.css`, `base.css` | Layout, colours, typography and shared styles |
| `app.js`, `security-challenge.js` | Form handling and the consented security check |
| `privacy-ui.js` | Cookie-information notice controls |
| `privacy.html`, `terms.html`, `refunds.html`, `providers.html` | Public policies and provider information |
| `policy-version.json` | Policy version and document hashes |
| `404.html`, `404.css` | Custom missing-page design |
| `favicon.svg`, `favicon.ico`, `apple-touch-icon.png` | Boxed J icons |
| `assets/fonts/` | Locally hosted font files |

## Hosting and monitoring

Nginx serves the frontend on Debian through Cloudflare Tunnel. The separate Node.js backend saves accepted contact messages in PostgreSQL. It runs under a dedicated service account with a protected runtime and systemd-managed credentials.

Better Stack monitors the Debian origin, Nginx, backend, PostgreSQL and Cloudflare Tunnel through conditional heartbeat checks. The public status page is [status.simplyjulian.works](https://status.simplyjulian.works).

The contact form does not provide accounts, bookings, payments or marketing subscriptions. A receipt means the message was stored. New submissions under policy 2026-11-29-v2 are queued for a plain-text owner notification to contact@simplyjulian.works through SMTP2GO. Provider acceptance and inbox delivery are separate; mail failures do not discard the saved message. No automatic visitor receipt or marketing email is sent.

## Changes and deployment

Frontend updates are reviewed in GitHub and deployed by the existing server workflow. A code deployment does not remove the Cloudflare maintenance page. The separate backend requires a privileged deployment; editing its operator source alone does not update its running, protected runtime.

Policy text and consent labels must stay aligned with the version and hashes archived by the backend. Coordinate changes to those files with the corresponding backend release. Before launch, complete a real successful Turnstile/contact-submission smoke test on the permitted hostname.

Keep database credentials, Turnstile secret keys, SSH keys, private heartbeat URLs and visitor records out of this repository. The public Turnstile sitekey and Better Stack status badge are intended to be visible.

For site enquiries, contact [contact@simplyjulian.works](mailto:contact@simplyjulian.works). Please do not include passwords, keys or visitors’ personal information in GitHub issues.
