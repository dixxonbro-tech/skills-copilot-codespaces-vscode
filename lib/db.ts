import Dexie, { Table } from 'dexie';

export interface TimelineItem {
  id?: number;
  eventId: string;
  title: string;
  startTime: string;
  endTime: string;
  description: string;
  status: 'synced' | 'pending' | 'conflict';
  lastModified: number;
}

export class ZyntuneDB extends Dexie {
  timeline!: Table<TimelineItem>;

  constructor() {
    super('ZyntuneDB');
    this.version(1).stores({
      timeline: '++id, eventId, status, lastModified' // Primary key and indexed fields
    });
  }
}

export const db = new ZyntuneDB();
