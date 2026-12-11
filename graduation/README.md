# graduation

Personal, interactive graduation invitations for **Stephen Gyan Bimpong**:
BSc Computer Science, Ghana Communication Technology University (GCTU), Saturday 19 December 2026.

Hosted temporarily inside the portfolio site: **https://www.stephengyanbimpong.com/graduation/**
(the folder `graduation/` deploys with the rest of the portfolio on Vercel). The page is marked
`noindex`, so it stays out of search results.

## How the links work

Each guest gets their own link, and the page greets them by name on a sealed envelope that they tap to open.

| Link | What the guest sees |
|---|---|
| `…/graduation/?=Ruby+Kumi+Mensah` | Ceremony invitation for Ruby Kumi Mensah |
| `…/graduation/?=Ruby+Kumi+Mensah&party=1` | Ceremony **and** the invite-only after-party at Rubies Cuisine |
| `…/graduation/` | Generic invitation ("Honoured Guest") |

`?name=Ruby+Kumi+Mensah` also works. Spaces in names must be written as `+` or `%20`, or WhatsApp will cut the link off at the first space.

Note: the after-party is hidden, not secret. Anyone who adds `&party=1` to a link will see it.

### Link builder

Open **`/graduation/links.html`**, paste one guest per line (add `+` after a name to include the after-party), and you get each guest's link, a ready-written message, and a **Send on WhatsApp** button. The guest list is saved only in your own browser.

## Settings

At the top of the `<script>` in `index.html`:

```js
const CONFIG = {
  whatsapp: "233592548849",               // RSVP buttons message this number
  rsvpBy: "Tuesday, 15 December",          // shown as "Kindly respond by …"
  rsvpByDate: "2026-12-15",             // after this day the RSVP wording softens
  dressCode: "Smart casual · white & gold", // after-party only
  ceremonyEnds: "12:00",
  partyEnds: "18:00"
};
```

Blank values are hidden from guests instead of showing a placeholder.

The Apple/Outlook calendar entries are the static files `ceremony.ics` and `after-party.ics`. If you change a time, venue or the dress code, update those files too.

## Features

- Envelope-opening intro with the guest's name (keyboard and screen-reader friendly; shows the invitation directly if JavaScript is off)
- Portrait (`portrait.jpg`) in an arched gold frame on the invitation card
- Live countdown to 9:00 AM, 19 December 2026 (Accra time, GMT)
- Ceremony at the Sports Complex, GCTU Main Campus, Tesano, plus the after-party (2:00 PM, Rubies Cuisine, Achiaman) only for guests whose link has `&party=1`
- Add to calendar: Google Calendar, or hosted `.ics` files that open straight into Apple Calendar/Outlook, with a 1-day reminder
- Google Maps directions to both venues
- One-tap RSVP (accept or decline; after-party guests can also accept one event only), which becomes a thank-you once the guest's last event ends, via a pre-written WhatsApp message to Stephen
- WhatsApp link preview image (`og-invite-19.png`)

## Files

| File | Purpose |
|---|---|
| `index.html` | The invitation |
| `links.html` | Link builder (not indexed) |
| `portrait.jpg` | Card portrait (480×600) |
| `ceremony.ics`, `after-party.ics` | Calendar entries |
| `og-invite-19.png` | Link preview image (1200×630) |
| `favicon.svg` | Browser tab icon |
