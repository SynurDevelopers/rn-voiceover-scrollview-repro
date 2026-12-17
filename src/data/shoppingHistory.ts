// Fixed purchases stay independent of edits and resets on the live grocery list.
const prices = {
  'Hass Avocados': 450,
  'Baby Spinach': 320,
  'Vine Cherry Tomatoes': 390,
  'Free-Range Eggs': 680,
  'Natural Greek Yogurt': 550,
  'Barista Oat Milk': 420,
  'Sharp Aged Cheddar': 720,
  'Country Sourdough Loaf': 650,
  'Everything Bagels': 490,
  'Extra Virgin Olive Oil': 1290,
  'Bronze-Die Rigatoni': 360,
  'Crushed Plum Tomatoes': 250,
  'Wholegrain Rolled Oats': 380,
  'Medium Roast Coffee Beans': 1450,
};

type Product = keyof typeof prices;

export function formatPrice(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

function trip(day: number, store: string, products: Product[]) {
  const items = products.map((name) => ({ name, cents: prices[name] }));
  return {
    id: `dec-${String(day).padStart(2, '0')}`,
    date: `${day} December`,
    store,
    items,
    total: formatPrice(items.reduce((sum, item) => sum + item.cents, 0)),
  };
}

export const shoppingHistory = [
  trip(15, 'Market Square', Object.keys(prices) as Product[]),
  trip(14, 'Corner Bakery', ['Country Sourdough Loaf', 'Everything Bagels']),
  trip(13, 'Green Street Market', ['Baby Spinach', 'Hass Avocados', 'Vine Cherry Tomatoes']),
  trip(12, 'Morning Roasters', ['Medium Roast Coffee Beans', 'Barista Oat Milk']),
  trip(10, 'Market Square', ['Natural Greek Yogurt', 'Wholegrain Rolled Oats', 'Free-Range Eggs']),
  trip(9, 'The Pasta Shop', ['Bronze-Die Rigatoni', 'Crushed Plum Tomatoes', 'Extra Virgin Olive Oil']),
  trip(8, 'Corner Bakery', ['Everything Bagels', 'Sharp Aged Cheddar']),
  trip(7, 'Green Street Market', ['Free-Range Eggs', 'Baby Spinach', 'Vine Cherry Tomatoes']),
  trip(6, 'Market Square', ['Sharp Aged Cheddar', 'Country Sourdough Loaf', 'Hass Avocados']),
  trip(4, 'Morning Roasters', ['Barista Oat Milk', 'Medium Roast Coffee Beans']),
  trip(3, 'Corner Bakery', ['Everything Bagels', 'Country Sourdough Loaf']),
  trip(1, 'Market Square', Object.keys(prices) as Product[]),
];
