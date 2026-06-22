# Tallyhub — How to put this site on the internet

This folder is a complete, ready-to-run website. You do **not** need to write any
code. You just need to (1) install the dependencies, (2) build it, and (3) upload
it to a free host. Total time: about 15–20 minutes the first time.

---

## What you have

A Vite + React project. Everything is already wired up:

```
tallyhub/
├─ index.html          ← page shell + SEO meta tags
├─ package.json        ← the list of dependencies
├─ vite.config.js      ← build config (React + Tailwind)
├─ public/             ← favicon, robots.txt (copied as-is to the live site)
└─ src/
   ├─ App.jsx          ← the whole Tallyhub site (your component)
   ├─ main.jsx         ← starts the app
   └─ index.css        ← loads Tailwind
```

---

## Step 1 — Install Node.js (one time)

Node is the engine that builds the site. Download the **LTS** version from
https://nodejs.org and install it. Then confirm it worked — open a terminal
(Command Prompt on Windows, Terminal on Mac) and run:

```bash
node -v
npm -v
```

You should see version numbers (Node v18 or higher). If you do, you're set.

---

## Step 2 — Open this folder in a terminal

Unzip this folder somewhere easy to find (e.g. your Desktop). Then point the
terminal at it:

```bash
cd Desktop/tallyhub
```

(Adjust the path to wherever you unzipped it. On Windows you can also Shift +
right-click the folder → "Open in Terminal".)

---

## Step 3 — Install the dependencies

```bash
npm install
```

This reads `package.json` and downloads React, Recharts, Lucide icons, and
Tailwind into a `node_modules` folder. It runs once (and again only if you change
dependencies). It may take a minute.

---

## Step 4 — Preview it on your own computer (optional but recommended)

```bash
npm run dev
```

It will print a local address like `http://localhost:5173`. Open that in your
browser — you'll see the full site running. Press `Ctrl + C` in the terminal to
stop it. **This is local only; nobody else can see it yet.**

---

## Step 5 — Build the production version

```bash
npm run build
```

This creates a `dist/` folder containing the final, optimized website (plain
HTML, CSS, and JS). **The `dist/` folder is what goes on the internet.**

---

## Step 6 — Put it online (pick ONE)

### Option A — Netlify drag-and-drop (easiest, no account-linking, no Git)

1. Go to https://app.netlify.com/drop
2. Drag your **`dist`** folder onto the page.
3. Done — Netlify gives you a live URL (e.g. `random-name.netlify.app`) in seconds.

To update the site later, run `npm run build` again and drag the new `dist`
folder back. Great for getting live fast.

### Option B — Vercel + GitHub (recommended for the long run)

This auto-rebuilds every time you change the code. Best for a real, growing site.

1. **Make a GitHub account** at https://github.com (free).
2. **Create a new repository** (call it `tallyhub`), and push this folder to it.
   If you've never used Git, the simplest way is to install
   [GitHub Desktop](https://desktop.github.com): "Add Local Repository" → select
   this folder → "Publish repository".
3. Go to https://vercel.com, sign in **with GitHub**, click **Add New → Project**,
   and import your `tallyhub` repo.
4. Vercel auto-detects Vite. Leave the defaults:
   - Build command: `npm run build`
   - Output directory: `dist`
5. Click **Deploy**. In ~1 minute you get a live `yourname.vercel.app` URL.

From now on, every time you push a change to GitHub, Vercel rebuilds and deploys
it automatically.

### Option C — Cloudflare Pages

Similar to Vercel. Connect your GitHub repo at
https://pages.cloudflare.com, set build command `npm run build` and output
directory `dist`, deploy.

---

## Step 7 — Add your own domain (optional)

1. Buy a domain (e.g. from Namecheap, Cloudflare, or Porkbun) — usually
   $8–$15/year. (`tallyhub.com` or similar.)
2. In your host's dashboard (Netlify / Vercel / Cloudflare), open **Domains** →
   **Add a custom domain** → enter your domain.
3. The host shows you DNS records to add. Copy them into your domain registrar's
   DNS settings. HTTPS is set up automatically and free.

Propagation can take anywhere from a few minutes to a few hours.

---

## Step 8 — After you're live: the money + traffic setup

The site is built to support all of this. Do them in this order:

1. **Google Search Console** (https://search.google.com/search-console) — verify
   your domain so Google indexes you. Submit your sitemap.
2. **Google Analytics 4** — create a property, get your `G-XXXX` ID, and add the
   GA snippet to `index.html` (just before `</head>`).
3. **Wait & add content.** Do NOT apply to AdSense yet. Tool-only sites get
   rejected for "low value content." First add ~15–20 genuine articles/guides and
   let the site mature a few weeks. (See the strategy notes you were given.)
4. **Apply to Google AdSense.** Once approved, paste your ad code into the slots
   already laid out in the design (they're the dashed "Advertisement" boxes).
5. **Add affiliate links** in the finance content — this will out-earn AdSense.

---

## Important: about SEO (please read)

Right now this is a **single-page app** — fast and perfectly fine to launch, but
all the calculators live under one URL. For the SEO strategy to fully work, each
calculator needs its own real, server-rendered page (e.g.
`/calculators/mortgage-calculator`) with its own title, meta description, and
JSON-LD structured data.

That's the **Next.js conversion** — the next step. This Vite version gets you
online and demoable today; the Next.js version is what ranks on Google. Ask and
it can be generated next.

---

## Common problems

- **"command not found: npm"** → Node isn't installed or the terminal needs
  restarting. Redo Step 1.
- **Blank page after deploy** → make sure you uploaded the `dist` folder's
  *contents*, and that the build finished without errors.
- **Styles missing** → confirm `src/index.css` contains `@import "tailwindcss";`
  and that `vite.config.js` includes the `tailwindcss()` plugin (both already set
  up here).
- **Fonts not loading** → they load from Google Fonts; the device viewing the
  site needs internet (normal for any web font).
