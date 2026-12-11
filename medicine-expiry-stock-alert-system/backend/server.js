import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const PORT = Number(process.env.PORT || 5000);
const JWT_SECRET = process.env.JWT_SECRET || "development_secret_change_me";
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map(s => s.trim())
  .filter(Boolean);

app.set("trust proxy", 1);
app.use(
  cors({
    origin: allowedOrigins.length ? allowedOrigins : true,
    credentials: true
  })
);
app.use(express.json());

const categories = [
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

const defaultSettings = {
  pharmacyName: "MedStock Pharmacy",
  defaultMinStockLevel: 10,
  expiryWarningDays: 30,
  rowsPerPage: 10,
  lowStockAlertsEnabled: true,
  expiryAlertsEnabled: true
};

const adminSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  contactNumber: { type: String, default: "" },
  role: { type: String, default: "Inventory Administrator", trim: true },
  settings: {
    pharmacyName: { type: String, default: defaultSettings.pharmacyName },
    defaultMinStockLevel: { type: Number, min: 0, default: defaultSettings.defaultMinStockLevel },
    expiryWarningDays: { type: Number, min: 1, max: 365, default: defaultSettings.expiryWarningDays },
    rowsPerPage: { type: Number, min: 5, max: 100, default: defaultSettings.rowsPerPage },
    lowStockAlertsEnabled: { type: Boolean, default: true },
    expiryAlertsEnabled: { type: Boolean, default: true }
  }
}, { timestamps: true });

const medicineSchema = new mongoose.Schema({
  medicineName: { type: String, required: true, trim: true },
  medicineId: { type: String, required: true, unique: true, trim: true, uppercase: true },
  category: { type: String, required: true, enum: categories },
  medicineType: { type: String, default: "", trim: true },
  manufacturer: { type: String, default: "", trim: true },
  batchNumber: { type: String, default: "", trim: true },
  purchasePrice: { type: Number, min: 0, default: 0 },
  sellingPrice: { type: Number, min: 0, default: 0 },
  quantity: { type: Number, min: 0, default: 0 },
  minimumStockLevel: { type: Number, min: 0, default: 10 },
  unitOfMeasurement: { type: String, default: "Units", trim: true },
  manufacturingDate: { type: Date, required: true },
  expiryDate: { type: Date, required: true },
  supplierName: { type: String, default: "", trim: true },
  supplierContact: { type: String, default: "", trim: true },
  supplierAddress: { type: String, default: "", trim: true },
  storageInstructions: { type: String, default: "", trim: true },
  description: { type: String, default: "", trim: true }
}, { timestamps: true });

const transactionSchema = new mongoose.Schema({
  medicine: { type: mongoose.Schema.Types.ObjectId, ref: "Medicine", required: true },
  medicineName: String,
  batchNumber: { type: String, default: "" },
  transactionType: { type: String, enum: ["ADD", "REDUCE"], required: true },
  quantityChanged: { type: Number, required: true },
  previousQuantity: { type: Number, required: true },
  updatedQuantity: { type: Number, required: true },
  reference: { type: String, default: "", trim: true },
  notes: { type: String, default: "", trim: true },
  date: { type: Date, default: Date.now }
});

medicineSchema.index({ expiryDate: 1 });
medicineSchema.index({ category: 1 });
transactionSchema.index({ date: -1 });

const Admin = mongoose.model("Admin", adminSchema);
const Medicine = mongoose.model("Medicine", medicineSchema);
const StockTransaction = mongoose.model("StockTransaction", transactionSchema);

const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const auth = (req, res, next) => {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ message: "Please log in to continue." });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: "Your session has expired. Please log in again." });
  }
};

const expiryStatus = date => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(date);
  expiry.setHours(0, 0, 0, 0);
  const days = Math.ceil((expiry - today) / 86400000);
  if (days < 0) return { status: "EXPIRED", daysRemaining: days };
  if (days <= 30) return { status: "EXPIRING SOON", daysRemaining: days };
  return { status: "SAFE", daysRemaining: days };
};

const enrich = m => {
  const obj = m.toObject ? m.toObject() : m;
  const exp = expiryStatus(obj.expiryDate);
  const minLevel = Number(obj.minimumStockLevel ?? 10);
  const qty = Number(obj.quantity ?? 0);
  return {
    ...obj,
    ...exp,
    unitOfMeasurement: obj.unitOfMeasurement || "Units",
    stockStatus: qty <= minLevel ? "LOW STOCK" : "IN STOCK"
  };
};

const getMedicines = async () => Medicine.find().sort({ createdAt: -1 });

const sanitizeAdmin = a => ({
  id: a._id,
  _id: a._id,
  name: a.name,
  email: a.email,
  contactNumber: a.contactNumber || "",
  role: a.role || "Inventory Administrator",
  createdAt: a.createdAt,
  settings: { ...defaultSettings, ...(a.settings?.toObject ? a.settings.toObject() : a.settings || {}) }
});

const SORTABLE_FIELDS = new Set([
  "createdAt",
  "medicineName",
  "medicineId",
  "category",
  "quantity",
  "minimumStockLevel",
  "purchasePrice",
  "sellingPrice",
  "manufacturingDate",
  "expiryDate",
  "supplierName",
  "batchNumber"
]);

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected"
  });
});

app.post("/api/auth/register", asyncRoute(async (req, res) => {
  const { name, email, password, contactNumber, role } = req.body;
  if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
    return res.status(400).json({ message: "Name, valid email and a password of at least 6 characters are required." });
  }
  if (await Admin.findOne({ email: email.toLowerCase().trim() })) {
    return res.status(409).json({ message: "An account with this email already exists." });
  }
  const hashed = await bcrypt.hash(password, 12);
  const admin = await Admin.create({
    name,
    email,
    password: hashed,
    contactNumber: contactNumber || "",
    role: role?.trim() || "Inventory Administrator",
    settings: defaultSettings
  });
  const token = jwt.sign({ id: admin._id, email: admin.email }, JWT_SECRET, { expiresIn: "8h" });
  res.status(201).json({ token, admin: sanitizeAdmin(admin) });
}));

app.post("/api/auth/login", asyncRoute(async (req, res) => {
  const { email, password } = req.body;
  const admin = await Admin.findOne({ email: String(email || "").toLowerCase().trim() });
  if (!admin || !(await bcrypt.compare(password || "", admin.password))) {
    return res.status(401).json({ message: "Incorrect email or password." });
  }
  const token = jwt.sign({ id: admin._id, email: admin.email }, JWT_SECRET, { expiresIn: "8h" });
  res.json({ token, admin: sanitizeAdmin(admin) });
}));

app.get("/api/auth/me", auth, asyncRoute(async (req, res) => {
  const a = await Admin.findById(req.user.id).select("-password");
  if (!a) return res.status(404).json({ message: "Admin account not found." });
  res.json(sanitizeAdmin(a));
}));

app.put("/api/auth/profile", auth, asyncRoute(async (req, res) => {
  const { name, contactNumber, role } = req.body;
  if (!name?.trim()) return res.status(400).json({ message: "Full name is required." });
  const update = { name: name.trim(), contactNumber: contactNumber || "" };
  if (role !== undefined && String(role).trim()) update.role = String(role).trim();
  const a = await Admin.findByIdAndUpdate(req.user.id, update, { new: true, runValidators: true }).select("-password");
  if (!a) return res.status(404).json({ message: "Admin account not found." });
  res.json(sanitizeAdmin(a));
}));

app.put("/api/auth/password", auth, asyncRoute(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const a = await Admin.findById(req.user.id);
  if (!a || !(await bcrypt.compare(currentPassword || "", a.password))) {
    return res.status(400).json({ message: "Current password is incorrect." });
  }
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ message: "New password must contain at least 6 characters." });
  }
  a.password = await bcrypt.hash(newPassword, 12);
  await a.save();
  res.json({ message: "Password updated successfully." });
}));

app.get("/api/settings", auth, asyncRoute(async (req, res) => {
  const a = await Admin.findById(req.user.id).select("settings");
  if (!a) return res.status(404).json({ message: "Admin account not found." });
  res.json({ ...defaultSettings, ...(a.settings?.toObject ? a.settings.toObject() : a.settings || {}) });
}));

app.put("/api/settings", auth, asyncRoute(async (req, res) => {
  const incoming = req.body || {};
  const nextSettings = {
    pharmacyName: String(incoming.pharmacyName || defaultSettings.pharmacyName).trim(),
    defaultMinStockLevel: Math.max(0, Number(incoming.defaultMinStockLevel ?? defaultSettings.defaultMinStockLevel)),
    expiryWarningDays: Math.min(365, Math.max(1, Number(incoming.expiryWarningDays ?? defaultSettings.expiryWarningDays))),
    rowsPerPage: Math.min(100, Math.max(5, Number(incoming.rowsPerPage ?? defaultSettings.rowsPerPage))),
    lowStockAlertsEnabled: Boolean(incoming.lowStockAlertsEnabled ?? true),
    expiryAlertsEnabled: Boolean(incoming.expiryAlertsEnabled ?? true)
  };
  const a = await Admin.findByIdAndUpdate(
    req.user.id,
    { settings: nextSettings },
    { new: true, runValidators: true }
  ).select("settings");
  if (!a) return res.status(404).json({ message: "Admin account not found." });
  res.json({ ...defaultSettings, ...(a.settings?.toObject ? a.settings.toObject() : a.settings || {}) });
}));

app.get("/api/categories", auth, (req, res) => res.json(categories));

app.get("/api/medicines", auth, asyncRoute(async (req, res) => {
  const { search, category, expiry, stock, manufacturer, supplier, sort = "createdAt", order = "desc" } = req.query;
  const filter = {};
  if (category && category !== "all") filter.category = category;
  if (manufacturer) filter.manufacturer = { $regex: manufacturer, $options: "i" };
  if (supplier) filter.supplierName = { $regex: supplier, $options: "i" };
  if (search) {
    filter.$or = ["medicineName", "medicineId", "batchNumber", "manufacturer", "supplierName"].map(k => ({
      [k]: { $regex: search, $options: "i" }
    }));
  }
  const sortField = SORTABLE_FIELDS.has(sort) ? sort : "createdAt";
  const docs = await Medicine.find(filter).sort({ [sortField]: order === "asc" ? 1 : -1 });
  let rows = docs.map(enrich);
  if (expiry && expiry !== "all") {
    if (expiry === "EXPIRING_30") rows = rows.filter(m => m.daysRemaining >= 0 && m.daysRemaining <= 30);
    else if (expiry === "EXPIRING_60") rows = rows.filter(m => m.daysRemaining > 30 && m.daysRemaining <= 60);
    else if (expiry === "EXPIRING_90") rows = rows.filter(m => m.daysRemaining > 60 && m.daysRemaining <= 90);
    else rows = rows.filter(m => m.status === expiry);
  }
  if (stock && stock !== "all") rows = rows.filter(m => m.stockStatus === stock);
  res.json(rows);
}));

app.post("/api/medicines", auth, asyncRoute(async (req, res) => {
  const d = req.body;
  if (!d.medicineName?.trim() || !d.medicineId?.trim() || !categories.includes(d.category)) {
    return res.status(400).json({ message: "Medicine name, unique medicine ID and valid category are required." });
  }
  if (
    Number(d.quantity) < 0 ||
    Number(d.minimumStockLevel) < 0 ||
    Number(d.purchasePrice) < 0 ||
    Number(d.sellingPrice) < 0
  ) {
    return res.status(400).json({ message: "Quantity, stock level and prices cannot be negative." });
  }
  if (!d.manufacturingDate || !d.expiryDate || new Date(d.expiryDate) <= new Date(d.manufacturingDate)) {
    return res.status(400).json({ message: "Expiry date must be later than manufacturing date." });
  }
  const m = await Medicine.create(d);
  res.status(201).json(enrich(m));
}));

app.get("/api/medicines/:id", auth, asyncRoute(async (req, res) => {
  const m = await Medicine.findById(req.params.id);
  if (!m) return res.status(404).json({ message: "Medicine not found." });
  res.json(enrich(m));
}));

app.put("/api/medicines/:id", auth, asyncRoute(async (req, res) => {
  const d = req.body;
  const existing = await Medicine.findById(req.params.id);
  if (!existing) return res.status(404).json({ message: "Medicine not found." });

  const mfgDate = d.manufacturingDate ?? existing.manufacturingDate;
  const expDate = d.expiryDate ?? existing.expiryDate;
  if (new Date(expDate) <= new Date(mfgDate)) {
    return res.status(400).json({ message: "Expiry date must be later than manufacturing date." });
  }
  if (
    (d.quantity !== undefined && Number(d.quantity) < 0) ||
    (d.minimumStockLevel !== undefined && Number(d.minimumStockLevel) < 0) ||
    (d.purchasePrice !== undefined && Number(d.purchasePrice) < 0) ||
    (d.sellingPrice !== undefined && Number(d.sellingPrice) < 0)
  ) {
    return res.status(400).json({ message: "Quantity, stock level and prices cannot be negative." });
  }

  const m = await Medicine.findByIdAndUpdate(req.params.id, d, { new: true, runValidators: true });
  res.json(enrich(m));
}));

app.delete("/api/medicines/:id", auth, asyncRoute(async (req, res) => {
  const m = await Medicine.findByIdAndDelete(req.params.id);
  if (!m) return res.status(404).json({ message: "Medicine not found." });
  await StockTransaction.deleteMany({ medicine: m._id });
  res.json({ message: "Medicine deleted successfully." });
}));

app.post("/api/medicines/:id/stock", auth, asyncRoute(async (req, res) => {
  const { transactionType, quantity, date, reference, notes } = req.body;
  const amount = Number(quantity);
  if (!["ADD", "REDUCE"].includes(transactionType) || !Number.isInteger(amount) || amount <= 0) {
    return res.status(400).json({ message: "Choose add or reduce and enter a positive whole-number quantity." });
  }
  const m = await Medicine.findById(req.params.id);
  if (!m) return res.status(404).json({ message: "Medicine not found." });
  const previous = m.quantity;
  const updated = transactionType === "ADD" ? previous + amount : previous - amount;
  if (updated < 0) return res.status(400).json({ message: "Stock cannot become negative." });

  let txDate = new Date();
  if (date) {
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) {
      return res.status(400).json({ message: "Invalid transaction date." });
    }
    txDate = parsed;
  }

  m.quantity = updated;
  await m.save();
  const tx = await StockTransaction.create({
    medicine: m._id,
    medicineName: m.medicineName,
    batchNumber: m.batchNumber || "",
    transactionType,
    quantityChanged: amount,
    previousQuantity: previous,
    updatedQuantity: updated,
    reference: reference ? String(reference).trim() : "",
    notes: notes ? String(notes).trim() : "",
    date: txDate
  });
  res.json({ ...enrich(m), lastTransaction: tx });
}));

app.get("/api/medicines/:id/transactions", auth, asyncRoute(async (req, res) => {
  res.json(await StockTransaction.find({ medicine: req.params.id }).sort({ date: -1 }).limit(50));
}));

app.get("/api/transactions", auth, asyncRoute(async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 200, 1), 500);
  const { type, search, from, to } = req.query;
  const filter = {};
  if (type && ["ADD", "REDUCE"].includes(type)) filter.transactionType = type;
  if (search) {
    filter.$or = [
      { medicineName: { $regex: search, $options: "i" } },
      { batchNumber: { $regex: search, $options: "i" } },
      { reference: { $regex: search, $options: "i" } }
    ];
  }
  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
  }
  res.json(await StockTransaction.find(filter).sort({ date: -1 }).limit(limit).lean());
}));

app.get("/api/dashboard", auth, asyncRoute(async (req, res) => {
  const [docs, txList] = await Promise.all([
    getMedicines(),
    StockTransaction.find().sort({ date: -1 }).limit(500).lean()
  ]);
  const rows = docs.map(enrich);

  const counts = {
    totalMedicines: rows.length,
    totalStock: rows.filter(x => x.status !== "EXPIRED").reduce((s, x) => s + x.quantity, 0),
    totalAllUnits: rows.reduce((s, x) => s + x.quantity, 0),
    expired: rows.filter(x => x.status === "EXPIRED").length,
    nearingExpiry: rows.filter(x => x.status === "EXPIRING SOON").length,
    lowStock: rows.filter(x => x.stockStatus === "LOW STOCK").length,
    categories: new Set(rows.map(x => x.category)).size,
    inventoryValue: rows.reduce((s, x) => s + (Number(x.quantity || 0) * Number(x.purchasePrice || 0)), 0)
  };

  const categoryData = categories
    .map(c => ({
      label: c,
      value: rows.filter(x => x.category === c).length,
      units: rows.filter(x => x.category === c).reduce((s, x) => s + x.quantity, 0)
    }))
    .filter(x => x.value);

  const expiryBuckets = {
    expired: rows.filter(x => x.daysRemaining < 0).length,
    within30: rows.filter(x => x.daysRemaining >= 0 && x.daysRemaining <= 30).length,
    within60: rows.filter(x => x.daysRemaining > 30 && x.daysRemaining <= 60).length,
    within90: rows.filter(x => x.daysRemaining > 60 && x.daysRemaining <= 90).length,
    safe: rows.filter(x => x.daysRemaining > 90).length
  };

  // Build 6-month window for monthly stock movement and net stock trend from actual StockTransaction records
  const now = new Date();
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
    months.push({ key, label, stockIn: 0, stockOut: 0, transactions: 0 });
  }
  const monthMap = new Map(months.map(m => [m.key, m]));
  txList.forEach(t => {
    const d = new Date(t.date);
    if (Number.isNaN(d.getTime())) return;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const bucket = monthMap.get(key);
    if (!bucket) return;
    bucket.transactions += 1;
    if (t.transactionType === "ADD") bucket.stockIn += Number(t.quantityChanged || 0);
    else bucket.stockOut += Number(t.quantityChanged || 0);
  });

  // Reconstruct end-of-month stock trend backwards from current total units
  let runningStock = counts.totalAllUnits;
  const trendReversed = [];
  for (let i = months.length - 1; i >= 0; i--) {
    const m = months[i];
    trendReversed.push({ label: m.label, totalUnits: Math.max(0, runningStock), netChange: m.stockIn - m.stockOut });
    runningStock -= (m.stockIn - m.stockOut);
  }
  const stockTrends = trendReversed.reverse();

  const nearingExpiryList = rows
    .filter(x => x.status === "EXPIRING SOON")
    .sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate))
    .slice(0, 6);

  const lowStockList = rows
    .filter(x => x.stockStatus === "LOW STOCK")
    .sort((a, b) => (a.quantity - a.minimumStockLevel) - (b.quantity - b.minimumStockLevel))
    .slice(0, 6);

  res.json({
    counts,
    recent: rows.slice(0, 6),
    nearingExpiryList,
    lowStockList,
    recentTransactions: txList.slice(0, 6),
    categoryData,
    expiryBuckets,
    expiryData: [
      { label: "Expired", value: counts.expired },
      { label: "Expiring soon", value: counts.nearingExpiry },
      { label: "Safe", value: rows.filter(x => x.status === "SAFE").length }
    ],
    stockData: [
      { label: "Low stock", value: counts.lowStock },
      { label: "In stock", value: rows.filter(x => x.stockStatus === "IN STOCK").length }
    ],
    monthlyMovements: months,
    stockTrends
  });
}));

app.get("/api/alerts", auth, asyncRoute(async (req, res) => {
  const rows = (await getMedicines()).map(enrich);
  res.json({
    expired: rows.filter(x => x.status === "EXPIRED"),
    nearingExpiry: rows.filter(x => x.status === "EXPIRING SOON"),
    lowStock: rows.filter(x => x.stockStatus === "LOW STOCK")
  });
}));

app.get("/api/reports", auth, asyncRoute(async (req, res) => {
  const { category, from, to, type } = req.query;
  if (type === "movements") {
    const filter = {};
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = new Date(from);
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
    }
    return res.json(await StockTransaction.find(filter).sort({ date: -1 }).limit(500).lean());
  }
  let rows = (await getMedicines()).map(enrich);
  if (category && category !== "all") rows = rows.filter(x => x.category === category);
  if (from) rows = rows.filter(x => new Date(x.expiryDate) >= new Date(from));
  if (to) rows = rows.filter(x => new Date(x.expiryDate) <= new Date(to));
  if (type === "expired") rows = rows.filter(x => x.status === "EXPIRED");
  if (type === "near") rows = rows.filter(x => x.status === "EXPIRING SOON");
  if (type === "low") rows = rows.filter(x => x.stockStatus === "LOW STOCK");
  res.json(rows);
}));

app.use("/api", (req, res) => {
  res.status(404).json({ message: "API endpoint not found." });
});

app.use((err, req, res, next) => {
  console.error(err);
  if (err.type === "entity.parse.failed" || err instanceof SyntaxError) {
    return res.status(400).json({ message: "Invalid JSON request payload." });
  }
  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid record ID format." });
  }
  if (err.code === 11000) return res.status(409).json({ message: "Medicine ID/SKU or email already exists." });
  if (err.name === "ValidationError") {
    return res.status(400).json({ message: Object.values(err.errors).map(e => e.message).join(", ") });
  }
  res.status(500).json({ message: err.message || "Unexpected server error." });
});

async function start() {
  if (!process.env.MONGODB_URI) {
    console.warn("MONGODB_URI is not set. Copy .env.example to .env and configure MongoDB.");
  } else {
    try {
      await mongoose.connect(process.env.MONGODB_URI);
      console.log("Connected to MongoDB.");
    } catch (e) {
      console.error("MongoDB connection failed:", e.message);
    }
  }

  const distDir = path.resolve(__dirname, "../dist");
  const distIndex = path.join(distDir, "index.html");
  const isProd = process.env.NODE_ENV === "production";

  if (isProd && fs.existsSync(distIndex)) {
    app.use(express.static(distDir));
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api/")) return next();
      res.sendFile(distIndex);
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      configFile: false,
      root: path.resolve(__dirname, ".."),
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
    app.use(async (req, res, next) => {
      if (req.path.startsWith("/api/")) return next();
      try {
        const html = await vite.transformIndexHtml(
          req.originalUrl,
          await (await import("fs/promises")).readFile(path.resolve(__dirname, "../index.html"), "utf-8")
        );
        res.status(200).set({ "Content-Type": "text/html" }).end(html);
      } catch (e) {
        vite.ssrFixStacktrace(e);
        next(e);
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => console.log(`Medicine system running at http://localhost:${PORT}`));
}

start();
