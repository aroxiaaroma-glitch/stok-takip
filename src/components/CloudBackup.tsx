import React, { useState, useEffect } from 'react';
import { DatabaseBackup, User } from '../types';
import { Cloud, RefreshCw, Plus, Download, ChevronRight, CheckCircle2, ShieldAlert, Zap } from 'lucide-react';

interface CloudBackupProps {
  currentUser: User;
  refreshTrigger: number;
  onBackupCreated: () => void;
}

export default function CloudBackup({ currentUser, refreshTrigger, onBackupCreated }: CloudBackupProps) {
  const [backups, setBackups] = useState<DatabaseBackup[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTask, setActiveTask] = useState<{ id: string; progress: number; name: string } | null>(null);

  const fetchBackups = async () => {
    try {
      const res = await fetch('/api/backups');
      if (res.ok) {
        const data = await res.json();
        setBackups(data);
      }
    } catch (e) {
      console.error('Error fetching backups', e);
    }
  };

  useEffect(() => {
    fetchBackups();
  }, [refreshTrigger]);

  // Monitor cloud backup progress periodically if there is an active task
  useEffect(() => {
    if (!activeTask) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/backups/progress/${activeTask.id}`);
        if (res.ok) {
          const data = await res.json();
          if (data.progress >= 100) {
            setActiveTask(null);
            fetchBackups();
            onBackupCreated();
          } else {
            setActiveTask(prev => prev ? { ...prev, progress: data.progress } : null);
          }
        }
      } catch (e) {
        console.error('Error ticking backup progress', e);
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [activeTask]);

  const triggerCloudBackup = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/backups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: currentUser.name })
      });
      if (res.ok) {
        const data = await res.json();
        setActiveTask({
          id: data.taskId,
          progress: 10,
          name: data.backup.name
        });
        fetchBackups();
      }
    } catch (err) {
      console.error('Failed to trigger cloud backup', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm space-y-6">
      {/* Backup Header */}
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-semibold text-slate-800 text-sm flex items-center gap-1.5 leading-none">
            <Cloud className="w-4 h-4 text-indigo-500 animate-pulse" />
            Bulut Tabanlı Veritabanı Yedekleme
          </h3>
          <span className="text-xs text-slate-400">PostgreSQL veri tabanınızı anlık olarak güvence altına alın ve bulut depolarına (GCS / AWS S3) sevk edin</span>
        </div>
        <button
          type="button"
          disabled={loading || activeTask !== null}
          onClick={triggerCloudBackup}
          className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-semibold shadow-sm transition cursor-pointer flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          Yedek Al (SQL Dump)
        </button>
      </div>

      {/* Progress HUD if creating backup */}
      {activeTask && (
        <div className="p-4 border border-indigo-100 bg-indigo-50/40 rounded-xl space-y-3">
          <div className="flex justify-between items-center text-xs font-mono">
            <span className="text-indigo-700 font-bold flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              Sıkıştırılıyor ve Buluta Aktarılıyor...
            </span>
            <span className="text-indigo-600 font-bold">{activeTask.progress}%</span>
          </div>
          {/* Progress bar */}
          <div className="w-full h-2 bg-indigo-100 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-sky-400 to-indigo-600 transition-all duration-300" 
              style={{ width: `${activeTask.progress}%` }}
            />
          </div>
          <span className="text-[10px] text-slate-400 font-mono block">Dosya: {activeTask.name}</span>
        </div>
      )}

      {/* Backup lists */}
      <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
        {backups.length > 0 ? (
          backups.map((b) => (
            <div key={b.id} className="p-3 border border-slate-150 rounded-xl hover:bg-slate-50/50 flex justify-between items-center transition">
              <div className="space-y-1 min-w-0">
                <span className="text-xs font-mono font-bold text-slate-800 truncate block text-ellipsis overflow-hidden">
                  {b.name}
                </span>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-slate-400 font-mono">
                  <span>Boyut: {b.size}</span>
                  <span>•</span>
                  <span>Hedef Bulut: {b.location}</span>
                  <span>•</span>
                  <span>Tarih: {new Date(b.created_at).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-semibold flex items-center gap-1 font-mono ${
                  b.status === 'Yüklendi' 
                    ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' 
                    : 'bg-amber-50 text-amber-600 border border-amber-100'
                }`}>
                  <CheckCircle2 className="w-3 h-3" />
                  {b.status}
                </span>
                <button
                  type="button"
                  className="p-1.5 hover:bg-slate-100 border border-slate-100 rounded-lg text-slate-400 hover:text-slate-700 transition"
                  title="İndir (.sql)"
                  onClick={() => {
                    // Create simulated download link with SQL content
                    const sqlContent = `-- SQL Dump for PostgreSQL \n-- Generated on: ${b.created_at}\n\nSELECT * FROM stocks;\nSELECT * FROM stock_movements;`;
                    const blob = new Blob([sqlContent], { type: 'text/plain' });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = b.name;
                    link.click();
                  }}
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-6 text-xs text-slate-400 font-mono">
            Kayıtlı yedekleme dosyası bulunmuyor.
          </div>
        )}
      </div>
    </div>
  );
}
