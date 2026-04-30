import { Injectable } from '@angular/core';
import { Firestore, doc, getDoc, updateDoc } from '@angular/fire/firestore';
import { User } from '../models';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  
  constructor(private firestore: Firestore) {}

  // Get user by ID
  async getUser(userId: string): Promise<User | null> {
    try {
      const userDoc = await getDoc(doc(this.firestore, 'users', userId));
      if (userDoc.exists()) {
        return userDoc.data() as User;
      }
      return null;
    } catch (error) {
      console.error('Error getting user:', error);
      throw error;
    }
  }

  // Update user profile
  async updateUser(userId: string, updates: Partial<User>): Promise<void> {
    try {
      await updateDoc(doc(this.firestore, 'users', userId), {
        ...updates,
        updatedAt: new Date()
      });
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    }
  }

  // Update user balance (for Starpay)
  async updateBalance(userId: string, balance: number): Promise<void> {
    try {
      await updateDoc(doc(this.firestore, 'users', userId), {
        balance,
        updatedAt: new Date()
      });
    } catch (error) {
      console.error('Error updating balance:', error);
      throw error;
    }
  }

  // Add funds to user balance
  async addFunds(userId: string, amount: number): Promise<void> {
    try {
      const user = await this.getUser(userId);
      if (!user) {
        throw new Error('User not found');
      }
      
      const newBalance = user.balance + amount;
      await this.updateBalance(userId, newBalance);
    } catch (error) {
      console.error('Error adding funds:', error);
      throw error;
    }
  }

  // Deduct funds from user balance
  async deductFunds(userId: string, amount: number): Promise<void> {
    try {
      const user = await this.getUser(userId);
      if (!user) {
        throw new Error('User not found');
      }
      
      if (user.balance < amount) {
        throw new Error('Insufficient balance');
      }
      
      const newBalance = user.balance - amount;
      await this.updateBalance(userId, newBalance);
    } catch (error) {
      console.error('Error deducting funds:', error);
      throw error;
    }
  }

  // Format balance for display
  formatBalance(balance: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(balance);
  }
}
