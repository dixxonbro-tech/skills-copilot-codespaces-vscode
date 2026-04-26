import Dexie, { Table } from 'dexie';

// ── Offline-first local types (mirror Supabase schema for sync) ───────────────

export interface TimelineItem {
  id?: number;
  remoteId?: string;  // Supabase UUID (null until synced)
  eventId: string;
  title: string;
  startTime: string;
  endTime: string;
  description: string;
  status: 'synced' | 'pending' | 'conflict';
  lastModified: number;
}

export interface OfflineLedgerItem {
  id?: number;
  remoteId?: string;
  agencyId: string;
  eventId?: string;
  vendorName: string;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  status: 'paid' | 'pending' | 'overdue' | 'disputed';
  transactionDate: string;
  status_sync: 'synced' | 'pending' | 'conflict';
  lastModified: number;
}

export interface OfflineInventoryItem {
  id?: number;
  remoteId?: string;
  agencyId: string;
  name: string;
  sku: string;
  category: string;
  qty: number;
  minQty: number;
  reserved: number;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Reserved';
  status_sync: 'synced' | 'pending' | 'conflict';
  lastModified: number;
}

export interface OfflineTask {
  id?: number;
  remoteId?: string;
  agencyId: string;
  eventId?: string;
  title: string;
  description?: string;
  status: 'Pending' | 'In Progress' | 'Completed' | 'Cancelled';
  dueDate?: string;
  isZynnGenerated: boolean;
  status_sync: 'synced' | 'pending' | 'conflict';
  lastModified: number;
}

// ── Dexie database ─────────────────────────────────────────────────────────────

export class ZyntuneDB extends Dexie {
  timeline!: Table<TimelineItem>;
  ledgerItems!: Table<OfflineLedgerItem>;
  inventoryItems!: Table<OfflineInventoryItem>;
  tasks!: Table<OfflineTask>;

  constructor() {
    super('ZyntuneDB');
    this.version(2).stores({
      // Primary key and indexed fields only
      timeline:       '++id, remoteId, eventId, status, lastModified',
      ledgerItems:    '++id, remoteId, agencyId, eventId, status, status_sync, lastModified',
      inventoryItems: '++id, remoteId, agencyId, sku, status, status_sync, lastModified',
      tasks:          '++id, remoteId, agencyId, eventId, status, status_sync, lastModified',
    });
  }
}

export const db = new ZyntuneDB();
