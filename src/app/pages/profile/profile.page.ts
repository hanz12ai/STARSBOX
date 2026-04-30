import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent, IonHeader, IonTitle, IonToolbar, IonList, IonItem,
  IonIcon, IonButton, IonAvatar, IonLabel, IonButtons, IonInput,
  IonSpinner, IonToast, IonFooter
} from '@ionic/angular/standalone';
import { Storage, ref, uploadBytes, getDownloadURL } from '@angular/fire/storage';
import { AuthService } from '../../services/auth.service';
import { addIcons } from 'ionicons';
import {
  personOutline, mailOutline, lockClosedOutline, starOutline,
  cashOutline, walletOutline, peopleOutline, chevronForwardOutline,
  logOutOutline, createOutline, closeOutline, checkmarkOutline,
  cameraOutline, camera, homeOutline, heartOutline, arrowBackOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    IonContent, IonHeader, IonTitle, IonToolbar, IonList, IonItem,
    IonIcon, IonButton, IonAvatar, IonLabel, IonButtons, IonInput,
    IonSpinner, IonToast, IonFooter
  ]
})
export class ProfilePage implements OnInit {
  // User data
  firstName = '';
  lastName = '';
  email = '';
  profilePhoto = '';

  // Edit mode
  isEditing = false;
  editFirstName = '';
  editLastName = '';
  isSaving = false;

  // Toast
  toastOpen = false;
  toastMessage = '';
  toastColor = 'primary';

  isLoading = true;

  constructor(
    private router: Router,
    private authService: AuthService,
    private storage: Storage
  ) {
    addIcons({
      personOutline, mailOutline, lockClosedOutline, starOutline,
      cashOutline, walletOutline, peopleOutline, chevronForwardOutline,
      logOutOutline, createOutline, closeOutline, checkmarkOutline,
      cameraOutline, camera, homeOutline, heartOutline, arrowBackOutline
    });
  }

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      if (user) {
        this.firstName = user.firstName || '';
        this.lastName = user.lastName || '';
        this.email = user.email || '';
        this.profilePhoto = user.profilePhoto || '';
      }
      this.isLoading = false;
    });
  }

  get fullName(): string {
    return `${this.firstName} ${this.lastName}`.trim() || 'User';
  }

  get avatarUrl(): string {
    if (this.profilePhoto) return this.profilePhoto;
    const name = encodeURIComponent(this.fullName);
    return `https://ui-avatars.com/api/?name=${name}&background=2d6a4f&color=fff&size=200`;
  }

  startEdit() {
    this.editFirstName = this.firstName;
    this.editLastName = this.lastName;
    this.isEditing = true;
  }

  cancelEdit() {
    this.isEditing = false;
  }

  async saveProfile() {
    if (!this.editFirstName.trim()) {
      this.showToast('First name cannot be empty', 'danger');
      return;
    }
    this.isSaving = true;
    try {
      await this.authService.updateProfile({
        firstName: this.editFirstName.trim(),
        lastName: this.editLastName.trim()
      });
      this.firstName = this.editFirstName.trim();
      this.lastName = this.editLastName.trim();
      this.isEditing = false;
      this.showToast('Profile updated!', 'success');
    } catch (e: any) {
      this.showToast(e.message || 'Failed to save', 'danger');
    } finally {
      this.isSaving = false;
    }
  }

  private async compressImageToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = event => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 400; // Small size to easily fit in Firestore limits
          const MAX_HEIGHT = 400;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          
          // Output directly to a Base64 string
          const dataUrl = canvas.toDataURL('image/jpeg', 0.6); // 60% quality JPEG
          resolve(dataUrl);
        };
        img.onerror = error => reject(error);
      };
      reader.onerror = error => reject(error);
    });
  }

  async onFileSelected(event: any) {
    const file = event.target.files[0];
    if (!file) return;

    const userId = this.authService.getUserId();
    if (!userId) {
      this.showToast('User not authenticated', 'danger');
      return;
    }

    this.isSaving = true;
    this.showToast('Saving photo...', 'primary');

    try {
      // 1. Compress the image to a tiny Base64 string
      const base64Image = await this.compressImageToBase64(file);

      // 2. Save directly to Firestore Database (bypasses Firebase Storage entirely)
      await this.authService.updateProfile({ profilePhoto: base64Image });
      this.profilePhoto = base64Image;
      
      this.showToast('Profile photo updated!', 'success');
    } catch (error: any) {
      this.showToast(error.message || 'Failed to update photo', 'danger');
    } finally {
      this.isSaving = false;
    }
  }

  async logout() {
    try {
      await this.authService.logout();
      this.router.navigate(['/home'], { replaceUrl: true });
    } catch (e: any) {
      this.showToast(e.message || 'Logout failed', 'danger');
    }
  }

  goBack() {
    this.router.navigate(['/homepage']);
  }

  goTo(route: string) {
    this.router.navigate([route]);
  }

  private showToast(message: string, color = 'primary') {
    this.toastMessage = message;
    this.toastColor = color;
    this.toastOpen = true;
  }
}
