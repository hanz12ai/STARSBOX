import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule, AlertController, ToastController, LoadingController } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../services/auth.service';
import { addIcons } from 'ionicons';
import { logoGoogle, homeOutline } from 'ionicons/icons';
import { take } from 'rxjs/operators';

@Component({
  selector: 'app-auth',
  templateUrl: './auth.page.html',
  styleUrls: ['./auth.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule],
})
export class AuthPage implements OnInit {
  
  isLogin = true;
  firstName = '';
  lastName = '';
  email = '';
  password = '';
  confirmPassword = '';
  isLoading = false;
  // Keep for template compatibility but always false now — admin redirect removed
  isAdminTrapped = false;

  constructor(
    private router: Router, 
    private alertController: AlertController,
    private toastController: ToastController,
    private loadingController: LoadingController,
    private authService: AuthService
  ) {
    addIcons({ logoGoogle, homeOutline });
  }

  ngOnInit() {
    // Only check once on init — if user is already logged in, route them appropriately
    this.authService.currentUser$.pipe(take(1)).subscribe(async user => {
      if (user) {
        if (user.role === 'admin') {
          // Admin on mobile app — sign them out silently
          await this.authService.logout();
        } else {
          // Already logged-in regular user — go to homepage
          this.router.navigate(['/homepage'], { replaceUrl: true });
        }
      }
    });
  }

  toggleAuth() {
    this.isLogin = !this.isLogin;
  }
  
  goToHome() {
    this.router.navigate(['/home']);
  }

  goToHomePage() {
    this.router.navigate(['/homepage']);
  }

  async handleLogin() {
    const loading = await this.loadingController.create({
      message: 'Signing in...',
      spinner: 'crescent'
    });

    try {
      if (!this.email.trim() || !this.password.trim()) {
        this.showToast('Please enter email and password');
        return;
      }

      await loading.present();
      const user = await this.authService.login(this.email.trim(), this.password.trim());

      if (user.role === 'admin') {
        // Admin tried to log in via mobile app — sign them out and show message
        await this.authService.logout();
        this.showToast('Admin accounts must use the Admin Dashboard to log in.');
        return;
      }

      this.showToast('Login successful!');
      this.goToHomePage();
    } catch (error: any) {
      this.showToast(error.message || 'Login failed');
    } finally {
      loading.dismiss();
    }
  }

  async handleGoogleLogin() {
    const loading = await this.loadingController.create({
      message: 'Connecting to Google...',
      spinner: 'crescent'
    });

    try {
      await loading.present();
      const user = await this.authService.loginWithGoogle();

      if (user.role === 'admin') {
        await this.authService.logout();
        this.showToast('Admin accounts must use the Admin Dashboard.');
        return;
      }

      this.showToast('Google Sign-in successful!');
      this.goToHomePage();
    } catch (error: any) {
      if (error.message !== 'Firebase: Error (auth/popup-closed-by-user).') {
        this.showToast(error.message || 'Google Sign-in failed');
      }
    } finally {
      loading.dismiss();
    }
  }

  async handleSignUp() {
    const loading = await this.loadingController.create({
      message: 'Creating account...',
      spinner: 'crescent'
    });

    try {
      if (!this.firstName.trim() || !this.lastName.trim() || !this.email.trim() || !this.password.trim()) {
        this.showToast('Please fill in all fields');
        return;
      }

      if (this.password !== this.confirmPassword) {
        this.showToast('Passwords do not match');
        return;
      }

      if (this.password.length < 6) {
        this.showToast('Password must be at least 6 characters');
        return;
      }

      await loading.present();
      const userProfile = {
        firstName: this.firstName.trim(),
        lastName: this.lastName.trim(),
        email: this.email.trim()
      };

      const user = await this.authService.register(userProfile, this.password);
      this.showToast('Registration successful!');
      this.goToHomePage();
    } catch (error: any) {
      this.showToast(error.message || 'Registration failed');
    } finally {
      loading.dismiss();
    }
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

  async openForgotPassword() {
    const alert = await this.alertController.create({
      header: 'Reset Password',
      subHeader: 'Enter your email to receive a reset link',
      inputs: [
        {
          name: 'resetEmail',
          type: 'email',
          placeholder: 'Enter your email',
          attributes: { inputmode: 'email' }
        }
      ],
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'Send',
          handler: async (data) => {
            const email = (data?.resetEmail || '').trim();
            if (!email) {
              await this.showToast('Email is required');
              return false;
            }
            
            const loading = await this.loadingController.create({
              message: 'Sending link...',
              spinner: 'crescent'
            });
            await loading.present();
            
            try {
              await this.authService.sendPasswordReset(email);
              await loading.dismiss();
              await this.showToast('Password reset email sent!');
              return true;
            } catch (error: any) {
              await loading.dismiss();
              await this.showToast(error.message || 'Failed to send reset email');
              return false;
            }
          }
        }
      ]
    });
    await alert.present();
  }
}