import { Injectable } from '@angular/core';
import { Firestore, collection, addDoc, getDocs, getDoc, query, where, doc, updateDoc, deleteDoc, limit } from '@angular/fire/firestore';
import { Cart, CartItem } from '../models';
import { Observable, from } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  
  constructor(private firestore: Firestore) {}

  // Add item to cart
  async addToCart(userId: string, cartItem: Omit<CartItem, 'lineTotal'>): Promise<CartItem> {
    try {
      // Get or create user's cart
      const userCart = await this.getUserCart(userId);
      
      const itemWithTotal: CartItem = {
        ...cartItem,
        lineTotal: cartItem.unitPrice * cartItem.quantity
      };

      if (userCart) {
        // Add item to existing cart
        const updatedItems = [...userCart.items, itemWithTotal];
        const newTotal = updatedItems.reduce((sum, item) => sum + item.lineTotal, 0);
        
        await updateDoc(doc(this.firestore, 'carts', userCart.id!), {
          items: updatedItems,
          total: newTotal,
          updatedAt: new Date()
        });
      } else {
        // Create new cart
        const newCart: Omit<Cart, 'id'> = {
          userId,
          items: [itemWithTotal],
          deliveryAddress: {
            street: '',
            city: '',
            state: '',
            zipCode: ''
          },
          paymentMethod: {
            type: 'cash'
          },
          total: itemWithTotal.lineTotal,
          createdAt: new Date()
        };
        
        await addDoc(collection(this.firestore, 'carts'), newCart);
      }

      return itemWithTotal;
    } catch (error) {
      console.error('Error adding to cart:', error);
      throw error;
    }
  }

  // Get user's cart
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

  // Get user's cart as observable
  getUserCartObservable(userId: string): Observable<Cart | null> {
    return from(this.getUserCart(userId));
  }

  // Update cart item
  async updateCartItem(userId: string, itemIndex: number, updatedItem: CartItem): Promise<void> {
    try {
      const userCart = await this.getUserCart(userId);
      if (!userCart) {
        throw new Error('Cart not found');
      }

      const updatedItems = [...userCart.items];
      updatedItems[itemIndex] = {
        ...updatedItem,
        lineTotal: updatedItem.unitPrice * updatedItem.quantity
      };

      const newTotal = updatedItems.reduce((sum, item) => sum + item.lineTotal, 0);

      await updateDoc(doc(this.firestore, 'carts', userCart.id!), {
        items: updatedItems,
        total: newTotal,
        updatedAt: new Date()
      });
    } catch (error) {
      console.error('Error updating cart item:', error);
      throw error;
    }
  }

  // Remove item from cart
  async removeFromCart(userId: string, itemIndex: number): Promise<void> {
    try {
      const userCart = await this.getUserCart(userId);
      if (!userCart) {
        throw new Error('Cart not found');
      }

      const updatedItems = userCart.items.filter((_, index) => index !== itemIndex);
      const newTotal = updatedItems.reduce((sum, item) => sum + item.lineTotal, 0);

      await updateDoc(doc(this.firestore, 'carts', userCart.id!), {
        items: updatedItems,
        total: newTotal,
        updatedAt: new Date()
      });
    } catch (error) {
      console.error('Error removing from cart:', error);
      throw error;
    }
  }

  // Clear cart
  async clearCart(userId: string): Promise<void> {
    try {
      const userCart = await this.getUserCart(userId);
      if (!userCart) {
        return; // Cart is already cleared
      }

      await updateDoc(doc(this.firestore, 'carts', userCart.id!), {
        items: [],
        total: 0,
        updatedAt: new Date()
      });
    } catch (error) {
      console.error('Error clearing cart:', error);
      throw error;
    }
  }

  // Update cart total (useful for delivery fees, discounts, etc.)
  async updateCartTotal(userId: string, total: number): Promise<void> {
    try {
      const userCart = await this.getUserCart(userId);
      if (!userCart) {
        throw new Error('Cart not found');
      }

      await updateDoc(doc(this.firestore, 'carts', userCart.id!), {
        total,
        updatedAt: new Date()
      });
    } catch (error) {
      console.error('Error updating cart total:', error);
      throw error;
    }
  }

  // Get cart item count
  async getCartItemCount(userId: string): Promise<number> {
    try {
      const userCart = await this.getUserCart(userId);
      if (!userCart) {
        return 0;
      }

      return userCart.items.reduce((count, item) => count + item.quantity, 0);
    } catch (error) {
      console.error('Error getting cart item count:', error);
      return 0;
    }
  }
}
