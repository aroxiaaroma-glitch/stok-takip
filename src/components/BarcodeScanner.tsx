import React, { useState, useEffect, useRef } from 'react';
import { Camera, RefreshCw, X, Check, Search, AlertCircle, ScanBarcode, CheckCircle2 } from 'lucide-react';
import { StockItem } from '../types';
import { Html5Qrcode } from 'html5-qrcode';

interface BarcodeScannerProps {
  onScanSuccess: (barcode: string) => void;
  onClose: () => void;
  stocks: StockItem[];
}

export default function BarcodeScanner({ onScanSuccess, onClose, stocks }: BarcodeScannerProps) {
  const [manualCode, setManualCode] = useState('');
  const [scanState, setScanState] = useState<'idle' | 'scanning' | 'success' | 'error'>('scanning');
  const [scannedItem, setScannedItem] = useState<StockItem | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [camPermitted, setCamPermitted] = useState<boolean | null>(null);
  const [scannedCode, setScannedCode] = useState<string>('');
  
  const qrScannerRef = useRef<Html5Qrcode | null>(null);
  const scannerId = "barcode-camera-reader-global";

  // Pre-seed mock inputs for direct click testing
  const testCodes = [
    { name: 'iPhone 15 Pro', code: '8690123456789' },
    { name: 'Samsung Galaxy S24', code: '8690123456790' },
    { name: 'MX Master 3S', code: '8699876543210' },
    { name: 'Dell XPS 16', code: '8699876543227' }
  ];

  useEffect(() => {
    let isMounted = true;
    
    // Initialize html5-qrcode
    const html5Qrcode = new Html5Qrcode(scannerId);
    qrScannerRef.current = html5Qrcode;

    const startScanning = async () => {
      try {
        setScanState('scanning');
        await html5Qrcode.start(
          { facingMode: "environment" },
          {
            fps: 15,
            qrbox: (width, height) => {
              // Standard horizontal laser box optimized for barcode scanning
              return {
                width: Math.min(width * 0.85, 290),
                height: Math.min(height * 0.4, 110)
              };
            },
            aspectRatio: 1.777778
          },
          (decodedText) => {
            if (isMounted) {
              handleBarcodeDetection(decodedText);
            }
          },
          () => {
            // Keep silent during frame-by-frame scans
          }
        );
        if (isMounted) {
          setCamPermitted(true);
        }
      } catch (err: any) {
        console.warn("Kamera baslatilamadi, simule tarayici aktif.", err);
        if (isMounted) {
          setCamPermitted(false);
        }
      }
    };

    // Short timeout to guarantee mounting of DOM element
    const startTimer = setTimeout(() => {
      startScanning();
    }, 200);

    return () => {
      isMounted = false;
      clearTimeout(startTimer);
      if (html5Qrcode.isScanning) {
        html5Qrcode.stop().catch(err => {
          console.warn("Kamera durdurulurken hata:", err);
        });
      }
    };
  }, []);

  const handleBarcodeDetection = (code: string) => {
    const trimmed = code.trim();
    if (!trimmed) return;

    // Elegant synthesis sound beep
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1050, audioCtx.currentTime); // Industrial beep pitch
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.1); 
    } catch (e) {}

    // Native vibration feedback
    try {
      if ('vibrate' in navigator) {
        navigator.vibrate(120);
      }
    } catch (e) {}

    // Find matching item
    const matched = stocks.find(s => s.barcode === trimmed);
    setScannedCode(trimmed);

    // Stop active camera scan to freeze frame
    if (qrScannerRef.current && qrScannerRef.current.isScanning) {
      qrScannerRef.current.stop().catch(e => console.warn(e));
    }

    if (matched) {
      setScannedItem(matched);
      setScanState('success');
    } else {
      setErrorMessage(`Kayıt Bulunamadı: "${trimmed}". Bu barkod ile yeni bir ürün kartı oluşturabilirsiniz!`);
      setScanState('error');
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    handleBarcodeDetection(manualCode);
  };

  const triggerCompleted = () => {
    if (scannedCode) {
      onScanSuccess(scannedCode);
      onClose();
    }
  };

  const resetScanner = async () => {
    setScannedItem(null);
    setScannedCode('');
    setManualCode('');
    setErrorMessage('');
    setScanState('scanning');

    if (qrScannerRef.current) {
      try {
        await qrScannerRef.current.start(
          { facingMode: "environment" },
          {
            fps: 15,
            qrbox: (width, height) => ({
              width: Math.min(width * 0.85, 290),
              height: Math.min(height * 0.4, 110)
            }),
            aspectRatio: 1.777778
          },
          (decodedText) => handleBarcodeDetection(decodedText),
          () => {}
        );
        setCamPermitted(true);
      } catch (e) {
        setCamPermitted(false);
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-[#09090b]/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
      <div className="bg-[#141417] rounded-3xl w-full max-w-md border border-zinc-800 shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-4 bg-zinc-900 text-zinc-100 flex justify-between items-center border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <ScanBarcode className="w-5 h-5 text-blue-400" />
            <div>
              <h3 className="font-semibold text-sm">Akıllı Kamera Barkod Okuyucu</h3>
              <p className="text-[10px] text-zinc-500 font-mono">
                {camPermitted ? "✓ Kamera Erişim Yetkisi Var" : "⚡ Mobil Kamera Optimizasyonu"}
              </p>
            </div>
          </div>
          <button 
            type="button" 
            onClick={onClose} 
            className="p-1 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Camera Surface / Canvas container */}
        <div className="relative aspect-video bg-black flex flex-col items-center justify-center overflow-hidden">
          {/* Always render the div, hiding it if scanning failed */}
          <div 
            id={scannerId} 
            className={`w-full h-full object-cover ${scanState === 'scanning' && camPermitted ? 'block' : 'hidden'}`}
          />

          {scanState === 'scanning' && !camPermitted && (
            /* Pure stunning radar visualizer if camera has permission errors or unavailable on local dev server */
            <div className="text-center p-6 space-y-3 absolute">
              <div className="relative w-16 h-16 mx-auto border-4 border-dashed border-blue-500 rounded-full animate-spin flex items-center justify-center">
                <Camera className="w-6 h-6 text-blue-400 absolute animate-pulse" />
              </div>
              <div className="space-y-1 px-4">
                <span className="text-xs font-semibold text-blue-450 text-blue-405 text-blue-400 font-mono block">KAMERA BAĞLANTISI ARANIYOR VEYA ENGELLENDİ</span>
                <span className="text-[10px] text-zinc-400 block max-w-xs mx-auto leading-relaxed">
                  Tarayıcınız korumalı iframe içinde kamerayı engelliyor olabilir. En kesin çözüm için sağ üstteki <strong className="text-blue-400">"Yeni Sekmede Aç" / "Paylaşım Linki"</strong> butonundan uygulamayı yeni pencerede açıp kamera iznine onay verin!
                </span>
                <span className="text-[9px] text-zinc-500 block">Veya aşağıdaki simülatör butonlarını kullanarak anında test edin.</span>
              </div>
            </div>
          )}

          {scanState === 'scanning' && (
            <>
              {/* Scanning HUD Overlay is absolute */}
              <div className="absolute inset-0 border border-blue-500/10 pointer-events-none z-10">
                {/* Laser scan line anim */}
                <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-blue-500 to-transparent shadow-[0_0_15px_#2563eb] animate-[bounce_2s_infinite]" />
                
                {/* HUD Corners */}
                <div className="absolute top-4 left-4 w-6 h-6 border-t-2 border-l-2 border-blue-500" />
                <div className="absolute top-4 right-4 w-6 h-6 border-t-2 border-r-2 border-blue-500" />
                <div className="absolute bottom-4 left-4 w-6 h-6 border-b-2 border-l-2 border-blue-500" />
                <div className="absolute bottom-4 right-4 w-6 h-6 border-b-2 border-r-2 border-blue-500" />
              </div>

              {/* Toast info prompt */}
              <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 bg-black/80 border border-zinc-800 text-zinc-400 py-1 px-3 rounded-full text-[9px] font-mono shadow-md whitespace-nowrap z-10">
                Kamerayı barkoda Yaklaştırın...
              </div>
            </>
          )}

          {scanState === 'success' && scannedItem && (
            <div className="absolute inset-0 bg-zinc-950/95 text-white flex flex-col items-center justify-center p-5 text-center space-y-3 z-20">
              <div className="w-12 h-12 bg-emerald-500 text-zinc-950 rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <Check className="w-6 h-6 font-bold" />
              </div>
              <div className="space-y-1">
                <span className="text-[9px] font-mono tracking-widest text-emerald-400 uppercase font-bold">BARKOD VERİSİ ALINDI</span>
                <h4 className="text-sm font-bold text-zinc-100">{scannedItem.name}</h4>
                <div className="text-[11px] text-zinc-400 font-mono space-y-1 bg-zinc-900 border border-zinc-800 p-2 rounded-xl mt-2">
                  <p>Barkod: <strong className="text-zinc-200">{scannedItem.barcode}</strong></p>
                  <p>Mevcut Stok: {scannedItem.stock_count} • Konum: {scannedItem.location || 'Bilinmiyor'}</p>
                </div>
              </div>
            </div>
          )}

          {scanState === 'error' && (
            <div className="absolute inset-0 bg-zinc-950/95 text-white flex flex-col items-center justify-center p-5 text-center space-y-3 z-20">
              <div className="w-12 h-12 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-full flex items-center justify-center shadow-lg">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <span className="text-[9px] font-mono tracking-widest text-amber-400 uppercase font-bold">KAYIT BULUNAMADI</span>
                <p className="text-xs text-zinc-300 max-w-[90%] mx-auto leading-relaxed">{errorMessage}</p>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={resetScanner}
                  className="px-3.5 py-1.5 bg-zinc-850 hover:bg-zinc-800 border border-zinc-805 border-zinc-800 text-zinc-200 transition font-sans text-xs rounded-xl cursor-pointer"
                >
                  Tekrar Dene
                </button>
                <button
                  type="button"
                  onClick={() => {
                    // Forward unregistered barcode to parent so they can trigger Add Product
                    onScanSuccess(scannedCode);
                    onClose();
                  }}
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white transition font-sans text-xs rounded-xl font-bold cursor-pointer"
                >
                  Yeni Ürün Ekle
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Input & Helper Footer */}
        <div className="p-4 space-y-4 bg-zinc-900/40 border-t border-zinc-800">
          {/* Quick Demo Assist */}
          {scanState === 'scanning' && (
            <div>
              <span className="text-[9px] uppercase tracking-wider font-bold text-zinc-500 font-mono block mb-1.5">
                Kamera Simülasyonu / Hızlı Test Barkodları:
              </span>
              <div className="grid grid-cols-2 gap-2">
                {testCodes.map((item, id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleBarcodeDetection(item.code)}
                    className="p-1.5 px-2.5 text-[10px] font-mono border border-zinc-800 hover:border-blue-500 bg-zinc-950 hover:bg-blue-600/5 rounded-xl text-left flex justify-between items-center transition cursor-pointer text-zinc-300"
                  >
                    <span className="truncate mr-1">{item.name}</span>
                    <span className="text-zinc-500 font-semibold text-[9px] bg-zinc-900 px-1 py-0.5 rounded border border-zinc-800">{item.code.slice(-4)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Manual Entry Form */}
          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <div className="relative flex-grow">
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Veya barkodu manuel yazarak girin..."
                className="w-full pl-8 pr-3 py-1.5 bg-zinc-950 border border-zinc-850 border-zinc-800 rounded-xl text-xs font-mono text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-blue-500 transition"
              />
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2.5" />
            </div>
            <button
              type="submit"
              className="px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-750 border-zinc-700 rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              Bul
            </button>
          </form>

          {/* Action Row */}
          <div className="flex gap-2 pt-1">
            {scanState === 'success' ? (
              <>
                <button
                  type="button"
                  onClick={triggerCompleted}
                  className="flex-grow py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold font-medium transition cursor-pointer flex items-center justify-center gap-1.5 shadow-lg shadow-blue-500/10"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Seç ve Envanterde Filtrele
                </button>
                <button
                  type="button"
                  onClick={resetScanner}
                  className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-semibold transition cursor-pointer border border-zinc-750"
                >
                  Yeniden
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-semibold transition cursor-pointer border border-zinc-750"
              >
                Vazgeç / Kapat
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
