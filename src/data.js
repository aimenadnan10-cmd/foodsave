const day = (offset) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

const ingredients = [
  ['Milk', 'Dairy', 10, 'L', 250, 2, 'DairyFresh Co.', 4, 1],
  ['Basmati rice', 'Grains', 20, 'kg', 420, 25, 'Punjab Grain House', 8, 2],
  ['Chicken breast', 'Meat', 14, 'kg', 980, 5, 'Farmgate Poultry', 6, 3],
  ['Tomatoes', 'Produce', 8, 'kg', 180, 3, 'Sabzi Mandi', 10, 2],
  ['Mozzarella', 'Dairy', 6, 'kg', 1_650, 9, 'DairyFresh Co.', 3, 1.2],
  ['Cooking oil', 'Pantry', 18, 'L', 580, 70, 'Metro Wholesale', 8, 1.5],
  ['Fresh cream', 'Dairy', 4, 'L', 890, -1, 'DairyFresh Co.', 4, 0.8],
  ['Spinach', 'Produce', 5, 'kg', 150, 0, 'Sabzi Mandi', 6, 1.5],
  ['All-purpose flour', 'Grains', 28, 'kg', 165, 45, 'Punjab Grain House', 10, 2],
  ['Yogurt', 'Dairy', 8, 'kg', 310, 4, 'DairyFresh Co.', 5, 1.5],
  ['Potatoes', 'Produce', 22, 'kg', 110, 35, 'Sabzi Mandi', 12, 2.5],
  ['Beef mince', 'Meat', 7, 'kg', 1_250, 6, 'Farmgate Poultry', 4, 1.3],
  ['Lemons', 'Produce', 12, 'kg', 320, 14, 'Sabzi Mandi', 5, 0.8],
  ['Cheddar', 'Dairy', 3, 'kg', 1_820, 18, 'DairyFresh Co.', 2, 0.6],
  ['Red onions', 'Produce', 16, 'kg', 135, 20, 'Sabzi Mandi', 8, 1.8],
  ['Pasta', 'Grains', 9, 'kg', 390, 28, 'Metro Wholesale', 4, 1],
  ['Bell peppers', 'Produce', 3, 'kg', 410, 5, 'Sabzi Mandi', 5, 1],
  ['Cooking chocolate', 'Pantry', 2, 'kg', 1_400, 60, 'Metro Wholesale', 1, 0.2],
];

export const sampleInventory = ingredients.map(([name, category, quantity, unit, price, expiry, supplier, min, daily], i) => ({
  id: `ing-${i + 1}`,
  name,
  category,
  quantity,
  unit,
  unitPrice: price,
  purchaseDate: day(-Math.min(20, 3 + i)),
  expirationDate: day(expiry),
  supplier,
  minStock: min,
  dailyConsumption: daily,
}));

const sampleWasteRows = [
  [0, 2, 'expired food', 5], [2, 1.5, 'preparation waste', 8], [3, 2, 'spoilage', 11],
  [6, 1, 'expired food', 14], [1, 3, 'overproduction', 17], [4, 0.8, 'customer leftovers', 20],
  [11, 1, 'spoilage', 24], [7, 1.2, 'expired food', 28], [0, 1, 'over-purchasing', 32],
  [12, 0.7, 'preparation waste', 36], [16, 0.5, 'spoilage', 41], [2, 0.9, 'customer leftovers', 46],
  [9, 1.4, 'expired food', 52], [3, 1.1, 'other', 58], [14, 0.8, 'overproduction', 66],
];

export const sampleWaste = sampleWasteRows.map(([ingredientIndex, quantity, reason, daysAgo], i) => {
  const item = sampleInventory[ingredientIndex];
  return {
    id: `waste-${i + 1}`,
    ingredientId: item.id,
    ingredientName: item.name,
    quantity,
    unit: item.unit,
    unitCost: item.unitPrice,
    date: day(-daysAgo),
    reason,
    note: 'Fictional historical sample record',
    deducted: false,
  };
});

const consumptionRows = [
  [0, 0.9], [1, 2.2], [2, 3.1], [3, 2.4], [4, 1.5], [5, 1.8], [8, 2.6], [9, 1.7], [10, 2.1], [11, 1.3],
  [12, 0.9], [13, 0.5], [14, 1.9], [15, 1.1], [16, 0.8], [17, 0.2], [0, 1.1], [1, 1.9], [2, 2.8], [3, 2.2],
];

export const sampleConsumption = consumptionRows.map(([ingredientIndex, quantity], i) => ({
  id: `cons-${i + 1}`,
  ingredientId: sampleInventory[ingredientIndex].id,
  ingredientName: sampleInventory[ingredientIndex].name,
  quantity,
  unit: sampleInventory[ingredientIndex].unit,
  date: day(-(i % 14)),
}));

export const initialSettings = { restaurantName: 'GreenBite Restaurant', currency: 'PKR', coverageDays: 7 };

export const wasteReasons = ['expired food', 'over-purchasing', 'spoilage', 'preparation waste', 'overproduction', 'customer leftovers', 'other'];
export const categories = ['Produce', 'Dairy', 'Meat', 'Grains', 'Pantry', 'Bakery', 'Seafood', 'Other'];

export const makeId = (prefix = 'item') => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
