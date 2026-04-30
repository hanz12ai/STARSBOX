import { Injectable } from '@angular/core';
import { Firestore, collection, addDoc, getDocs, getDoc, query, where, doc, updateDoc } from '@angular/fire/firestore';
import { Order } from '../models';
import { Observable, from } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  
  constructor(private firestore: Firestore) {}

  // Create new order
  async createOrder(order: Omit<Order, 'id'>): Promise<Order> {
    try {
      const ordersRef = collection(this.firestore, 'orders');
      const docRef = await addDoc(ordersRef, order);
      return { ...order, id: docRef.id };
    } catch (error) {
      console.error('Error creating order:', error);
      throw error;
    }
  }

  // Get user's orders
  async getUserOrders(userId: string): Promise<Order[]> {
    try {
      const ordersRef = collection(this.firestore, 'orders');
      const q = query(ordersRef, where('userId', '==', userId));
      const querySnapshot = await getDocs(q);
      
      const orders: Order[] = [];
      querySnapshot.forEach((doc) => {
        orders.push({ id: doc.id, ...doc.data() } as Order);
      });
      
      return orders;
    } catch (error) {
      console.error('Error getting user orders:', error);
      throw error;
    }
  }

  // Get user's orders as observable
  getUserOrdersObservable(userId: string): Observable<Order[]> {
    return from(this.getUserOrders(userId));
  }

  // Get single order
  async getOrder(orderId: string): Promise<Order | null> {
    try {
      const orderDoc = await getDoc(doc(this.firestore, 'orders', orderId));
      if (orderDoc.exists()) {
        return orderDoc.data() as Order;
      }
      return null;
    } catch (error) {
      console.error('Error getting order:', error);
      throw error;
    }
  }

  // Update order status
  async updateOrderStatus(orderId: string, status: Order['status']): Promise<void> {
    try {
      await updateDoc(doc(this.firestore, 'orders', orderId), {
        status,
        updatedAt: new Date()
      });
    } catch (error) {
      console.error('Error updating order status:', error);
      throw error;
    }
  }

  // Generate estimated delivery time (30 minutes from now)
  generateEstimatedDelivery(): Date {
    const deliveryTime = new Date();
    deliveryTime.setMinutes(deliveryTime.getMinutes() + 30);
    return deliveryTime;
  }

  // Format price for display
  formatPrice(price: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(price);
  }
}
