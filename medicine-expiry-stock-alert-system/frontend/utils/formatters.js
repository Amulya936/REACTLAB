export const CATEGORIES = [
  "Tablets",
  "Capsules",
  "Syrups",
  "Injections",
  "Ointments and Creams",
  "Drops",
  "Powders",
  "Medical Devices and Supplies",
  "Other"
];

export const MEDICINE_TYPES = [
  "Prescription",
  "Over-the-Counter (OTC)",
  "Generic",
  "Branded",
  "Controlled",
  "Cold Chain / Biological",
  "Consumable / Supply"
];

export const UNITS_OF_MEASUREMENT = [
  "Units",
  "Tablets",
  "Capsules",
  "Strips",
  "Bottles",
  "Vials",
  "Ampoules",
  "Tubes",
  "Boxes",
  "Packs",
  "Sachets"
];

export const STOCK_OUT_REASONS = [
  "Dispensed / Patient Issue",
  "Department / Ward Transfer",
  "Expired Stock Disposal",
  "Damaged / Spoiled",
  "Returned to Supplier",
  "Inventory Audit Adjustment"
];

export const BLANK_MEDICINE = {
  medicineName: "",
  medicineId: "",
  category: "Tablets",
  medicineType: "",
  manufacturer: "",
  batchNumber: "",
  purchasePrice: "",
  sellingPrice: "",
  quantity: "",
  minimumStockLevel: "10",
  unitOfMeasurement: "Units",
  manufacturingDate: "",
  expiryDate: "",
  supplierName: "",
  supplierContact: "",
  supplierAddress: "",
  storageInstructions: "",
  description: ""
};

export const formatMoney = n =>
  `₹${Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

export const formatDate = d => {
  if (!d) return "—";
  const parsed = new Date(d);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

export const formatDateInput = d => {
  if (!d) return "";
  const parsed = new Date(d);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
};

export const getTodayInput = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
};

export const getDaysRemaining = expiryDate => {
  if (!expiryDate) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(expiryDate);
  exp.setHours(0, 0, 0, 0);
  return Math.ceil((exp - today) / 86400000);
};

export const getExpiryBucket = daysRemaining => {
  if (daysRemaining < 0) return "expired";
  if (daysRemaining <= 30) return "within30";
  if (daysRemaining <= 60) return "within60";
  if (daysRemaining <= 90) return "within90";
  return "safe";
};

export const getDaysLabel = m => {
  const days = typeof m.daysRemaining === "number" ? m.daysRemaining : getDaysRemaining(m.expiryDate);
  if (days < 0) return `${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} overdue`;
  if (days === 0) return "Expires today";
  return `${days} day${days === 1 ? "" : "s"} left`;
};

export const errorText = e =>
  e?.response?.data?.message || e?.message || "Something went wrong. Please try again.";

export const downloadCsv = (rows, columns, filename = "medstock-report.csv") => {
  const header = columns.map(c => `"${String(c.label).replaceAll('"', '""')}"`).join(",");
  const lines = rows.map(row =>
    columns
      .map(c => {
        const val = typeof c.value === "function" ? c.value(row) : row[c.key];
        return `"${String(val ?? "").replaceAll('"', '""')}"`;
      })
      .join(",")
  );
  const csv = [header, ...lines].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
