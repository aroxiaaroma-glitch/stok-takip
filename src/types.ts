export interface StockItem {
  id: string;
  barcode: string;
  name: string;
  category: string;
  stock_count: number;
  min_threshold: number;
  cost: number;
  price: number;
  location: string;
  updated_at: string;
}

export type UserRole = 'admin' | 'depo' | 'muhasebe';

export interface User {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  avatar: string;
}

export interface StockMovement {
  id: string;
  product_id: string;
  product_name: string;
  type: 'giris' | 'cikis';
  quantity: number;
  user: string;
  timestamp: string;
  notes: string;
  cost: number;
  price: number;
}

export interface ChatMessage {
  id: string;
  user_id: string;
  username: string;
  role: UserRole;
  avatar: string;
  message: string;
  timestamp: string;
}

export interface SharedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  uploaded_at: string;
  uploaded_by: string;
  dataUrl?: string; // Client side representation or mock
}

export interface DatabaseBackup {
  id: string;
  name: string;
  created_at: string;
  size: string;
  status: 'Yüklendi' | 'Bekliyor' | 'Hata';
  location: string;
}

export interface DbStatus {
  connected: boolean;
  type: string;
  version: string;
  host: string;
  port: number;
  database: string;
  activeConnections: number;
  tableCounts: Record<string, number>;
}
