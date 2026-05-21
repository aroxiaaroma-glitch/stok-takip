import React, { useState } from 'react';
import { StockItem, User } from '../types';
import { Search, Plus, Edit3, Trash2, ArrowUpCircle, ArrowDownCircle, AlertCircle, Eye, Tag, DollarSign, MapPin, ScanBarcode } from 'lucide-react';

interface StockListProps {
  stocks: StockItem[];
  currentUser: User;
  onStockUpdated: () => void;
  onOpenScanner: () => void;
  selectedBarcodeFilter?: string;
  clearBarcodeFilter: () => void;
}

export default function StockList({ 
  stocks, 
  currentUser, 
  onStockUpdated, 
  onOpenScanner, 
  selectedBarcodeFilter,
  clearBarcodeFilter
}: StockListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCritical, setFilterCritical] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Modal State for Add / Edit
  const [isOpenModal, setIsOpenModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form Fields
  const [formBarcode, setFormBarcode] = useState('');
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState('');
  const [formCount, setFormCount] = useState<number>(0);
  const [formThreshold, setFormThreshold] = useState<number>(5);
  const [formCost, setFormCost] = useState<number>(0);
  const [formPrice, setFormPrice] = useState<number>(0);
  const [formLocation, setFormLocation] = useState('');
  const [formNotes, setFormNotes] = useState('');

  const [formError, setFormError] = useState<string | null>(null);

  // Extract unique categories for filter select dropdown
  const categories = ['All', ...Array.from(new Set(stocks.map(s => s.category)))];

  // Role permissions
  const canModify = currentUser.role === 'admin' || currentUser.role === 'depo';
  const canSeeFinance = currentUser.role === 'admin' || currentUser.role === 'muhasebe';

  // Quick Adjustment handler
  const handleQuickAdjust = async (id: string, type: 'giris' | 'cikis', quantity: number) => {
    if (!canModify) {
      alert('Yetersiz Yetki! Stok güncelleme işlemi depo görevlisi veya admin rolü gerektirir.');
      return;
    }

    try {
      const res = await fetch('/api/movements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: id,
          type,
          quantity,
          user: currentUser.name,
          notes: `Hızlı Envanter ${type === 'giris' ? 'Girişi' : 'Çıkışı'}`
        })
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error || 'İşlem başarısız oldu');
      } else {
        onStockUpdated();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Delete product action
  const handleDeleteProduct = async (id: string, name: string) => {
    if (currentUser.role !== 'admin') {
      alert('Yetersiz yetki! Yalnızca admin kullanıcıları ürünü tamamen silebilir.');
      return;
    }

    if (!window.confirm(`"${name}" ürününü tamamen envanterden silmek istediğinize emin misiniz? Bu işlem geri alınamaz!`)) {
      return;
    }

    try {
      const res = await fetch(`/api/stocks/${id}`, { method: 'DELETE' });
      if (res.ok) {
        onStockUpdated();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Open Form for Adding New Product
  const openAddForm = () => {
    setFormError(null);
    setIsEditMode(false);
    setFormBarcode(Math.floor(1000000000000 + Math.random() * 900000000000).toString()); // Pre-fill with pseudo-code
    setFormName('');
    setFormCategory('Aksesuar');
    setFormCount(10);
    setFormThreshold(5);
    setFormCost(100);
    setFormPrice(150);
    setFormLocation('Depo Merkez');
    setFormNotes('Sisteme ilk stok girişi');
    setIsOpenModal(true);
  };

  // Open Form for Editing Product
  const openEditForm = (item: StockItem) => {
    setFormError(null);
    setIsEditMode(true);
    setEditingId(item.id);
    setFormBarcode(item.barcode);
    setFormName(item.name);
    setFormCategory(item.category);
    setFormCount(item.stock_count);
    setFormThreshold(item.min_threshold);
    setFormCost(item.cost);
    setFormPrice(item.price);
    setFormLocation(item.location);
    setFormNotes('Stok Revizyon Güncellemesi');
    setIsOpenModal(true);
  };

  const submitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formBarcode.trim() || !formName.trim() || !formCategory.trim()) {
      setFormError('Barkod, Ürün Adı ve Kategori alanları doldurulmalıdır!');
      return;
    }

    const payload = {
      barcode: formBarcode,
      name: formName,
      category: formCategory,
      stock_count: Number(formCount),
      min_threshold: Number(formThreshold),
      cost: Number(formCost),
      price: Number(formPrice),
      location: formLocation,
      user: currentUser.name,
      notes: formNotes
    };

    try {
      let res;
      if (isEditMode && editingId) {
        res = await fetch(`/api/stocks/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        res = await fetch('/api/stocks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'İşlem başarısız');
      } else {
        setIsOpenModal(false);
        onStockUpdated();
      }
    } catch (err) {
      setFormError('Veritabanına ulaşılamadı. Sunucu bağlantısını kontrol edin.');
    }
  };

  // Filter application calculation
  const filteredStocks = stocks.filter(item => {
    // Search Term match
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      item.barcode.includes(searchTerm) || 
      item.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.location.toLowerCase().includes(searchTerm.toLowerCase());

    // Category Selector
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;

    // Critical limit threshold
    const matchesCritical = !filterCritical || item.stock_count <= item.min_threshold;

    // Scan Barcode Filter match if selected from scanner / simulated trigger
    const matchesBarcodeScan = !selectedBarcodeFilter || item.barcode === selectedBarcodeFilter;

    return matchesSearch && matchesCategory && matchesCritical && matchesBarcodeScan;
  });

  return (
    <div className="bg-[#141417] border border-zinc-800/80 rounded-2xl shadow-sm overflow-hidden flex flex-col">
      {/* Search and Filters Layout */}
      <div className="p-4 bg-zinc-900/40 border-b border-zinc-800/80 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-grow max-w-md">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Ürün adı, barkod, kategori veya raf kodu ara..."
              className="w-full pl-9 pr-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-blue-500 transition"
            />
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Real Barcode Reading Camera triggering button */}
            <button
              type="button"
              onClick={onOpenScanner}
              className="px-3.5 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 outline-none border border-blue-500/20 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <ScanBarcode className="w-4 h-4" />
              Barkod Oku
            </button>

            {/* Addition mechanism trigger */}
            {canModify && (
              <button
                type="button"
                onClick={openAddForm}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Ürün Ekle
              </button>
            )}
          </div>
        </div>

        {/* Categories, Critical & Scanned Filter tags */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            {/* Category dropdown */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="p-1.5 px-3 bg-zinc-900 border border-zinc-800 rounded-lg text-xs leading-none text-zinc-300 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              {categories.map(cat => (
                <option key={cat} value={cat} className="bg-[#141417] text-zinc-100">{cat === 'All' ? 'Tüm Kategoriler' : cat}</option>
              ))}
            </select>

            {/* Critical alert filter button */}
            <button
              type="button"
              onClick={() => setFilterCritical(!filterCritical)}
              className={`p-1.5 px-3 rounded-lg text-xs font-semibold leading-none flex items-center gap-1.5 border transition cursor-pointer ${
                filterCritical 
                  ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' 
                  : 'bg-zinc-900 text-zinc-400 border-zinc-850 hover:bg-zinc-800'
              }`}
            >
              <AlertTriangleIcon className="w-3.5 h-3.5" />
              Kritik Limitler
            </button>
          </div>

          {/* Active scanned filters indicator */}
          {selectedBarcodeFilter && (
            <div className="flex items-center gap-2.5 bg-blue-500/10 border border-blue-500/20 px-3 py-1.5 rounded-xl">
              <span className="text-xs text-blue-300 font-medium">Biten Barkod Filtresi: <strong>{selectedBarcodeFilter}</strong></span>
              <button 
                type="button" 
                onClick={clearBarcodeFilter} 
                className="text-xs font-bold text-blue-400 hover:text-blue-300 cursor-pointer"
              >
                Kaldır [x]
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Table listings */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-zinc-800 text-left text-xs">
          <thead>
            <tr className="bg-zinc-900/40 text-zinc-400 uppercase tracking-wider font-bold border-b border-zinc-800">
              <th className="px-5 py-3">Ürün Kartı / Barkod</th>
              <th className="px-5 py-3">Kategori</th>
              <th className="px-5 py-3 text-center">Stok Adet / Eşik</th>
              {canSeeFinance ? (
                <>
                  <th className="px-5 py-3 text-right">Maliyet (Alış)</th>
                  <th className="px-5 py-3 text-right">Potansiyel Değer (Satış)</th>
                </>
              ) : null}
              <th className="px-5 py-3">Lokasyon (Raf)</th>
              <th className="px-5 py-3 text-center">İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-850 bg-transparent">
            {filteredStocks.length > 0 ? (
              filteredStocks.map((item) => {
                const isCritical = item.stock_count <= item.min_threshold;
                const margin = item.price - item.cost;
                const profitPotential = margin * item.stock_count;

                return (
                  <tr key={item.id} className={`hover:bg-zinc-800/40 transition-colors ${isCritical ? 'bg-amber-500/5' : ''}`}>
                    <td className="px-5 py-4">
                      <div className="font-semibold text-zinc-100 text-sm max-w-[200px] break-words">{item.name}</div>
                      <div className="text-[10px] text-zinc-500 font-mono flex items-center gap-1.5 mt-1">
                        <span className="bg-zinc-800 px-1 py-0.2 rounded font-semibold text-zinc-400">{item.barcode}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="p-1 px-2.5 bg-zinc-800 text-zinc-300 font-semibold rounded-lg text-[10px] uppercase font-mono">
                        {item.category}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <span className={`text-sm font-bold font-mono ${isCritical ? 'text-amber-400 animate-pulse' : 'text-zinc-200'}`}>
                          {item.stock_count}
                        </span>
                        <span className="text-[10px] text-zinc-500">/ {item.min_threshold} eşik</span>
                      </div>
                      {isCritical && (
                        <span className="text-[9px] font-bold text-amber-500 block mt-1 uppercase flex items-center justify-center gap-0.5 font-mono">
                          <AlertCircle className="w-3 h-3 inline" /> Yetersiz seviye
                        </span>
                      )}
                    </td>
                    
                    {/* Financial stats */}
                    {canSeeFinance ? (
                      <>
                        <td className="px-5 py-4 text-right font-mono font-medium text-zinc-400">
                          {new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(item.cost)}
                        </td>
                        <td className="px-5 py-4 text-right font-mono">
                          <span className="text-zinc-100 font-semibold">
                            {new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(item.price)}
                          </span>
                          <span className="block text-[9px] text-emerald-400 font-medium">Birim Kâr: +{item.price - item.cost} TL</span>
                        </td>
                      </>
                    ) : null}

                    {/* Location tracking */}
                    <td className="px-5 py-4 text-zinc-400 font-mono font-medium">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-zinc-500" />
                        {item.location || 'Depolanmamış'}
                      </div>
                    </td>

                    {/* Action buttons */}
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-1.5">
                        {/* Core In / Out fast updates */}
                        {canModify && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleQuickAdjust(item.id, 'cikis', 1)}
                              disabled={item.stock_count <= 0}
                              className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 disabled:opacity-30 text-rose-400 rounded-lg transition shrink-0"
                              title="Stok -1 Çıkış (Satış/Sevkiyat)"
                            >
                              <ArrowDownCircle className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickAdjust(item.id, 'giris', 1)}
                              className="p-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-lg transition shrink-0"
                              title="Stok +1 Giriş (Satın Alma)"
                            >
                              <ArrowUpCircle className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        
                        {/* Edit card properties */}
                        <button
                          type="button"
                          onClick={() => openEditForm(item)}
                          className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-zinc-200 transition shrink-0"
                          title="Düzenle"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        {/* Delete action (Admin only) */}
                        {currentUser.role === 'admin' && (
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(item.id, item.name)}
                            className="p-1.5 hover:bg-rose-500/20 rounded-lg text-zinc-400 hover:text-rose-400 transition shrink-0"
                            title="Tamamen Sil"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={canSeeFinance ? 7 : 5} className="py-12 text-center text-zinc-500 font-mono text-xs">
                  Arama kriterlerinize uygun stok kaydı bulunamadı.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* FOOTER METRICS INFO */}
      <div className="p-3 bg-zinc-900 border-t border-zinc-800 flex justify-between text-[11px] text-zinc-500 font-mono">
        <span>Listelenen Ürün Sayısı: {filteredStocks.length}</span>
        <span>Yetki Modu: {currentUser.role?.toUpperCase()}</span>
      </div>

      {/* CREATE & EDIT FORM DIALOG MODAL LAYOUT */}
      {isOpenModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-[#141417] rounded-2xl w-full max-w-lg border border-zinc-805 border-zinc-800 shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 bg-zinc-900 text-zinc-100 flex justify-between items-center border-b border-zinc-800">
              <h3 className="font-semibold text-sm">
                {isEditMode ? 'Envanter Kartını Düzenle' : 'Yeni Stok Kartı Oluştur (PostgreSQL)'}
              </h3>
              <button 
                type="button" 
                onClick={() => setIsOpenModal(false)}
                className="text-zinc-500 hover:text-white transition cursor-pointer text-xs font-bold font-mono"
              >
                [Kapat x]
              </button>
            </div>

            {/* Form body */}
            <form onSubmit={submitForm} className="p-5 space-y-4 text-xs">
              {formError && (
                <div className="p-3 border border-rose-500/20 bg-rose-500/10 text-rose-400 rounded-xl leading-relaxed">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Name */}
                <div className="col-span-1 sm:col-span-2 space-y-1">
                  <label className="text-zinc-400 font-semibold block">Ürün Kalem Adı (*):</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Örnek: Dell XPS 16 Laptop"
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-blue-500 placeholder:text-zinc-650"
                  />
                </div>

                {/* Barcode */}
                <div className="space-y-1">
                  <label className="text-zinc-400 font-semibold block">EAN/Barkod Numarası (*):</label>
                  <input
                    type="text"
                    required
                    disabled={isEditMode} // Lock EAN in edit mode
                    value={formBarcode}
                    onChange={(e) => setFormBarcode(e.target.value)}
                    placeholder="8690123456789"
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-blue-500 font-mono disabled:opacity-50 placeholder:text-zinc-650"
                  />
                </div>

                {/* Category */}
                <div className="space-y-1">
                  <label className="text-zinc-400 font-semibold block">Kategori (*):</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-805 border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="Telefon" className="bg-[#141417] text-zinc-100">Telefon</option>
                    <option value="Bilgisayar" className="bg-[#141417] text-zinc-100">Bilgisayar</option>
                    <option value="Aksesuar" className="bg-[#141417] text-zinc-100">Aksesuar</option>
                    <option value="Monitör" className="bg-[#141417] text-zinc-100">Monitör</option>
                    <option value="Diğer" className="bg-[#141417] text-zinc-100">Diğer</option>
                  </select>
                </div>

                {/* Stock Counts */}
                <div className="space-y-1">
                  <label className="text-zinc-400 font-semibold block">Mevcut Stok Adet:</label>
                  <input
                    type="number"
                    min="0"
                    value={formCount}
                    onChange={(e) => setFormCount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>

                {/* Minimum Warning Threshold */}
                <div className="space-y-1">
                  <label className="text-zinc-400 font-semibold block">Düşük Stok Uyarı Eşiği:</label>
                  <input
                    type="number"
                    min="1"
                    value={formThreshold}
                    onChange={(e) => setFormThreshold(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>

                {/* Purchase Cost Finance fields */}
                <div className="space-y-1">
                  <label className="text-zinc-400 font-semibold block">Alış Maliyeti (Birim TL):</label>
                  <input
                    type="number"
                    min="0"
                    value={formCost}
                    onChange={(e) => setFormCost(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>

                {/* Selling Price Finance fields */}
                <div className="space-y-1">
                  <label className="text-zinc-400 font-semibold block">Satış Değeri (Birim TL):</label>
                  <input
                    type="number"
                    min="0"
                    value={formPrice}
                    onChange={(e) => setFormPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>

                {/* Depo Location */}
                <div className="col-span-1 sm:col-span-2 space-y-1">
                  <label className="text-zinc-400 font-semibold block">Depo Lokasyon Kodu (Örn: Raf A-12):</label>
                  <input
                    type="text"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    placeholder="Raf A1-Depo-2"
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-blue-500 font-mono placeholder:text-zinc-650"
                  />
                </div>

                {/* Notes log */}
                <div className="col-span-1 sm:col-span-2 space-y-1">
                  <label className="text-zinc-400 font-semibold block">İşlem Gerekçe Notu:</label>
                  <input
                    type="text"
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    placeholder="Distribütör alımı, sayım düzeltmesi v.b."
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-blue-500 placeholder:text-zinc-650"
                  />
                </div>
              </div>

              {/* Real-time cost estimates preview box */}
              <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl flex justify-between items-center text-[11px] font-mono select-none">
                <div>
                  <span className="text-zinc-500">Tahmini Birim Kâr:</span>
                  <span className={`block font-bold ${formPrice - formCost >= 0 ? 'text-emerald-450 text-emerald-400' : 'text-rose-450 text-rose-455 text-rose-400'}`}>
                    {formPrice - formCost} TL ({formCost > 0 ? Math.round(((formPrice - formCost) / formCost) * 100) : 0}%)
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-zinc-500">Toplam Yatırım & Ciro:</span>
                  <span className="block text-zinc-300 font-bold">
                    Cost: {formCount * formCost} TL • Val: {formCount * formPrice} TL
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsOpenModal(false)}
                  className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl font-semibold transition cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-4.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold transition cursor-pointer"
                >
                  {isEditMode ? 'Güncelle Kaydet' : 'Sisteme Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Inline fallback for mini icon to keep code solid
function AlertTriangleIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  );
}
