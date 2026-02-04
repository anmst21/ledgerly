export interface Transaction {
  date: string;
  description: string;
  type: "DEBIT" | "CREDIT";
  debit: number;
  credit: number;
  category: string;
}

export interface MonthlyStats {
  totalSpent: number;
  totalReceived: number;
  net: number;
  transactionCount: number;
}

export interface CategoryBreakdown {
  name: string;
  value: number;
  color: string;
}

const CATEGORY_RULES: { pattern: RegExp; category: string }[] = [
  // Transport
  { pattern: /MTA NYCT|METRO|UBER|LYFT|TAXI|LIMEBIKE|CITIBIKE/i, category: "Transport" },
  // Food & Groceries
  { pattern: /MARKET|GROCERY|DELI|FARM|ORGANIC|FRESH GARDEN|HALAL NATURALS|FOOD BAZAAR|UNION MARKET|JERIKA|KEY FOOD|C.?TOWN|STOP.*SHOP|TRADER JOE|WHOLE FOODS|ALDI|WALMART|TARGET.*GROC/i, category: "Groceries" },
  // Restaurants & Dining
  { pattern: /RESTAURANT|GRILL|CAFE|COFFEE|DINER|BAGEL|MCDONALD|BURGER|PIZZA|TACO|SUSHI|THAI|CHINESE|RAMEN|DOORDASH|GRUBHUB|UBER.*EAT|SEAMLESS|HOUSE PARTY|SUNRISE SUNSET|VARENYK|LE PADDOCK|TWIN GRILL|TST |POPEYES|WENDY|CHIPOTLE|SUBWAY|DUNKIN|STARBUCK|CHICK.?FIL/i, category: "Dining" },
  // Bars & Liquor
  { pattern: /LIQUOR|BAR |BREWERY|WINE|BEER|CONVENIENCE.*BEER|GRAND CONVENIENCE/i, category: "Bars & Alcohol" },
  // Shopping
  { pattern: /AMAZON|EBAY|WALMART|TARGET|DOLLAR|SHEIN|ZARA|H&M|UNIQLO|MARSHALLS|TJ.?MAXX|ROSS|WALGREENS|CVS|SEPHORA|FLOWER|CANDY|TEN ICHI|MINIMART|ANDRIEL/i, category: "Shopping" },
  // Subscriptions & Digital
  { pattern: /APPLE COM|SPOTIFY|NETFLIX|HULU|DISNEY|YOUTUBE|GOOGLE|OPENAI|CHATGPT|SPLICE|PADDLE|GITHUB|MICROSOFT|ADOBE|NOTION|FIGMA|ANTHROPIC|VERCEL|AWS|DIGITAL.?OCEAN|HEROKU/i, category: "Subscriptions" },
  // Transfers & Payments
  { pattern: /ZELLE|VENMO|PAYPAL|CASH APP|TRANSFER|XFER|DIRECT DEP|DEPOSIT|ACH|WIRE/i, category: "Transfers" },
  // ATM / Cash
  { pattern: /WITHDRAW|ATM|CASH|DDA WITHDRAW/i, category: "Cash & ATM" },
  // Bills & Utilities
  { pattern: /ELECTRIC|GAS|WATER|INTERNET|PHONE|VERIZON|T.?MOBILE|AT&T|SPRINT|COMCAST|CON EDISON|NATIONAL GRID|SPECTRUM|OPTIMUM|MINT MOBILE/i, category: "Bills & Utilities" },
  // Rent & Housing
  { pattern: /RENT|LANDLORD|HOUSING|MORTGAGE|PROPERTY/i, category: "Rent & Housing" },
  // Donations
  { pattern: /DONAT|CHARITY|CHURCH|MOSQUE|TEMPLE|NONPROFIT|CEB DONATIONALERTS/i, category: "Donations" },
];

const PIE_COLORS = [
  "#6366f1", // indigo
  "#f43f5e", // rose
  "#10b981", // emerald
  "#f59e0b", // amber
  "#3b82f6", // blue
  "#8b5cf6", // violet
  "#ec4899", // pink
  "#14b8a6", // teal
  "#ef4444", // red
  "#84cc16", // lime
  "#06b6d4", // cyan
  "#a855f7", // purple
];

export function categorize(description: string): string {
  for (const rule of CATEGORY_RULES) {
    if (rule.pattern.test(description)) {
      return rule.category;
    }
  }
  return "Other";
}

export function parseCSVRow(row: Record<string, string>): Transaction {
  const debit = parseFloat(row["Debit"] || "0") || 0;
  const credit = parseFloat(row["Credit"] || "0") || 0;
  const description = (row["Description"] || "").trim();

  return {
    date: row["Date"],
    description,
    type: row["Transaction Type"] as "DEBIT" | "CREDIT",
    debit,
    credit,
    category: categorize(description),
  };
}

export function getMonths(transactions: Transaction[]): string[] {
  const months = new Set<string>();
  for (const t of transactions) {
    if (t.date) {
      months.add(t.date.substring(0, 7)); // "2025-01"
    }
  }
  return Array.from(months).sort().reverse();
}

export function filterByMonth(transactions: Transaction[], month: string): Transaction[] {
  return transactions.filter((t) => t.date?.startsWith(month));
}

export function computeStats(transactions: Transaction[]): MonthlyStats {
  let totalSpent = 0;
  let totalReceived = 0;

  for (const t of transactions) {
    totalSpent += t.debit;
    totalReceived += t.credit;
  }

  return {
    totalSpent: Math.round(totalSpent * 100) / 100,
    totalReceived: Math.round(totalReceived * 100) / 100,
    net: Math.round((totalReceived - totalSpent) * 100) / 100,
    transactionCount: transactions.length,
  };
}

export function computeCategoryBreakdown(transactions: Transaction[]): CategoryBreakdown[] {
  const map = new Map<string, number>();

  for (const t of transactions) {
    if (t.debit > 0) {
      map.set(t.category, (map.get(t.category) || 0) + t.debit);
    }
  }

  return Array.from(map.entries())
    .map(([name, value], i) => ({
      name,
      value: Math.round(value * 100) / 100,
      color: PIE_COLORS[i % PIE_COLORS.length],
    }))
    .sort((a, b) => b.value - a.value);
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

export function formatMonth(month: string): string {
  const [year, m] = month.split("-");
  const date = new Date(parseInt(year), parseInt(m) - 1);
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}
