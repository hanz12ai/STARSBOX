import { Injectable } from '@angular/core';
import { Firestore, collection, doc, addDoc, getDoc, getDocs, updateDoc, deleteDoc, setDoc, query, where, orderBy, limit, onSnapshot, DocumentData, Query } from '@angular/fire/firestore';
import { Observable, from, of } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';
import { User, Product, Cart, Order, FavoriteItem, CartItem } from '../models';

@Injectable({
  providedIn: 'root'
})
export class FirestoreService {
  
  constructor(private firestore: Firestore) {}

  // === USERS COLLECTION ===
  
  async createUser(userData: User): Promise<User> {
    try {
      const userRef = doc(this.firestore, 'users', userData.id!);
      await setDoc(userRef, userData);
      return userData;
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  }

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

  async updateUser(userId: string, updates: Partial<User>): Promise<void> {
    try {
      const userRef = doc(this.firestore, 'users', userId);
      await updateDoc(userRef, { ...updates, updatedAt: new Date() });
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    }
  }

  // === PRODUCTS COLLECTION ===
  
  async createProduct(product: Product): Promise<Product> {
    try {
      const productRef = collection(this.firestore, 'products');
      const docRef = await addDoc(productRef, product);
      return { ...product, id: docRef.id };
    } catch (error) {
      console.error('Error creating product:', error);
      throw error;
    }
  }

  async getAllProducts(): Promise<Product[]> {
    try {
      const productsRef = collection(this.firestore, 'products');
      const querySnapshot = await getDocs(productsRef);
      
      const products: Product[] = [];
      querySnapshot.forEach((doc) => {
        products.push({ id: doc.id, ...doc.data() } as Product);
      });
      
      return products;
    } catch (error) {
      console.error('Error getting products:', error);
      throw error;
    }
  }

  async getProductsByCategory(category: string): Promise<Product[]> {
    try {
      const productsRef = collection(this.firestore, 'products');
      const q = query(productsRef, where('category', '==', category));
      const querySnapshot = await getDocs(q);
      
      const products: Product[] = [];
      querySnapshot.forEach((doc) => {
        products.push({ id: doc.id, ...doc.data() } as Product);
      });
      
      return products;
    } catch (error) {
      console.error('Error getting products by category:', error);
      throw error;
    }
  }

  async getProduct(productId: string): Promise<Product | null> {
    try {
      const productDoc = await getDoc(doc(this.firestore, 'products', productId));
      if (productDoc.exists()) {
        return productDoc.data() as Product;
      }
      return null;
    } catch (error) {
      console.error('Error getting product:', error);
      throw error;
    }
  }

  // === FAVORITES COLLECTION ===
  
  async addToFavorites(favorite: FavoriteItem): Promise<FavoriteItem> {
    try {
      const favoritesRef = collection(this.firestore, 'favorites');
      const docRef = await addDoc(favoritesRef, favorite);
      return { ...favorite, id: docRef.id };
    } catch (error) {
      console.error('Error adding to favorites:', error);
      throw error;
    }
  }

  async getUserFavorites(userId: string): Promise<FavoriteItem[]> {
    try {
      const favoritesRef = collection(this.firestore, 'favorites');
      const q = query(favoritesRef, where('userId', '==', userId));
      const querySnapshot = await getDocs(q);
      
      const favorites: FavoriteItem[] = [];
      querySnapshot.forEach((doc) => {
        favorites.push({ id: doc.id, ...doc.data() } as FavoriteItem);
      });
      
      return favorites;
    } catch (error) {
      console.error('Error getting user favorites:', error);
      throw error;
    }
  }

  async removeFromFavorites(favoriteId: string): Promise<void> {
    try {
      await deleteDoc(doc(this.firestore, 'favorites', favoriteId));
    } catch (error) {
      console.error('Error removing from favorites:', error);
      throw error;
    }
  }

  // === CART COLLECTION ===
  
  async createCart(cart: Cart): Promise<Cart> {
    try {
      const cartRef = collection(this.firestore, 'carts');
      const docRef = await addDoc(cartRef, cart);
      return { ...cart, id: docRef.id };
    } catch (error) {
      console.error('Error creating cart:', error);
      throw error;
    }
  }

  async getUserCart(userId: string): Promise<Cart | null> {
    try {
      const cartsRef = collection(this.firestore, 'carts');
      const q = query(cartsRef, where('userId', '==', userId), limit(1));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const cartDoc = querySnapshot.docs[0];
        return { id: cartDoc.id, ...cartDoc.data() } as Cart;
      }
      
      return null;
    } catch (error) {
      console.error('Error getting user cart:', error);
      throw error;
    }
  }

  async updateCart(cartId: string, updates: Partial<Cart>): Promise<void> {
    try {
      const cartRef = doc(this.firestore, 'carts', cartId);
      await updateDoc(cartRef, { ...updates, updatedAt: new Date() });
    } catch (error) {
      console.error('Error updating cart:', error);
      throw error;
    }
  }

  async clearCart(cartId: string): Promise<void> {
    try {
      const cartRef = doc(this.firestore, 'carts', cartId);
      await updateDoc(cartRef, { items: [], total: 0, updatedAt: new Date() });
    } catch (error) {
      console.error('Error clearing cart:', error);
      throw error;
    }
  }

  // === ORDERS COLLECTION ===
  
  async createOrder(order: Order): Promise<Order> {
    try {
      const ordersRef = collection(this.firestore, 'orders');
      const docRef = await addDoc(ordersRef, order);
      return { ...order, id: docRef.id };
    } catch (error) {
      console.error('Error creating order:', error);
      throw error;
    }
  }

  async getUserOrders(userId: string): Promise<Order[]> {
    try {
      const ordersRef = collection(this.firestore, 'orders');
      const q = query(ordersRef, where('userId', '==', userId), orderBy('createdAt', 'desc'));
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

  async updateOrderStatus(orderId: string, status: Order['status']): Promise<void> {
    try {
      const orderRef = doc(this.firestore, 'orders', orderId);
      await updateDoc(orderRef, { status, updatedAt: new Date() });
    } catch (error) {
      console.error('Error updating order status:', error);
      throw error;
    }
  }

  // === REAL-TIME LISTENERS ===
  
  getUserOrdersRealtime(userId: string): Observable<Order[]> {
    return new Observable<Order[]>(observer => {
      const ordersRef = collection(this.firestore, 'orders');
      const q = query(ordersRef, where('userId', '==', userId), orderBy('createdAt', 'desc'));
      
      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const orders: Order[] = [];
        querySnapshot.forEach((doc) => {
          orders.push({ id: doc.id, ...doc.data() } as Order);
        });
        observer.next(orders);
      }, (error) => {
        observer.error(error);
      });
      
      return () => unsubscribe();
    });
  }

  getUserCartRealtime(userId: string): Observable<Cart | null> {
    return new Observable<Cart | null>(observer => {
      const cartsRef = collection(this.firestore, 'carts');
      const q = query(cartsRef, where('userId', '==', userId), limit(1));
      
      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        if (!querySnapshot.empty) {
          const cartDoc = querySnapshot.docs[0];
          observer.next({ id: cartDoc.id, ...cartDoc.data() } as Cart);
        } else {
          observer.next(null);
        }
      }, (error) => {
        observer.error(error);
      });
      
      return () => unsubscribe();
    });
  }

  // === HELPER METHODS ===
  
  calculateCartTotal(items: CartItem[]): number {
    return items.reduce((total, item) => total + (item.lineTotal || item.unitPrice * item.quantity), 0);
  }

  formatPrice(price: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(price);
  }

  generateEstimatedDelivery(): Date {
    const deliveryTime = new Date();
    deliveryTime.setMinutes(deliveryTime.getMinutes() + 30); // 30 minutes from now
    return deliveryTime;
  }
}
