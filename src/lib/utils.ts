import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { ParticipantRecord, StoredParticipantSession } from '../types/database';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const PARTICIPANT_STORAGE_KEY = 'sanctuary_live_participant_v1';
const HOST_STORAGE_KEY = 'sanctuary_live_host_v1';

export function getStoredParticipantSession(): StoredParticipantSession | null {
  try {
    const raw = localStorage.getItem(PARTICIPANT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredParticipantSession;
  } catch {
    return null;
  }
}

export function saveStoredParticipantSession(session: StoredParticipantSession): void {
  try {
    localStorage.setItem(PARTICIPANT_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredParticipantSession(): void {
  try {
    localStorage.removeItem(PARTICIPANT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export interface StoredHostAuth {
  eventId: string;
  pin: string;
}

export function getStoredHostAuth(eventId?: string): StoredHostAuth | null {
  try {
    const raw = localStorage.getItem(HOST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredHostAuth;
    if (eventId && parsed.eventId !== eventId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredHostAuth(auth: StoredHostAuth): void {
  try {
    localStorage.setItem(HOST_STORAGE_KEY, JSON.stringify(auth));
  } catch {
    // Ignore
  }
}

export function clearStoredHostAuth(): void {
  try {
    localStorage.removeItem(HOST_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function exportLeaderboardToCsv(
  eventTitle: string,
  eventCode: string,
  participants: ParticipantRecord[]
): void {
  const sorted = [...participants].sort((a, b) => b.score - a.score);
  const headers = ['Rank', 'Name', 'Team', 'Score', 'Streak', 'Joined At'];
  const rows = sorted.map((p, idx) => [
    String(idx + 1),
    `"${(p.name || '').replace(/"/g, '""')}"`,
    `"${(p.team || 'Unassigned').replace(/"/g, '""')}"`,
    String(p.score),
    String(p.streak),
    new Date(p.joined_at).toISOString(),
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const safeSlug = eventTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32);
  link.download = `${safeSlug || 'church-event'}-${eventCode}-results.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

export const OPTION_THEMES = [
  {
    bg: 'bg-rose-600 hover:bg-rose-500 active:bg-rose-700',
    border: 'border-rose-400/50',
    badge: 'bg-rose-800/80 text-rose-100',
    bar: 'bg-rose-500',
    ring: 'ring-rose-400',
  },
  {
    bg: 'bg-sky-600 hover:bg-sky-500 active:bg-sky-700',
    border: 'border-sky-400/50',
    badge: 'bg-sky-800/80 text-sky-100',
    bar: 'bg-sky-500',
    ring: 'ring-sky-400',
  },
  {
    bg: 'bg-amber-600 hover:bg-amber-500 active:bg-amber-700',
    border: 'border-amber-400/50',
    badge: 'bg-amber-800/80 text-amber-100',
    bar: 'bg-amber-500',
    ring: 'ring-amber-400',
  },
  {
    bg: 'bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700',
    border: 'border-emerald-400/50',
    badge: 'bg-emerald-800/80 text-emerald-100',
    bar: 'bg-emerald-500',
    ring: 'ring-emerald-400',
  },
] as const;
