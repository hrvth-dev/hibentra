
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}


export interface Room {
  id: number;
  building: string;
  roomNumber: string;
  floor: number | null;
  description: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface RoomPayload {
  building: string;
  roomNumber: string;
  floor: number | null;
  description: string | null;
}



export interface Category {
  id: number;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoryPayload {
  name: string;
  description: string | null;
}


export type UserRole = 'USER' | 'TECHNICIAN' | 'ADMIN';

export interface AppUser {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateUserPayload {
  username: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface UpdateUserPayload {
  username: string;
  email: string;
  role: UserRole;
}


export type TicketStatus =
  | 'NEW'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'CLOSED';

export type TicketPriority =
  | 'LOW'
  | 'MEDIUM'
  | 'HIGH'
  | 'CRITICAL';

export interface TicketPayload {
  title: string;
  description: string;
  roomId: number;
  categoryId: number;
}

export interface Ticket {
  id: number;
  title: string;
  description: string;

  roomId: number;
  categoryId: number;
  createdBy: number;
  assignedTo: number | null;

  status: TicketStatus;
  priority: TicketPriority;

  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;

  room?: Room;
  category?: Category;

  reporter?: Pick<AppUser, 'id' | 'username'>;
  technician?: Pick<AppUser, 'id' | 'username'> | null;
}

export const STATUS_LABELS: Record<TicketStatus, string> = {
  NEW: 'Új',
  ASSIGNED: 'Kiosztva',
  IN_PROGRESS: 'Folyamatban',
  RESOLVED: 'Megoldva',
  CLOSED: 'Lezárva'
};

export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  LOW: 'Alacsony',
  MEDIUM: 'Közepes',
  HIGH: 'Magas',
  CRITICAL: 'Kritikus'
};


export interface RoomQrData {
  roomId: number;
  building: string;
  roomNumber: string;
  description: string | null;
  reportUrl: string;
  qrCode: string;
}