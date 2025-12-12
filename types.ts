export interface UserProfile {
  username: string;
  avatarId: number; // 0-4
  masterPassword: string; // In real app, this would be hashed
  isSetup: boolean;
}

export interface PasswordItem {
  id: string;
  title: string;
  username?: string;
  password?: string;
  category: string;
  website?: string;
  notes?: string;
  color: string;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  attachments: { name: string; type: string; data: string }[]; // Base64 for demo
  createdAt: number;
  category: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // ISO string YYYY-MM-DD
  type: 'bill' | 'reminder' | 'other';
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export enum AppView {
  DASHBOARD = 'DASHBOARD',
  PASSWORDS = 'PASSWORDS',
  NOTES = 'NOTES',
  CALENDAR = 'CALENDAR',
  HELP = 'HELP',
  SETTINGS = 'SETTINGS',
}
