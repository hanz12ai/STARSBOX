import { Component, OnInit, ViewChild, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonList, IonItem, IonButton, IonIcon, IonAvatar, IonLabel, IonButtons, IonModal, IonFooter, IonToast, IonInput, IonSelect, IonSelectOption, IonAlert, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonBadge, ToastController } from '@ionic/angular/standalone';
import { CoffeeDetailComponent } from '../coffee-detail/coffee-detail.component';
import { CartService } from '../services/cart.service';
import { OrderService } from '../services/order.service';
import { AuthService } from '../services/auth.service';
import { Cart, CartItem } from '../models';

@Component({
  selector: 'app-cart',
  templateUrl: './cart.page.html',
  styleUrls: ['./cart.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, IonList, IonItem, IonButton, IonIcon, IonAvatar, IonLabel, IonButtons, IonModal, IonFooter, IonToast, IonInput, IonSelect, IonSelectOption, IonAlert, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, CoffeeDetailComponent]
})
export class CartPage implements OnInit, OnDestroy {
  cartItems: CartItem[] = [];
  @ViewChild(IonModal) modal?: IonModal;
  editingIndex: number | null = null;
  selectedCoffee: CartItem | null = null;

  // Convert CartItem to Coffee format for CoffeeDetailComponent
  get coffeeForModal(): any {
    if (!this.selectedCoffee) return null;
    return {
      name: this.selectedCoffee.name,
      price: this.selectedCoffee.unitPrice,
      image: this.selectedCoffee.imageUrl,
      milkType: this.selectedCoffee.milk,
      size: this.selectedCoffee.size,
      sugarLevel: this.selectedCoffee.sugar,
      desc: '',
      rating: 0,
      reviews: 0,
      isFavorite: false
    };
  }
  // Address & Payment
  userAddress: { name: string; phone: string; street: string; city: string; postalCode: string } | null = null;
  addressForm: { name: string; phone: string; street: string; city: string; postalCode: string } = { name: '', phone: '', street: '', city: '', postalCode: '' };
  paymentMethod: string = '';
  paymentOptions: string[] = ['Cash on Delivery', 'GCash', 'Credit Card'];
  // Last order persistence
  lastOrder: {
    id: string;
    items: Array<{ name: string; quantity: number; price: number; image: string; details?: string }>;
    total: number;
    address: string;
    payment: string;
    status: string;
    eta?: number;
    createdAt?: number;
  } | null = null;
  // UI state
  setupModalOpen = false;
  alertMissingOpen = false;
  alertButtons = [
    { text: 'Later', role: 'cancel', handler: () => this.onAlertLater() },
    { text: 'Set now', role: 'confirm', handler: () => this.onAlertSetNow() }
  ];

  constructor(
    private cartService: CartService,
    private orderService: OrderService,
    private authService: AuthService,
    private router: Router,
    private toastController: ToastController
  ) { }

  ngOnInit() {
    this.loadCart();
    this.loadAddressPayment();
    this.loadLastOrder();
    if (!this.hasAddressAndPayment()) {
      // prompt user to set address & payment
      this.alertMissingOpen = true;
    }
    document.addEventListener('keydown', this.onKeydown);
    (window as any).showCheckoutToast = () => this.showCustomToast();
    (window as any).hideCheckoutToast = () => this.hideCustomToast();
  }

  // Refresh persisted data when returning to this page
  ionViewWillEnter() {
    this.loadCart();
    this.loadAddressPayment();
    this.loadLastOrder();
  }

  ngOnDestroy() {
    document.removeEventListener('keydown', this.onKeydown);
    clearTimeout(this.centerToastTimer);
    clearTimeout(this.orderSummaryTimer);
    delete (window as any).showCheckoutToast;
    delete (window as any).hideCheckoutToast;
  }

  async loadCart() {
    try {
      const userId = this.authService.getUserId();
      if (userId) {
        const userCart = await this.cartService.getUserCart(userId);
        this.cartItems = userCart?.items || [];
      }
    } catch (error) {
      console.error('Error loading cart:', error);
      this.showToast('Error loading cart');
    }
  }

  private loadLastOrder() {
    // Preferred combined key
    const saved = localStorage.getItem('lastOrder');
    if (saved) {
      try {
        this.lastOrder = JSON.parse(saved);
        return;
      } catch {}
    }
    // Backfill from existing keys if present
    try {
      const itemsRaw = localStorage.getItem('last_order_items');
      const totalRaw = localStorage.getItem('last_order_total');
      if (itemsRaw && totalRaw) {
        const items = JSON.parse(itemsRaw);
        const total = Number(totalRaw) || 0;
        const eta = Number(localStorage.getItem('delivery_eta') || '0') || undefined;
        this.lastOrder = {
          id: 'ORD' + (localStorage.getItem('delivery_start') || Date.now().toString()).slice(-6),
          items,
          total,
          address: this.userAddressDisplay || '',
          payment: this.paymentMethod || 'Cash on Delivery',
          status: 'Preparing your order',
          eta,
          createdAt: Date.now()
        };
        localStorage.setItem('lastOrder', JSON.stringify(this.lastOrder));
        return;
      }
    } catch {}
    // If we reach here, there is no persisted last order
    this.lastOrder = null;
  }

  async removeItem(index: number) {
    try {
      const userId = this.authService.getUserId();
      if (userId) {
        await this.cartService.removeFromCart(userId, index);
        await this.loadCart();
      }
    } catch (error) {
      console.error('Error removing item:', error);
      this.showToast('Error removing item');
    }
  }

  editItem(index: number) {
    const item = this.cartItems[index];
    if (!item) return;
    this.editingIndex = index;
    this.selectedCoffee = { ...item };
    setTimeout(() => this.modal?.present(), 0);
  }

  closeEditModal() {
    this.selectedCoffee = null;
    this.editingIndex = null;
    this.modal?.dismiss();
  }

  async handleApplyEdit(updated: any) {
    try {
      const userId = this.authService.getUserId();
      if (this.editingIndex !== null && userId) {
        // Convert Coffee back to CartItem format
        const cartItem: CartItem = {
          productId: updated.name,
          name: updated.name,
          milk: updated.milkType || '',
          size: updated.size || '',
          sugar: updated.sugarLevel || '',
          quantity: 1,
          unitPrice: updated.price,
          lineTotal: updated.price * 1,
          imageUrl: updated.image
        };
        
        await this.cartService.updateCartItem(userId, this.editingIndex, cartItem);
        await this.loadCart();
        this.closeEditModal();
      }
    } catch (error) {
      console.error('Error updating item:', error);
      this.showToast('Error updating item');
    }
  }

  get totalAmount(): number {
    return this.cartItems.reduce((sum, item) => sum + (item.unitPrice || 0) * (item.quantity || 1), 0);
  }

  // Address & Payment helpers
  loadAddressPayment() {
    const addrRaw = localStorage.getItem('user_address');
    this.userAddress = addrRaw ? this.safeParseAddress(addrRaw) : null;
    this.paymentMethod = localStorage.getItem('payment_method') || '';
  }

  saveAddressPayment() {
    const f = this.addressForm;
    const valid = f.name && f.phone && f.street && f.city && f.postalCode && this.paymentMethod;
    if (!valid) {
      this.presentToast('Please complete all address fields and choose a payment method.');
      return;
    }
    this.userAddress = { ...f };
    localStorage.setItem('user_address', JSON.stringify(this.userAddress));
    localStorage.setItem('payment_method', this.paymentMethod);
    this.presentToast('Saved address & payment.');
    this.setupModalOpen = false;
  }

  hasAddressAndPayment(): boolean {
    return !!(this.userAddress && this.userAddress.name && this.userAddress.phone && this.userAddress.street && this.userAddress.city && this.userAddress.postalCode) && !!this.paymentMethod;
  }

  get canCheckout(): boolean {
    return this.cartItems.length > 0 && this.hasAddressAndPayment();
  }

  get userAddressDisplay(): string {
    if (!this.userAddress) return '';
    const a = this.userAddress;
    return `${a.name} • ${a.phone}\n${a.street}\n${a.city} ${a.postalCode}`;
  }

  openSetupModal() {
    const a = this.userAddress;
    this.addressForm = {
      name: a?.name || '',
      phone: a?.phone || '',
      street: a?.street || '',
      city: a?.city || '',
      postalCode: a?.postalCode || ''
    };
    this.setupModalOpen = true;
  }

  private safeParseAddress(raw: string) {
    try {
      const obj = JSON.parse(raw);
      return {
        name: obj?.name || '',
        phone: obj?.phone || '',
        street: obj?.street || '',
        city: obj?.city || '',
        postalCode: obj?.postalCode || ''
      };
    } catch {
      return null;
    }
  }

  async checkout() {
    try {
      const userId = this.authService.getUserId();
      if (!userId) {
        this.showToast('Please login to checkout');
        return;
      }

      if (this.cartItems.length === 0) {
        this.showToast('Your cart is empty.');
        return;
      }
      if (!this.hasAddressAndPayment()) {
        this.showToast('Please set address and payment before checkout.');
        this.alertMissingOpen = true;
        return;
      }

      // Create order
      const order = {
        userId,
        items: this.cartItems,
        total: this.totalAmount,
        deliveryAddress: {
          street: this.userAddress?.street || '',
          city: this.userAddress?.city || '',
          state: '',
          zipCode: this.userAddress?.postalCode || ''
        },
        paymentMethod: {
          type: (this.paymentMethod === 'Cash on Delivery' ? 'cash' : 
                this.paymentMethod === 'GCash' ? 'gcash' : 'starpay') as 'card' | 'cash' | 'starpay' | 'gcash'
        },
        status: 'preparing' as const,
        estimatedDelivery: this.orderService.generateEstimatedDelivery(),
        createdAt: new Date()
      };

      const createdOrder = await this.orderService.createOrder(order);
      
      // Save for summary page
      localStorage.setItem('last_order_items', JSON.stringify(this.cartItems));
      localStorage.setItem('last_order_total', this.totalAmount.toString());
      localStorage.setItem('delivery_start', Date.now().toString());
      localStorage.setItem('delivery_eta', (Date.now() + 30 * 60 * 1000).toString());
      
      // Clear cart
      await this.cartService.clearCart(userId);
      
      // Show success and navigate
      this.showToast('Order placed successfully!');
      this.showCustomToast();
      this.orderSummaryTimer = setTimeout(() => this.router.navigate(['/order-summary']), 3000);
    } catch (error: any) {
      console.error('Checkout error:', error);
      this.showToast(error.message || 'Checkout failed');
    }
  }

  toastOpen = false;
  toastMessage = '';
  private async presentToast(message: string) {
    this.toastMessage = message;
    this.toastOpen = true;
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

  centerToastVisible = false;
  centerToastHiding = false;
  private centerToastTimer: any;
  private readonly CENTER_AUTO_HIDE_MS = 0;
  private readonly CENTER_ANIM_MS = 400;
  private orderSummaryTimer: any;

  showCustomToast() {
    clearTimeout(this.centerToastTimer);
    this.centerToastHiding = false;
    this.centerToastVisible = true;
    if (this.CENTER_AUTO_HIDE_MS > 0) {
      this.centerToastTimer = setTimeout(() => this.hideCustomToast(), this.CENTER_AUTO_HIDE_MS);
    }
  }

  hideCustomToast() {
    if (!this.centerToastVisible && !this.centerToastHiding) return;
    this.centerToastHiding = true;
    this.centerToastVisible = false;
    setTimeout(() => {
      this.centerToastHiding = false;
    }, this.CENTER_ANIM_MS);
  }

  private onKeydown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && (this.centerToastVisible || this.centerToastHiding)) {
      this.hideCustomToast();
    }
  };

  closeCart() {
    clearTimeout(this.orderSummaryTimer);
    this.router.navigate(['/homepage']);
  }

  // Last order actions
  viewOrderDetails() {
    // Reopen the same order summary page with persisted data
    this.router.navigate(['/order-summary']);
  }

  // Quantity controls
  // Quantity controls - using Firebase methods
  async incQty(index: number) {
    try {
      const userId = this.authService.getUserId();
      if (userId) {
        const cart = await this.cartService.getUserCart(userId);
        if (cart && cart.items[index]) {
          const updatedItem = {
            ...cart.items[index],
            quantity: cart.items[index].quantity + 1,
            lineTotal: cart.items[index].unitPrice * (cart.items[index].quantity + 1)
          };
          await this.cartService.updateCartItem(userId, index, updatedItem);
          await this.loadCart();
        }
      }
    } catch (error) {
      console.error('Error updating quantity:', error);
    }
  }

  async decQty(index: number) {
    try {
      const userId = this.authService.getUserId();
      if (userId) {
        const cart = await this.cartService.getUserCart(userId);
        if (cart && cart.items[index] && cart.items[index].quantity > 1) {
          const updatedItem = {
            ...cart.items[index],
            quantity: cart.items[index].quantity - 1,
            lineTotal: cart.items[index].unitPrice * (cart.items[index].quantity - 1)
          };
          await this.cartService.updateCartItem(userId, index, updatedItem);
          await this.loadCart();
        }
      }
    } catch (error) {
      console.error('Error updating quantity:', error);
    }
  }

  async setQty(index: number, value: string | number) {
    try {
      const userId = this.authService.getUserId();
      const q = Math.max(1, Number(value));
      if (userId && !isNaN(q)) {
        const cart = await this.cartService.getUserCart(userId);
        if (cart && cart.items[index]) {
          const updatedItem = {
            ...cart.items[index],
            quantity: q,
            lineTotal: cart.items[index].unitPrice * q
          };
          await this.cartService.updateCartItem(userId, index, updatedItem);
          await this.loadCart();
        }
      }
    } catch (error) {
      console.error('Error setting quantity:', error);
    }
  }

  // Alert handlers
  onAlertLater() {
    this.alertMissingOpen = false;
  }

  onAlertSetNow() {
    this.alertMissingOpen = false;
    this.setupModalOpen = true;
  }
}
