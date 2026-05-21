import React, { useState, useEffect } from 'react';
import { SharedFile, User } from '../types';
import { Upload, FileText, Trash2, Download, CloudLightning, Paperclip, CheckCircle } from 'lucide-react';

interface FileCabinetProps {
  currentUser: User;
}

export default function FileCabinet({ currentUser }: FileCabinetProps) {
  const [files, setFiles] = useState<SharedFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [uploadedNotify, setUploadedNotify] = useState(false);

  const fetchFiles = async () => {
    try {
      const res = await fetch('/api/files');
      if (res.ok) {
        const data = await res.json();
        setFiles(data);
      }
    } catch (e) {
      console.error('Error fetching shared files', e);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  // Format file bytes to human readable sizes
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  // Drag and drop event handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  // Convert uploaded file to base64 and send to Express server!
  const processAndUploadFile = async (rawFile: File) => {
    setLoading(true);
    
    // Read of file
    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target?.result as string;
      
      try {
        const payload = {
          name: rawFile.name,
          size: rawFile.size,
          type: rawFile.type,
          uploaded_by: currentUser.name,
          dataUrl
        };

        const res = await fetch('/api/files', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (res.ok) {
          const freshFile = await res.json();
          setFiles(prev => [freshFile, ...prev]);
          setUploadedNotify(true);
          setTimeout(() => setUploadedNotify(false), 3000);
        }
      } catch (err) {
        console.error('File Upload API failed', err);
      } finally {
        setLoading(false);
      }
    };
    
    reader.readAsDataURL(rawFile);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processAndUploadFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      await processAndUploadFile(e.target.files[0]);
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    if (!window.confirm('Bu dosyayı silmek istediğinizden emin misiniz?')) return;

    try {
      const res = await fetch(`/api/files/${fileId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setFiles(prev => prev.filter(f => f.id !== fileId));
      }
    } catch (err) {
      console.error('Could not delete file', err);
    }
  };

  return (
    <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-sm space-y-6">
      <div>
        <h3 className="font-semibold text-slate-800 text-sm flex items-center gap-1.5 leading-none">
          <Paperclip className="w-4 h-4 text-sky-500" />
          Ortak Lojistik Dosya Dolabı
        </h3>
        <span className="text-xs text-slate-400">Sayım listeleri, faturalar ve gümrük beyannameleri için güvenli ortak belge deposu</span>
      </div>

      {/* Drag & Drop Area */}
      <div 
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-xl p-6 text-center transition flex flex-col items-center justify-center min-h-[140px] ${
          dragActive 
            ? 'border-sky-500 bg-sky-50/50 text-sky-700' 
            : 'border-slate-200 hover:border-slate-300 bg-slate-50/40'
        }`}
      >
        <input 
          type="file" 
          id="file-cabinet-input" 
          className="hidden" 
          onChange={handleFileInputChange} 
          disabled={loading}
        />
        <label htmlFor="file-cabinet-input" className="cursor-pointer flex flex-col items-center gap-2">
          <div className="p-3 bg-white rounded-xl border border-slate-100 shadow-sm text-slate-400">
            <Upload className="w-5 h-5 animate-pulse text-sky-500" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-700 block hover:text-sky-600 transition">
              {loading ? 'Dosya yükleniyor...' : 'Tıklayarak Belge Yükleyin veya Dosyayı Sürükleyin'}
            </span>
            <span className="text-[10px] text-slate-400 font-mono block mt-1">PDF, Excel, PNG/JPG max 15MB</span>
          </div>
        </label>

        {uploadedNotify && (
          <div className="absolute top-3 right-3 bg-emerald-500 text-white font-mono font-semibold py-1 px-3 text-[10px] shadow-sm rounded-md flex items-center gap-1">
            <CheckCircle className="w-3 h-3" /> YÜKLENDİ
          </div>
        )}
      </div>

      {/* Shared Files List */}
      <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
        {files.length > 0 ? (
          files.map((file) => (
            <div key={file.id} className="p-3 border border-slate-150 rounded-xl hover:bg-slate-50/50 flex justify-between items-center transition">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 bg-blue-50 text-blue-500 rounded-lg shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-slate-800 truncate block text-ellipsis overflow-hidden" title={file.name}>
                    {file.name}
                  </span>
                  <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono mt-0.5">
                    <span>{formatBytes(file.size)}</span>
                    <span>•</span>
                    <span>Yükleyen: {file.uploaded_by}</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-1.5 shrink-0">
                {file.dataUrl && (
                  <a 
                    href={file.dataUrl} 
                    download={file.name}
                    className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 transition"
                    title="İndir"
                  >
                    <Download className="w-4 h-4" />
                  </a>
                )}
                {currentUser.role === 'admin' && (
                  <button 
                    type="button" 
                    onClick={() => handleDeleteFile(file.id)}
                    className="p-1.5 hover:bg-rose-50 rounded-lg text-slate-400 hover:text-rose-600 transition"
                    title="Sil"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-6 text-xs text-slate-400 font-mono">
            Kayıtlı ortak belge bulunmuyor.
          </div>
        )}
      </div>
    </div>
  );
}
