import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@workspace/db/schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set");
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema });

async function seed() {
  console.log("🌱 Seeding database...");

  // Roles
  console.log("  → Inserting roles...");
  const [adminRole, pharmacistRole, cashierRole, managerRole] = await db
    .insert(schema.rolesTable)
    .values([
      { name: "admin", description: "Full system access" },
      { name: "pharmacist", description: "Medicines, inventory, prescriptions" },
      { name: "cashier", description: "POS, sales, payments" },
      { name: "store_manager", description: "Inventory, suppliers, purchases, reports" },
    ])
    .onConflictDoNothing()
    .returning();

  // Users (passwords are "password123" hashed with bcrypt rounds=10)
  // Hash: $2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi
  console.log("  → Inserting users...");
  if (adminRole) {
    await db
      .insert(schema.usersTable)
      .values([
        {
          roleId: adminRole.id,
          fullName: "System Admin",
          email: "admin@ethiopharm.et",
          phone: "+251911000001",
          passwordHash: "$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi",
          isActive: true,
        },
        ...(pharmacistRole ? [{
          roleId: pharmacistRole.id,
          fullName: "Abebe Bekele",
          email: "pharmacist@ethiopharm.et",
          phone: "+251911000002",
          passwordHash: "$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi",
          isActive: true,
        }] : []),
        ...(cashierRole ? [{
          roleId: cashierRole.id,
          fullName: "Tigist Haile",
          email: "cashier@ethiopharm.et",
          phone: "+251911000003",
          passwordHash: "$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi",
          isActive: true,
        }] : []),
        ...(managerRole ? [{
          roleId: managerRole.id,
          fullName: "Dawit Tadesse",
          email: "manager@ethiopharm.et",
          phone: "+251911000004",
          passwordHash: "$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi",
          isActive: true,
        }] : []),
      ])
      .onConflictDoNothing();
  }

  // Categories
  console.log("  → Inserting categories...");
  await db
    .insert(schema.categoriesTable)
    .values([
      { name: "Antibiotics", description: "Medicines that fight bacterial infections" },
      { name: "Analgesics", description: "Pain-relief medicines" },
      { name: "Antifungals", description: "Medicines that fight fungal infections" },
      { name: "Antiparasitics", description: "Medicines for parasitic infections (malaria, etc.)" },
      { name: "Antihypertensives", description: "Blood pressure medicines" },
      { name: "Antidiabetics", description: "Medicines for diabetes management" },
      { name: "Vitamins & Supplements", description: "Nutritional supplements" },
      { name: "Gastrointestinal", description: "Digestive system medicines" },
      { name: "Respiratory", description: "Medicines for respiratory conditions" },
      { name: "Dermatological", description: "Skin medicines and creams" },
      { name: "Ophthalmological", description: "Eye medicines and drops" },
      { name: "Vaccines", description: "Vaccines and immunization products" },
    ])
    .onConflictDoNothing();

  // Suppliers
  console.log("  → Inserting suppliers...");
  await db
    .insert(schema.suppliersTable)
    .values([
      {
        companyName: "EthioPharma Distributors PLC",
        contactPerson: "Yonas Alemu",
        phone: "+251111234567",
        email: "contact@ethiopharma.et",
        address: "Bole Sub City, Addis Ababa",
      },
      {
        companyName: "Addis Medicine Supply Co.",
        contactPerson: "Selamawit Girma",
        phone: "+251112345678",
        email: "info@addismeds.et",
        address: "Kirkos Sub City, Addis Ababa",
      },
      {
        companyName: "Nile Pharmaceuticals Import",
        contactPerson: "Bekele Worku",
        phone: "+251113456789",
        email: "sales@nilepharm.et",
        address: "Kolfe Keranyo, Addis Ababa",
      },
    ])
    .onConflictDoNothing();

  // Customers
  console.log("  → Inserting sample customers...");
  await db
    .insert(schema.customersTable)
    .values([
      { fullName: "Meron Tadesse", phone: "+251912345678", address: "Bole, Addis Ababa" },
      { fullName: "Solomon Kebede", phone: "+251923456789", address: "Piassa, Addis Ababa" },
      { fullName: "Hiwot Mekonnen", phone: "+251934567890", address: "Kazanchis, Addis Ababa" },
    ])
    .onConflictDoNothing();

  console.log("✅ Seed complete!");
  console.log("");
  console.log("Default login credentials (password: password123):");
  console.log("  Admin:      admin@ethiopharm.et");
  console.log("  Pharmacist: pharmacist@ethiopharm.et");
  console.log("  Cashier:    cashier@ethiopharm.et");
  console.log("  Manager:    manager@ethiopharm.et");

  await pool.end();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
