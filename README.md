# NEXUS//WORKS

An autonomous software company with a JARVIS-grade mission control. Issue a directive and six
agents — J.A.R.V.I.S. (director), NOVA (product), VECTOR (architecture), FORGE (engineering),
SENTRY (quality), ATLAS (delivery) — scope, architect, build, verify and deliver a real project
into `missions/` on this machine.

## Run it

```bash
cd nexus-works
npm start
```

Open <http://localhost:3000>. No install step: the project has zero dependencies
(Node 20+; built and tested on Node 24). `PORT=4000 npm start` changes the port.

```bash
npm run dev     # restart on file save
npm run icons   # regenerate the app icons
```

## Use it

1. Type a directive into the brief (for example *"Landing page for a coffee subscription roastery
   with pricing"*), pick a tempo, press **INITIATE BUILD**.
2. The agents run the pipeline and stream into the console. The classifier picks one of four
   builds: storefront (catalog, cart, checkout), landing page, task tracker, or JSON API.
   If the directive names none of those (`build me a book factory`), the division does not guess —
   it stops and offers the four shapes as buttons, then builds the one you pick from your words.
3. SENTRY really verifies the result: `node --check` on every generated JS file, then `node --test`
   on the generated tests. A failure blocks the VERIFIED badge.
4. The finished project is a standalone Node project in `missions/<slug>/` — `npm test` and
   `npm start` work inside it.

Example builds already in `missions/`: a book lending API, a two-person task tracker, a coffee
roastery landing page, and a dropship store with a working cart and checkout.

## Install as a desktop app (Chrome)

The app ships a web manifest and service worker, so Chrome can install it as its own window:
open <http://localhost:3000>, then use the install icon in the address bar (or the
**INSTALL APP** chip in the topbar). It must be `localhost` or https for Chrome to offer install.
If you launch the installed app while the server is stopped, it shows an offline screen with the
command to restart it.

## Updating

The **CHECK UPDATES** chip pulls this repo and copies the app files over the folder, so a copy
installed from a zip updates itself too. The repo is private, so the first check asks for a
fine-grained GitHub token with read access to `tomtics/nexus-works`. It is written to
`.update-token` on this machine (mode 0600, gitignored) and never leaves it.

An update replaces `server/`, `public/`, `scripts/`, `package.json`, `README.md` and
`Start NEXUS.command` only. `missions/` is never touched. Restart with `Start NEXUS.command`
afterwards to load the new code.

## Layout

```
server/index.js     HTTP server, static files, REST API, SSE streaming
server/engine.js    mission orchestration, agent turns, QA runner, persistence
server/company.js   the six agents and six pipeline stages
server/scaffolds.js product classifier and the shared code generators
server/shop.js      storefront generator (catalog, cart, checkout, tests)
public/             the HUD (vanilla ES modules, no build step)
public/sw.js        service worker: app shell cache + offline screen
scripts/make-icons.mjs   PNG icon generator (no dependencies)
missions/           generated projects, one directory per mission
```

Missions write to `missions/` and logs to `.logs/`; both are gitignored.
