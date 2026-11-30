// Mock data for Smart Biz — a business management platform demo.
// All figures are in KES (Kenyan Shillings).

export const business = {
  name: "Juma Wholesale & Retail Co.",
  role: "wholesaler", // wholesaler | retailer | admin
  branch: "Garissa Main Store",
  plan: "Growth",
};

export const products = [
  { id: "P-001", name: "Rice — Pishori 25kg", category: "Grains", cost: 2400, price: 2850, qty: 42, reorderAt: 15, unit: "bag" },
  { id: "P-002", name: "Cooking Oil 20L", category: "Household", cost: 3600, price: 4100, qty: 8, reorderAt: 10, unit: "jerrycan" },
  { id: "P-003", name: "Sugar 50kg", category: "Grains", cost: 5800, price: 6400, qty: 0, reorderAt: 5, unit: "bag" },
  { id: "P-004", name: "Wheat Flour 2kg", category: "Grains", cost: 180, price: 230, qty: 210, reorderAt: 50, unit: "pack" },
  { id: "P-005", name: "Bar Soap (carton, 72pc)", category: "Household", cost: 2100, price: 2450, qty: 19, reorderAt: 12, unit: "carton" },
  { id: "P-006", name: "Tea Leaves 500g", category: "Beverages", cost: 240, price: 310, qty: 4, reorderAt: 20, unit: "pack" },
  { id: "P-007", name: "Maize Flour 2kg", category: "Grains", cost: 150, price: 190, qty: 88, reorderAt: 40, unit: "pack" },
  { id: "P-008", name: "Salt 1kg", category: "Household", cost: 40, price: 60, qty: 130, reorderAt: 30, unit: "pack" },
];

export const stockStatus = (p) => (p.qty === 0 ? "outofstock" : p.qty <= p.reorderAt ? "lowstock" : "instock");

export const customers = [
  { id: "C-01", name: "Fatuma Retail Shop", type: "Retailer", balance: 12400, terms: "Net 14" },
  { id: "C-02", name: "Al-Amin Mini Mart", type: "Retailer", balance: -3200, terms: "Net 7" },
  { id: "C-03", name: "Garissa Corner Store", type: "Retailer", balance: 28650, terms: "Net 30" },
  { id: "C-04", name: "Dahabshiil Supplies", type: "Supplier", balance: -15400, terms: "Net 30" },
  { id: "C-05", name: "Hodan Trading", type: "Retailer", balance: 0, terms: "Net 14" },
];

export const ledger = [
  { id: "L-2201", date: "2026-08-29", party: "Fatuma Retail Shop", type: "Sale", amount: 8600, status: "unpaid" },
  { id: "L-2200", date: "2026-08-29", party: "Al-Amin Mini Mart", type: "Payment received", amount: -3200, status: "paid" },
  { id: "L-2199", date: "2026-08-28", party: "Garissa Corner Store", type: "Sale", amount: 15200, status: "partial" },
  { id: "L-2198", date: "2026-08-27", party: "Dahabshiil Supplies", type: "Purchase", amount: 22000, status: "unpaid" },
  { id: "L-2197", date: "2026-08-26", party: "Hodan Trading", type: "Sale", amount: 6400, status: "paid" },
  { id: "L-2196", date: "2026-08-24", party: "Fatuma Retail Shop", type: "Sale", amount: 3800, status: "overdue" },
];

export const orders = [
  { id: "ORD-1042", customer: "Fatuma Retail Shop", items: 6, total: 18400, status: "pending", placed: "2026-08-30" },
  { id: "ORD-1041", customer: "Garissa Corner Store", items: 3, total: 9200, status: "approved", placed: "2026-08-30" },
  { id: "ORD-1040", customer: "Hodan Trading", items: 9, total: 26800, status: "intransit", placed: "2026-08-29" },
  { id: "ORD-1039", customer: "Al-Amin Mini Mart", items: 2, total: 4100, status: "delivered", placed: "2026-08-28" },
  { id: "ORD-1038", customer: "Fatuma Retail Shop", items: 4, total: 11200, status: "cancelled", placed: "2026-08-27" },
];

export const revenueTrend = [
  { label: "Mar", revenue: 182000, profit: 41000 },
  { label: "Apr", revenue: 201000, profit: 46000 },
  { label: "May", revenue: 194000, profit: 40000 },
  { label: "Jun", revenue: 228000, profit: 55000 },
  { label: "Jul", revenue: 246000, profit: 61000 },
  { label: "Aug", revenue: 268000, profit: 70000 },
];

export const topProducts = [
  { name: "Rice — Pishori 25kg", units: 312, revenue: 889200 },
  { name: "Wheat Flour 2kg", units: 1180, revenue: 271400 },
  { name: "Cooking Oil 20L", units: 96, revenue: 393600 },
  { name: "Maize Flour 2kg", units: 940, revenue: 178600 },
];

export const slowMovers = [
  { name: "Tea Leaves 500g", units: 14, daysSinceSale: 21 },
  { name: "Bar Soap (carton, 72pc)", units: 22, daysSinceSale: 12 },
];

export const recentActivity = [
  { id: 1, text: "Order ORD-1042 placed by Fatuma Retail Shop", time: "2h ago" },
  { id: 2, text: "Stock adjusted: Cooking Oil 20L −6 (damaged)", time: "5h ago" },
  { id: 3, text: "Payment of KES 3,200 recorded from Al-Amin Mini Mart", time: "1d ago" },
  { id: 4, text: "Invoice INV-0882 marked overdue", time: "1d ago" },
  { id: 5, text: "New product added: Salt 1kg", time: "2d ago" },
];

export const stockHistory = [
  { id: "H-01", product: "Cooking Oil 20L", change: -6, reason: "Damaged", date: "2026-08-30", by: "Amina" },
  { id: "H-02", product: "Rice — Pishori 25kg", change: 50, reason: "Restock", date: "2026-08-29", by: "Yusuf" },
  { id: "H-03", product: "Sugar 50kg", change: -20, reason: "Sold out", date: "2026-08-28", by: "System" },
  { id: "H-04", product: "Tea Leaves 500g", change: -2, reason: "Recount", date: "2026-08-25", by: "Amina" },
];

export const kpis = {
  revenueMonth: 268000,
  revenueDelta: 8.9,
  profitMonth: 70000,
  profitDelta: 14.7,
  outstandingDebt: 58650,
  lowStockCount: products.filter((p) => stockStatus(p) !== "instock").length,
};
