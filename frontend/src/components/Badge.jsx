const LABELS = {
  paid: "Paid",
  partial: "Partially paid",
  unpaid: "Unpaid",
  overdue: "Overdue",
  pending: "Pending",
  approved: "Approved",
  intransit: "In transit",
  delivered: "Delivered",
  confirmed: "Confirmed",
  rejected: "Rejected",
  cancelled: "Cancelled",
  instock: "In stock",
  lowstock: "Low stock",
  outofstock: "Out of stock",
  active: "Active",
  inactive: "Inactive",
  suspended: "Suspended",
  profit: "Profit",
  loss: "Loss",
};

export default function Badge({ status, children }) {
  return <span className={`badge badge-${status}`}>{children ?? LABELS[status] ?? status}</span>;
}
