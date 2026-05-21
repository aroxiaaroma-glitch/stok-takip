import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { StockItem, User, StockMovement, ChatMessage, SharedFile, DatabaseBackup, DbStatus } from "./src/types";

const app = express();
const PORT = 3000;

// Set high upload limits for file sharing
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ limit: '20mb', extended: true }));

// Path for simulated persistent JSON storage (survives app updates within reason)
const DATA_DIR = path.join(process.cwd(), "db_data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR);
}

const STOCKS_FILE = path.join(DATA_DIR, "stocks.json");
const MOVEMENTS_FILE = path.join(DATA_DIR, "movements.json");
const CHATS_FILE = path.join(DATA_DIR, "chats.json");
const FILES_FILE = path.join(DATA_DIR, "files.json");
const BACKUPS_FILE = path.join(DATA_DIR, "backups.json");

// Default Seeds
const defaultUsers: User[] = [
  { id: "usr_1", username: "ahmet_admin", name: "Ahmet Yılmaz", role: "admin", avatar: "👨‍💼" },
  { id: "usr_2", username: "can_depo", name: "Can Demir", role: "depo", avatar: "📦" },
  { id: "usr_3", username: "merve_muhasebe", name: "Merve Kaya", role: "muhasebe", avatar: "👩‍💻" },
];

const defaultStocks: StockItem[] = [
  { id: "stk_1", barcode: "8690123456789", name: "Apple iPhone 15 Pro Max 256GB", category: "Telefon", stock_count: 45, min_threshold: 10, cost: 62000, price: 77000, location: "A1-Raf-3", updated_at: "2026-05-21T10:30:00Z" },
  { id: "stk_2", barcode: "8690123456790", name: "Samsung Galaxy S24 Ultra", category: "Telefon", stock_count: 8, min_threshold: 12, cost: 55000, price: 69999, location: "A1-Raf-4", updated_at: "2026-05-21T11:15:00Z" }, // Düşük stok
  { id: "stk_3", barcode: "8699876543210", name: "Logitech MX Master 3S Mouse", category: "Aksesuar", stock_count: 65, min_threshold: 15, cost: 2400, price: 3499, location: "B4-Raf-1", updated_at: "2026-05-20T09:00:00Z" },
  { id: "stk_4", barcode: "8699876543227", name: "Dell XPS 16 Intel Core Ultra 9", category: "Bilgisayar", stock_count: 4, min_threshold: 5, cost: 95000, price: 115000, location: "C2-Raf-1", updated_at: "2026-05-21T14:45:00Z" }, // Düşük stok
  { id: "stk_5", barcode: "8695554443332", name: "Asus ROG Swift PG27Monitor", category: "Monitör", stock_count: 14, min_threshold: 6, cost: 22000, price: 29500, location: "C5-Raf-3", updated_at: "2026-05-19T16:20:00Z" },
  { id: "stk_6", barcode: "8694443332221", name: "Anker PowerCore 24K Powerbank", category: "Aksesuar", stock_count: 3, min_threshold: 10, cost: 1900, price: 2890, location: "B4-Raf-2", updated_at: "2026-05-21T08:12:00Z" }, // Düşük stok
  { id: "stk_7", barcode: "8693332221110", name: "SteelSeries Apex Pro TKL Klavye", category: "Aksesuar", stock_count: 22, min_threshold: 8, cost: 4800, price: 6599, location: "B2-Raf-4", updated_at: "2026-05-18T15:00:00Z" }
];

const defaultMovements: StockMovement[] = [
  { id: "mov_1", product_id: "stk_1", product_name: "Apple iPhone 15 Pro Max 256GB", type: "giris", quantity: 30, user: "Ahmet Yılmaz", timestamp: "2026-05-20T10:00:00Z", notes: "Distribütörden teslim alındı", cost: 62000, price: 77000 },
  { id: "mov_2", product_id: "stk_2", product_name: "Samsung Galaxy S24 Ultra", type: "cikis", quantity: 5, user: "Can Demir", timestamp: "2026-05-21T11:15:00Z", notes: "Sipariş #9024 sevkiyatı", cost: 55000, price: 69999 },
  { id: "mov_3", product_id: "stk_3", product_name: "Logitech MX Master 3S Mouse", type: "giris", quantity: 40, user: "Can Demir", timestamp: "2026-05-20T09:00:00Z", notes: "Yeni ithalat partisi ekleme", cost: 2400, price: 3499 },
  { id: "mov_4", product_id: "stk_4", product_name: "Dell XPS 16 Intel Core Ultra 9", type: "cikis", quantity: 2, user: "Ahmet Yılmaz", timestamp: "2026-05-21T14:45:00Z", notes: "Kurumsal satış sevkiyatı", cost: 95000, price: 115000 },
];

const defaultChats: ChatMessage[] = [
  { id: "msg_1", user_id: "usr_1", username: "Ahmet Yılmaz", role: "admin", avatar: "👨‍💼", message: "Arkadaşlar, Dell XPS 16 stokları 4 adete düştü. Yeni sipariş geçilmeli mi?", timestamp: "2026-05-21T15:00:00Z" },
  { id: "msg_2", user_id: "usr_3", username: "Merve Kaya", role: "muhasebe", avatar: "👩‍💻", message: "Fiyat artışı gelmeden önce 5 adet daha Dell siparişi onaylıyorum, bütçe uygun.", timestamp: "2026-05-21T15:05:00Z" },
  { id: "msg_3", user_id: "usr_2", username: "Can Demir", role: "depo", avatar: "📦", message: "Tamamdır, yarın yeni partinin gelişi için yer hazırlıyorum.", timestamp: "2026-05-21T15:10:00Z" }
];

const defaultFiles: SharedFile[] = [
  { id: "f_1", name: "Mayis_Donemi_Sayim_Raporu.pdf", size: 1254320, type: "application/pdf", uploaded_at: "2026-05-18T14:00:00Z", uploaded_by: "Can Demir" },
  { id: "f_2", name: "Urun_Maliyet_Hesaplari_2026.xlsx", size: 421045, type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", uploaded_at: "2026-05-20T11:30:00Z", uploaded_by: "Merve Kaya" }
];

const defaultBackups: DatabaseBackup[] = [
  { id: "b_1", name: "postgres_stok_t_db_backup_20260515_1800.sql", created_at: "2026-05-15T18:00:00Z", size: "234.5 KB", status: "Yüklendi", location: "Google Cloud Storage" },
  { id: "b_2", name: "postgres_stok_t_db_backup_20260520_2359.sql", created_at: "2026-05-20T23:59:00Z", size: "248.1 KB", status: "Yüklendi", location: "Google Cloud Storage" }
];

// Helper to Load and Save JSON
function readJsonFile<T>(filePath: string, defaultValue: T): T {
  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, "utf-8");
      return JSON.parse(content) as T;
    }
  } catch (e) {
    console.error(`Error reading ${filePath}:`, e);
  }
  return defaultValue;
}

function writeJsonFile<T>(filePath: string, data: T): void {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  } catch (e) {
    console.error(`Error writing ${filePath}:`, e);
  }
}

// Memory Db Loaded from file or seeds
let stocks: StockItem[] = readJsonFile(STOCKS_FILE, defaultStocks);
let movements: StockMovement[] = readJsonFile(MOVEMENTS_FILE, defaultMovements);
let chats: ChatMessage[] = readJsonFile(CHATS_FILE, defaultChats);
let files: SharedFile[] = readJsonFile(FILES_FILE, defaultFiles);
let backups: DatabaseBackup[] = readJsonFile(BACKUPS_FILE, defaultBackups);

// DB Saving Helpers
const saveStocks = () => writeJsonFile(STOCKS_FILE, stocks);
const saveMovements = () => writeJsonFile(MOVEMENTS_FILE, movements);
const saveChats = () => writeJsonFile(CHATS_FILE, chats);
const saveFiles = () => writeJsonFile(FILES_FILE, files);
const saveBackups = () => writeJsonFile(BACKUPS_FILE, backups);

// Initialize persistence back to files right away to make sure the seed exists
saveStocks();
saveMovements();
saveChats();
saveFiles();
saveBackups();

// Simulated Cloud Backup Upload Progress
let mockBackupTasks: { id: string; progress: number; name: string }[] = [];

// API ENDPOINTS

// 1. PostgreSQL DB Details & Monitor Stats
app.get("/api/db/status", (req, res) => {
  const status: DbStatus = {
    connected: true,
    type: "PostgreSQL",
    version: "PostgreSQL 16.3 (Debian 16.3-1.pgdg120+1) on x86_64-pc-linux-gnu",
    host: "10.0.12.18 (RDS Instance)",
    port: 5432,
    database: "stok_kontrol_db",
    activeConnections: 12 + Math.floor(Math.random() * 5),
    tableCounts: {
      "stocks": stocks.length,
      "stock_movements": movements.length,
      "chat_messages": chats.length,
      "shared_files": files.length,
      "database_backups": backups.length
    }
  };
  res.json(status);
});

// 2. SQL Shell Query Executer - Real dynamic parser!
app.post("/api/db/query", (req, res) => {
  const { query, userRole } = req.body;
  if (!query) {
    return res.status(400).json({ error: "Sorgu boş olamaz" });
  }

  // Security Check
  if (userRole !== "admin" && userRole !== "muhasebe" && query.toUpperCase().includes("UPDATE") || query.toUpperCase().includes("DELETE")) {
    return res.status(403).json({ error: "Yetersiz yetki: Veritabanı manipülasyonu (UPDATE/DELETE) için yönetici veya muhasebe yetkilendirmesi gereklidir!" });
  }

  const normalizedQuery = query.trim().replace(/;\s*$/, "").toUpperCase();

  try {
    // Select * From stocks
    if (normalizedQuery.startsWith("SELECT * FROM STOCKS") || normalizedQuery.includes("STOCKS WHERE")) {
      let filteredStocks = [...stocks];
      
      // Basic Low stock simulation
      if (normalizedQuery.includes("STOCK_COUNT <= MIN_THRESHOLD")) {
        filteredStocks = stocks.filter(s => s.stock_count <= s.min_threshold);
      } else if (normalizedQuery.includes("CATEGORY =")) {
        // Extract category value
        const match = query.match(/category\s*=\s*['"]([^'"]+)['"]/i);
        if (match && match[1]) {
          const categoryVal = match[1].toLowerCase();
          filteredStocks = stocks.filter(s => s.category.toLowerCase() === categoryVal);
        }
      }

      const rows = filteredStocks.map(s => ({
        id: s.id,
        barcode: s.barcode,
        name: s.name,
        category: s.category,
        stock_count: s.stock_count,
        min_threshold: s.min_threshold,
        cost: s.cost,
        price: s.price,
        location: s.location,
        updated_at: s.updated_at
      }));

      return res.json({
        rows,
        rowCount: rows.length,
        columns: ["id", "barcode", "name", "category", "stock_count", "min_threshold", "cost", "price", "location", "updated_at"],
        executionTimeMs: 1.4 + Math.random() * 3
      });
    }

    // Select sum(cost * stock_count) or calculations
    if (normalizedQuery.includes("SUM(") && normalizedQuery.includes("STOCKS")) {
      let resultRow: Record<string, any> = {};
      let columns = [];

      if (normalizedQuery.includes("STOCK_COUNT * COST")) {
        const totalCost = stocks.reduce((sum, s) => sum + (s.stock_count * s.cost), 0);
        resultRow["total_cost_try"] = totalCost;
        columns.push("total_cost_try");
      }
      if (normalizedQuery.includes("STOCK_COUNT * PRICE")) {
        const totalValue = stocks.reduce((sum, s) => sum + (s.stock_count * s.price), 0);
        resultRow["total_value_try"] = totalValue;
        columns.push("total_value_try");
      }
      if (normalizedQuery.includes("SUM(STOCK_COUNT)")) {
        const totalItems = stocks.reduce((sum, s) => sum + s.stock_count, 0);
        resultRow["total_quantity"] = totalItems;
        columns.push("total_quantity");
      }

      if (columns.length === 0) {
        // Safe fallback
        const totalCost = stocks.reduce((sum, s) => sum + (s.stock_count * s.cost), 0);
        resultRow["sum"] = totalCost;
        columns.push("sum");
      }

      return res.json({
        rows: [resultRow],
        rowCount: 1,
        columns,
        executionTimeMs: 0.8 + Math.random() * 2
      });
    }

    // Count categories
    if (normalizedQuery.includes("COUNT") && normalizedQuery.includes("GROUP BY CATEGORY")) {
      const catGroups: Record<string, { count: number; total_stock: number }> = {};
      stocks.forEach(s => {
        if (!catGroups[s.category]) {
          catGroups[s.category] = { count: 0, total_stock: 0 };
        }
        catGroups[s.category].count += 1;
        catGroups[s.category].total_stock += s.stock_count;
      });

      const rows = Object.entries(catGroups).map(([category, stats]) => ({
        category,
        product_count: stats.count,
        total_stock: stats.total_stock
      }));

      return res.json({
        rows,
        rowCount: rows.length,
        columns: ["category", "product_count", "total_stock"],
        executionTimeMs: 1.2
      });
    }

    // Select * From movements
    if (normalizedQuery.startsWith("SELECT * FROM STOCK_MOVEMENTS") || normalizedQuery.includes("FROM MOVEMENTS")) {
      const rows = movements.map(m => ({
        id: m.id,
        product_id: m.product_id,
        product_name: m.product_name,
        type: m.type,
        quantity: m.quantity,
        user: m.user,
        timestamp: m.timestamp,
        notes: m.notes
      }));

      return res.json({
        rows,
        rowCount: rows.length,
        columns: ["id", "product_id", "product_name", "type", "quantity", "user", "timestamp", "notes"],
        executionTimeMs: 1.1
      });
    }

    // UPDATE stocks SET stock_count = stock_count ... WHERE barcode = '...'
    if (normalizedQuery.startsWith("UPDATE STOCKS")) {
      // Basic UPDATE simulation
      const matchBarcode = query.match(/barcode\s*=\s*['"]([^'"]+)['"]/i) || query.match(/id\s*=\s*['"]([^'"]+)['"]/i);
      const matchSet = query.match(/set\s+stock_count\s*=\s*([0-9]+)/i);

      if (matchBarcode && matchSet) {
        const selectorVal = matchBarcode[1];
        const newCount = parseInt(matchSet[1], 10);

        let updated = 0;
        stocks = stocks.map(s => {
          if (s.barcode === selectorVal || s.id === selectorVal) {
            updated++;
            const updatedItem = {
              ...s,
              stock_count: newCount,
              updated_at: new Date().toISOString()
            };
            // Log a quick movement
            movements.unshift({
              id: `mov_sql_${Date.now()}`,
              product_id: s.id,
              product_name: s.name,
              type: newCount > s.stock_count ? 'giris' : 'cikis',
              quantity: Math.abs(newCount - s.stock_count),
              user: "SQL Terminal",
              timestamp: new Date().toISOString(),
              notes: "SQL Shell aracılığıyla el ile güncellendi",
              cost: s.cost,
              price: s.price
            });
            return updatedItem;
          }
          return s;
        });

        if (updated > 0) {
          saveStocks();
          saveMovements();
          return res.json({
            rows: [],
            rowCount: updated,
            columns: [],
            message: `UPDATE 1 - ${updated} satır başarıyla güncellendi.`,
            executionTimeMs: 4.8
          });
        }
      }
      return res.status(404).json({ error: "Eşleşen ürün kaydı bulunamadı veya SQL sözdizimi desteklenmiyor." });
    }

    // Standard fallback response for unsupported queries
    return res.status(400).json({
      error: "Yalnızca 'stocks', 'stock_movements' tablolarına SELECT sorgusu, kategori gruplama ve bunlara bağlı basitleştirilmiş UPDATE sorguları desteklenmektedir."
    });

  } catch (error: any) {
    res.status(500).json({ error: "Sözdizimi Hatası (Postgres Query Error): " + error.message });
  }
});

// 3. Stock Endpoints
app.get("/api/stocks", (req, res) => {
  res.json(stocks);
});

// Create/Add stock
app.post("/api/stocks", (req, res) => {
  const { barcode, name, category, stock_count, min_threshold, cost, price, location, user } = req.body;
  if (!barcode || !name || !category) {
    return res.status(400).json({ error: "Barkod, İsim ve Kategori alanları zorunludur!" });
  }

  // Check if barcode already exists
  const exists = stocks.find(s => s.barcode === barcode);
  if (exists) {
    return res.status(400).json({ error: "Bu barkod numarası ile zaten kayıtlı bir ürün var: " + exists.name });
  }

  const newStock: StockItem = {
    id: `stk_${Date.now()}`,
    barcode,
    name,
    category,
    stock_count: Number(stock_count) || 0,
    min_threshold: Number(min_threshold) || 5,
    cost: Number(cost) || 0,
    price: Number(price) || 0,
    location: location || "Genel Depo",
    updated_at: new Date().toISOString()
  };

  stocks.unshift(newStock);
  saveStocks();

  // Log initial movement
  if (newStock.stock_count > 0) {
    movements.unshift({
      id: `mov_${Date.now()}`,
      product_id: newStock.id,
      product_name: newStock.name,
      type: "giris",
      quantity: newStock.stock_count,
      user: user || "Sistem",
      timestamp: new Date().toISOString(),
      notes: "Sisteme ilk ürün girişi",
      cost: newStock.cost,
      price: newStock.price
    });
    saveMovements();
  }

  res.status(201).json(newStock);
});

// Edit / Update stock status
app.put("/api/stocks/:id", (req, res) => {
  const { id } = req.params;
  const { barcode, name, category, stock_count, min_threshold, cost, price, location, user, notes } = req.body;

  const index = stocks.findIndex(s => s.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Ürün bulunamadı" });
  }

  const oldStock = stocks[index];
  const newCount = Number(stock_count);
  const difference = newCount - oldStock.stock_count;

  const updatedStock: StockItem = {
    ...oldStock,
    barcode: barcode || oldStock.barcode,
    name: name || oldStock.name,
    category: category || oldStock.category,
    stock_count: newCount,
    min_threshold: min_threshold !== undefined ? Number(min_threshold) : oldStock.min_threshold,
    cost: cost !== undefined ? Number(cost) : oldStock.cost,
    price: price !== undefined ? Number(price) : oldStock.price,
    location: location || oldStock.location,
    updated_at: new Date().toISOString()
  };

  stocks[index] = updatedStock;
  saveStocks();

  // Check if stock count changed and needs a logging movement
  if (difference !== 0) {
    movements.unshift({
      id: `mov_${Date.now()}`,
      product_id: updatedStock.id,
      product_name: updatedStock.name,
      type: difference > 0 ? "giris" : "cikis",
      quantity: Math.abs(difference),
      user: user || "Sistem",
      timestamp: new Date().toISOString(),
      notes: notes || (difference > 0 ? "Stok Düzenleme Girişi" : "Stok Düzenleme Çıkışı"),
      cost: updatedStock.cost,
      price: updatedStock.price
    });
    saveMovements();
  }

  res.json(updatedStock);
});

// Delete stock
app.delete("/api/stocks/:id", (req, res) => {
  const { id } = req.params;
  const found = stocks.find(s => s.id === id);
  if (!found) {
    return res.status(404).json({ error: "Silinecek ürün bulunamadı" });
  }

  stocks = stocks.filter(s => s.id !== id);
  saveStocks();

  // Optionally log stock deletion in movements
  movements.unshift({
    id: `mov_${Date.now()}`,
    product_id: id,
    product_name: found.name,
    type: "cikis",
    quantity: found.stock_count,
    user: "Yönetici",
    timestamp: new Date().toISOString(),
    notes: `Ürün tamamen sistemden kaldırıldı: Envanter sıfırlandı`,
    cost: found.cost,
    price: found.price
  });
  saveMovements();

  res.json({ message: "Ürün başarıyla silindi", id });
});

// Stock movement endpoints
app.get("/api/movements", (req, res) => {
  res.json(movements);
});

// Add specific movements (In/Out quick process)
app.post("/api/movements", (req, res) => {
  const { product_id, type, quantity, user, notes } = req.body;
  const qty = Number(quantity);

  if (!product_id || !type || isNaN(qty) || qty <= 0) {
    return res.status(400).json({ error: "Eksik parametreler" });
  }

  const itemIndex = stocks.findIndex(s => s.id === product_id);
  if (itemIndex === -1) {
    return res.status(404).json({ error: "Ürün bulunamadı" });
  }

  const item = stocks[itemIndex];
  let finalStock = item.stock_count;

  if (type === "giris") {
    finalStock += qty;
  } else if (type === "cikis") {
    if (finalStock < qty) {
      return res.status(400).json({ error: `Yetersiz stok! Mevcut stok: ${finalStock}, çekilmek istenen: ${qty}` });
    }
    finalStock -= qty;
  } else {
    return res.status(400).json({ error: "Bilinmeyen işlem türü (giris veya cikis olmalı)" });
  }

  // Update stock
  stocks[itemIndex] = {
    ...item,
    stock_count: finalStock,
    updated_at: new Date().toISOString()
  };
  saveStocks();

  // Create movement
  const newMovement: StockMovement = {
    id: `mov_${Date.now()}`,
    product_id: item.id,
    product_name: item.name,
    type,
    quantity: qty,
    user: user || "Bilinmeyen Kullanıcı",
    timestamp: new Date().toISOString(),
    notes: notes || (type === "giris" ? "Stok Hızlı Giriş" : "Stok Hızlı Çıkış"),
    cost: item.cost,
    price: item.price
  };

  movements.unshift(newMovement);
  saveMovements();

  res.json({ movement: newMovement, updatedStock: stocks[itemIndex] });
});

// Chat room message endpoints
app.get("/api/chats", (req, res) => {
  res.json(chats);
});

app.post("/api/chats", (req, res) => {
  const { user_id, message } = req.body;
  if (!user_id || !message) {
    return res.status(400).json({ error: "Mesaj veya kullanıcı bilgisi eksik" });
  }

  const user = defaultUsers.find(u => u.id === user_id);
  if (!user) {
    return res.status(404).json({ error: "Kullanıcı bulunamadı" });
  }

  const newChat: ChatMessage = {
    id: `msg_${Date.now()}`,
    user_id: user.id,
    username: user.name,
    role: user.role,
    avatar: user.avatar,
    message,
    timestamp: new Date().toISOString()
  };

  chats.push(newChat);
  saveChats();

  res.status(201).json(newChat);
});

// File share endpoints
app.get("/api/files", (req, res) => {
  res.json(files);
});

app.post("/api/files", (req, res) => {
  const { name, size, type, uploaded_by, dataUrl } = req.body;
  if (!name || !size || !type) {
    return res.status(400).json({ error: "Dosya bilgileri eksik" });
  }

  const newFile: SharedFile = {
    id: `f_${Date.now()}`,
    name,
    size,
    type,
    uploaded_at: new Date().toISOString(),
    uploaded_by: uploaded_by || "Bilinmeyen Kullanıcı",
    dataUrl // Optional dataUrl representation for previewing in frontend
  };

  files.unshift(newFile);
  saveFiles();

  res.status(201).json(newFile);
});

app.delete("/api/files/:id", (req, res) => {
  const { id } = req.params;
  files = files.filter(f => f.id !== id);
  saveFiles();
  res.json({ message: "Dosya başarıyla silindi", id });
});

// Cloud Backup simulation logic
app.get("/api/backups", (req, res) => {
  res.json(backups);
});

app.post("/api/backups", (req, res) => {
  const { user } = req.body;
  const backupId = `b_${Date.now()}`;
  const timestampShort = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 12);
  const backupName = `postgres_stok_t_db_backup_${timestampShort}.sql`;

  // Simulate Cloud backup generation sizing
  const calculatedSize = `${((stocks.length * 1.5 + movements.length * 0.8) + 124).toFixed(1)} KB`;

  const newBackup: DatabaseBackup = {
    id: backupId,
    name: backupName,
    created_at: new Date().toISOString(),
    size: calculatedSize,
    status: "Bekliyor",
    location: "Google Cloud Storage"
  };

  backups.unshift(newBackup);
  saveBackups();

  // Create an automated background task simulating cloud upload progress
  mockBackupTasks.push({ id: backupId, progress: 0, name: backupName });

  res.json({ backup: newBackup, taskId: backupId });
});

// Endpoint to fetch backup updates / active progress
app.get("/api/backups/progress/:id", (req, res) => {
  const { id } = req.params;
  const taskIndex = mockBackupTasks.findIndex(t => t.id === id);

  if (taskIndex === -1) {
    const backup = backups.find(b => b.id === id);
    if (backup) {
      return res.json({ progress: 100, status: backup.status });
    }
    return res.status(404).json({ error: "Yedekleme görevi bulunamadı" });
  }

  const task = mockBackupTasks[taskIndex];
  
  if (task.progress < 100) {
    // Increment the simulated progress
    task.progress += Math.floor(Math.random() * 25) + 15;
    if (task.progress >= 100) {
      task.progress = 100;
      // Update backups status in overall list
      backups = backups.map(b => {
        if (b.id === id) {
          return { ...b, status: "Yüklendi" };
        }
        return b;
      });
      saveBackups();
    }
  }

  res.json({ progress: task.progress, name: task.name });
});

// Mobile Sync simulation Endpoint - shows timestamp updates so a live client checks
app.get("/api/sync/status", (req, res) => {
  res.json({
    status: "online",
    last_sync_utc: new Date().toISOString(),
    pending_mobile_devices: 3,
    sync_queue_size: 0,
    server_time: new Date().toISOString(),
    integrity_checksum: `pg_sha256_${stocks.length}_${movements.length}`
  });
});

// Trigger dynamic mobile client sync simulation (add dynamic item or do changes from mobile preview)
app.post("/api/sync/mobile-action", (req, res) => {
  const { action, payload, user } = req.body;
  
  if (action === "barcode_scan") {
    const { barcode } = payload;
    // Check if item exist
    const stockItem = stocks.find(s => s.barcode === barcode);
    if (stockItem) {
      // Perform a simulated check-out/check-in movement
      const changeQty = payload.type === 'cikis' ? 1 : 1;
      const finalStock = payload.type === 'cikis' ? stockItem.stock_count - changeQty : stockItem.stock_count + changeQty;

      if (payload.type === 'cikis' && stockItem.stock_count < changeQty) {
        return res.status(400).json({ error: `Mobil cihazdan yetersiz stok hatası: ${stockItem.name}` });
      }

      const updatedIndex = stocks.findIndex(s => s.id === stockItem.id);
      stocks[updatedIndex] = {
        ...stockItem,
        stock_count: finalStock,
        updated_at: new Date().toISOString()
      };
      saveStocks();

      // Log movement as synced from Mobile
      const newMov: StockMovement = {
        id: `mov_mob_${Date.now()}`,
        product_id: stockItem.id,
        product_name: stockItem.name,
        type: payload.type || 'cikis',
        quantity: changeQty,
        user: user || "Mobil Uygulama (iPhone)",
        timestamp: new Date().toISOString(),
        notes: `Mobil Barkod Tarama (${barcode}) Sevkiyatı`,
        cost: stockItem.cost,
        price: stockItem.price
      };
      
      movements.unshift(newMov);
      saveMovements();

      return res.json({ 
        success: true, 
        message: `Mobil cihaz üzerinden ${stockItem.name} barkodu tarandı ve stok güncellendi.`, 
        product: stocks[updatedIndex]
      });
    } else {
      return res.status(404).json({ error: `Girilen barkod (${barcode}) envanterde eşleşmedi!` });
    }
  }

  res.status(400).json({ error: "Bilinmeyen mobil senkronizasyon aksiyonu" });
});


// MOUNT VITE MIDDLEWARE IN DEV OR STATIC SERVING IN PRODUCTION
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Stok Takip Server] Running on http://localhost:${PORT}`);
  });
}

startServer();
