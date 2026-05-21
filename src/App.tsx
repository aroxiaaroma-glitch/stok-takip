import React, { useState, useEffect } from 'react';
import { User, StockItem, StockMovement } from './types';
import Dashboard from './components/Dashboard';
import StockList from './components/StockList';
import BarcodeScanner from './components/BarcodeScanner';
import DbConsole from './components/DbConsole';
import TeamMessaging from './components/TeamMessaging';
import FileCabinet from './components/FileCabinet';
import MobileSyncMockup from './components/MobileSyncMockup';
import CloudBackup from './components/CloudBackup';
import { 
  Package, 
  Database, 
  Layers, 
  Cloud, 
  MessageSquare, 
  Smartphone, 
  AlertTriangle, 
  UserCheck, 
  RefreshCw, 
  CheckCircle,
  TrendingUp,
  Sliders,
  Bell,
  HardDriveDownload
} from 'lucide-react';

const users: User[] = [
  { id: 'usr_1', username: 'ahmet_admin', name: 'Ahmet Yılmaz', role: 'admin', avatar: '👨‍💼' },
  { id: 'usr_2', username: 'can_depo', name: 'Can Demir', role: 'depo', avatar: '📦' },
  { id: 'usr_3', username: 'merve_muhasebe', name: 'Merve Kaya', role: 'muhasebe', avatar: '👩‍💻' }
];

export default function App() {
  const [currentUser, setCurrentUser] = useState<User>(users[0]);
  const [stocks, setStocks] = useState<StockItem[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'inventory' | 'mobile_sync' | 'postgres_shell' | 'comms_cabinet'>('dashboard');
  const [scannedBarcode, setScannedBarcode] = useState<string | undefined>(undefined);
  const [isOpenScanner, setIsOpenScanner] = useState(false);
  const [syncMetric, setSyncMetric] = useState<number>(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Load stocks and movements from backend
  const loadData = async () => {
    try {
      const stocksRes = await fetch('/api/stocks');
      if (stocksRes.ok) {
        const stocksData = await stocksRes.json();
        setStocks(stocksData);
      }

      const movementsRes = await fetch('/api/movements');
      if (movementsRes.ok) {
        const movementsData = await movementsRes.json();
        setMovements(movementsData);
      }
    } catch (e) {
      console.error('Error fetching data from API', e);
    }
  };

  useEffect(() => {
    loadData();
  }, [syncMetric]);

  // Show a quick visual notification toast
  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleBarcodeScannedAndFilter = (barcode: string) => {
    setScannedBarcode(barcode);
    setActiveTab('inventory');
    triggerToast(`Barkod (${barcode}) taranarak envanter listesinde süzüldü.`);
  };

  const handleQuickSyncCompleted = () => {
    setSyncMetric(prev => prev + 1);
    triggerToast('Saha El Terminalinden gelen güncel veri, ana veritabanıyla senkronize edildi.');
  };

  const activeCriticalItems = stocks.filter(s => s.stock_count <= s.min_threshold);

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col font-sans select-none antialiased">
      {/* Top Professional Navigation Header */}
      <header className="bg-[#0d0d0f] text-zinc-100 border-b border-zinc-800/80 shrink-0 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl text-white flex items-center justify-center font-bold italic shadow-lg shadow-blue-500/10 transition">
              S
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="font-bold text-sm tracking-tight sm:text-base text-white">StokPro <span className="text-blue-500">v2</span></h1>
                <span className="text-[9px] font-mono bg-blue-500/20 text-blue-400 px-1.5 py-0.2 rounded font-semibold border border-blue-500/30">POSTGRES</span>
              </div>
              <p className="text-[10px] text-zinc-400 font-medium">Lojistik, Maliyet & Saha Yönetim Paneli</p>
            </div>
          </div>

          {/* Quick Stats Summary badges on desktop */}
          <div className="hidden lg:flex items-center gap-4 text-xs font-mono text-zinc-300">
            {activeCriticalItems.length > 0 && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
                <AlertTriangle className="w-3.5 h-3.5 animate-pulse" />
                <span>{activeCriticalItems.length} Ürün Kritik Seviyede!</span>
              </div>
            )}
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-xl">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
              <span className="text-zinc-400">PostgreSQL: <span className="text-emerald-400 font-bold">Aktif</span></span>
            </div>
          </div>

          {/* User switcher (Role authorization demo) */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900 rounded-xl border border-zinc-800">
              <UserCheck className="w-3.5 h-3.5 text-blue-400" />
              <div className="text-left">
                <span className="text-[9px] text-zinc-500 block font-mono">Aktif Oturum Yetkisi:</span>
                <select
                  value={currentUser.id}
                  onChange={(e) => {
                    const selected = users.find(u => u.id === e.target.value);
                    if (selected) {
                      setCurrentUser(selected);
                      triggerToast(`Yetki rolü "${selected.role.toUpperCase()}" (${selected.name}) olarak değiştirildi.`);
                    }
                  }}
                  className="bg-transparent text-xs font-semibold text-zinc-100 focus:outline-none cursor-pointer pr-1"
                >
                  {users.map(u => (
                    <option key={u.id} value={u.id} className="text-zinc-900 font-sans bg-white">
                      {u.name} ({u.role === 'admin' ? 'Yönetici' : u.role === 'depo' ? 'Depocu' : 'Muhasebe'})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Refresh btn */}
            <button
              type="button"
              onClick={() => {
                setSyncMetric(prev => prev + 1);
                triggerToast('Tüm envanter ve PostgreSQL veri tabloları başarıyla güncellendi.');
              }}
              className="p-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white rounded-xl border border-zinc-805 border-zinc-805 border-zinc-800 transition"
              title="Verileri Yenile"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Floating toast alerts */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-40 bg-zinc-900 border border-zinc-800 text-white shadow-2xl p-3.5 rounded-xl flex items-center gap-2.5 max-w-sm animate-bounce text-xs font-medium font-mono">
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Primary Workspace container */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-6">
        
        {/* Navigation Tabs Bar */}
        <div className="border-b border-zinc-800">
          <nav className="flex flex-wrap gap-2 -mb-px">
            {/* Tab 1: Dashboard */}
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`pb-3 px-4 text-xs font-semibold leading-none flex items-center gap-2 cursor-pointer transition border-b-2 ${
                activeTab === 'dashboard'
                  ? 'border-blue-500 text-blue-400'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              Genel Dashboard & Analiz
            </button>

            {/* Tab 2: Inventory CRUD */}
            <button
              type="button"
              onClick={() => setActiveTab('inventory')}
              className={`pb-3 px-4 text-xs font-semibold leading-none flex items-center gap-2 cursor-pointer transition border-b-2 ${
                activeTab === 'inventory'
                  ? 'border-blue-500 text-blue-400'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Package className="w-4 h-4" />
              Envanter Yönetimi / CRUD
            </button>

            {/* Tab 3: Zebra Terminal sync */}
            <button
              type="button"
              onClick={() => setActiveTab('mobile_sync')}
              className={`pb-3 px-4 text-xs font-semibold leading-none flex items-center gap-2 cursor-pointer transition border-b-2 ${
                activeTab === 'mobile_sync'
                  ? 'border-blue-500 text-blue-400'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              Mobil El Terminali Senkronu
            </button>

            {/* Tab 4: SQL Shell Console */}
            <button
              type="button"
              onClick={() => setActiveTab('postgres_shell')}
              className={`pb-3 px-4 text-xs font-semibold leading-none flex items-center gap-2 cursor-pointer transition border-b-2 ${
                activeTab === 'postgres_shell'
                  ? 'border-blue-500 text-blue-400'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Database className="w-4 h-4" />
              PostgreSQL Konsolu ve Şemalar
            </button>

            {/* Tab 5: Chat and files */}
            <button
              type="button"
              onClick={() => setActiveTab('comms_cabinet')}
              className={`pb-3 px-4 text-xs font-semibold leading-none flex items-center gap-2 cursor-pointer transition border-b-2 ${
                activeTab === 'comms_cabinet'
                  ? 'border-blue-500 text-blue-400'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              Mesajlaşma & Belge Dolabı
            </button>
          </nav>
        </div>

        {/* Tab views mapping */}
        <div className="space-y-6 flex-grow animate-fade-in">
          {activeTab === 'dashboard' && (
            <Dashboard 
              stocks={stocks} 
              movements={movements} 
            />
          )}

          {activeTab === 'inventory' && (
            <StockList
              stocks={stocks}
              currentUser={currentUser}
              onStockUpdated={() => setSyncMetric(prev => prev + 1)}
              onOpenScanner={() => setIsOpenScanner(true)}
              selectedBarcodeFilter={scannedBarcode}
              clearBarcodeFilter={() => setScannedBarcode(undefined)}
            />
          )}

          {activeTab === 'mobile_sync' && (
            <div className="space-y-6">
              <MobileSyncMockup 
                stocks={stocks}
                onSyncCompleted={handleQuickSyncCompleted}
              />
              <CloudBackup 
                currentUser={currentUser}
                refreshTrigger={syncMetric}
                onBackupCreated={() => setSyncMetric(prev => prev + 1)}
              />
            </div>
          )}

          {activeTab === 'postgres_shell' && (
            <DbConsole 
              currentUser={currentUser}
              refreshTrigger={syncMetric}
            />
          )}

          {activeTab === 'comms_cabinet' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              <TeamMessaging currentUser={currentUser} />
              <FileCabinet currentUser={currentUser} />
            </div>
          )}
        </div>
      </main>

      {/* Barcode scanner camera simulation overlay portal */}
      {isOpenScanner && (
        <BarcodeScanner
          stocks={stocks}
          onScanSuccess={handleBarcodeScannedAndFilter}
          onClose={() => setIsOpenScanner(false)}
        />
      )}

      {/* Footer system status bar */}
      <footer className="bg-[#0d0d0f] border-t border-zinc-800/80 py-4 shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-[10px] sm:text-xs text-zinc-500 font-mono">
          <p>© 2026 Stok Kontrol Entegratörü. Tüm süreçler şifrelenmiştir.</p>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5"><Sliders className="w-3.5 h-3.5 text-zinc-650 text-zinc-600" /> S-PostgreSQL v16 Engine</span>
            <span>•</span>
            <span className="text-blue-400 font-semibold">{stocks.length} Kayıtlı Malzeme Kartı</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
