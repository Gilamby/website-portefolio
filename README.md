# gilamby.com, the portfolio of Fabian Corsalini

My portfolio as a full-stack web app.

- **Front-end:** a title screen, a jump to hyperspace, and then a 3D universe made
  with three.js where every planet is a part of my story (projects, my route, about
  me, skills, contact). A black hole made of my own code is the "under the hood"
  part. There is a terminal (type `help`), and a normal page below for reading.
- **Back-end:** my own Node.js + Express server with a SQLite database. It renders
  the pages, has a JSON API, saves contact messages, counts visits (without tracking
  people) and has an admin where I edit my projects without touching the code.

The old 3D version of my portfolio (three.js, a candle-lit desk with a map) still
lives at `/3d`.

## Run it on your computer

You need Node.js 20 or newer.

```sh
npm install
npm start          # http://localhost:3000
npm test           # runs the back-end tests
```

The first start creates `data/portfolio.db` and fills it with my projects from
`server/seed-projects.json`. To load that file again (this removes changes made
in the admin): `npm run seed -- --reset`.

To use the admin on your computer, make a `.env` file (see `.env.example`):

```sh
npm run hash-password      # type a password, copy the line it prints into .env
```

Then go to http://localhost:3000/admin.

## How it is built

| Part | What it does |
| --- | --- |
| `public/js/universe.js` | The 3D universe (three.js): planets, black hole, flying to a planet |
| `public/js/app.js` | Title screen, hyperspace jump, planet panels, project cards, terminal |
| `public/js/vortex.js` | The black hole of code on the title screen |
| `tools/build-static.js` | Makes the GitHub Pages version in `out/` |
| `server/server.js` | Starts Express: security headers, sessions, static files, routes |
| `server/db.js` | The SQLite database and its tables |
| `server/routes/pages.js` | The HTML pages, rendered on the server with EJS |
| `server/routes/api.js` | The JSON API and the contact form |
| `server/routes/admin.js` | Login, messages, and adding, editing and deleting projects |
| `server/visits.js` | Counts page views per day, without personal data |
| `server/github.js` | My public repos, languages and commits from the GitHub API, cached for an hour |
| `server/content.js` | Texts that are not projects: about me, experience, skills |
| `views/` | EJS templates |
| `public/` | CSS, JavaScript for the browser, images, fonts, my CV |
| `tests/` | Tests with `node:test` and supertest |
| `3d/` | The 3D version of my portfolio |

### The API

| Route | Answer |
| --- | --- |
| `GET /api/projects` | All projects. Filters: `?side=back`, `?side=front`, `?kind=school` |
| `GET /api/projects/:slug` | One project with its full case study |
| `GET /api/stats` | Page views of the last 30 days (`?days=7` to `90`), most viewed pages, the tools I use most |
| `GET /api/github` | My public repositories, languages and latest commits |
| `GET /api/health` | Is the server running |
| `POST /api/contact` | Sends a message (`name`, `email`, `message`) |

You can try them on the home page in the "Try my back-end" panel.

### Privacy and security

- Page views: only the day, the page and phone or computer are saved. No IP
  addresses, no cookies, no user agent. That is why there is no cookie banner.
- The fonts are on my own server instead of Google Fonts, so no visitor data goes
  to Google.
- The admin password is only stored as a bcrypt hash in `.env`, never in the code.
  After 5 wrong passwords the login is closed for 15 minutes.
- The admin cookie is `httpOnly`, `SameSite=Strict` and `secure` in production,
  and admin forms are refused when they come from another website.
- The contact form checks every field on the server, has a hidden spam trap and
  accepts at most 30 messages per hour.
- Helmet sets safe headers, including a Content Security Policy.
- Secrets live only in `.env`, which is in `.gitignore`.

## How I used AI

I built this site with help from an AI coding assistant. I decided what the site
had to do and how it should look, checked and tested every part, and I can explain
every file. I think being honest about this is important, especially because I
want to study Applied Data Science & AI.

## Putting it online

gilamby.com runs on **GitHub Pages**. GitHub Pages cannot run Node.js, so
GitHub Actions (`.github/workflows/site.yml`) does this on every push to `main`
and once a day:

1. run the tests,
2. start the server and save every page and API answer as a file (`npm run build:static`),
3. publish the folder `out/` on GitHub Pages.

On GitHub Pages the contact form becomes an email button and the data page shows
no visit counts, because there is no server. The full version runs anywhere with
`npm start`; see [DEPLOY.md](DEPLOY.md) for a server of my own.
