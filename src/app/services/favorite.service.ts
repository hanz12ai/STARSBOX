import { Injectable } from '@angular/core';
import { Firestore, collection, addDoc, getDocs, getDoc, query, where, doc, deleteDoc } from '@angular/fire/firestore';
import { FavoriteItem } from '../models';
import { Observable, from } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class FavoriteService {
  
  constructor(private firestore: Firestore) {}

  // Add item to favorites
  async addToFavorites(favorite: Omit<FavoriteItem, 'id'>): Promise<FavoriteItem> {
    try {
      const favoritesRef = collection(this.firestore, 'favorites');
      const docRef = await addDoc(favoritesRef, favorite);
      return { ...favorite, id: docRef.id };
    } catch (error) {
      console.error('Error adding to favorites:', error);
      throw error;
    }
  }

  // Get user's favorites
  getUserFavorites(userId: string): Observable<FavoriteItem[]> {
    return from(this.getUserFavoritesAsync(userId));
  }

  private async getUserFavoritesAsync(userId: string): Promise<FavoriteItem[]> {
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

  // Remove from favorites
  async removeFromFavorites(favoriteId: string): Promise<void> {
    try {
      await deleteDoc(doc(this.firestore, 'favorites', favoriteId));
    } catch (error) {
      console.error('Error removing from favorites:', error);
      throw error;
    }
  }

  // Check if item is favorited by user
  async isFavorited(userId: string, productId: string): Promise<boolean> {
    try {
      const favorites = await this.getUserFavoritesAsync(userId);
      return favorites.some(fav => fav.productId === productId);
    } catch (error) {
      console.error('Error checking favorite status:', error);
      return false;
    }
  }

  // Toggle favorite (add or remove)
  async toggleFavorite(userId: string, productId: string, favoriteData: Omit<FavoriteItem, 'id' | 'userId'>): Promise<boolean> {
    try {
      const isFavorited = await this.isFavorited(userId, productId);
      
      if (isFavorited) {
        // Find and remove the favorite
        const favorites = await this.getUserFavoritesAsync(userId);
        const favoriteToRemove = favorites.find(fav => fav.productId === productId);
        if (favoriteToRemove?.id) {
          await this.removeFromFavorites(favoriteToRemove.id);
        }
        return false;
      } else {
        // Add to favorites
        await this.addToFavorites({
          userId,
          ...favoriteData
        });
        return true;
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
      throw error;
    }
  }
}
