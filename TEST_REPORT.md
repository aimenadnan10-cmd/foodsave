# FoodSave — test report

**Test date:** 15 December 2026  
**Environment:** Windows, Node.js 24.24.0, npm 11.21.3, Vite 6.4.6  
**Method:** Manual browser checks against the local Vite app, plus a production build. No automated test suite is configured.

## Results

| Check | Result | Observed result |
|---|---|---|
| Production build | PASS | `npm run build` completed; Vite split React, chart, and icon assets with no build warning. |
| Navigation | PASS | Dashboard, Inventory, Expiration Tracker, Food Waste, Risk Analysis, Smart Purchasing, Business Insights, Reports, and Settings opened. |
| Inventory add/edit/delete | PASS | Added “Demo parsley” at 6 kg × PKR 125, edited it to 8 kg × PKR 140, then deleted the test item. Inventory returned to 18 items and PKR 87,980. |
| Invalid values | PASS | Negative quantity and negative unit price were blocked by the form’s minimum-value validation; no ingredient was saved. |
| Expiration tracker | PASS | Fresh cream showed expired by 1 day, spinach due today, and milk due in 2 days. Seven ingredients were within 7 days. |
| Waste record and loss | PASS | Recorded 1 L of milk at PKR 250; the loss increased by PKR 250 and milk stock dropped from 10 L to 9 L. |
| Waste edit reconciliation | PASS | Edited the test record to 2 L; loss became PKR 500 and stock became 8 L. |
| Waste delete reconciliation | PASS | Deleted the test waste record; the 2 L returned to stock, milk returned to 10 L, and total historical loss returned to PKR 9,531. |
| Milk risk example | PASS | 10 L stock − 2 L expected use = 8 L excess; 8 L × PKR 250 = PKR 2,000 potential loss. The screen showed a 69/100 high score and explained the inputs. |
| Rice purchasing example | PASS | At 2 kg/day and 7 days, target stock was 14 kg; with 20 kg on hand, suggested purchase was 0 kg. A 10-day coverage change updated the target to 20 kg; it was reset to 7. |
| Risk disclosure | PASS | Risk screen showed the urgency, excess-share, and 90-day waste weights and stated that the estimate is rule-based, not trained machine learning. |
| Settings | PASS | Restaurant name and currency label changed and were restored. Restore Samples and Reset Local App Data both showed confirmation dialogs and returned the fictional sample data. |
| CSV export | PASS | Reports page downloaded `foodsave-inventory-valuation.csv` to the browser’s Downloads folder. |
| CSV import | PASS | Imported a one-row CSV (“CSV test carrots”, 4 kg); the inventory count rose from 18 to 19. |
| Persistence | PASS | The imported row remained after refreshing the browser. Restoring the fictional sample data removed the temporary row. |
| Daily/monthly charts | PASS | Dashboard switched from 14-day daily totals to six monthly totals (Jul–Dec), then returned to daily mode on reload. |
| Responsive layout | PASS | Reviewed the desktop layout at 1366×900 and the mobile layout at 390×844. Navigation collapsed to a menu on mobile; table overflow remained within the scrollable table area. |
| Final demo state | PASS | Reset returned the app to 18 ingredients, 20 consumption records, 15 historical waste records, default settings, and the dashboard. |

## Issues fixed during verification

- The first browser render exposed a missing React import. Added it and verified the dashboard rendered.
- UTC date formatting made “today” differ from the restaurant’s local date by one day. Switched date calculations to local calendar dates; the milk example now has exactly 2 days remaining.
- Added the requested monthly waste chart mode after the first review found only daily chart views.
- Reset now leaves a visible activity entry instead of an empty activity panel.
- Split the production bundle into vendor chunks; the final build completed without Vite’s large-chunk warning.

## Notes

- Sample restaurant data, suppliers, prices, consumption, and waste transactions are fictional.
- Sample historical waste rows do not deduct from the current stock count. New waste entries do.
- Data is persisted in browser `localStorage`; it is not synchronized or backed up to a server.
- CSV download was verified through the browser download event and generated filename. The report preview and CSV import row were also checked in the UI.
