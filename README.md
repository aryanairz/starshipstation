# Starship Station website

## Run it on your computer

1. Install Node.js 20 or newer.
2. Open this folder in a terminal and run `npm install`, then `npm run dev`.
3. The site is at http://localhost:5173 and the admin page is at http://localhost:5173/admin/

## Put it online

Run `npm run build`. Upload the `dist` folder that it makes.

On Netlify, connected to GitHub: build command `npm run build`, publish folder `dist`.
The admin page is then at yoursite.com/admin

## Where things are

| Folder or file | What it is |
| --- | --- |
| `src/lib/content.ts` | All text, prices, links and rules. The starting values are in `START`. |
| `src/lib/server.ts` | Everything that needs a server: saving, earlier versions and ticket orders. |
| `src/lib/clean.ts` | Checks saved content, so one wrong value cannot break the site. |
| `src/lib/order.ts` | The tickets a visitor has picked, and the total. |
| `src/admin` | The admin page and its Undo page. |
| `src/pages` | Home, tickets, and the camping, rules, waiver, privacy and terms pages. |
| `src/ui` | Header, menu, footer, small shared pieces, and the view behind every page (`Scene.tsx`). |
| `src/world` | The 3D: ship, tower, launch, sky, river and camp. |
| `src/world/able.ts` | Decides who gets the 3D view and who gets still pictures. |
| `public/img/still` | The still pictures of the 3D scenes. |
| `public/img/share.jpg` | The picture that Facebook, messages and other apps show for a shared link. The words next to it are at the top of `index.html`. |
| `src/index.css` | Fonts, colors and buttons. |
| `src/fonts` | The headline font, cut down to weights 800 and 900 and the usual characters so it loads fast, with its license. The full font comes with `npm install`. |

## The 3D view and the still pictures

On slow wifi, and on phones and laptops that are too weak for the 3D, the site shows still pictures of the same scenes. It finds this out by itself, and visitors can switch at the bottom of every page. The first screen then needs about 50 kB of pictures.

The pictures were taken from the 3D view itself. If the 3D changes, they have to be taken again, in the shapes and sizes listed in `src/world/still.ts`.

## Connect Supabase

The address of the project and its publishable key go in `.env`, see `.env.example`. They can stay empty: nothing uses them until the functions below talk to Supabase.

Everything that needs a server is in `src/lib/server.ts`. The rest of the site does not need to know. Right now, what is saved in the admin page stays in that browser, and tickets cannot be ordered online: the tickets page gives the phone number instead of an order form.

| Function | What it has to do |
| --- | --- |
| `read()` | Get the saved content, or `null` when nothing was saved yet. |
| `write(content)` | Save it for everyone. `write(null)` means "go back to the content the site came with". It has to throw when saving fails, so the admin page can say so. |
| `watch(callback)` | Call back when somebody else saved something. |
| `versions()`, `version(at)`, `keepVersion(...)` | List, open and add earlier versions, for the Undo page. |
| `sendOrder(order)` | Send a ticket order and return it with its number. |

When they talk to Supabase, set `server` to `true` at the top of the file. That opens the order form.

- The admin page has no login yet. Add one, and check it on the server every time something is saved. Hiding the page is not enough.
- Work out the prices, the total and what is left again on the server, because numbers sent from a browser can be changed.
- Pictures added in the admin page are kept inside the content as text for now. With a server, upload them as files and save their addresses instead.
- Only use the publishable key here. Everything in this project is sent to the visitors, so a secret key must never be in it.

To keep selling tickets on another ticket site, paste that link in Admin, Next launch, Checkout link. The order button then opens it. Until Supabase is connected, put the link in `buyLink` in `src/lib/content.ts` instead, because the admin page only saves in your own browser.
