export interface User {
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  profilePhoto?: string;
  balance: number; // For Starpay
  role?: 'admin' | 'user'; // 👈 Added role
  createdAt: Date;
  updatedAt?: Date;
}

export interface UserProfile {
  firstName: string;
  lastName: string;
  email: string;
  profilePhoto?: string;
}
