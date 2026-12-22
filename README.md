![A steel strip feeds in and a finished wheel rim rolls across the shop floor](.github/readme-assets/hero.svg)

# Klassic Wheels — website remaster

A new site for klassicwheels.com. It is a fast static site with a small PHP endpoint for the enquiry form. All content, photos and data come from the current site.

## Pages

| Page | What it does |
|---|---|
| `index.html` | Home. Live 3D rim built from catalog dimensions, with spec callouts; customer marquee; rolling stats; segments; a pinned "coil to customer" process strip with a rolling wheel; quality; a distance map of locations; awards; CTA |
| `products.html` | Catalog finder: filter by segment, rim size, search. Each card turns into a technical drawing on hover. Clicking a card opens a 3D viewer made from that part's real dimensions (drag to rotate, silver/black finish). Spec-table view. "Enquire" pre-fills the contact form with the part code |
| `company.html` | Overview, journey timeline, leadership, vision/mission/values, people, CSR documents, group companies, careers |
| `capabilities.html` | 7 manufacturing stages, testing labs, engineering, certificate viewer |
| `recognition.html` | Award gallery with filters and lightbox, customer logo wall |
| `contact.html` | Enquiry form (validated, anti-spam), contacts, location map and all 10 addresses with directions |

## Intro animation

The home page opens with a 4-second intro (`js/intro.js`). A steel strip is fed in, roll-formed into a ring and flash-butt welded with sparks. Then it gets its disc, bore and 4-bolt pattern, using the real FGH3020005 dimensions shown as callouts. Finally it is coated, spins up, and rolls off-screen, wiping the intro away to reveal the site. A counter and stage list track progress.

It plays once per browser session. Visitors can skip it with the button or Esc/Enter, and it never plays for visitors who turn off animations. Add `?intro` to the URL (`index.html?intro`) to show it again, for example in a client demo.

## Smoothness

- On a mouse or trackpad, scrolling glides with eased momentum (`js/main.js`), and in-page links glide too. Touch screens keep the phone's own scrolling. Keyboard, scrollbar and "reduce motion" settings are left alone.
- All scroll-driven effects (header, progress bar, parallax, timeline, process wheel) run once per frame. They don't measure the layout on every scroll event, and parallax only touches images that are on screen.
- The paper grain and the logo strip are composited, not repainted on scroll. Images decode off the main thread.
- The heavy 3D setup waits until the intro has finished and the headline has landed, then the rim fades in. The intro never stutters.

## Phone layout

Phones (up to 760 px wide) get their own stylesheet, `css/phone.css`, loaded only on narrow screens. The desktop design is untouched. On a phone:

- A floating bottom dock (Home, Rims, Factory, Company, Enquire) and a call button in the header.
- The first screen shows the headline, a big 3D rim you can swipe through, and its size, bolt, PCD and bore figures.
- Long sections become swipe strips: segments, the 7 process steps (the wheel rolls as you swipe), city cards under the map, awards, leaders, vehicles and addresses.
- The catalog shows two cards per row, and each rim turns into its drawing as it passes the middle of the screen. Its detail view is a bottom sheet you can pull down to close.

## Editing content

- **Products, locations, awards, leadership, journey, process, certificates:** `js/data.js`. One row per item. The 3D models and drawings update automatically from the numbers.
- **Page text:** `_src/pages/*.html`. Shared header and footer: `_src/partials/`.
- After any edit in `_src/`, run `python build.py` to regenerate the root `*.html` files.
- Images: put new files in `assets/…`. Run `python optimize_images.py` to convert large PNGs to WebP.

## Cloudflare preview

Live preview: https://klassic-wheels.kypzer.workers.dev (Cloudflare Workers static assets). It is marked `noindex` so search engines skip it.

To update it, run `python build.py && python make_dist.py && npx wrangler deploy`. Only `dist/` is uploaded, and `wrangler.jsonc` points there.

The PHP enquiry endpoint doesn't run on Cloudflare. On the preview, the form switches to its "send by email" fallback.

## Deploy

Upload everything **except** `_src/`, `_originals/`, `build.py`, `optimize_images.py` and `README.md` to the web root. The `.htaccess` files block the private folders on Apache/LiteSpeed.

The enquiry form posts to `api/enquiry.php` (PHP 7.4+ with mbstring), on the same host that runs WordPress today.

1. Set the addresses in `api/config.php`. `from` must be on klassicwheels.com.
2. On shared hosting, fill in `smtp` (a mailbox on the domain) so mail isn't marked as spam.
3. `api/storage/` must be writable. It keeps `enquiries.csv`, a copy of every enquiry, even if mail fails. Web access to it is denied.
4. If PHP is not available, the form offers to send the enquiry by email instead.

## Notes on the current site (found during the audit)

- WordPress with a 2015 ThemeForest theme ("Billio"), Visual Composer, Slider Revolution **5.4.6.4 (2017)**, Essential Grid, TablePress, Contact Form 7 with an image captcha. Old page-builder plugins like these have had serious security advisories, so update or retire them.
- The page head advertises `xmlrpc.php`, and the REST API (`/wp-json/`) answers publicly. Close them if they're not used.
- The People page has copied text from EY ("…make EY a great place to build their careers"). It was rewritten here.
- Capacity is shown as 9 Mn+, 11 Mn+ and 12 Mn+ on different pages. This site uses **12 Mn+** (from About Us), so please confirm.
- Typos fixed: "Klasssic", "2014–21015", "Gujrat", "RICCO" (RIICO), "Kirlosker". A duplicated award entry was removed. The footer said © 2020.
- Stock photos (a Cadillac factory shot, a handshake image) were dropped. The vehicle photos (Activa, Ape, Tata Ace…) look like OEM marketing images, as on the old site. Confirm Klassic is allowed to use them.

## Content to confirm with the client

- Annual capacity (12 Mn+?) and the number of employees.
- Which OEM uses part codes FGE3030001 and FGE3020002. The image names say Kinetic, but the products page says Atul.
- Leadership photos, if they'd like faces instead of monograms.
- Higher-resolution product photos. Most rim images on the old site are 300 px.
- The `Piaggio_ape.jpg` rim photo would not download from the old server, so that card shows its technical drawing instead.
