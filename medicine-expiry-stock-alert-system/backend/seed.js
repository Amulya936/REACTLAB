import "dotenv/config";
import mongoose from "mongoose";

const medicineSchema = new mongoose.Schema({
  medicineName: { type: String, required: true, trim: true },
  medicineId: { type: String, required: true, unique: true, trim: true, uppercase: true },
  category: { type: String, required: true },
  medicineType: { type: String, default: "" },
  manufacturer: { type: String, default: "" },
  batchNumber: { type: String, default: "" },
  purchasePrice: { type: Number, min: 0, default: 0 },
  sellingPrice: { type: Number, min: 0, default: 0 },
  quantity: { type: Number, min: 0, default: 0 },
  minimumStockLevel: { type: Number, min: 0, default: 10 },
  unitOfMeasurement: { type: String, default: "Units" },
  manufacturingDate: { type: Date, required: true },
  expiryDate: { type: Date, required: true },
  supplierName: { type: String, default: "" },
  supplierContact: { type: String, default: "" },
  supplierAddress: { type: String, default: "" },
  storageInstructions: { type: String, default: "" },
  description: { type: String, default: "" }
}, { timestamps: true });

const transactionSchema = new mongoose.Schema({
  medicine: { type: mongoose.Schema.Types.ObjectId, ref: "Medicine", required: true },
  medicineName: String,
  batchNumber: { type: String, default: "" },
  transactionType: { type: String, enum: ["ADD", "REDUCE"], required: true },
  quantityChanged: { type: Number, required: true },
  previousQuantity: { type: Number, required: true },
  updatedQuantity: { type: Number, required: true },
  reference: { type: String, default: "" },
  notes: { type: String, default: "" },
  date: { type: Date, default: Date.now }
});

const Medicine = mongoose.model("Medicine", medicineSchema);
const StockTransaction = mongoose.model("StockTransaction", transactionSchema);

const daysFromNow = days => new Date(Date.now() + days * 86400000);

async function runSeed() {
  if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI is required in .env to run the seed script.");
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);

  const existing = await Medicine.countDocuments();
  const force = process.argv.includes("--force");
  if (existing > 0 && !force) {
    console.log(`Database already has ${existing} medicine(s). Pass --force to insert sample records anyway.`);
    await mongoose.disconnect();
    return;
  }

  const samples = [
    {
      medicineName: "Paracetamol 650mg",
      medicineId: "MED-PARA-650",
      category: "Tablets",
      medicineType: "Over-the-Counter (OTC)",
      manufacturer: "GSK Pharmaceuticals",
      batchNumber: "BTH-2601A",
      purchasePrice: 18,
      sellingPrice: 28,
      quantity: 240,
      minimumStockLevel: 50,
      unitOfMeasurement: "Strips",
      manufacturingDate: daysFromNow(-180),
      expiryDate: daysFromNow(360),
      supplierName: "MedCare Distributors",
      supplierContact: "+91 98111 22334",
      supplierAddress: "Plot 14, Pharma Park, Bengaluru",
      storageInstructions: "Store below 25°C away from moisture.",
      description: "Antipyretic and analgesic tablets."
    },
    {
      medicineName: "Amoxicillin 500mg",
      medicineId: "MED-AMOX-500",
      category: "Capsules",
      medicineType: "Prescription",
      manufacturer: "Cipla Ltd.",
      batchNumber: "BTH-2602B",
      purchasePrice: 45,
      sellingPrice: 72,
      quantity: 12,
      minimumStockLevel: 25,
      unitOfMeasurement: "Strips",
      manufacturingDate: daysFromNow(-210),
      expiryDate: daysFromNow(18),
      supplierName: "MedCare Distributors",
      supplierContact: "+91 98111 22334",
      supplierAddress: "Plot 14, Pharma Park, Bengaluru",
      storageInstructions: "Store in a cool, dry place.",
      description: "Broad-spectrum antibiotic capsules."
    },
    {
      medicineName: "Insulin Glargine 100 IU/mL",
      medicineId: "MED-INSU-100",
      category: "Injections",
      medicineType: "Cold Chain / Biological",
      manufacturer: "Biocon Biologics",
      batchNumber: "BTH-2603C",
      purchasePrice: 420,
      sellingPrice: 540,
      quantity: 18,
      minimumStockLevel: 20,
      unitOfMeasurement: "Vials",
      manufacturingDate: daysFromNow(-120),
      expiryDate: daysFromNow(52),
      supplierName: "Apex ColdChain Pharma",
      supplierContact: "+91 98450 77889",
      supplierAddress: "22 Central Depot, Hyderabad",
      storageInstructions: "Refrigerate at 2°C to 8°C. Do not freeze.",
      description: "Long-acting basal insulin injection."
    },
    {
      medicineName: "Cough Relief Dextromethorphan Syrup",
      medicineId: "MED-SYRP-100",
      category: "Syrups",
      medicineType: "Over-the-Counter (OTC)",
      manufacturer: "Abbott Healthcare",
      batchNumber: "BTH-2509D",
      purchasePrice: 65,
      sellingPrice: 98,
      quantity: 14,
      minimumStockLevel: 15,
      unitOfMeasurement: "Bottles",
      manufacturingDate: daysFromNow(-400),
      expiryDate: daysFromNow(-12),
      supplierName: "LifeLine Medical Wholesale",
      supplierContact: "+91 99002 55110",
      supplierAddress: "88 Market Road, Chennai",
      storageInstructions: "Keep tightly closed below 30°C.",
      description: "Oral cough suppressant 100mL bottle."
    },
    {
      medicineName: "Mupirocin 2% Topical Ointment",
      medicineId: "MED-MUPI-020",
      category: "Ointments and Creams",
      medicineType: "Prescription",
      manufacturer: "Sun Pharma",
      batchNumber: "BTH-2604E",
      purchasePrice: 82,
      sellingPrice: 120,
      quantity: 64,
      minimumStockLevel: 15,
      unitOfMeasurement: "Tubes",
      manufacturingDate: daysFromNow(-90),
      expiryDate: daysFromNow(82),
      supplierName: "LifeLine Medical Wholesale",
      supplierContact: "+91 99002 55110",
      supplierAddress: "88 Market Road, Chennai",
      storageInstructions: "Store at room temperature.",
      description: "Topical antibacterial ointment 15g."
    },
    {
      medicineName: "Digital Infrared Thermometer",
      medicineId: "MED-DEV-THRM",
      category: "Medical Devices and Supplies",
      medicineType: "Consumable / Supply",
      manufacturer: "Omron Healthcare",
      batchNumber: "BTH-2605F",
      purchasePrice: 680,
      sellingPrice: 990,
      quantity: 35,
      minimumStockLevel: 10,
      unitOfMeasurement: "Units",
      manufacturingDate: daysFromNow(-60),
      expiryDate: daysFromNow(720),
      supplierName: "Apex ColdChain Pharma",
      supplierContact: "+91 98450 77889",
      supplierAddress: "22 Central Depot, Hyderabad",
      storageInstructions: "Keep dry and remove batteries during extended storage.",
      description: "Non-contact clinical thermometer."
    }
  ];

  let insertedCount = 0;
  for (const item of samples) {
    const exists = await Medicine.findOne({ medicineId: item.medicineId });
    if (exists) continue;
    const med = await Medicine.create(item);
    insertedCount++;
    await StockTransaction.create([
      {
        medicine: med._id,
        medicineName: med.medicineName,
        batchNumber: med.batchNumber,
        transactionType: "ADD",
        quantityChanged: item.quantity + 10,
        previousQuantity: 0,
        updatedQuantity: item.quantity + 10,
        reference: "Initial Opening Stock",
        date: daysFromNow(-30)
      },
      {
        medicine: med._id,
        medicineName: med.medicineName,
        batchNumber: med.batchNumber,
        transactionType: "REDUCE",
        quantityChanged: 10,
        previousQuantity: item.quantity + 10,
        updatedQuantity: item.quantity,
        reference: "Dispensed / Patient Issue",
        date: daysFromNow(-5)
      }
    ]);
  }

  console.log(`Seed completed: inserted ${insertedCount} sample medicine batches with transactions.`);
  await mongoose.disconnect();
}

runSeed().catch(err => {
  console.error("Seed failed:", err);
  process.exit(1);
});
