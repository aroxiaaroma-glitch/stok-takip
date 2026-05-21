import React, { useState, useEffect, useRef } from 'react';
import { 
  Smartphone, RefreshCw, Send, CheckCircle2, AlertCircle, Scan, Laptop, 
  MapPin, Archive, PlusCircle, ArrowUpDown, Trash2, Camera, Compass, 
  ChevronRight, ArrowLeftRight, Check, Hammer, HelpCircle, PackageOpen,
  Copy, ExternalLink
} from 'lucide-react';
import { StockItem } from '../types';
import { Html5Qrcode } from 'html5-qrcode';

interface MobileSyncMockupProps {
  onSyncCompleted: () => void;
  stocks: StockItem[];
}

export default function MobileSyncMockup({ onSyncCompleted, stocks }: MobileSyncMockupProps) {
  const [SHARED_APP_URL, setSharedAppUrl] = useState("https://ais-pre-3cz5gwdeb3rnqf2uktnzkf-296212571830.europe-west2.run.app");
  
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setSharedAppUrl(window.location.origin);
    }
  }, []);

  const [linkCopied, setLinkCopied] = useState(false);

  // Mobile app state
  const [mobileBarcode, setMobileBarcode] = useState('');
  const [activeScreen, setActiveScreen] = useState<'scan' | 'product_detail' | 'new_product'>('scan');
  const [selectedProduct, setSelectedProduct] = useState<StockItem | null>(null);
  
  // Camera scanning state inside phone
  const [isCamScanning, setIsCamScanning] = useState(false);
  const [isCamPermitted, setIsCamPermitted] = useState<boolean | null>(null);
  
  // Form values for adding NEW product
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Diğer');
  const [newStock, setNewStock] = useState('10');
  const [newThreshold, setNewThreshold] = useState('5');
  const [newCost, setNewCost] = useState('100');
  const [newPrice, setNewPrice] = useState('150');
  const [newLocation, setNewLocation] = useState('');
  const [newNotes, setNewNotes] = useState('Saha el terminali ile eklendi');

  // Form values for EDITING / TRANSACTION of existing product
  const [transQty, setTransQty] = useState('1');
  const [transType, setTransType] = useState<'giris' | 'cikis'>('cikis');
  const [transNotes, setTransNotes] = useState('Saha sayım güncellemesi');
  const [editLocation, setEditLocation] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editCost, setEditCost] = useState('');
  
  // Overall Terminal HUD Syncing States
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'success' | 'error'>('idle');
  const [errorText, setErrorText] = useState('');
  const [mobileLog, setMobileLog] = useState<string[]>([]);
  const [serverInfo, setServerInfo] = useState<any>(null);

  // HTML5 Qrcode reference
  const qrScannerRef = useRef<Html5Qrcode | null>(null);
  const inlineScannerId = "mobile-terminal-inline-scanner";

  // System Test Barcode database for easy simulation
  const mockBarcodeList = [
    { name: 'Kayıtlı: iPhone 15', code: '8690123456789' },
    { name: 'Kayıtlı: Samsung S24', code: '8690123456790' },
    { name: 'Kayıtlı: Dell XPS 16', code: '8699876543227' },
    { name: 'Yeni: Barkod #104 (Boş)', code: '8697771112223' },
    { name: 'Yeni: Barkod #909 (Boş)', code: '8695550008889' }
  ];

  // Load server sync status meta
  const fetchSyncStatus = async () => {
    try {
      const res = await fetch('/api/sync/status');
      if (res.ok) {
        const data = await res.json();
        setServerInfo(data);
      }
    } catch (e) {}
  };

  useEffect(() => {
    fetchSyncStatus();
    setMobileLog([
      "Zebra TC57 Sağlamlaştırılmış Terminal v5.2 kuruldu.",
      "PostgreSQL DB Bağlantısı: OK (Port 5432)."
    ]);
  }, []);

  // Hook to handle starting/stopping inline camera
  useEffect(() => {
    if (!isCamScanning) {
      if (qrScannerRef.current && qrScannerRef.current.isScanning) {
        qrScannerRef.current.stop().catch(e => console.warn(e));
      }
      return;
    }

    let isMounted = true;
    const scanner = new Html5Qrcode(inlineScannerId);
    qrScannerRef.current = scanner;

    const startScanner = async () => {
      try {
        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 15,
            qrbox: (width, height) => ({
              width: Math.min(width * 0.9, 220),
              height: Math.min(height * 0.4, 80)
            }),
            aspectRatio: 1.0
          },
          (decodedText) => {
            if (isMounted) {
              handleBarcodeInTerminal(decodedText);
            }
          },
          () => {} // silent frame captures
        );
        if (isMounted) {
          setIsCamPermitted(true);
        }
      } catch (err) {
        console.warn("Inline scanner start failed", err);
        if (isMounted) {
          setIsCamPermitted(false);
        }
      }
    };

    setTimeout(() => {
      startScanner();
    }, 150);

    return () => {
      isMounted = false;
      if (scanner.isScanning) {
        scanner.stop().catch(e => console.warn(e));
      }
    };
  }, [isCamScanning]);

  // Synthesis tone sound effects!
  const playTerminalTone = (type: 'scan_ok' | 'success_save' | 'error_buzz') => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === 'scan_ok') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1400, audioCtx.currentTime); // Quick Zebra scan tone
        gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.06);
      } else if (type === 'success_save') {
        // Success melody sweep
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(800, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1600, audioCtx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.07, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.25);
      } else if (type === 'error_buzz') {
        // Flat minor buzz
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.3);
      }
    } catch (e) {}
  };

  // Run device vibration if supported
  const triggerVibrate = (ms = 100) => {
    try {
      if ('vibrate' in navigator) {
        navigator.vibrate(ms);
      }
    } catch (e) {}
  };

  // Process any barcode input/scanning event
  const handleBarcodeInTerminal = (barcode: string) => {
    const trimmed = barcode.trim();
    if (!trimmed) return;

    setMobileBarcode(trimmed);
    playTerminalTone('scan_ok');
    triggerVibrate(80);
    setIsCamScanning(false);

    // Look up barcode in memory list
    const foundProduct = stocks.find(s => s.barcode === trimmed);
    if (foundProduct) {
      setSelectedProduct(foundProduct);
      setEditLocation(foundProduct.location || '');
      setEditPrice(String(foundProduct.price));
      setEditCost(String(foundProduct.cost));
      setTransQty('1');
      setActiveScreen('product_detail');
      setMobileLog(prev => [`[OK] Barkod Bulundu: ${foundProduct.name} (${trimmed})`, ...prev]);
    } else {
      setSelectedProduct(null);
      // Prepare fresh form values
      setNewName('');
      setNewCategory('Diğer');
      setNewStock('10');
      setNewThreshold('5');
      setNewCost('250');
      setNewPrice('399');
      setNewLocation('Boş Raf');
      setActiveScreen('new_product');
      setMobileLog(prev => [`[YENİ] Barkod Kayıtlı Değil! Kart oluşturma modu açıldı (${trimmed})`, ...prev]);
    }
  };

  // SUBMIT 1: Stok Giriş / Çıkış (Transaction Adjustment)
  const executeStockAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    const qtyValue = Number(transQty);
    if (qtyValue <= 0) {
      playTerminalTone('error_buzz');
      alert("Hata: İşlem adeti 0'dan büyük olmalıdır.");
      return;
    }

    setSyncStatus('syncing');
    setErrorText('');

    try {
      const res = await fetch('/api/movements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: selectedProduct.id,
          type: transType,
          quantity: qtyValue,
          user: 'Saha Terminali #4',
          notes: transNotes || `Mobil Sayım ve Sevkiyat (${selectedProduct.barcode})`
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setSyncStatus('error');
        setErrorText(data.error || 'İşlem başarısız');
        setMobileLog(prev => [`[HATA] ${data.error || 'Miktar düşürülemedi'}`, ...prev]);
        playTerminalTone('error_buzz');
      } else {
        setSyncStatus('success');
        playTerminalTone('success_save');
        setMobileLog(prev => [`[BAŞARILI] ${selectedProduct.name} için ${qtyValue} adet ${transType === 'giris' ? 'Giriş' : 'Çıkış'} yapıldı.`, ...prev]);
        
        // Reload parent, reload sync statuses
        onSyncCompleted();
        fetchSyncStatus();
        
        // Reset view back to scanner
        setTimeout(() => {
          setSyncStatus('idle');
          backToScanner();
        }, 3000);
      }
    } catch (err) {
      setSyncStatus('error');
      setErrorText('Mobil veri senkronizasyon hatası!');
      playTerminalTone('error_buzz');
    }
  };

  // SUBMIT 2: Stok Kart Bilgilerini Güncelle (PUT /api/stocks/:id)
  const executeProductUpdate = async () => {
    if (!selectedProduct) return;

    setSyncStatus('syncing');
    setErrorText('');

    try {
      const res = await fetch(`/api/stocks/${selectedProduct.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: selectedProduct.name,
          category: selectedProduct.category,
          stock_count: selectedProduct.stock_count, // keep count or modify
          cost: Number(editCost) || selectedProduct.cost,
          price: Number(editPrice) || selectedProduct.price,
          location: editLocation || selectedProduct.location,
          notes: 'Mobil el terminalinden lokasyon/maliyet güncellemesi',
          user: 'Saha Terminali #4'
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setSyncStatus('error');
        setErrorText(data.error || 'Güncelleme hatası');
        playTerminalTone('error_buzz');
      } else {
        setSyncStatus('success');
        playTerminalTone('success_save');
        setMobileLog(prev => [`[GÜNCELLENDİ] ${selectedProduct.name} konum/fiyat bilgileri PostgreSQL'e yazıldı.`, ...prev]);
        
        onSyncCompleted();
        fetchSyncStatus();

        setTimeout(() => {
          setSyncStatus('idle');
          backToScanner();
        }, 2500);
      }
    } catch (err) {
      setSyncStatus('error');
      setErrorText('Bağlantı kesildi.');
      playTerminalTone('error_buzz');
    }
  };

  // SUBMIT 3: Yeni Stok Kartı Ekleme (POST /api/stocks)
  const executeCreateNewProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mobileBarcode) return;

    if (!newName.trim()) {
      playTerminalTone('error_buzz');
      alert("Lütfen ürün adını giriniz.");
      return;
    }

    setSyncStatus('syncing');
    setErrorText('');

    try {
      const res = await fetch('/api/stocks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          barcode: mobileBarcode,
          name: newName,
          category: newCategory,
          stock_count: Number(newStock) || 0,
          min_threshold: Number(newThreshold) || 5,
          cost: Number(newCost) || 0,
          price: Number(newPrice) || 0,
          location: newLocation || 'Genel Saha',
          user: 'Saha Terminali #4'
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setSyncStatus('error');
        setErrorText(data.error || 'Kart oluşturulamadı');
        playTerminalTone('error_buzz');
      } else {
        setSyncStatus('success');
        playTerminalTone('success_save');
        setMobileLog(prev => [`[YENİ KART] ${newName} (${mobileBarcode}) PostgreSQL stok tablosuna eklendi!`, ...prev]);
        
        onSyncCompleted();
        fetchSyncStatus();

        setTimeout(() => {
          setSyncStatus('idle');
          backToScanner();
        }, 2500);
      }
    } catch (err) {
      setSyncStatus('error');
      setErrorText('Sunucu ile bağlantı kurulamadı.');
      playTerminalTone('error_buzz');
    }
  };

  // SUBMIT 4: Stok Kartını Tamamen Çıkar/Sil (DELETE /api/stocks/:id)
  const executeDeleteProduct = async () => {
    if (!selectedProduct) return;

    const confirmText = `${selectedProduct.name} ürün kartı ve tüm stok geçmişi PostgreSQL veritabanından tamamen silinecektir. Emin misiniz?`;
    if (!confirm(confirmText)) return;

    setSyncStatus('syncing');
    setErrorText('');

    try {
      const res = await fetch(`/api/stocks/${selectedProduct.id}`, {
        method: 'DELETE'
      });

      const data = await res.json();
      if (!res.ok) {
        setSyncStatus('error');
        setErrorText(data.error || 'Silme işlemi başarısız');
        playTerminalTone('error_buzz');
      } else {
        setSyncStatus('success');
        playTerminalTone('success_save');
        setMobileLog(prev => [`[SİLİNDİ] ${selectedProduct.name} kartı PostgreSQL'den tamamen silindi! Envanter arşive kaldırıldı.`, ...prev]);
        
        onSyncCompleted();
        fetchSyncStatus();

        setTimeout(() => {
          setSyncStatus('idle');
          backToScanner();
        }, 2500);
      }
    } catch (e) {
      setSyncStatus('error');
      setErrorText('Sistem hatası.');
      playTerminalTone('error_buzz');
    }
  };

  const backToScanner = () => {
    setSelectedProduct(null);
    setMobileBarcode('');
    setIsCamScanning(false);
    setActiveScreen('scan');
  };

  return (
    <div className="bg-[#141417] border border-zinc-800 rounded-2xl p-5 flex flex-col md:flex-row gap-6 items-stretch">
      
      {/* Visual Rugby Zebra Android Handheld Terminal */}
      <div className="w-full md:w-72 bg-zinc-900 border-4 border-zinc-800 shadow-2xl rounded-[36px] p-3 flex flex-col min-h-[460px] shrink-0 relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-28 h-6 bg-zinc-800 rounded-b-2xl border-x border-b border-zinc-750 flex items-center justify-center gap-1.5 z-20 shadow">
          <div className="w-1.5 h-1.5 rounded-full bg-yellow-500 animate-pulse" title="Laser Active" />
          <div className="w-3.5 h-1 bg-zinc-600 rounded" />
          <div className="w-1.5 h-1.5 rounded-full bg-red-600" />
        </div>

        {/* Handheld internal touchscreen screen */}
        <div className="bg-[#09090b] flex-grow rounded-[28px] p-3 flex flex-col justify-between border border-zinc-800 overflow-hidden text-xs relative mt-4">
          
          {/* Internal Application content */}
          <div className="flex-grow flex flex-col justify-between h-full">
            
            {/* Top Bar inside client screen */}
            <div className="flex items-center justify-between pb-1.5 border-b border-zinc-800 mb-2.5">
              <span className="text-[8px] font-mono text-zinc-500 flex items-center gap-1">
                <span className="w-1 h-1 bg-emerald-500 rounded-full animate-ping" />
                POSTGRES-NET (AP-4)
              </span>
              <span className="text-[8px] font-mono bg-blue-500/20 text-blue-400 px-1 py-0.2 rounded font-semibold">Z-TC57 v5.2</span>
            </div>

            {/* SCREEN 1: ACTIVE DISPATCH SCANNER VIEW */}
            {activeScreen === 'scan' && (
              <div className="flex-grow flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="text-center py-2 bg-zinc-900 border border-zinc-800 rounded-xl">
                    <span className="text-[10px] text-zinc-400 block font-normal text-zinc-400">Depo Saha Sayım & Sevk</span>
                    <span className="text-xs font-bold font-mono text-yellow-400 tracking-wide">POSTGRESQL ENTEGRE</span>
                  </div>

                  {/* Inline Scan camera reader portal inside mobile mockup */}
                  {isCamScanning ? (
                    <div className="space-y-2">
                      <div className="relative aspect-square max-h-36 rounded-xl overflow-hidden bg-black border border-zinc-750">
                        <div id={inlineScannerId} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 border border-yellow-500/20 pointer-events-none z-10">
                          <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-yellow-500 animate-pulse shadow-[0_0_8px_#eab308]" />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsCamScanning(false)}
                        className="w-full py-1 text-[10px] bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold rounded-lg transition"
                      >
                        Kamerayı Kapat
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsCamScanning(true)}
                      className="w-full py-5 bg-blue-600/10 hover:bg-blue-600/20 border border-dashed border-blue-500/30 hover:border-blue-500/60 rounded-xl flex flex-col items-center justify-center gap-2 transition group cursor-pointer text-zinc-200"
                    >
                      <Camera className="w-6 h-6 text-blue-400 group-hover:scale-110 transition shrink-0" />
                      <div className="text-center">
                        <span className="text-[10px] font-bold block text-blue-400">KAMERAYLA OKUT</span>
                        <span className="text-[8px] text-zinc-500 block">Mobil cihaz kamerasını açın</span>
                      </div>
                    </button>
                  )}

                  {/* Manual trigger / typing field */}
                  <div>
                    <label className="text-[9px] text-zinc-400 font-bold font-mono tracking-wider block mb-1">CİHAZ BARKOD YA DA SEÇ:</label>
                    <div className="flex gap-1">
                      <input
                        type="text"
                        value={mobileBarcode}
                        onChange={(e) => setMobileBarcode(e.target.value)}
                        placeholder="Örn: 8690123456789"
                        className="flex-grow px-2 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 font-mono text-[11px] placeholder:text-zinc-700 focus:outline-none focus:border-yellow-500 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => handleBarcodeInTerminal(mobileBarcode)}
                        className="px-2.5 bg-yellow-500 hover:bg-yellow-600 text-zinc-950 font-bold rounded-lg text-[10px] cursor-pointer"
                      >
                        OKU
                      </button>
                    </div>
                  </div>
                </div>

                {/* Simulated quick testing codes guide inside the device screen for convenience */}
                <div className="mt-4 pt-3 border-t border-zinc-800">
                  <span className="text-[8px] uppercase tracking-widest font-bold text-zinc-500 font-mono block mb-1">
                    Terminal Hızlı Simülatör:
                  </span>
                  <div className="space-y-1 max-h-24 overflow-y-auto pr-0.5">
                    {mockBarcodeList.map((m, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleBarcodeInTerminal(m.code)}
                        className="w-full p-1 text-[9px] font-mono border border-zinc-850 hover:border-yellow-500 bg-zinc-950 hover:bg-yellow-500/5 rounded-md text-left flex justify-between items-center transition cursor-pointer text-zinc-300"
                      >
                        <span className="truncate max-w-[120px]">{m.name}</span>
                        <span className="text-zinc-500 text-[8px] italic">{m.code.slice(-4)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SCREEN 2: BARKOD GÜNCELLEME VE ÇIKARMA (PRODUCT DETAILS & ADJUSTMENT) */}
            {activeScreen === 'product_detail' && selectedProduct && (
              <div className="flex-grow flex flex-col justify-between overflow-y-auto max-h-[350px] pr-0.5 space-y-3">
                <div className="space-y-2 pb-1.5 border-b border-zinc-850">
                  <div className="flex justify-between items-start gap-1">
                    <h4 className="font-bold text-zinc-100 text-xs leading-tight line-clamp-2">{selectedProduct.name}</h4>
                    <button 
                      type="button" 
                      onClick={backToScanner} 
                      className="text-zinc-500 hover:text-white px-1 leading-none text-xs font-bold shrink-0 font-mono"
                    >
                      [x]
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[8px] font-mono">
                    <span className="bg-zinc-900 border border-zinc-800 text-zinc-400 px-1 py-0.2 rounded font-semibold">{selectedProduct.barcode}</span>
                    <span className="bg-zinc-900 border border-zinc-800 text-zinc-400 px-1 py-0.2 rounded font-semibold">{selectedProduct.category}</span>
                  </div>
                  
                  {/* Current quantities */}
                  <div className="grid grid-cols-2 gap-1 bg-zinc-90 w-full text-[10px] font-mono pt-1">
                    <div className="bg-zinc-950 p-1 rounded-md text-center border border-zinc-850">
                      <span className="text-zinc-500 text-[8px] block">MEVCUT STOK:</span>
                      <span className={`font-bold ${selectedProduct.stock_count <= selectedProduct.min_threshold ? 'text-amber-500 animate-pulse' : 'text-emerald-400'}`}>
                        {selectedProduct.stock_count} adet
                      </span>
                    </div>
                    <div className="bg-zinc-950 p-1 rounded-md text-center border border-zinc-850">
                      <span className="text-zinc-500 text-[8px] block">KONUM:</span>
                      <span className="text-zinc-300 font-bold truncate block">{selectedProduct.location || 'Depoda Yok'}</span>
                    </div>
                  </div>
                </div>

                {/* Action Form: Adjust Stock (çıkarma, ekleme/güncelleme) */}
                <form onSubmit={executeStockAdjust} className="space-y-2 pt-0.5">
                  <span className="text-[9px] text-yellow-500 font-bold font-mono uppercase block">1. STOK SEVK / ADET HAREKETİ</span>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => setTransType('cikis')}
                      className={`py-1 rounded-lg text-[9px] font-bold transition border ${
                        transType === 'cikis' 
                          ? 'bg-rose-500/20 border-rose-500 text-rose-400 shadow'
                          : 'bg-zinc-950 border-zinc-850 text-zinc-500'
                      }`}
                    >
                      Stok Çıkar (Sevk)
                    </button>
                    <button
                      type="button"
                      onClick={() => setTransType('giris')}
                      className={`py-1 rounded-lg text-[9px] font-bold transition border ${
                        transType === 'giris' 
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' 
                          : 'bg-zinc-950 border-zinc-850 text-zinc-500'
                      }`}
                    >
                      Stok Ekle (Giriş)
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 items-center">
                    <div>
                      <label className="text-[8px] text-zinc-500 block font-mono">İşlem Adeti:</label>
                      <input
                        type="number"
                        min="1"
                        value={transQty}
                        onChange={(e) => setTransQty(e.target.value)}
                        className="w-full px-1.5 py-1 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 font-mono text-[11px]"
                      />
                    </div>
                    <div>
                      <label className="text-[8px] text-zinc-500 block font-mono">Gerekçe Notu:</label>
                      <input
                        type="text"
                        value={transNotes}
                        onChange={(e) => setTransNotes(e.target.value)}
                        placeholder="Sayım farkı"
                        className="w-full px-1.5 py-1 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 text-[10px] placeholder:text-zinc-700"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={syncStatus === 'syncing'}
                    className={`w-full py-1.5 rounded-lg font-bold text-[10px] tracking-wide transition flex items-center justify-center gap-1 cursor-pointer ${
                      transType === 'cikis' 
                        ? 'bg-rose-600 hover:bg-rose-500 text-white' 
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    <ArrowLeftRight className="w-3 h-3" />
                    Hareketi PostgreSQL'e İşle
                  </button>
                </form>

                {/* Inline Editing Details: Location / Prices */}
                <div className="space-y-2 pt-2 border-t border-zinc-850">
                  <span className="text-[9px] text-blue-400 font-bold font-mono uppercase block">2. RAF KONUMU & FİYAT GÜNCELLEME</span>
                  
                  <div className="space-y-1">
                    <label className="text-[8px] text-zinc-500 block font-mono">Raf Konum Kodu:</label>
                    <input
                      type="text"
                      value={editLocation}
                      onChange={(e) => setEditLocation(e.target.value)}
                      placeholder="Raf A1-Depo"
                      className="w-full px-1.5 py-1 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 font-mono text-[10px]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label className="text-[8px] text-zinc-500 block font-mono">Birim Maliyet (TL):</label>
                      <input
                        type="number"
                        value={editCost}
                        onChange={(e) => setEditCost(e.target.value)}
                        className="w-full px-1.5 py-1 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 font-mono text-[10px]"
                      />
                    </div>
                    <div>
                      <label className="text-[8px] text-zinc-500 block font-mono">Satış Fiyatı (TL):</label>
                      <input
                        type="number"
                        value={editPrice}
                        onChange={(e) => setEditPrice(e.target.value)}
                        className="w-full px-1.5 py-1 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 font-mono text-[10px]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={executeProductUpdate}
                      disabled={syncStatus === 'syncing'}
                      className="py-1 bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold rounded-lg transition text-center cursor-pointer"
                    >
                      Kartı Güncelle
                    </button>
                    <button
                      type="button"
                      onClick={executeDeleteProduct}
                      disabled={syncStatus === 'syncing'}
                      className="py-1 bg-zinc-800 hover:bg-rose-950/40 border border-zinc-700 hover:border-rose-900/60 text-zinc-300 hover:text-rose-400 text-[10px] font-bold rounded-lg transition text-center flex items-center justify-center gap-1 cursor-pointer"
                      title="Kartı Veritabanından Tamamen Kaldır"
                    >
                      <Trash2 className="w-3 h-3" />
                      Kartı Sil
                    </button>
                  </div>
                </div>

                {/* Back Button */}
                <button
                  type="button"
                  onClick={backToScanner}
                  className="w-full py-1 text-center bg-zinc-950 hover:bg-zinc-905 text-zinc-500 text-[9px] hover:text-zinc-300 transition rounded-lg"
                >
                  ← Yeni Tarama Yap
                </button>
              </div>
            )}

            {/* SCREEN 3: STOK EKLEME (NEW PRODUCT CARD REGISTRATION ON POSTGRES) */}
            {activeScreen === 'new_product' && (
              <form onSubmit={executeCreateNewProduct} className="flex-grow flex flex-col justify-between overflow-y-auto max-h-[350px] pr-0.5 space-y-3">
                <div className="space-y-2">
                  <div className="p-1 px-2.5 bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 rounded-lg text-[9px] flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0 animate-pulse" />
                    <span>PostgreSQL'de Kayıt Yok. Yeni Kart Açılıyor!</span>
                  </div>
                  
                  <div className="bg-zinc-950 p-2 rounded-lg border border-zinc-850">
                    <span className="text-[8px] text-zinc-500 block font-mono">Taranan Yeni Barkod:</span>
                    <strong className="text-zinc-200 font-mono text-[10px]">{mobileBarcode}</strong>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[8px] text-zinc-400 font-semibold block font-mono">Ürün Kalem Adı (*):</label>
                    <input
                      type="text"
                      required
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Örn: Xiaomi 14 Ultra"
                      className="w-full px-2 py-1 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 text-[10px] focus:outline-none focus:border-yellow-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label className="text-[8px] text-zinc-400 font-semibold block font-mono">Kategori (*):</label>
                      <select
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        className="w-full p-1 bg-zinc-950 border border-zinc-800 rounded text-zinc-200 text-[10px] focus:outline-none"
                      >
                        <option value="Telefon">Telefon</option>
                        <option value="Bilgisayar">Bilgisayar</option>
                        <option value="Aksesuar">Aksesuar</option>
                        <option value="Monitör">Monitör</option>
                        <option value="Diğer">Diğer</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[8px] text-zinc-400 font-semibold block font-mono">Raf Konumu:</label>
                      <input
                        type="text"
                        value={newLocation}
                        onChange={(e) => setNewLocation(e.target.value)}
                        placeholder="Örn: D3-Raf-1"
                        className="w-full px-2 py-1 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 text-[10px]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label className="text-[8px] text-zinc-400 font-semibold block font-mono">İlk Stok Miktarı:</label>
                      <input
                        type="number"
                        min="0"
                        value={newStock}
                        onChange={(e) => setNewStock(e.target.value)}
                        className="w-full px-2 py-1 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 font-mono text-[10px]"
                      />
                    </div>
                    <div>
                      <label className="text-[8px] text-zinc-400 font-semibold block font-mono">Düşük Stok Eşiği:</label>
                      <input
                        type="number"
                        min="1"
                        value={newThreshold}
                        onChange={(e) => setNewThreshold(e.target.value)}
                        className="w-full px-2 py-1 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 font-mono text-[10px]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label className="text-[8px] text-zinc-400 font-semibold block font-mono">Alış Maliyeti (TL):</label>
                      <input
                        type="number"
                        min="0"
                        value={newCost}
                        onChange={(e) => setNewCost(e.target.value)}
                        className="w-full px-2 py-1 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 font-mono text-[10px]"
                      />
                    </div>
                    <div>
                      <label className="text-[8px] text-zinc-400 font-semibold block font-mono">Satış Fiyatı (TL):</label>
                      <input
                        type="number"
                        min="0"
                        value={newPrice}
                        onChange={(e) => setNewPrice(e.target.value)}
                        className="w-full px-2 py-1 bg-zinc-950 border border-zinc-800 rounded text-zinc-100 font-mono text-[10px]"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                  <button
                    type="submit"
                    disabled={syncStatus === 'syncing'}
                    className="w-full py-1.5 bg-yellow-500 hover:bg-yellow-600 disabled:opacity-50 text-zinc-950 font-bold rounded-lg transition tracking-wide flex items-center justify-center gap-1 cursor-pointer text-[10px]"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    Yeni Kartı PostgreSQL'e Kaydet
                  </button>
                  
                  <button
                    type="button"
                    onClick={backToScanner}
                    className="w-full py-1 text-center bg-zinc-950 hover:bg-zinc-900 border border-zinc-850 text-zinc-400 rounded-md transition text-[9px]"
                  >
                    Vazgeç / Geri Dön
                  </button>
                </div>
              </form>
            )}

          </div>

          {/* Bottom screen HUD syncing state messages */}
          <div className="pt-2 border-t border-zinc-800 mt-2">
            {syncStatus === 'success' && (
              <div className="p-1 px-2 bg-emerald-950/40 border border-emerald-800 text-emerald-400 text-[9px] rounded flex items-center gap-1 font-mono transition">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 animate-pulse text-emerald-400" />
                <span>SQL Veritabanı Güncellendi!</span>
              </div>
            )}
            {syncStatus === 'error' && (
              <div className="p-1 px-2 bg-rose-950/40 border border-rose-800 text-rose-400 text-[8px] rounded flex items-center gap-1 font-mono">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                <span className="truncate">Hata: {errorText}</span>
              </div>
            )}
            {syncStatus === 'syncing' && (
              <div className="p-1 px-2 bg-blue-950/40 border border-blue-950/60 text-blue-400 text-[9px] rounded flex items-center gap-1 font-mono animate-pulse">
                <RefreshCw className="w-3 h-3 animate-spin text-blue-400" />
                <span>PostgreSQL Senkronizasyonu...</span>
              </div>
            )}
            {syncStatus === 'idle' && (
              <div className="text-[8px] text-zinc-600 text-center font-mono">
                Saha Terminali hazır durumda.
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Cloud Hub Info Sync Status Log block */}
      <div className="flex-grow flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Smartphone className="w-5 h-5 text-blue-500" />
            <h3 className="font-semibold text-zinc-100 text-sm">Mobil El Terminali ve Barkod Entegrasyonu</h3>
          </div>
          <p className="text-xs text-zinc-350 leading-relaxed mb-4">
            Kablosuz el terminalleri (Android/iOS) ve barkod kamerasını kullanan saha cihazlarıyla entegre çalışan senkronizasyon modülüdür. 
            Terminal kamerasından ya da üstteki barkod okuyucudan taranan ürün barkodları, PostgreSQL veritabanımız ile anında anlık REST API servisleri aracılığıyla eşleşir:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4 text-xs font-mono">
            <div className="p-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl">
              <span className="text-zinc-500 text-[9px] uppercase block font-semibold">1. STOK EKLEME</span>
              <p className="text-zinc-300 text-[10px] mt-1 leading-normal">Kayıtsız bir barkod okutulduğunda el terminali ekranında doğrudan yeni ürün kartı oluşturma formu açılır.</p>
            </div>
            <div className="p-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl">
              <span className="text-zinc-500 text-[9px] uppercase block font-semibold">2. STOK GÜNCELLEME</span>
              <p className="text-zinc-300 text-[10px] mt-1 leading-normal">Kayıtlı ürün barkodyla miktar (+/-), depo lokasyonu (Raf Kodu), alış maliyeti ve satış fiyatı anında güncellenir.</p>
            </div>
            <div className="p-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl">
              <span className="text-zinc-500 text-[9px] uppercase block font-semibold">3. STOK ÇIKARMA</span>
              <p className="text-zinc-300 text-[10px] mt-1 leading-normal">Sayım farkı, sevkiyat ve satış için miktar eksiltmesi yapılır veya veritabanından kart tamamen silinebilir.</p>
            </div>
          </div>

          {/* Server Sync status dashboard metadata */}
          {serverInfo ? (
            <div className="grid grid-cols-2 gap-3 mb-4 text-xs font-mono">
              <div className="p-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl">
                <span className="text-zinc-500 text-[9px] uppercase block">Aktif Saha Terminalleri:</span>
                <span className="text-blue-400 font-bold">{serverInfo.pending_mobile_devices} Mobil Oturum</span>
              </div>
              <div className="p-2.5 bg-zinc-950/60 border border-zinc-800 rounded-xl">
                <span className="text-zinc-500 text-[9px] uppercase block">PostgreSQL Checksum:</span>
                <span className="text-emerald-400 font-semibold truncate block">{serverInfo.integrity_checksum}</span>
              </div>
            </div>
          ) : (
            <div className="text-xs text-zinc-500 py-2 mb-2">Senkronizasyon servis bilgileri aranıyor...</div>
          )}

          {/* QR Code integration to open directly on real hand phone */}
          <div className="p-4 bg-zinc-950/60 border border-zinc-805 border-zinc-800 rounded-3xl mb-4 space-y-4">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="bg-white p-2 rounded-2xl shrink-0 flex items-center justify-center shadow-lg border border-zinc-700">
                <img 
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(SHARED_APP_URL)}`} 
                  alt="Scan to open on phone" 
                  className="w-28 h-28"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="space-y-2 text-xs text-center sm:text-left flex-grow">
                <span className="text-yellow-400 font-bold text-[10px] tracking-wider uppercase font-mono block">⚡ GERÇEK TELEFONDAN OKUTUN</span>
                <p className="text-zinc-100 font-bold text-sm leading-tight">Mobil Uygulama Olarak Çalıştırın</p>
                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  İç içe geçmiş iframe pencereleri güvenlik sebebiyle kameraya ve yerel ağa erişimi engelleyebilir veya kısıtlayabilir. 
                  Bu engeli kesin olarak aşmak için uygulamayı <strong>doğrudan bağımsız tarayıcı sekmelerinde</strong> açmalısınız:
                </p>
              </div>
            </div>

            {/* Action buttons to handle copy/open */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-zinc-850">
              <a 
                href={SHARED_APP_URL} 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-2 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-center text-xs flex items-center justify-center gap-1.5 transition shadow cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                PC / Mobil Yeni Sekmede Aç
              </a>
              <button 
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(SHARED_APP_URL);
                  setLinkCopied(true);
                  setTimeout(() => setLinkCopied(false), 2000);
                }}
                className="p-2 py-2.5 bg-zinc-850 hover:bg-zinc-800 text-zinc-200 font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 transition border border-zinc-700 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                {linkCopied ? "✓ Link Kopyalandı!" : "Paylaşım Linkini Kopyala"}
              </button>
            </div>

            <div className="p-3 bg-[#0d0d0f] border border-zinc-850 rounded-xl space-y-1.5 text-[11px] text-zinc-400 font-mono">
              <p className="text-zinc-350 font-semibold">💡 Adım Adım Entegrasyon ve Çalıştırma Kılavuzu:</p>
              <ul className="list-decimal list-inside space-y-1 text-[10px] leading-relaxed">
                <li><strong className="text-zinc-200">Mobil Cihaz:</strong> Yukarıdaki QR kodu akıllı telefonunuzun kamerasıyla okutun ve gelen HTTPS linkine tıklayın.</li>
                <li><strong className="text-zinc-200">PC Kamera Aktivasyonu:</strong> Masaüstü bilgisayarınızda kamerayı sorunsuz başlatmak için yukarıdaki <strong>Yeni Sekmede Aç</strong> butonuna tıklayın.</li>
                <li><strong className="text-zinc-200">Kamera Bildirim İzni:</strong> Sayfa açıldığında tarayıcınızın sol üst köşesinde belirecek olan <span className="text-blue-400 font-semibold">"Kamera İzni İstiyor"</span> sorusuna onay verin.</li>
                <li><strong className="text-zinc-200">Eşzamanlı Takip:</strong> Telefonunuzdan veya PC'nizden miktar hareketi yaptığınızda PostgreSQL veritabanımız bunları anında senkronize edecektir!</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Real-time sync event console stream */}
        <div className="space-y-1.5 mt-3">
          <span className="text-[10px] uppercase tracking-wider font-bold text-zinc-500 font-mono block">Canlı Senkronizasyon Akış Günlüğü (Terminal Log Stream):</span>
          <div className="bg-zinc-950 p-3.5 h-28 rounded-xl border border-zinc-800/80 overflow-y-auto font-mono text-[10px] text-zinc-300 space-y-1.5 shadow-inner">
            {mobileLog.map((log, index) => (
              <div key={index} className="flex gap-1.5 items-start">
                <span className="text-zinc-650 text-zinc-500">[{new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}]</span>
                <span className={log.startsWith('[HATA]') ? 'text-rose-450 text-rose-400' : log.startsWith('[BAŞARILI]') || log.startsWith('[GÜNCELLENDİ]') || log.startsWith('[SİLİNDİ]') ? 'text-emerald-400' : log.startsWith('[YENİ]') ? 'text-yellow-400' : 'text-zinc-400'}>
                  {log}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
