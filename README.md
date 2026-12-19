# Web7 Tech Solutions — Website

Marketing site for **Web7 Tech Solutions**, a design and engineering studio in Kerala, India.
It is a static site: plain HTML, CSS and JavaScript, with no build step. Three.js loads from a CDN.

**Live (GitHub Pages):** https://sanjuantony2255.github.io/Web7/

## 2026 redesign

- A dark agency look inspired by enterprise digital-engineering studios: large display type, a violet → cyan accent, an industry marquee, numbered service rows, a process section and case-study cards.
- **Three.js scenes** (`assets/js/scene.js`):
  1. **Hero:** an interactive particle sphere. Particles move away from the pointer. It has a wireframe core, orbit rings with satellites and scroll-linked camera drift.
  2. **Technology:** a network globe you can drag to spin, with nodes, connections and pulses along an orbit.
  3. **Call-to-action band:** a moving particle wave field.
  Each scene pauses when it is off-screen and caps the pixel ratio. It renders one still frame when the visitor prefers reduced motion. If WebGL is not available, the page still works without it.
- Features: a project cost estimator that sends the quote to WhatsApp, portfolio filters, live demos (a wedding invitation with a real countdown, and a hospital billing system), and a validated brief form that opens WhatsApp.

## Fixes over the previous version

- Removed the forced splash loader that delayed the first paint.
- The mobile menu now has a working close button (the old one pointed to an element that did not exist). It also handles Escape, locks scrolling and sets `aria-expanded`.
- Replaced an icon that does not exist in Font Awesome 6 (`fa-shield-check`).
- Replaced the static, hard-coded countdown in the invitation demo with a live one.
- The modal is now accessible: it traps focus, closes on Escape and returns focus to the button that opened it.
- The form validates phone numbers and required fields, and shows the errors inline.
- The toast message uses `textContent` instead of `innerHTML`, which prevents HTML injection.
- Added `rel="noopener"` to every external link.
- Made images about 95% smaller (one was 6 MB) and added width and height to stop layout shift.
- The Open Graph image now uses an absolute URL. Added a skip link, visible focus styles and support for reduced motion.
- Removed leftover pages from the old version (`contact.html`, `services.html`, `css/`, `js/`, `main`, `preview_site.bat`).

## Structure

```
index.html
assets/
  css/style.css      # all styles (responsive, reduced-motion aware)
  js/main.js         # UI: nav, reveal, counters, estimator, filters, form, modal
  js/scene.js        # Three.js scenes (ES module, imported via importmap)
  images/opt/        # optimised images
```

## Run locally

Any static server works, for example:

```
npx serve .
```

## Deploy

In the repository settings, open **Settings → Pages**, choose **Deploy from a branch**, then select `main` and `/ (root)`.

## Contact

WhatsApp [+91 89213 99907](https://wa.me/918921399907) · [sanjuantony01@gmail.com](mailto:sanjuantony01@gmail.com) · Founder: [Sanju Antony](https://sanju-antony.vercel.app/)
