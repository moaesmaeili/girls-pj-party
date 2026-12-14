# 💖 Girls Pajama Party — RSVP page

- `index.html` — the whole invite + RSVP page (one file, no build step).
- `apps-script/Code.gs` — the free backend: saves RSVPs to a Google Sheet, emails each guest a confirmation with a calendar invite, and emails you a copy.

Until you connect the backend, the page runs in **demo mode** (the form works but nothing is saved or emailed).

## 1. Connect the RSVP backend (≈5 min, free)

1. Go to <https://sheets.new> and name the sheet e.g. **PJ Party RSVPs**.
2. In the sheet: **Extensions → Apps Script**.
3. Delete what's there, paste everything from `apps-script/Code.gs`, and save (💾).
4. In the function dropdown pick **testSetup** → **Run**. Approve the permissions (it's your own script; click *Advanced → Go to project* if Google warns you).
   You should get a test confirmation email and a test row in the **RSVPs** tab. Delete that row afterwards.
5. **Deploy → New deployment** → gear icon → **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
   → **Deploy** and copy the **Web app URL** (ends in `/exec`).
6. Open `index.html`, find `var RSVP_ENDPOINT = "";` and paste the URL between the quotes.

> If you edit `Code.gs` later: **Deploy → Manage deployments → ✏️ → Version: New version → Deploy** (the URL stays the same).

Gmail lets a personal account send ~100 emails/day through Apps Script — plenty for a party.

## 2. Put the page online

Any static host works. Easiest options:

- **GitHub Pages** (what the Yalda page uses): new repo → upload `index.html` → Settings → Pages → Deploy from branch `main`.
- **Vercel / Netlify Drop**: drag the folder in.

Optionally paste the final page URL into `EVENT.pageUrl` in `Code.gs` so the email has a "change your RSVP" link.

## Heads-up

The address, unit and buzzer code are on the page itself, so anyone with the link can see them. If you'd rather only show unit + buzzer after someone RSVPs (they're also in the confirmation email), delete the `Unit #2309 · buzzer 7195 ·` text in the "Where" tile.
