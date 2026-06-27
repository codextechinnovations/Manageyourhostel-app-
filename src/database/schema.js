import { db } from "./db";

export const createTables = () => {
  db.execSync(`
    PRAGMA foreign_keys = ON;

    -- ==============================
    -- ROOMS TABLE
    -- ==============================
    CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_number TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL,              -- single, double, triple
      capacity INTEGER NOT NULL,       -- 1,2,3
      rent_per_bed REAL NOT NULL,
      status TEXT DEFAULT 'vacant',    -- vacant / full
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- ==============================
    -- TENANTS TABLE
    -- ==============================
   CREATE TABLE IF NOT EXISTS tenants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,

  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  alt_phone TEXT,

  email TEXT,
  aadhaar TEXT,

  permanent_address TEXT,

  occupation TEXT,
  occupation_address TEXT,

  id_proof TEXT,

  room_id INTEGER,
  bed_number INTEGER,

  joining_date TEXT NOT NULL,

  rent REAL NOT NULL,
  deposit REAL DEFAULT 0,

  status TEXT DEFAULT 'active',

  created_at TEXT DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE SET NULL
);
    -- ==============================
    -- PAYMENTS TABLE
    -- ==============================
    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      month INTEGER NOT NULL,
      year INTEGER NOT NULL,
      payment_date TEXT NOT NULL,
      due_date TEXT,
      status TEXT DEFAULT 'paid',      -- paid / pending / late
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
    );

    -- ==============================
    -- EXPENSES TABLE
    -- ==============================
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT,
      expense_date TEXT NOT NULL,
      note TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- ==============================
    -- Hostel INFO TABLE (Future Ready)
    -- ==============================
    CREATE TABLE IF NOT EXISTS hostel_info (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      owner_name TEXT,
      phone TEXT,
      address TEXT
    );
     CREATE TABLE IF NOT EXISTS bank_accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hostel_name TEXT NOT NULL,
      ifsc_code TEXT,
      bank_name TEXT,
      bank_branch TEXT,
      account_number TEXT,
      upi_id TEXT,
      qr_code TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  
  `);

  console.log("All tables created successfully ✅");
};