import { Component, OnInit, ViewChild, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { IonContent, IonFooter, IonIcon, IonModal, IonToast, IonMenu, IonList, IonItem, IonLabel, IonBadge, IonMenuToggle, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton } from '@ionic/angular/standalone';
import { MenuController } from '@ionic/angular';
import { IonRippleEffect } from '@ionic/angular/standalone';
import { Coffee, CoffeeDetailComponent } from '../../coffee-detail/coffee-detail.component';
import { CartService } from '../../services/cart.service';
import { FavoriteService } from '../../services/favorite.service';
import { AuthService } from '../../services/auth.service';
import { ProductService } from '../../services/product.service';
import { Subscription } from 'rxjs';

type FaqQuestion =
  | 'How do I place an order?'
  | 'How do I add items to favorites?'
  | 'How do I manage my cart?'
  | 'How do I create an account?'
  | 'How do I search for products?'
  | 'How do ratings work?'
  | 'What payment methods do you accept?'
  | 'Do you offer delivery?'
  | 'How do I use vouchers?'
  | 'How do I customize my profile?';

@Component({
  selector: 'app-homepage',
  templateUrl: './homepage.page.html',
  styleUrls: ['./homepage.page.scss'],
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    IonContent, IonFooter, IonIcon, IonRippleEffect, IonModal, IonToast, CoffeeDetailComponent,
    IonMenu, IonList, IonItem, IonLabel, IonBadge, IonMenuToggle, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton
  ]
})
export class HomepagePage implements OnInit, OnDestroy {
  // User data
  userName = '';
  cartItemCount = 0;
  searchQuery = '';
  activeTab = '';
  
  // Dropdown states
  helpSupportExpanded = false;
  faqsExpanded = false;
  
  // FAQ data
  faqAnswers: Record<FaqQuestion, string | string[]> = {
    'How do I place an order?': [
      'Browse our coffee menu by category.',
      'Click on any item to see details.',
      'Customize your drink (size, milk type, sugar level).',
      'Click "Add to Cart".',
      'Review your cart and proceed to checkout.'
    ],
    'How do I add items to favorites?': [
      'Look for the heart icon on any product card.',
      'Click the heart icon to add to favorites (it will turn red).',
      'View your favorites in the Favorites section from the bottom navigation.'
    ],
    'How do I manage my cart?': [
      'Click the cart icon to view your items.',
      'Adjust quantities using the + and - buttons.',
      'Remove items by clicking the trash icon.',
      'Update your order before checkout.'
    ],
    'How do I create an account?': [
      'Click "Sign Up" on the login screen.',
      'Fill in your first name, last name, email, and password.',
      'Confirm your password.',
      'Click "Sign Up" to create your account.'
    ],
    'How do I search for products?': [
      'Use the search bar at the top of the home screen.',
      'Type the name of the coffee or product you\'re looking for.',
      'Results will filter automatically as you type.'
    ],
    'How do ratings work?': 'Ratings show customer satisfaction: ⭐ 4.0-5.0 stars indicate excellent quality, the number in parentheses shows total reviews. Higher ratings mean more popular and well-liked items.',
    'What payment methods do you accept?': [
      'Credit cards (Visa, MasterCard, American Express)',
      'Debit cards',
      'Digital wallets (Apple Pay, Google Pay)',
      'Mobile payment options'
    ],
    'Do you offer delivery?': 'Yes! We offer delivery services. Select "Delivery" during checkout, enter your address, and choose your preferred delivery time. Delivery fees may apply.',
    'How do I use vouchers?': [
      'Go to the Vouchers section in the menu.',
      'Enter your voucher code.',
      'Apply it to your cart before checkout.',
      'The discount will be automatically applied to your total.'
    ],
    'How do I customize my profile?': [
      'Go to the Profile section.',
      'Click "Edit Profile".',
      'Update your personal information.',
      'Save your changes. Your name will be displayed throughout the app.'
    ]
  };
  
  selectedFaq: FaqQuestion | '' = '';
  showFaqAnswer = false;

  // Category tabs — built dynamically from Firestore categories
  categoryTabs: { id: string; name: string; icon: string }[] = [];

  // Category icon map for known categories; fallback for custom ones
  private categoryIconMap: Record<string, string> = {
    'Coffee': 'cafe-outline',
    'Hot Coffee': 'flame-outline',
    'Others': 'restaurant-outline',
    'Cold Drinks': 'snow-outline',
    'Pastries': 'nutrition-outline',
    'Snacks': 'fast-food-outline',
    'Tea': 'leaf-outline',
  };

  // Quick picks carousel
  quickPicks: any[] = [];

  // Featured drinks with ratings
  featured: any[] = [];

  // Seasonal offers
  seasonalOffers = [
    {
      title: 'Pumpkin Spice is Back! 🎃',
      description: 'Fall flavors are here with our signature Pumpkin Spice Latte',
      discount: '20% OFF',
      img: 'assets/15.png'
    }
  ];

  // Recommendations removed
  recommendations: any[] = [];

  // Recently viewed
  recentlyViewed: { name: string; img: string }[] = [];

  // Catalog from Firestore — keyed by category name
  categoryItems: Record<string, { id?: string; name: string; img: string; price: number; desc: string; rating: number; reviews: number; isFavorite: boolean; isNew: boolean }[]> = {};

  @ViewChild(IonModal) modal?: IonModal;
  selectedCoffee: Coffee | null = null;
  private subscriptions = new Subscription();
  toastOpen = false;
  toastMessage = '';

  constructor(
    private router: Router, 
    private cartService: CartService, 
    private favoriteService: FavoriteService, 
    private menu: MenuController,
    private authService: AuthService,
    private productService: ProductService
  ) {}

  async ngOnInit() {
    this.subscriptions.add(
      this.authService.currentUser$.subscribe(user => {
        if (user) {
          this.userName = user.firstName;
          this.loadCartCount(user.id!);
          this.favoriteService.getUserFavorites(user.id!).subscribe(favs => {
            const favoriteNames = new Set(favs.map(f => f.productId));
            this.syncFavoritesFlags(favoriteNames);
          });
        } else {
          this.syncFavoritesFlags(new Set());
        }
      })
    );

    // Load actual products from Firestore!
    await this.loadProductsFromFirestore();

    // Ensure initial favorite flags are applied if user is logged in
    const userId = this.authService.getUserId();
    if (userId) {
      this.favoriteService.getUserFavorites(userId).subscribe(favs => {
        const favoriteNames = new Set(favs.map(f => f.productId));
        this.syncFavoritesFlags(favoriteNames);
      });
    }
  }

  private async loadProductsFromFirestore() {
    try {
      // Fetch categories first so tabs are built
      const categoryNames = await this.productService.getCategories();

      // Build dynamic category tabs
      this.categoryTabs = categoryNames.map(name => ({
        id: name,
        name: name,
        icon: this.categoryIconMap[name] ?? 'pricetag-outline'
      }));

      // Set first tab as active if not yet set or no longer valid
      if (!this.activeTab || !categoryNames.includes(this.activeTab)) {
        this.activeTab = categoryNames[0] ?? 'Coffee';
      }

      // Reset category item buckets
      this.categoryItems = {};
      categoryNames.forEach(name => { this.categoryItems[name] = []; });

      const products = await this.productService.getAllProducts();

      for (const p of products) {
        // Calculate if new (created within last 7 days)
        let isNew = false;
        if (p.createdAt) {
          const createdAtDate = (p.createdAt as any).seconds ? new Date((p.createdAt as any).seconds * 1000) : new Date(p.createdAt as any);
          const diffTime = Math.abs(new Date().getTime() - createdAtDate.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
          isNew = diffDays <= 7;
        }

        const mappedItem = {
          id: p.id,
          name: p.name,
          img: p.imageUrl,
          price: p.price,
          desc: p.description,
          rating: p.rating || 5,
          reviews: p.reviewCount || 0,
          isFavorite: false,
          isNew: isNew
        };

        // Route to matching category bucket (or 'Others' as fallback)
        if (this.categoryItems[p.category] !== undefined) {
          this.categoryItems[p.category].push(mappedItem);
        } else {
          // Category not in Firestore list — add an ad-hoc bucket
          if (!this.categoryItems['Others']) this.categoryItems['Others'] = [];
          this.categoryItems['Others'].push(mappedItem);
        }
      }

      // Convenience aliases used by existing template references
      // (kept for backward-compat with Quick Picks / Featured)
      const coffeeList = this.categoryItems['Coffee'] ?? [];
      const hotList = this.categoryItems['Hot Coffee'] ?? [];

      // Auto-populate Quick Picks and Featured with top items
      this.quickPicks = [...coffeeList.slice(0, 5), ...hotList.slice(0, 2)];
      this.featured = [...coffeeList.slice(-3)];

      // Sync favorites flags again after loading products
      const userId = this.authService.getUserId();
      if (userId) {
        this.favoriteService.getUserFavorites(userId).subscribe(favs => {
          const favoriteNames = new Set(favs.map(f => f.productId));
          this.syncFavoritesFlags(favoriteNames);
        });
      }
    } catch (error) {
      console.error('Failed to load products from Firestore', error);
      this.presentToast('Failed to load products from database');
    }
  }

  private async loadCartCount(userId: string) {
    try {
      this.cartItemCount = await this.cartService.getCartItemCount(userId);
    } catch (error) {
      console.error('Error loading cart count:', error);
    }
  }

  ionViewWillEnter() {
    const userId = this.authService.getUserId();
    if (userId) {
      this.loadCartCount(userId);
    }
    // Refresh products each time the page becomes active
    this.loadProductsFromFirestore();
  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe();
  }

  private includesQuery(text: string): boolean {
    const q = (this.searchQuery || '').trim().toLowerCase();
    if (!q) return true;
    return (text || '').toLowerCase().includes(q);
  }

  get filteredQuickPicks() {
    return this.quickPicks.filter(item => this.includesQuery(item.name));
  }

  get filteredFeatured() {
    return this.featured.filter(item => this.includesQuery(item.name) || this.includesQuery(item.desc || ''));
  }

  get filteredRecentlyViewed() {
    return this.recentlyViewed.filter(rec => this.includesQuery(rec.name));
  }

  get filteredSeasonalOffers() {
    return this.seasonalOffers.filter(off => this.includesQuery(off.title) || this.includesQuery(off.description));
  }

  get isSearchActive(): boolean {
    return (this.searchQuery || '').trim().length > 0;
  }

  get hasResults(): boolean {
    return (
      this.filteredQuickPicks.length > 0 ||
      this.filteredFeatured.length > 0 ||
      this.filteredRecentlyViewed.length > 0 ||
      this.filteredSeasonalOffers.length > 0
    );
  }

  getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  }

  setActiveTab(tabId: string) {
    this.activeTab = tabId;
    // Filter content based on active tab
  }

  openCoffeeModal(coffee: any) {
    this.selectedCoffee = {
      name: coffee.name,
      image: coffee.img,
      price: coffee.price,
      milkType: 'Classic',
      size: 'Medium',
      sugarLevel: '100%',
      rating: coffee.rating,
      reviews: coffee.reviews
    };
    setTimeout(() => this.modal?.present(), 0);
  }

  closeCoffeeModal() {
    this.selectedCoffee = null;
    this.modal?.dismiss();
  }

  async handleAddToCart(coffee: Coffee) {
    try {
      const userId = this.authService.getUserId();
      if (!userId) {
        this.presentToast('Please login to add items to cart');
        return;
      }

      // Convert Coffee to CartItem format
      const cartItem = {
        productId: coffee.name,
        name: coffee.name,
        milk: coffee.milkType || 'Classic',
        size: coffee.size || 'Medium',
        sugar: coffee.sugarLevel || '100%',
        quantity: 1,
        unitPrice: coffee.price,
        imageUrl: coffee.image
      };

      await this.cartService.addToCart(userId, cartItem);
      this.cartItemCount = await this.cartService.getCartItemCount(userId);
      this.addToRecentlyViewed({ name: coffee.name, img: coffee.image });
      this.presentToast('Added to cart');
      this.closeCoffeeModal();
    } catch (error) {
      console.error('Error adding to cart:', error);
      this.presentToast('Error adding to cart');
    }
  }

  async handleOrderNow(coffee: Coffee) {
    try {
      const userId = this.authService.getUserId();
      if (!userId) {
        this.presentToast('Please login to add items to cart');
        return;
      }

      const cartItem = {
        productId: coffee.name,
        name: coffee.name,
        milk: coffee.milkType || 'Classic',
        size: coffee.size || 'Medium',
        sugar: coffee.sugarLevel || '100%',
        quantity: 1,
        unitPrice: coffee.price,
        imageUrl: coffee.image
      };

      await this.cartService.addToCart(userId, cartItem);
      this.cartItemCount = await this.cartService.getCartItemCount(userId);
      this.addToRecentlyViewed({ name: coffee.name, img: coffee.image });
      this.presentToast('Added to cart');
      this.closeCoffeeModal();
      this.goToCart();
    } catch (error) {
      console.error('Error adding to cart:', error);
      this.presentToast('Error adding to cart');
    }
  }

  quickAddToCart(coffee: any) {
    this.openCoffeeModal(coffee);
  }

  addToCart(item: any) {
    this.openCoffeeModal(item);
  }

  // Others: add directly to cart without opening modal, and omit details
  async addOtherToCart(item: { name: string; img: string; price: number }) {
    try {
      const userId = this.authService.getUserId();
      if (!userId) {
        this.presentToast('Please login to add items to cart');
        return;
      }

      const cartItem = {
        productId: item.name,
        name: item.name,
        milk: '',
        size: '',
        sugar: '',
        quantity: 1,
        unitPrice: item.price,
        imageUrl: item.img
      };

      await this.cartService.addToCart(userId, cartItem);
      this.cartItemCount = await this.cartService.getCartItemCount(userId);
    this.addToRecentlyViewed({ name: item.name, img: item.img });
    this.presentToast('Added to cart');
    } catch (error) {
      console.error('Error adding to cart:', error);
      this.presentToast('Error adding to cart');
    }
  }

  // Filtered views per category tab with search support
  getFilteredItemsForTab(categoryName: string) {
    return (this.categoryItems[categoryName] || []).filter(item => this.includesQuery(item.name));
  }

  // Keep legacy getters for Quick Picks / Featured which still use Coffee directly
  get filteredCoffeeItems() {
    return (this.categoryItems['Coffee'] || []).filter(item => this.includesQuery(item.name));
  }

  get filteredHotItems() {
    return (this.categoryItems['Hot Coffee'] || []).filter(item => this.includesQuery(item.name));
  }

  get filteredOtherItems() {
    return (this.categoryItems['Others'] || []).filter(item => this.includesQuery(item.name));
  }

  private addToRecentlyViewed(entry: { name: string; img: string }) {
    const existing = this.recentlyViewed.filter(x => x.name !== entry.name);
    this.recentlyViewed = [entry, ...existing].slice(0, 5);
  }

  private presentToast(message: string) {
    this.toastMessage = message;
    this.toastOpen = true;
    // ion-toast auto-dismisses based on duration set in template
  }

  async toggleFavorite(item: any, event?: Event) {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    const userId = this.authService.getUserId();
    if (!userId) {
      this.presentToast('Please login to add to favorites');
      return;
    }
    try {
      const favoriteData = {
        productId: item.name,
        name: item.name,
        milk: 'Classic',
        size: 'Medium',
        sugar: '100%',
        price: item.price,
        imageUrl: item.img
      };
      const isFav = await this.favoriteService.toggleFavorite(userId, item.name, favoriteData);
      item.isFavorite = isFav;
      this.presentToast(isFav ? 'Added to favorites' : 'Removed from favorites');
    } catch (e) {
      this.presentToast('Error updating favorites');
    }
  }

  goToCart() {
    this.router.navigate(['/cart']);
  }

  // Using ion-menu-toggle in template; keep helper if needed elsewhere
  openMenu() { this.menu.open('main-menu'); }
  
  // Dropdown toggle methods
  toggleHelpSupport() {
    this.helpSupportExpanded = !this.helpSupportExpanded;
    // Close FAQs if it's open
    if (this.faqsExpanded) {
      this.faqsExpanded = false;
    }
  }
  
  toggleFAQs() {
    this.faqsExpanded = !this.faqsExpanded;
    // Close Help & Support if it's open
    if (this.helpSupportExpanded) {
      this.helpSupportExpanded = false;
    }
  }
  
  // FAQ answer methods
  showFaqAnswerModal(question: string) {
    this.selectedFaq = question as FaqQuestion;
    this.showFaqAnswer = true;
  }
  
  closeFaqAnswer() {
    this.showFaqAnswer = false;
    this.selectedFaq = '';
  }

  // Helper for template type check
  isArray(val: any): val is any[] {
    return Array.isArray(val);
  }

  // Ensure all UI lists reflect current favorites
  private syncFavoritesFlags(favoriteNames: Set<string>) {
    const apply = (arr: { name: string; isFavorite: boolean }[]) => {
      for (const it of arr) {
        it.isFavorite = favoriteNames.has(it.name);
      }
    };
    apply(this.featured);
    apply(this.quickPicks);
    // Apply to all dynamic category buckets
    Object.values(this.categoryItems).forEach(arr => apply(arr));
  }

  // trackBy helpers to preserve DOM elements
  trackByName(_: number, item: { name: string }) { return item.name; }
  trackByRecent(_: number, item: { name: string; img: string }) { return item.name; }
}
