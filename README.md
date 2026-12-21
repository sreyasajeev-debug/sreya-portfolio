# Sreya Sajeev Kumar K — Portfolio website

A ready-to-deploy version of the "motion edition" portfolio: the home page and
six case studies (Dailymattr, MODE, Simpld, ParkPlus, DASHIEE, Coffee Machine),
with every image, font and animation included. Nothing needs to be built or
installed. The finished website is in the `public` folder.

## What's inside

| Path | What it is |
|---|---|
| `public/` | **The website.** This is everything Vercel serves. |
| `public/index.html` | Home page: splash, hero, work list, process, About, contact |
| `public/dailymattr.html`, `mode.html`, `simpld.html`, `parkplus.html`, `dashiee.html`, `coffee-machine.html` | The six case studies |
| `public/assets/` | All 42 project images and your portrait |
| `public/fonts/` | Inter Tight, Instrument Serif and JetBrains Mono, hosted on your own site (free fonts, SIL Open Font License) |
| `public/dc-lite.js` | The small script that powers the animations and interactions |
| `public/404.html` | The page people see if they open a link that doesn't exist |
| `vercel.json` | Vercel settings: clean page addresses (`/simpld` instead of `/simpld.html`) and caching |
| `package.json` | Tells Vercel this is a simple static site |
| `tools/` | Optional. The design source files and the script that rebuilds `public/` from them |

Page addresses once live: `/`, `/dailymattr`, `/mode`, `/simpld`, `/parkplus`,
`/dashiee`, `/coffee-machine`.

## How the code works
- The site is plain **HTML, CSS and JavaScript**. It needs no framework (React,
  Next.js, etc.) and no build step, which makes it fast and simple to host.
- Each page's layout and content sit inside `<template id="dc-template">` in
  its `.html` file, with the page's styles in the `<style>` block in `<head>`.
- The animations and interactions (splash screen, magnetic letters,
  personality dial, flip card, drag-and-drop playground, filters, contact form)
  are in the page's `<script type="text/x-dc">` block.
- `public/dc-lite.js` (about 7 KB) renders the template and keeps it updated as
  you interact, without reloading or flickering.
- `public/site.css` and `public/fonts.css` hold the shared base styles and fonts.

## Deploy on Vercel: the easiest way (no coding)

You need a free GitHub account and a free Vercel account.

### Step 1: Put the project on GitHub
1. Unzip `sreya-portfolio-vercel.zip` on your computer.
2. Go to https://github.com/new, name the repository `sreya-portfolio`, and click **Create repository**.
3. On the next page, click the link **"uploading an existing file"**.
4. Open the unzipped `sreya-portfolio` folder, select **everything inside it**
   (`public`, `tools`, `vercel.json`, `package.json`, `README.md`) and drag it into the browser window.
5. Wait for all files to upload, then click **Commit changes**.

### Step 2: Connect it to Vercel
1. Go to https://vercel.com/new and sign in with GitHub.
2. Find `sreya-portfolio` in the list and click **Import**.
3. Leave every setting as it is. `vercel.json` already tells Vercel what to do.
   (If asked: Framework Preset = **Other**, Output Directory = **public**.)
4. Click **Deploy**. After about a minute you get a live link like
   `sreya-portfolio.vercel.app`.

### Step 3 (optional): Use your own domain
In your Vercel project go to **Settings → Domains**, type your domain, and
follow the instructions Vercel shows for your domain provider.

## Updating the site later
- **Swap an image:** replace the file in `public/assets/` with a new one that has
  the **same file name**, upload it to GitHub (Add file → Upload files), and
  Vercel redeploys automatically.
- **Change text:** open the page's `.html` file in `public/` on GitHub (pencil
  icon), find the words inside the `<template id="dc-template">` section, edit,
  and commit. Vercel redeploys automatically.

## Preview on your own computer (optional)
If you have Node.js installed, open a terminal in this folder and run
`npm run dev`, then visit http://localhost:3000.
