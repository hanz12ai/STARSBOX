import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonList, IonItem, IonButton, IonIcon, IonAvatar, IonLabel, IonButtons, ToastController } from '@ionic/angular/standalone';
import { FavoriteService } from '../../services/favorite.service';
import { AuthService } from '../../services/auth.service';
import { FavoriteItem } from '../../models';

@Component({
  selector: 'app-favorites',
  templateUrl: './favorites.page.html',
  styleUrls: ['./favorites.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, IonList, IonItem, IonButton, IonIcon, IonAvatar, IonLabel, IonButtons]
})
export class FavoritesPage {
  favorites: FavoriteItem[] = [];
  isLoading = false;

  constructor(
    private favoriteService: FavoriteService,
    private authService: AuthService,
    private toastController: ToastController
  ) {}

  ionViewWillEnter() {
    this.loadFavorites();
  }

  async loadFavorites() {
    try {
      const userId = this.authService.getUserId();
      if (userId) {
        this.favoriteService.getUserFavorites(userId).subscribe(favorites => {
          this.favorites = favorites;
        });
      }
    } catch (error) {
      console.error('Error loading favorites:', error);
      this.showToast('Error loading favorites');
    }
  }

  async remove(favoriteId: string | undefined, event?: Event) {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    
    if (!favoriteId) {
      this.showToast('Cannot remove favorite: missing ID');
      return;
    }
    
    try {
      await this.favoriteService.removeFromFavorites(favoriteId);
      this.showToast('Removed from favorites');
      this.loadFavorites(); // Refresh list
    } catch (error) {
      console.error('Error removing favorite:', error);
      this.showToast('Error removing favorite');
    }
  }

  close() {
    window.history.back();
  }

  private async showToast(message: string) {
    const toast = await this.toastController.create({
      message,
      duration: 3000,
      position: 'bottom',
      color: 'primary'
    });
    await toast.present();
  }
}


