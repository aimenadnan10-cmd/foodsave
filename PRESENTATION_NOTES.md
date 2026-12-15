# FoodSave — presentation notes

## Problem

Restaurants can lose money when ingredients expire, spoil, are over-purchased, or are prepared in excess. When stock, dates, and waste reasons are tracked separately, a kitchen may not see which items to use first or how much waste costs.

## Solution

FoodSave gives a restaurant one simple place to track ingredients, expiry dates, waste events, estimated financial loss, and suggested purchase quantities. It uses fictional GreenBite Restaurant data so the project can be demonstrated without connecting a real business account.

## Features to show

1. **Dashboard:** current inventory value, waste totals, expiry alerts, and daily/monthly waste views.
2. **Inventory:** ingredient quantity, unit price, supplier, minimum stock, and daily use; add, edit, delete, filter, and CSV tools.
3. **Expiration tracker:** an expired item, one expiring today, and near-term items with recommended actions.
4. **Food waste:** choose an ingredient and reason; FoodSave calculates cost and deducts stock. Editing and deleting a new record reconcile stock.
5. **Risk analysis:** each item shows expected use, potential excess, estimated loss, reasons, score, and a recommendation.
6. **Smart purchasing:** use a 7-day default (or change it) to compute target stock and suggested orders; expired stock is excluded.
7. **Insights and reports:** recommendations based on the sample records, filtered reports, and CSV downloads.
8. **Settings:** fictional sample restore, local reset, restaurant name, currency label, and order coverage.

## Business value

- Prioritize ingredients before they expire.
- Make stock value and waste cost visible.
- Use consumption-based suggestions as a starting point for order planning.
- Categorize waste reasons so a manager can investigate storage, preparation, or ordering habits.
- Keep a lightweight record without an external API or database.

The dashboard’s money amounts are generated from fictional sample prices; they are examples for the demo, not measured savings or verified business results.

## Likely teacher questions

**Is this a trained AI or machine-learning model?**  
No. “AI-powered” is the project title, but the current analysis is an explainable rules-based estimate. It uses expiry urgency, excess stock share, and recorded 90-day waste. The interface says this clearly.

**How is the example milk risk calculated?**  
Milk has 10 L in stock, uses 1 L/day, expires in 2 days, and costs PKR 250/L. Expected use is 2 L, potential excess is 8 L, and potential loss is PKR 2,000.

**How does purchasing work?**  
Target stock equals average daily use multiplied by desired coverage days. Suggested quantity is the positive difference between target and usable stock. Expired stock is not considered usable.

**Does recording waste change inventory?**  
Yes. A new waste event deducts the quantity. Editing it replaces the prior deduction with the new amount; deleting it returns the deducted amount. Fictional historical sample rows are explicitly marked and do not change the current count.

**Where is data stored?**  
In the current browser’s local storage. There is no backend, login, or cross-device sync. A production service would need server-side storage, authentication, backups, and access controls.

**Are the sample restaurant and records real?**  
No. GreenBite Restaurant, suppliers, prices, consumption, and waste records are fictional.

**Does changing currency convert values?**  
No. The currency setting changes the displayed label only. The fictional sample values are entered in PKR; no exchange-rate conversion is used.

## Presentation reminder

Call the risk and savings numbers estimates. Explain that a real restaurant should validate shelf-life handling, order sizes, and food-safety requirements before adopting recommendations.
