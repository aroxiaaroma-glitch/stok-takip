import React from 'react';
import { StockItem, StockMovement } from '../types';
import { TrendingUp, AlertTriangle, ArrowUpRight, DollarSign, Package, Shuffle, Sparkles, Layers } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell
} from 'recharts';

interface DashboardProps {
  stocks: StockItem[];
  movements: StockMovement[];
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function Dashboard({ stocks, movements }: DashboardProps) {
  // Calculations
  const totalStocksCount = stocks.reduce((sum, s) => sum + s.stock_count, 0);
  
  // Total cost values
  const totalCostValue = stocks.reduce((sum, s) => sum + (s.stock_count * s.cost), 0);
  const totalSellingValue = stocks.reduce((sum, s) => sum + (s.stock_count * s.price), 0);
  const anticipatedProfit = totalSellingValue - totalCostValue;

  // Count critical items
  const criticalItems = stocks.filter(s => s.stock_count <= s.min_threshold);
  const criticalCount = criticalItems.length;

  // Build category distribution data
  const categoryMap: Record<string, { value: number; cost: number; sales: number }> = {};
  stocks.forEach(s => {
    if (!categoryMap[s.category]) {
      categoryMap[s.category] = { value: 0, cost: 0, sales: 0 };
    }
    categoryMap[s.category].value += s.stock_count;
    categoryMap[s.category].cost += s.stock_count * s.cost;
    categoryMap[s.category].sales += s.stock_count * s.price;
  });

  const categoryChartData = Object.entries(categoryMap).map(([name, stats]) => ({
    name,
    "Stok Adeti": stats.value,
    "Toplam Maliyet (TL)": stats.cost,
    "Toplam Değer (TL)": stats.sales,
    "Kâr Potansiyeli": stats.sales - stats.cost
  }));

  // Build top items profit data
  const topProfitData = [...stocks]
    .map(s => ({
      name: s.name.substring(0, 16) + (s.name.length > 16 ? '..' : ''),
      "Maliyet (Birim)": s.cost,
      "Fiyat (Birim)": s.price,
      "Birim Kâr": s.price - s.cost
    }))
    .sort((a, b) => b["Birim Kâr"] - a["Birim Kâr"])
    .slice(0, 5);

  // Formatting currency
  const formatTRY = (val: number) => {
    return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Total Stocks */}
        <div className="bg-[#141417] border border-zinc-800/80 p-5 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-bold text-zinc-500 font-mono tracking-wider uppercase block">Toplam Envanter Adeti</span>
            <span className="text-2xl font-bold text-zinc-100 font-mono tracking-tight">{totalStocksCount.toLocaleString('tr-TR')} <span className="text-xs text-zinc-500 font-sans">bölüm</span></span>
            <p className="text-[10px] text-emerald-400 flex items-center gap-0.5 font-medium">
              <Sparkles className="w-3 h-3 text-emerald-500" /> {stocks.length} benzersiz ürün kalemi
            </p>
          </div>
          <div className="p-3 bg-blue-600/10 text-blue-400 rounded-xl">
            <Package className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 2: Inventory Cost */}
        <div className="bg-[#141417] border border-zinc-800/80 p-5 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-bold text-zinc-500 font-mono tracking-wider uppercase block">Yatırılan Maliyet</span>
            <span className="text-2xl font-bold text-zinc-100 font-mono tracking-tight">{formatTRY(totalCostValue)}</span>
            <p className="text-[10px] text-zinc-400 font-medium">
              Geçerli alış faturaları dahil
            </p>
          </div>
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 3: Profit Projection */}
        <div className="bg-[#141417] border border-zinc-800/80 p-5 rounded-2xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-bold text-zinc-500 font-mono tracking-wider uppercase block">Beklenen Net Kâr</span>
            <span className="text-2xl font-bold text-emerald-400 font-mono tracking-tight">{formatTRY(anticipatedProfit)}</span>
            <p className="text-[10px] text-emerald-400 flex items-center gap-0.5 font-medium">
              <TrendingUp className="w-3 h-3" /> Ortalama marj: %{totalCostValue > 0 ? Math.round((anticipatedProfit / totalCostValue) * 100) : 0}
            </p>
          </div>
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
            <ArrowUpRight className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 4: Low Stock Alert Badge */}
        <div className={`p-5 rounded-2xl border flex items-center justify-between transition ${
          criticalCount > 0 
            ? 'bg-amber-500/5 border-amber-500/20 text-amber-250' 
            : 'bg-[#141417] border-zinc-800/80 text-zinc-100'
        }`}>
          <div className="space-y-1">
            <span className="text-[11px] font-bold text-zinc-500 font-mono tracking-wider uppercase block">Kritik Stok Uyarısı</span>
            <span className="text-2xl font-bold font-mono tracking-tight text-zinc-100">{criticalCount} <span className="text-sm font-sans font-normal text-zinc-400">Ürün</span></span>
            <p className="text-[10px] font-medium flex items-center gap-1">
              {criticalCount > 0 ? (
                <span className="text-amber-400 flex items-center gap-0.5 font-semibold">
                  <AlertTriangle className="w-3 h-3 inline animate-pulse" /> Stok yenilenmeli!
                </span>
              ) : (
                <span className="text-emerald-400">✓ Tüm stoklar yeterli düzeyde</span>
              )}
            </p>
          </div>
          <div className={`p-3 rounded-xl ${criticalCount > 0 ? 'bg-amber-500/20 text-amber-400' : 'bg-zinc-800 text-zinc-400'}`}>
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Visual Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category breakdown bar chart */}
        <div className="bg-[#141417] border border-zinc-800 rounded-2xl p-5">
          <div className="mb-4">
            <h3 className="font-semibold text-zinc-100 text-sm flex items-center gap-1.5 leading-none">
              <Layers className="w-4 h-4 text-blue-500" />
              Kategori Bazlı Finansal Analiz
            </h3>
            <span className="text-xs text-zinc-400">Ürün gruplarının alış maliyetleri, satış hacimleri ve elde edilecek kâr projeksiyonları</span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} margin={{ top: 10, right: 10, left: 15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
                <XAxis dataKey="name" stroke="#71717a" fontSize={11} tickLine={false} />
                <YAxis stroke="#71717a" fontSize={10} tickLine={false} tickFormatter={(val) => `${val / 1000}k`} />
                <Tooltip 
                  formatter={(value: any) => [formatTRY(value), '']}
                  contentStyle={{ backgroundColor: '#18181b', borderRadius: '12px', color: '#f4f4f5', fontSize: '11px', border: '1px solid #27272a' }}
                />
                <Legend iconSize={10} wrapperStyle={{ fontSize: '11px', marginTop: '10px' }} />
                <Bar dataKey="Toplam Maliyet (TL)" fill="#3f3f46" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Toplam Değer (TL)" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Kâr Potansiyeli" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Profit margins per unit chart */}
        <div className="bg-[#141417] border border-zinc-800 rounded-2xl p-5">
          <div className="mb-4">
            <h3 className="font-semibold text-zinc-100 text-sm flex items-center gap-1.5 leading-none">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              En Yüksek Birim Kâr Getiren Ürünler
            </h3>
            <span className="text-xs text-zinc-400">Birim satışta en yüksek net kâr marjına sahip ilk 5 ürün kalemi</span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={topProfitData} margin={{ top: 10, right: 10, left: 15, bottom: 5 }}>
                <defs>
                  <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
                <XAxis dataKey="name" stroke="#71717a" fontSize={11} tickLine={false} />
                <YAxis stroke="#71717a" fontSize={10} tickLine={false} />
                <Tooltip 
                  formatter={(value: any) => [formatTRY(value), '']}
                  contentStyle={{ backgroundColor: '#18181b', borderRadius: '12px', color: '#f4f4f5', fontSize: '11px', border: '1px solid #27272a' }}
                />
                <Legend iconSize={10} wrapperStyle={{ fontSize: '11px', marginTop: '10px' }} />
                <Area type="monotone" dataKey="Birim Kâr" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorProfit)" />
                <Area type="monotone" dataKey="Fiyat (Birim)" stroke="#2563eb" strokeWidth={1} fill="transparent" />
                <Area type="monotone" dataKey="Maliyet (Birim)" stroke="#f59e0b" strokeWidth={1} fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Critical Items Details and Recent Activity log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Critical low stocks alert checklist */}
        <div className="lg:col-span-1 bg-[#141417] border border-zinc-800 rounded-2xl p-5 flex flex-col h-80">
          <div className="mb-3">
            <h3 className="font-semibold text-zinc-100 text-sm flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Düşük Stok Uyarı Paneli ({criticalCount})
            </h3>
            <span className="text-xs text-zinc-400">Belirlediğiniz eşiğin altında kalan acil tedarik ihtiyaçları</span>
          </div>

          <div className="flex-grow overflow-y-auto space-y-2 pr-1">
            {criticalCount > 0 ? (
              criticalItems.map((item) => (
                <div key={item.id} className="p-3 border border-zinc-850 bg-zinc-900 hover:bg-zinc-800/80 rounded-xl flex items-center justify-between transition">
                  <div className="space-y-0.5">
                    <h4 className="text-xs font-semibold text-zinc-100 line-clamp-1">{item.name}</h4>
                    <div className="flex items-center gap-1.5 text-[10px] text-zinc-500">
                      <span className="font-mono bg-zinc-800 text-zinc-350 px-1 py-0.2 rounded font-semibold">{item.barcode}</span>
                      <span>•</span>
                      <span>Konum: {item.location}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] font-mono font-bold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded">
                      {item.stock_count} / {item.min_threshold} ad.
                    </span>
                    <span className="block text-[9px] text-zinc-500 mt-0.5">Yetersiz</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-zinc-500 gap-1 text-xs">
                <span>Herhangi bir kritik durum bulunmuyor.</span>
                <span className="text-[10px] text-emerald-400 font-semibold">Tüm seviyeler optimize edildi!</span>
              </div>
            )}
          </div>
        </div>

        {/* Recent stock movements log */}
        <div className="lg:col-span-2 bg-[#141417] border border-zinc-800 rounded-2xl p-5 flex flex-col h-80">
          <div className="mb-3 flex justify-between items-center">
            <div>
              <h3 className="font-semibold text-zinc-100 text-sm flex items-center gap-1.5">
                <Shuffle className="w-4 h-4 text-purple-400" />
                Son Stok Hareketleri
              </h3>
              <span className="text-xs text-zinc-400">Envantere giren veya sevkiyatı yapılan son 5 işlem kaydı</span>
            </div>
            <span className="text-[10px] bg-zinc-800 border border-zinc-750 font-mono text-zinc-400 px-1.5 py-0.5 rounded">Giriş / Çıkış Takip</span>
          </div>

          <div className="flex-grow overflow-x-auto">
            <table className="min-w-full text-xs text-left">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-500 pb-2">
                  <th className="py-2">Ürün Adı</th>
                  <th className="py-2">Tür</th>
                  <th className="py-2 text-right">Adet</th>
                  <th className="py-2">İşlem Yapan</th>
                  <th className="py-2 text-right">Tarih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-850/50">
                {movements.slice(0, 5).map((m) => (
                  <tr key={m.id} className="hover:bg-zinc-800/40 transition">
                    <td className="py-2.5 font-medium text-zinc-100 max-w-[180px] break-words line-clamp-1" title={m.product_name}>
                      {m.product_name}
                    </td>
                    <td className="py-2.5">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                        m.type === 'giris' 
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}>
                        {m.type === 'giris' ? 'Giriş (In)' : 'Çıkış (Out)'}
                      </span>
                    </td>
                    <td className={`py-2.5 text-right font-mono font-bold ${
                      m.type === 'giris' ? 'text-emerald-400' : 'text-rose-400'
                    }`}>
                      {m.type === 'giris' ? '+' : '-'}{m.quantity}
                    </td>
                    <td className="py-2.5 text-zinc-400">{m.user || 'Sistem'}</td>
                    <td className="py-2.5 text-right text-zinc-500 font-mono text-[10px]">
                      {new Date(m.timestamp).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
