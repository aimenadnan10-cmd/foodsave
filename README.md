# FoodSave

FoodSave is a local-first restaurant inventory and food waste management dashboard built with React and Vite. It uses fictional GreenBite demo data and transparent, rule-based risk estimates; it does not use a trained AI model or send records to a server.

## Features

- Inventory valuation, stock thresholds, search, filters, CSV import, and CSV export
- Expiration tracking and actionable freshness alerts
- Waste records with reasons, costs, and safe stock reconciliation
- Explainable food waste risk scores and smart purchasing suggestions
- Business insights and downloadable reports
- Browser-local persistence with reset and sample restore controls

## Run locally

Install Node.js 20 or later, then run:

```sh
npm ci
npm run dev
```

Create a production build with `npm run build`.

## GitHub Pages

The workflow at `.github/workflows/deploy.yml` builds and deploys the `main` branch. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**. After the workflow succeeds, the site will be available at:

[https://aimenadnan10-cmd.github.io/foodsave/](https://aimenadnan10-cmd.github.io/foodsave/)

## Demo notes

All sample records are fictional. FoodSave stores data in the current browser profile using local storage; it does not sync across devices and data may be cleared with browser storage. Risk and purchase outputs are estimates and should be checked against real food safety dates, demand, and supplier pack sizes.
