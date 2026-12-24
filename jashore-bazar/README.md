# যশোর বাজার · Jashore Bazar

A website and installable phone app where anyone in Jashore can buy and sell anything: flats, land, bikes, phones, cattle, furniture, jobs, services. Bangla first, English one tap away.

## What it does

- **Selling:** pick a category, add up to 10 photos, set a price. Photos are made smaller on the phone first, and location data is removed from them. Sellers can mark an ad sold, pause, renew or edit it, and see views, number taps and messages.
- **Finding:** search in Bangla, English or Banglish with spelling mistakes repaired; filters that fit each category; a map of the 8 upazilas; saved ads, and saved searches that notify when something new appears.
- **Talking:** phone number (shown only when tapped), WhatsApp, or built-in chat with price offers.
- **Running it:** an admin panel for reports, approvals, featured ads, users and settings.
- **On weak phones and networks:** pages work without JavaScript, and an offline page and home-screen install are included.

## Put it on your VPS

You need an Ubuntu server and, ideally, a domain whose **A record** points to the server's IP. It works beside CloudPanel, and on a plain server without it.

```bash
git clone https://github.com/iftiyak7/cluade.git /opt/jashore-bazar
bash /opt/jashore-bazar/jashore-bazar/deploy/setup.sh
```

The script asks for the domain, your mobile number, a name and a password. It installs Docker if needed, starts the site on `127.0.0.1:18100`, adds the CloudPanel site (or Caddy) with HTTPS, and sets up a nightly backup. Running it again is safe.

| To do this | Run this in `/opt/jashore-bazar/jashore-bazar/deploy` |
|---|---|
| Update | `git pull && bash setup.sh` |
| See errors | `docker compose logs --tail 50 app` |
| Fill the site with sample ads | `docker compose exec app node src/cli.js demo:add` |
| Remove the sample ads | `docker compose exec app node src/cli.js demo:clear` |
| Add an admin | `docker compose exec app node src/cli.js create-admin 01XXXXXXXXX "Name"` |
| Change someone's password | `docker compose exec app node src/cli.js set-password 01XXXXXXXXX` |
| Backup including photos | `bash backup.sh full` |
| Put a backup back | `bash restore.sh FILE` |

Ads, photos and accounts live in `/var/lib/jashore-bazar`; backups in `/var/backups/jashore-bazar` (14 days). The nightly backup holds the database but **not the photos**, and it stays on the same server, so download a `full` one now and then.

### Settings

Edit `deploy/.env`, then run `setup.sh` again. The names of the site, the contact email and the SMS link are there.

**SMS:** without an SMS company, people sign up with a number and password and the number is *not* checked, and a forgotten password has to be reset by an admin. Put your SMS company's link in `SMS_URL` and codes are sent automatically.

## Work on the code

```bash
npm install
npm test
npm run cli demo:add
npm run dev        # http://localhost:3000
```

Needs Node 22.16 or newer. The server is Fastify with plain HTML templates and one SQLite file; there is no build step.

| Folder | What is in it |
|---|---|
| `src/data` | Categories, their questions, places, the map |
| `src/routes`, `src/views` | What each address does, and its HTML |
| `src/search.js` | Search, Banglish words, spelling repair |
| `public` | Styles, small scripts, icons, service worker |
| `deploy` | Everything for the server |

## Credits

- Map: [geoBoundaries](https://www.geoboundaries.org), CC BY 3.0 IGO, simplified
- Icons: [Phosphor](https://phosphoricons.com), MIT
- Font: [Anek Bangla](https://github.com/EkType/Anek), SIL OFL 1.1
- Sample photos: see [demo/CREDITS.md](demo/CREDITS.md), CC BY 2.0
