import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { Firestore, collection, addDoc, getDocs, query } from '@angular/fire/firestore';
import { AuthService } from '../services/auth.service';
import { FirestoreService } from '../services/firestore.service';
import { ProductService } from '../services/product.service';
import { User, Product, Cart, Order, FavoriteItem } from '../models';

@Component({
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule],
})
export class HomePage {
  isLoading = false;
  testData: any[] = [];
  currentUser: User | null = null;
  products: Product[] = [];
  userOrders: Order[] = [];

  constructor(
    private router: Router,
    private firestore: Firestore,
    private authService: AuthService,
    private firestoreService: FirestoreService,
    private productService: ProductService,
    private toastController: ToastController
  ) {
    // Subscribe to current user
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      if (user) {
        this.loadUserOrders();
      }
    });
  }

  goToAuth() {
    this.showLoading();
    setTimeout(() => {
      // If user is already logged in as a regular user, skip the auth page
      if (this.currentUser && this.currentUser.role !== 'admin') {
        this.router.navigate(['/homepage']);
      } else {
        this.router.navigate(['/auth']);
      }
    }, 1500);
  }

  viewMenu() {
    this.showLoading();
    setTimeout(() => {
      this.router.navigate(['/homepage']);
    }, 1500);
  }

  signIn() {
    this.showLoading();
    setTimeout(() => {
      this.router.navigate(['/login']);
    }, 1500);
  }

  private showLoading() {
    this.isLoading = true;
    setTimeout(() => {
      this.isLoading = false;
    }, 1500);
  }

  // Example: Add data to Firestore
  async addTestData() {
    try {
      const testCollection = collection(this.firestore, 'testData');
      const newDoc = await addDoc(testCollection, {
        message: 'Hello from Firebase!',
        timestamp: new Date(),
        user: 'Ionic User'
      });
      console.log('Document added with ID:', newDoc.id);
    } catch (error) {
      console.error('Error adding document:', error);
    }
  }

  // Example: Read data from Firestore
  async loadTestData() {
    try {
      const testCollection = collection(this.firestore, 'testData');
      const q = query(testCollection);
      const querySnapshot = await getDocs(q);
      
      this.testData = [];
      querySnapshot.forEach((doc) => {
        this.testData.push({ id: doc.id, ...doc.data() });
      });
      
      console.log('Loaded data:', this.testData);
    } catch (error) {
      console.error('Error loading documents:', error);
    }
  }

  // === PRODUCT METHODS ===
  
  async loadProducts() {
    try {
      this.products = await this.productService.getAllProducts();
    } catch (error) {
      console.error('Error loading products:', error);
      await this.showToast('Error loading products');
    }
  }

  async seedProducts() {
    try {
      await this.productService.seedProducts();
      await this.showToast('Products seeded successfully');
    } catch (error) {
      console.error('Error seeding products:', error);
      await this.showToast('Error seeding products');
    }
  }

  // === USER METHODS ===
  
  async logout() {
    try {
      await this.authService.logout();
      await this.showToast('Logged out successfully');
      this.router.navigate(['/home']);
    } catch (error: any) {
      console.error('Logout error:', error);
      await this.showToast(error.message || 'Logout failed');
    }
  }

  async loadUserOrders() {
    try {
      if (this.currentUser) {
        this.userOrders = await this.firestoreService.getUserOrders(this.currentUser.id!);
      }
    } catch (error) {
      console.error('Error loading user orders:', error);
    }
  }

  // === HELPER METHODS ===
  
  get greeting(): string {
    if (this.currentUser) {
      const hour = new Date().getHours();
      let timeGreeting = 'Good evening';
      
      if (hour < 12) {
        timeGreeting = 'Good morning';
      } else if (hour < 18) {
        timeGreeting = 'Good afternoon';
      }
      
      return `${timeGreeting}, ${this.currentUser.firstName}!`;
    }
    return 'Welcome to Starsbox!';
  }

  get formattedBalance(): string {
    return this.currentUser ? this.firestoreService.formatPrice(this.currentUser.balance) : '$0.00';
  }

  get isLoggedIn(): boolean {
    return this.authService.isAuthenticated();
  }

  // Get products by category
  getCoffeeProducts(): Product[] {
    return this.products.filter(p => p.category === 'Coffee');
  }

  getHotCoffeeProducts(): Product[] {
    return this.products.filter(p => p.category === 'Hot Coffee');
  }

  getOtherProducts(): Product[] {
    return this.products.filter(p => p.category === 'Others');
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

  // Initialize products on component load
  ionViewWillEnter() {
    this.loadProducts();
  }
}
