import type { Timestamp } from 'firebase/firestore';

export type SectorId = 'mantimento' | 'higiene' | 'limpeza' | 'frios';

export type UserRole = 'esposa' | 'marido';

export type HouseholdStatus = 'planejamento' | 'pronta_para_compra';

export type FilterTab = 'todos' | 'selecionados' | 'faltam' | SectorId;

export interface SectorConfig {
  id: SectorId;
  name: string;
  shortName: string;
  emoji: string;
  cardBg: string;
  cardBorder: string;
  divider: string;
  accentText: string;
  selectedBg: string;
  checkboxFill: string;
  checkboxBorder: string;
  inputBg: string;
  buttonBg: string;
  buttonHover: string;
}

export interface HouseholdDoc {
  id: string;
  name: string;
  ownerId: string;
  memberIds: string[];
  inviteCode: string;
  status: HouseholdStatus;
  readyCount: number;
  readyAt?: Timestamp | null;
  readyByRole: '' | UserRole;
  readyByName: string;
  lastCompletedAt?: Timestamp | null;
  seeded: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ShoppingItem {
  id: string;
  name: string;
  quantity: string;
  sectorId: SectorId;
  selected: boolean;
  bought: boolean;
  missing: boolean;
  isCustom: boolean;
  addedByUid: string;
  addedByRole: UserRole;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AppSettings {
  whatsappNumber: string;
  emailRecipient: string;
  recipientName: string;
}

export interface HouseholdMember {
  uid: string;
  role: UserRole;
  displayName: string;
  isOwner: boolean;
  joinedAt?: Timestamp | null;
}
