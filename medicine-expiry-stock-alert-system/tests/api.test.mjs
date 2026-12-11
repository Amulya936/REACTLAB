import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import mongoose from "mongoose";
import "dotenv/config";

const TEST_PORT = 5058;
const BASE = `http://127.0.0.1:${TEST_PORT}`;

let serverProc;
let token;
let createdMedId;
const testEmail = `test_suite_${Date.now()}@medstock.test`;

async function request(path, { method = "GET", body, authToken, rawBody, headers = {} } = {}) {
  const reqHeaders = { ...headers };
  if (authToken) reqHeaders.Authorization = `Bearer ${authToken}`;
  let payload;
  if (rawBody !== undefined) {
    payload = rawBody;
    reqHeaders["Content-Type"] = "application/json";
  } else if (body !== undefined) {
    payload = JSON.stringify(body);
    reqHeaders["Content-Type"] = "application/json";
  }

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: reqHeaders,
    body: payload
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, headers: res.headers, data: json };
}

before(async () => {
  serverProc = spawn("node", ["backend/server.js"], {
    env: { ...process.env, PORT: String(TEST_PORT), NODE_ENV: "production" },
    stdio: ["ignore", "pipe", "pipe"]
  });

  for (let i = 0; i < 40; i++) {
    try {
      const { status, data } = await request("/api/health");
      if (status === 200 && data?.database === "connected") return;
    } catch {
      // Wait for server startup
    }
    await new Promise(r => setTimeout(r, 400));
  }
  throw new Error("Server failed to become healthy within timeout");
});

after(async () => {
  if (createdMedId && token) {
    await request(`/api/medicines/${createdMedId}`, { method: "DELETE", authToken: token }).catch(() => {});
  }
  if (process.env.MONGODB_URI) {
    await mongoose.connect(process.env.MONGODB_URI);
    await mongoose.connection.db.collection("admins").deleteOne({ email: testEmail });
    await mongoose.disconnect();
  }
  if (serverProc) serverProc.kill();
});

describe("MedStock Full-Stack API & Validation Suite", () => {
  it("serves health check, production SPA HTML, and CORS headers", async () => {
    const health = await request("/api/health", {
      headers: { Origin: "https://example.vercel.app" }
    });
    assert.equal(health.status, 200);
    assert.equal(health.data.status, "ok");
    assert.equal(health.data.database, "connected");
    assert.ok(health.headers.get("access-control-allow-origin"));

    const page = await request("/");
    assert.equal(page.status, 200);
    assert.match(String(page.data), /<div id="root"><\/div>/);
  });

  it("registers, prevents duplicate email, logs in, and protects private routes", async () => {
    const unauth = await request("/api/medicines");
    assert.equal(unauth.status, 401);

    const reg = await request("/api/auth/register", {
      method: "POST",
      body: {
        name: "Suite Admin",
        email: testEmail,
        password: "secret123",
        contactNumber: "9876543210"
      }
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.data.token);
    token = reg.data.token;

    const dup = await request("/api/auth/register", {
      method: "POST",
      body: { name: "Dup", email: testEmail, password: "secret123" }
    });
    assert.equal(dup.status, 409);

    const badLogin = await request("/api/auth/login", {
      method: "POST",
      body: { email: testEmail, password: "wrong" }
    });
    assert.equal(badLogin.status, 401);

    const login = await request("/api/auth/login", {
      method: "POST",
      body: { email: testEmail, password: "secret123" }
    });
    assert.equal(login.status, 200);
    assert.ok(login.data.token);
  });

  it("updates admin profile and persisted workspace settings", async () => {
    const prof = await request("/api/auth/profile", {
      method: "PUT",
      authToken: token,
      body: { name: "Updated Suite Admin", contactNumber: "9111122222", role: "Lead Pharmacist" }
    });
    assert.equal(prof.status, 200);
    assert.equal(prof.data.name, "Updated Suite Admin");
    assert.equal(prof.data.role, "Lead Pharmacist");

    const settings = await request("/api/settings", {
      method: "PUT",
      authToken: token,
      body: { pharmacyName: "City Care Pharmacy", defaultMinStockLevel: 15, rowsPerPage: 20 }
    });
    assert.equal(settings.status, 200);
    assert.equal(settings.data.pharmacyName, "City Care Pharmacy");
    assert.equal(settings.data.rowsPerPage, 20);
  });

  it("returns clean 400/404 errors for malformed JSON, invalid IDs, and unknown routes", async () => {
    const unknown = await request("/api/does-not-exist", { authToken: token });
    assert.equal(unknown.status, 404);

    const badId = await request("/api/medicines/not-a-valid-object-id", { authToken: token });
    assert.equal(badId.status, 400);

    const badJson = await request("/api/medicines", {
      method: "POST",
      authToken: token,
      rawBody: "{ invalid-json"
    });
    assert.equal(badJson.status, 400);
  });

  it("validates medicine dates and non-negative numbers, then performs CRUD", async () => {
    const badDate = await request("/api/medicines", {
      method: "POST",
      authToken: token,
      body: {
        medicineName: "Invalid Dates",
        medicineId: `INV-${Date.now()}`,
        category: "Tablets",
        quantity: 10,
        minimumStockLevel: 5,
        purchasePrice: 10,
        sellingPrice: 12,
        manufacturingDate: "2027-05-01",
        expiryDate: "2026-05-01"
      }
    });
    assert.equal(badDate.status, 400);

    const negQty = await request("/api/medicines", {
      method: "POST",
      authToken: token,
      body: {
        medicineName: "Negative Qty",
        medicineId: `NEG-${Date.now()}`,
        category: "Tablets",
        quantity: -5,
        minimumStockLevel: 5,
        purchasePrice: 10,
        sellingPrice: 12,
        manufacturingDate: "2026-01-01",
        expiryDate: "2027-01-01"
      }
    });
    assert.equal(negQty.status, 400);

    const soonExpiry = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
    const created = await request("/api/medicines", {
      method: "POST",
      authToken: token,
      body: {
        medicineName: "Cefixime 200mg",
        medicineId: `CEF-${Date.now()}`,
        category: "Tablets",
        medicineType: "Prescription",
        manufacturer: "Cipla",
        batchNumber: "B-TEST-1",
        purchasePrice: 40,
        sellingPrice: 65,
        quantity: 6,
        minimumStockLevel: 10,
        unitOfMeasurement: "Strips",
        manufacturingDate: "2026-01-01",
        expiryDate: soonExpiry,
        supplierName: "MedCare Distributors",
        supplierContact: "9811122334",
        supplierAddress: "Bengaluru"
      }
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.status, "EXPIRING SOON");
    assert.equal(created.data.stockStatus, "LOW STOCK");
    createdMedId = created.data._id;

    const list = await request(`/api/medicines?search=${encodeURIComponent("Cefixime")}`, {
      authToken: token
    });
    assert.equal(list.status, 200);
    assert.ok(list.data.some(m => m._id === createdMedId));
  });

  it("handles Stock In, Stock Out, negative stock protection, dashboard, and reports", async () => {
    const stockIn = await request(`/api/medicines/${createdMedId}/stock`, {
      method: "POST",
      authToken: token,
      body: { transactionType: "ADD", quantity: 14, reference: "PO-501" }
    });
    assert.equal(stockIn.status, 200);
    assert.equal(stockIn.data.quantity, 20);
    assert.equal(stockIn.data.stockStatus, "IN STOCK");

    const overReduce = await request(`/api/medicines/${createdMedId}/stock`, {
      method: "POST",
      authToken: token,
      body: { transactionType: "REDUCE", quantity: 100 }
    });
    assert.equal(overReduce.status, 400);

    const stockOut = await request(`/api/medicines/${createdMedId}/stock`, {
      method: "POST",
      authToken: token,
      body: { transactionType: "REDUCE", quantity: 5, reference: "Dispensed" }
    });
    assert.equal(stockOut.status, 200);
    assert.equal(stockOut.data.quantity, 15);

    const dash = await request("/api/dashboard", { authToken: token });
    assert.equal(dash.status, 200);
    assert.ok(Array.isArray(dash.data.monthlyMovements));
    assert.ok(Array.isArray(dash.data.stockTrends));
    assert.ok(dash.data.expiryBuckets);

    const txs = await request("/api/transactions", { authToken: token });
    assert.equal(txs.status, 200);
    assert.ok(txs.data.some(t => t.medicine === createdMedId));

    const rep = await request("/api/reports?type=movements", { authToken: token });
    assert.equal(rep.status, 200);
    assert.ok(Array.isArray(rep.data));

    const del = await request(`/api/medicines/${createdMedId}`, {
      method: "DELETE",
      authToken: token
    });
    assert.equal(del.status, 200);
    createdMedId = null;
  });
});
