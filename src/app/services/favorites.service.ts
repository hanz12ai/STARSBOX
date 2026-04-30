import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Coffee } from '../coffee-detail/coffee-detail.component';

@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private storageKey = 'favorite_coffees';
  private favoritesSubject = new BehaviorSubject<Coffee[]>(this.readFromStorage());
  favorites$ = this.favoritesSubject.asObservable();

  private readFromStorage(): Coffee[] {
    try {
      const raw = localStorage.getItem(this.storageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private writeToStorage(items: Coffee[]): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(items));
    } catch {}
  }

  getFavorites(): Coffee[] {
    return this.favoritesSubject.getValue();
  }

  isFavorite(name: string): boolean {
    const items = this.getFavorites();
    return items.some(i => i.name === name);
  }

  addFavorite(item: Coffee): void {
    const current = this.getFavorites();
    if (current.some(i => i.name === item.name)) return;
    const next = [...current, item];
    this.writeToStorage(next);
    this.favoritesSubject.next(next);
  }

  removeFavoriteByName(name: string): void {
    const next = this.getFavorites().filter(i => i.name !== name);
    this.writeToStorage(next);
    this.favoritesSubject.next(next);
  }

  toggleFavorite(item: Coffee): void {
    if (this.isFavorite(item.name)) {
      this.removeFavoriteByName(item.name);
    } else {
      this.addFavorite(item);
    }
  }
}


