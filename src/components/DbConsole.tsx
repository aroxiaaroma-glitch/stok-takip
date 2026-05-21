import React, { useState, useEffect } from 'react';
import { DbStatus, User } from '../types';
import { Database, Play, Terminal, HelpCircle, HardDrive, RefreshCw, Key, CheckCircle, DatabaseZap } from 'lucide-react';

interface DbConsoleProps {
  currentUser: User;
  refreshTrigger: number;
}

export default function DbConsole({ currentUser, refreshTrigger }: DbConsoleProps) {
  const [dbStatus, setDbStatus] = useState<DbStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [sqlQuery, setSqlQuery] = useState('SELECT * FROM stocks ORDER BY stock_count ASC;');
  const [queryResult, setQueryResult] = useState<any>(null);
  const [queryError, setQueryError] = useState<string | null>(null);
  const [queriesHistory, setQueriesHistory] = useState<string[]>([]);

  const fetchDbStatus = async () => {
    try {
      const res = await fetch('/api/db/status');
      if (res.ok) {
        const data = await res.json();
        setDbStatus(data);
      }
    } catch (e) {
      console.error('Error fetching db status', e);
    }
  };

  useEffect(() => {
    fetchDbStatus();
  }, [refreshTrigger]);

  const executeQuery = async (queryText?: string) => {
    const q = queryText || sqlQuery;
    if (!q.trim()) return;

    setLoading(true);
    setQueryError(null);
    setQueryResult(null);

    try {
      const res = await fetch('/api/db/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, userRole: currentUser.role })
      });

      const data = await res.json();
      if (!res.ok) {
        setQueryError(data.error || 'Bilinmeyen bir SQL hatası oluştu');
      } else {
        setQueryResult(data);
        if (!queriesHistory.includes(q)) {
          setQueriesHistory(prev => [q, ...prev.slice(0, 9)]);
        }
      }
    } catch (e) {
      setQueryError('Veritabanı sunucusuna bağlanılamadı');
    } finally {
      setLoading(false);
    }
  };

  const presetQueries = [
    {
      label: 'Kritik Stokları Listele',
      sql: 'SELECT * FROM stocks WHERE stock_count <= min_threshold;'
    },
    {
      label: 'Toplam Envanter Maliyet Değeri',
      sql: 'SELECT SUM(stock_count * cost) AS "Toplam Alis Maliyeti" FROM stocks;'
    },
    {
      label: 'Kategori Bazlı Ürün Sayıları',
      sql: 'SELECT category, COUNT(*) AS "Urun Sayisi", SUM(stock_count) AS "Toplam Adet" FROM stocks GROUP BY category;'
    },
    {
      label: 'Son Stok Hareketleri Geçmişi',
      sql: 'SELECT * FROM stock_movements ORDER BY timestamp DESC;'
    }
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* DB Connection & Status Monitor */}
      <div className="lg:col-span-1 bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800 text-sm leading-none">Database Sorumlusu</h3>
              <span className="text-xs text-slate-400 font-mono">active_monitoring</span>
            </div>
          </div>
          <button 
            type="button" 
            onClick={fetchDbStatus} 
            className="p-1.5 hover:bg-slate-50 border border-slate-100 rounded-lg transition"
            title="Yenile"
          >
            <RefreshCw className="w-4 h-4 text-slate-500" />
          </button>
        </div>

        {dbStatus ? (
          <div className="space-y-4">
            {/* Live Indicator */}
            <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-xl">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <span className="text-xs font-semibold text-slate-700 font-mono">PostgreSQL Durumu</span>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 bg-emerald-500 text-white rounded-md font-semibold">BAĞLI (LIVE)</span>
            </div>

            <div className="text-xs space-y-2.5 text-slate-600">
              <div className="flex justify-between pb-1.5 border-b border-slate-50 font-mono">
                <span className="text-slate-400">DBMS:</span>
                <span className="font-semibold text-slate-800">{dbStatus.type} {dbStatus.version.split(' ')[1]}</span>
              </div>
              <div className="flex justify-between pb-1.5 border-b border-slate-50 font-mono">
                <span className="text-slate-400">Host:</span>
                <span className="font-medium text-slate-800">{dbStatus.host}:{dbStatus.port}</span>
              </div>
              <div className="flex justify-between pb-1.5 border-b border-slate-50 font-mono">
                <span className="text-slate-400">Database:</span>
                <span className="font-bold text-accent-600 text-indigo-600">{dbStatus.database}</span>
              </div>
              <div className="flex justify-between pb-1.5 border-b border-slate-50 font-mono">
                <span className="text-slate-400">Aktif Pool:</span>
                <span className="font-medium text-slate-800">{dbStatus.activeConnections} istemci</span>
              </div>
            </div>

            {/* Relation / Table row counts */}
            <div>
              <h4 className="text-xs font-semibold text-slate-400 font-mono uppercase tracking-wider mb-2">Süreç Şemaları</h4>
              <div className="space-y-1.5">
                {Object.entries(dbStatus.tableCounts).map(([table, count]) => (
                  <div key={table} className="flex items-center justify-between p-2 hover:bg-slate-50 border border-slate-100 rounded-lg text-xs font-mono transition">
                    <span className="text-slate-600 flex items-center gap-1.5">
                      <HardDrive className="w-3.5 h-3.5 text-slate-400" />
                      {table}
                    </span>
                    <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 font-semibold rounded text-[10px]">{count} satır</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-slate-400">
            Veritabanı bilgileri yükleniyor...
          </div>
        )}
      </div>

      {/* SQL Command Shell Area */}
      <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-inner flex flex-col min-h-[400px]">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-sky-400" />
            <h3 className="font-semibold text-sky-400 text-sm font-mono">Postgres Terminal Console v16</h3>
          </div>
          <span className="text-[11px] font-mono text-slate-500 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
            Yetki: {currentUser.role === 'admin' ? '✓ SUPERUSER' : currentUser.role === 'muhasebe' ? '✓ WRITER' : '✗ READ ONLY'}
          </span>
        </div>

        {/* Console Presets Tag Cloud */}
        <div className="mb-4">
          <span className="text-[10px] font-semibold text-slate-400 font-mono mb-1.5 block">Hızlı Postgres Sorgu Şablonları:</span>
          <div className="flex flex-wrap gap-1.5">
            {presetQueries.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSqlQuery(item.sql);
                  executeQuery(item.sql);
                }}
                className="text-[11px] font-mono px-2 py-1 bg-slate-800 text-slate-300 rounded hover:bg-slate-700 hover:text-white transition cursor-pointer border border-slate-700 hover:border-slate-500"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Input area */}
        <div className="space-y-3 flex-grow flex flex-col">
          <div className="relative">
            <textarea
              value={sqlQuery}
              onChange={(e) => setSqlQuery(e.target.value)}
              className="w-full h-24 bg-slate-950 font-mono text-xs text-emerald-400 p-3 rounded-lg focus:outline-none focus:ring-1 focus:ring-sky-500 border border-slate-800"
              placeholder="SQL kodunuzu buraya yazın..."
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => executeQuery()}
              className="absolute bottom-3 right-3 px-3 py-1.5 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 disabled:opacity-50 text-white rounded-lg text-xs leading-none font-semibold shadow flex items-center gap-1.5 transition"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Sorgula
            </button>
          </div>

          {/* Results frame */}
          <div className="flex-grow bg-slate-950 rounded-lg border border-slate-900 overflow-hidden flex flex-col text-slate-300 p-3 min-h-[160px] max-h-[220px]">
            {loading ? (
              <div className="m-auto text-xs text-slate-400 font-mono flex items-center gap-2">
                <DatabaseZap className="w-4 h-4 animate-bounce text-sky-400" />
                Query executing on 'stok_kontrol_db'...
              </div>
            ) : queryError ? (
              <div className="p-2 border border-rose-950 text-rose-400 rounded bg-rose-950/20 font-mono text-xs overflow-auto h-full">
                <strong>[ERROR]:</strong> {queryError}
              </div>
            ) : queryResult ? (
              <div className="overflow-auto h-full text-xs font-mono">
                {queryResult.message && (
                  <div className="text-emerald-400 font-bold mb-2">
                    {queryResult.message}
                  </div>
                )}
                <div className="text-[10px] text-slate-500 mb-1.5 pb-1 border-b border-slate-900 flex justify-between">
                  <span>Satır sayısı: {queryResult.rowCount}</span>
                  <span>Süre: {queryResult.executionTimeMs?.toFixed(2)}ms</span>
                </div>
                {queryResult.rows && queryResult.rows.length > 0 ? (
                  <table className="min-w-full text-left whitespace-nowrap">
                    <thead>
                      <tr className="border-b border-slate-900 bg-slate-900 text-slate-400">
                        {queryResult.columns?.map((col: string) => (
                          <th key={col} className="px-2 py-1 text-[10px]">{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {queryResult.rows.map((row: any, idx: number) => (
                        <tr key={idx} className="border-b border-slate-900 hover:bg-slate-900/40">
                          {queryResult.columns?.map((col: string) => (
                            <td key={col} className="px-2 py-1 text-[11px] text-slate-300">
                              {typeof row[col] === 'object' ? JSON.stringify(row[col]) : String(row[col] ?? 'NULL')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="text-slate-500 py-3 text-center">Etkilenen veya dönen veri yok (Sorgu Başarılı).</div>
                )}
              </div>
            ) : (
              <div className="m-auto text-xs text-slate-600 font-mono flex flex-col items-center gap-1">
                <span>SQL Sorgusu Yapmaya Hazır.</span>
                <span className="text-[10px] text-slate-700">Yukarıdaki presetlere basarak test edebilirsiniz.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
