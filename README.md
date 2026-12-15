# FoodSave

FoodSave is a local-first restaurant inventory and food-waste management demo built with React, Vite, JavaScript, Recharts, and modern CSS. It uses fictional GreenBite Restaurant data for a university presentation. No account, API key, paid API, or external database is required.

## Run on Windows

Install Node.js LTS (which includes npm), then open PowerShell in this project folder and run:

```powershell
Set-Location "C:\Users\aimen\Documents\Codex\2026-12-15\files-pasted-by-the-user-build"
npm install
npm run dev
```

Open the URL Vite prints, normally [http://localhost:5173](http://localhost:5173). Keep the PowerShell window open while presenting; press `Ctrl+C` in it to stop the server.

## Publish on GitHub Pages

The repository includes a GitHub Actions workflow at `.github/workflows/deploy.yml`. After pushing the `main` branch to the `foodsave` GitHub repository, the workflow builds `dist` and deploys it to GitHub Pages. Enable Pages for the repository with **Settings → Pages → Build and deployment → Source: GitHub Actions**. The project site URL will be `https://<your-github-username>.github.io/foodsave/`; the deployment workflow also publishes the actual URL in the Actions deployment summary.

This workspace also has a portable Node.js runtime under `work\node-v24.24.0-win-x64`. To use that copy without changing Windows-wide settings, run this PowerShell command from the project folder:

```powershell
Set-Location "C:\Users\aimen\Documents\Codex\2026-12-15\files-pasted-by-the-user-build"
$nodeDir = Join-Path (Get-Location) 'work\node-v24.24.0-win-x64'
$env:PATH = "$nodeDir;$env:PATH"
& (Join-Path $nodeDir 'npm.cmd') run dev -- --host 127.0.0.1
```

If you copy the project without its `work` folder, install Node.js LTS and use the first set of commands instead.

For a production build, run `npm run build`. To serve that build locally, run `npm run preview`.

## What’s included

- Dashboard cards, daily and monthly waste charts, category mix, alerts, recent activity, and quick links.
- Ingredient inventory with add/edit/delete, stock status, valuation, search, filters, CSV import, and CSV export.
- Expiration tracker with expired, due-today, 3-day, and 7-day status groups.
- Waste records with reason, date, quantity, notes, cost calculation, and safe stock reconciliation when a record is edited or deleted.
- Risk analysis with per-item reasons, recommendations, potential excess, potential loss, and a disclosed rule-based score. It is not a trained machine-learning model.
- Smart purchasing using configurable coverage days, with expired stock excluded and near-expiry stock prioritized for use.
- Business insights and downloadable inventory, waste, expiration, trend, consumption, and purchasing reports.
- Settings for restaurant name, currency label, purchase coverage, sample restore, and reset.
- Browser `localStorage` persistence. Data stays in the browser profile and does not sync across devices.

## Demo data and calculations

All sample records are fictional. The starter data has 18 ingredients, 20 consumption records, and 15 historical waste records. Historical sample waste is labeled and does not reduce current stock. New waste records do reduce stock; editing one reconciles the previous deduction, and deleting it returns the quantity.

Risk estimates use:

- Expected consumption = daily consumption × days remaining.
- Potential excess = max(0, current quantity − expected consumption).
- Potential loss = potential excess × unit price.
- Risk score = expiry urgency (40 points if expired; 34 / 28 / 18 / 8 points at ≤1 / 3 / 7 / 14 days) + up to 45 points for excess as a share of current stock + up to 15 points for recorded 90-day waste relative to current stock. The score is capped at 100; High is 65+, Medium is 35–64, and Low is below 35.

Purchase suggestions use `target stock = average daily consumption × coverage days` and `suggested purchase = max(0, target stock − usable stock)`. Expired stock is excluded. The currency preference changes the display label only; it does not convert sample prices. Sample prices are entered in PKR.

## CSV import format

Inventory import accepts a header row with these columns:

```text
name,category,quantity,unit,unitPrice,purchaseDate,expirationDate,supplier,minStock,dailyConsumption
```

Dates should use `YYYY-MM-DD`. Imported rows are added to the inventory. Invalid dates, negative quantities/prices/thresholds, and non-numeric values are rejected.

## Limitations

This is a presentation-ready prototype. It has no server, staff accounts, role permissions, backup service, or multi-device synchronization. Browser storage can be cleared by the browser or operating system. Risk and purchase outputs are estimates; check food-safety dates, supplier pack sizes, and real demand before acting on them.
