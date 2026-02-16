# Nutrition Dashboard (Angular + Tailwind)

Read-only nutrition dashboard built with standalone Angular components, Tailwind CSS, and Playwright E2E tests.

## Features

- `/dashboard` default route with:
  - Daily overview (Calories, Protein, Fiber)
  - Per-meal cards in fixed order: Breakfast, Morning Snack, Lunch, Afternoon Snack, Dinner, Evening Snack, Training
  - Compact horizontal bar charts built with plain `div` + Tailwind
- `/settings` route with localStorage-backed settings:
  - Sheet URL
  - Optional Google API key
  - Data access mode selector:
    - Direct Google Sheets access from browser
    - AWS Lambda proxy via custom domain
    - Local Python proxy server
  - Lambda base URL
  - Local proxy base URL
  - Meal Log tab name
  - Meal Plan tab name
  - Theme (light/dark)
  - Carbs max scale for meal carb bars
  - Connection test with row counts + parsed preview
- Fetch strategy:
  - In direct mode:
    - Public mode first (`gviz` CSV endpoint)
    - Fallback to Sheets API v4 when API key is present
  - In Lambda/local mode:
    - Browser calls proxy endpoint
    - Proxy performs Google calls server-side with same fallback behavior
- Parsing handles:
  - Dates in `DD.MM.YYYY` and single-digit day/month variants (`15.2.2026`)
  - Number strings with comma or dot decimals
  - Case-insensitive meal matching with canonical display labels
- Timezone for current-day logic: `Europe/Berlin`
- Theme and all settings persisted in browser `localStorage`
- E2E fixture mode for deterministic Playwright tests (no network dependency)

## Project structure

- `src/app/services/settings.service.ts` localStorage persistence + theme handling
- `src/app/services/sheets-fetch.service.ts` sheet fetch modes + parsing
- `backend/google_sheets_proxy.py` AWS Lambda handler + local HTTP server
- `infra/terraform/*` AWS IaC (Lambda, API Gateway, ACM, Route53)
- `scripts/aws/deploy.sh` deploy all AWS resources
- `scripts/aws/destroy.sh` destroy all AWS resources
- `scripts/local/run-sheets-proxy.sh` run local proxy server
- `src/app/services/nutrition-aggregation.service.ts` daily/per-meal aggregations
- `src/app/components/*` reusable chart and dashboard components
- `src/app/pages/dashboard-page.component.ts`
- `src/app/pages/settings-page.component.ts`
- `e2e/*.spec.ts` Playwright E2E tests

## Prerequisites

- Node.js 20+
- npm 10+
- Terraform

## Install Terraform

```bash
brew tap hashicorp/tap
brew install hashicorp/tap/terraform
```

Later update via 

```bash
brew upgrade hashicorp/tap/terraform
```

## Install and run

```bash
npm install
npm start
```

App runs on `http://localhost:4200`.

## Install dev dependencies

Dev dependencies are listed in `devDependencies` and are installed with:

```bash
npm install
```

To install Playwright browser binaries used by E2E tests:

```bash
npx playwright install chromium
```

## Build

```bash
npm run build
```

Production output: `dist/nutrition-dashboard`

## Local proxy testing (Python)

Start local proxy:

```bash
npm run proxy:local
```

Optional env vars:

```bash
GOOGLE_API_KEY=... SHEETS_PROXY_PORT=8000 npm run proxy:local
```

Then in app settings choose:
- `Data access mode`: `Local Python proxy`
- `Local proxy base URL`: `http://127.0.0.1:8000`

## E2E tests (Playwright)

Fixture mode is enabled for E2E via Angular `e2e` configuration (`src/environments/environment.e2e.ts` with `fixtureMode: true`).

```bash
npm install
npx playwright install chromium
npm run test:e2e
```

What is covered:

- Dashboard layout and required sections render
- Settings save and persist after reload
- Theme toggle persists after reload
- Connection test UI works using fixture-mode data

## Deploy to GitHub Pages

This repository includes automated GitHub Pages deployment and a local one-command deploy.

### One-command local deploy

After first-time setup, deploy with:

```bash
npm run deploy:gh-pages
```

What it does:
- Builds production assets with GitHub Pages base href (`/foodcoach/`)
- Publishes `dist/nutrition-dashboard/browser` to the `gh-pages` branch

### First-time setup (GitHub repository)

1. Ensure your default branch is `main`.
2. In GitHub: `Settings -> Pages`.
3. For **Build and deployment**, set **Source** to **GitHub Actions**.
4. Push to `main`.

The workflow file `/Users/oliverkoeth/work/foodcoach/.github/workflows/deploy-gh-pages.yml` will:
- Build the app on every push to `main` (and manual trigger via `workflow_dispatch`)
- Set base href dynamically to `/${repository-name}/`
- Add `404.html` SPA fallback for Angular routes
- Deploy to GitHub Pages

### If your repo name is not `foodcoach`

Update the local deploy script in `/Users/oliverkoeth/work/foodcoach/package.json`:
- `build:gh-pages` currently uses `--base-href /foodcoach/`
- Replace `foodcoach` with your repository name

The GitHub Actions workflow already uses the repository name dynamically, so no workflow change is required.

### Other static hosts

This app can also be deployed on Netlify/Vercel using `dist/nutrition-dashboard/browser` with SPA route fallback to `index.html`.

## AWS Lambda proxy deployment

This project includes infrastructure and scripts to expose a Google Sheets proxy via:
- AWS Lambda
- API Gateway (HTTP API)
- ACM certificate
- Route53 alias for `meals.tcfix.me`

### Prerequisites

- AWS credentials configured (`aws configure` or environment credentials)
- Existing public Route53 hosted zone for `tcfix.me`
- `terraform` and `zip` installed

### Deploy all AWS resources

```bash
AWS_REGION=eu-central-1 ROOT_DOMAIN=tcfix.me SUBDOMAIN=meals GOOGLE_API_KEY=CHANGE_ME npm run aws:deploy
```

Notes:
- `GOOGLE_API_KEY` is optional; when set, Lambda can use it as server-side fallback.
- Deployed endpoint is `https://meals.tcfix.me`.

### Destroy all AWS resources (leave no AWS traces from this stack)

```bash
AWS_REGION=eu-central-1 ROOT_DOMAIN=tcfix.me SUBDOMAIN=meals npm run aws:destroy
```

Optional local state cleanup:

```bash
PURGE_LOCAL_STATE=true npm run aws:destroy
```

## Google Sheets access notes

### Public mode (default)

The app first tries Google public endpoints. For this to work:

- The sheet must be publicly readable enough for CSV/gviz access.
- In some cases, **Publish to web** is required for CSV-style endpoints.
- "Anyone with the link" sharing may work, but can still fail depending on endpoint/privacy behavior.

If public mode fails, set an API key in Settings.

### API-key mode setup (Google Sheets API v4)

1. Create a Google Cloud project.
2. Enable **Google Sheets API**.
3. Create an API key.
4. Restrict the key by HTTP referrers (your app domain).
5. Paste the key into **Settings > Google API key**.
6. Click **Test connection**.

## Security

- No backend services are used.
- API key is stored only in browser `localStorage`.
- Do not commit personal API keys or localStorage exports.
