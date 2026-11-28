# Hormone Load / ToxAware

A React prototype for exploring everyday food and personal-care products, recording habits, and presenting explainable exposure-awareness signals. It combines barcode lookup, ingredient information, and a daily log so users can see which inputs contributed to a result and explore alternatives.

**Status:** an exploratory portfolio project. Its rules and weights are not clinically validated; the results do not measure hormone levels, actual exposure, or individual medical risk. Missing ingredient data is not evidence that a product is safe.

## What it does

- Looks up food and cosmetics by barcode or search, with camera scanning and manual entry.
- Shows ingredient-based signals, contributing factors, and confidence indicators.
- Stores a profile, daily logs, product history, and pending product submissions in the browser.
- Offers a dashboard and alternative-product exploration using curated candidates and product searches.

## Architecture

The application uses React 19, React Router's `HashRouter`, and Create React App tooling. There is no application database or account server in this repository.

```text
Scan or search
    -> product API service -> same-origin proxy -> Open Food Facts / Open Beauty Facts
    -> normalized product + browser cache
    -> deterministic scoring rules + profile/context
    -> product view, dashboard, history, and alternatives

Profile, logs, product events, and pending entries -> localStorage
```

| Location | Responsibility |
| --- | --- |
| `src/pages/` | Onboarding, scanning, daily log, dashboard, history, and swaps |
| `src/components/` | Shared UI, navigation, and barcode scanner |
| `src/services/productApi.js` | External lookup/search and response normalization |
| `src/services/productCache.js` | Browser cache with expiration |
| `src/scoring/` | Ingredient, food, and behavior heuristics |
| `src/data/` | Hazard matching rules and curated alternatives |
| `src/utils/storage.js` | Profile and activity persistence |
| `src/setupProxy.js` / `vercel.json` | Development and deployment API routing |

### Technical decisions

- **Explainable rules:** ingredient matching and weighted heuristics make the source of a signal inspectable. The tradeoff is incomplete coverage and unvalidated assumptions. There is no LLM, trained model, or AI inference pipeline.
- **Browser persistence:** `localStorage` keeps the prototype simple and avoids an account backend. It provides neither encryption nor cross-device synchronization.
- **Hash routing:** navigation does not require server-side route handling. Product API requests still require the proxy routes below.
- **Caching:** food records expire after 30 days and cosmetics after 90 days, reducing repeated lookups while allowing periodic refreshes.

## Data flow and integrations

Barcode lookup checks the cache and tries Open Food Facts, with Open Beauty Facts as a fallback. Text searches use the corresponding product services. Responses are normalized before display and scoring; upstream records may be incomplete or inaccurate.

| App route | Upstream service |
| --- | --- |
| `/off-api` | `world.openfoodfacts.org` |
| `/off-search` | `search.openfoodfacts.org` |
| `/obf-api` | `world.openbeautyfacts.org` |

Queries and barcodes leave the browser through these routes. Scoring is performed locally using ingredient rules, food attributes, and applicable profile/usage inputs. Confidence labels describe the application's heuristic evidence, not a clinical certainty estimate.

Missing-product reporting has an optional `REACT_APP_WEBHOOK_URL` integration. If unset, the current implementation logs a simulated report to the browser console. If configured, reports are sent to that destination. **Do not put a secret webhook URL in a frontend environment variable:** Create React App embeds `REACT_APP_*` values into the delivered JavaScript. A production reporting feature needs a server-side endpoint and appropriate consent and abuse controls.

## Run locally

Use Node.js and npm compatible with the locked dependencies. This project uses legacy `react-scripts` tooling; a supported runtime baseline has not yet been established by CI.

```sh
npm ci
npm start
```

Open `http://localhost:3000`. The development server supplies the API proxies. Camera scanning requires browser permission and a secure context (localhost or HTTPS). Public product lookup does not require an API secret.

```sh
npm run build       # create build/
npm test            # interactive Jest runner
CI=true npm test -- --watchAll=false
```

The existing `src/App.test.js` is still the Create React App placeholder and needs replacement before the suite is a useful application check. These commands describe available scripts, not a claim that all checks currently pass.

## Deployment

For Vercel, build with `npm run build`, serve `build/`, and retain the rewrites in `vercel.json`. Other hosts need equivalent proxy routing; serving the static assets alone will not provide product lookup. Do not treat the development proxy as a production backend.

## Privacy and limitations

- Profile choices and daily activity can be sensitive. They are stored unencrypted in this browser's `localStorage`; use synthetic data for demos and clear this site's storage afterward.
- There is no authentication boundary between people sharing the same browser profile. Clearing storage also deletes saved history.
- Do not commit environment files, credentials, database dumps, browser storage exports, or screenshots containing real personal information.
- The rate-limit service currently bypasses its token checks; effective request throttling remains unfinished.
- Dependency review, meaningful automated tests, accessibility checks, and validation of scoring assumptions remain work before production use.
- README improvements do not constitute a security audit or clearance to publish repository history.
