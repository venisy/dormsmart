export type User = {
  id: string;
  studentNumber?: string;
  name: string;
  email: string;
  whatsappNumber?: string;
  role: 'student' | 'admin';
  status: 'pending' | 'active' | 'rejected' | 'inactive';
  classId?: string;
  dormId?: string;
  roomNumber?: string;
  photoUrl?: string;
};

export type Class = {
  id: string;
  name: string;
  code: string;
  description?: string;
  capacity: number;
  enrollmentCount: number;
  createdAt?: string;
  updatedAt?: string;
};

export type Dorm = {
  id: string;
  name: string;
  description?: string;
  satisfactionRate?: number;
  maintenanceScore?: number;
  imageUrl?: string;
  numberOfRooms: number;
};

export type Room = {
  id: string;
  number: string;
  dormId: string;
  status: 'available' | 'occupied';
  studentId?: string;
};

export type MaintenanceRequest = {
  id: string;
  studentId: string;
  dormName: string;
  roomNumber: string;
  description: string;
  status: 'submitted' | 'in-progress' | 'completed';
  createdAt: string;
  imageUrl?: string;
};

export type ClassCycle = {
  name: string;
  description: string;
  specializations: { name: string; years: number }[];
};

export type Notification = {
    id: string;
    type: 'new_student' | 'maintenance_request' | 'dorm_choice';
    title: string;
    message: string;
    href: string;
    createdAt: string;
    isRead: boolean;
    recipientId: 'admin' | string; // 'admin' for global admin notifications, or a user ID
};

// Types for Roommate Coordination System
export type RoommateGroup = {
  id: string;
  dormId: string;
  roomNumber: string;
  memberIds: string[];
};

export type Bill = {
  id: string;
  groupId: string;
  title: string;
  amount: number;
  payerId: string;
  participants: { userId: string; amount: number; isPaid: boolean }[];
  createdAt: string;
};

export type Event = {
    id: string;
    groupId: string;
    title: string;
    date: string;
    createdBy: string;
};

export type GroceryItem = {
    id: string;
    groupId: string;
    name: string;
    isBought: boolean;
    buyerId?: string;
};
