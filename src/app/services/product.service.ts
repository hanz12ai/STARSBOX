import { Injectable } from '@angular/core';
import { Firestore, collection, addDoc, getDocs, getDoc, query, where, orderBy, limit, doc } from '@angular/fire/firestore';
import { Product } from '../models';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  
  constructor(private firestore: Firestore) {}

  // Get all categories from Firestore
  async getCategories(): Promise<string[]> {
    try {
      const categoriesRef = collection(this.firestore, 'categories');
      const q = query(categoriesRef, orderBy('name'));
      const querySnapshot = await getDocs(q);
      const cats: string[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        if (data['name']) cats.push(data['name']);
      });
      // Fallback defaults if Firestore is empty
      return cats.length > 0 ? cats : ['Coffee', 'Hot Coffee', 'Others'];
    } catch (error) {
      console.error('Error getting categories:', error);
      return ['Coffee', 'Hot Coffee', 'Others'];
    }
  }

  // Get all products
  async getAllProducts(): Promise<Product[]> {
    try {
      const productsRef = collection(this.firestore, 'products');
      const q = query(productsRef, orderBy('name'));
      const querySnapshot = await getDocs(q);
      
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

  // Get products by category
  async getProductsByCategory(category: string): Promise<Product[]> {
    try {
      const productsRef = collection(this.firestore, 'products');
      const q = query(productsRef, where('category', '==', category), orderBy('name'));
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

  // Get single product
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

  // Seed products (one-time operation)
  async seedProducts(): Promise<void> {
    try {
      // Check if products already exist
      const existingProducts = await this.getAllProducts();
      if (existingProducts.length > 0) {
        console.log('Products already exist, skipping seeding');
        return;
      }

      const products: Product[] = [
        // Coffee
        {
          name: 'Espresso',
          description: 'Rich and bold espresso shot',
          category: 'Coffee',
          price: 2.50,
          imageUrl: 'https://via.placeholder.com/200x200/8B4513/FFFFFF?text=Espresso',
          rating: 4.5,
          reviewCount: 128,
          customizations: {
            milkOptions: ['Classic', 'Coconut', 'No Lactose', 'Almond'],
            sizeOptions: ['Small', 'Medium', 'Large'],
            sugarLevels: ['25%', '50%', '75%', '100%']
          }
        },
        {
          name: 'Cappuccino',
          description: 'Smooth espresso with steamed milk foam',
          category: 'Coffee',
          price: 3.50,
          imageUrl: 'https://via.placeholder.com/200x200/8B4513/FFFFFF?text=Cappuccino',
          rating: 4.7,
          reviewCount: 256,
          customizations: {
            milkOptions: ['Classic', 'Coconut', 'No Lactose', 'Almond'],
            sizeOptions: ['Small', 'Medium', 'Large'],
            sugarLevels: ['25%', '50%', '75%', '100%']
          }
        },
        {
          name: 'Latte',
          description: 'Creamy espresso with steamed milk',
          category: 'Coffee',
          price: 4.00,
          imageUrl: 'https://via.placeholder.com/200x200/8B4513/FFFFFF?text=Latte',
          rating: 4.6,
          reviewCount: 198,
          customizations: {
            milkOptions: ['Classic', 'Coconut', 'No Lactose', 'Almond'],
            sizeOptions: ['Small', 'Medium', 'Large'],
            sugarLevels: ['25%', '50%', '75%', '100%']
          }
        },
        // Hot Coffee
        {
          name: 'Americano',
          description: 'Espresso diluted with hot water',
          category: 'Hot Coffee',
          price: 3.00,
          imageUrl: 'https://via.placeholder.com/200x200/8B4513/FFFFFF?text=Americano',
          rating: 4.4,
          reviewCount: 87,
          customizations: {
            milkOptions: ['Classic', 'Coconut', 'No Lactose', 'Almond'],
            sizeOptions: ['Small', 'Medium', 'Large'],
            sugarLevels: ['25%', '50%', '75%', '100%']
          }
        },
        {
          name: 'Macchiato',
          description: 'Espresso with a dollop of foam',
          category: 'Hot Coffee',
          price: 3.75,
          imageUrl: 'https://via.placeholder.com/200x200/8B4513/FFFFFF?text=Macchiato',
          rating: 4.8,
          reviewCount: 142,
          customizations: {
            milkOptions: ['Classic', 'Coconut', 'No Lactose', 'Almond'],
            sizeOptions: ['Small', 'Medium', 'Large'],
            sugarLevels: ['25%', '50%', '75%', '100%']
          }
        },
        {
          name: 'Mocha',
          description: 'Espresso with chocolate and steamed milk',
          category: 'Hot Coffee',
          price: 4.50,
          imageUrl: 'https://via.placeholder.com/200x200/8B4513/FFFFFF?text=Mocha',
          rating: 4.7,
          reviewCount: 203,
          customizations: {
            milkOptions: ['Classic', 'Coconut', 'No Lactose', 'Almond'],
            sizeOptions: ['Small', 'Medium', 'Large'],
            sugarLevels: ['25%', '50%', '75%', '100%']
          }
        },
        // Others (Food)
        {
          name: 'Croissant',
          description: 'Buttery French pastry',
          category: 'Others',
          price: 3.25,
          imageUrl: 'https://via.placeholder.com/200x200/F4E4C1/333333?text=Croissant',
          rating: 4.3,
          reviewCount: 76,
          customizations: {
            milkOptions: [],
            sizeOptions: [],
            sugarLevels: []
          }
        },
        {
          name: 'Blueberry Muffin',
          description: 'Fresh blueberry muffin with sugar glaze',
          category: 'Others',
          price: 3.75,
          imageUrl: 'https://via.placeholder.com/200x200/4B0082/FFFFFF?text=Muffin',
          rating: 4.5,
          reviewCount: 94,
          customizations: {
            milkOptions: [],
            sizeOptions: [],
            sugarLevels: []
          }
        },
        {
          name: 'Bagel with Cream Cheese',
          description: 'Toasted bagel with cream cheese spread',
          category: 'Others',
          price: 4.25,
          imageUrl: 'https://via.placeholder.com/200x200/DEB887/333333?text=Bagel',
          rating: 4.2,
          reviewCount: 58,
          customizations: {
            milkOptions: [],
            sizeOptions: [],
            sugarLevels: []
          }
        }
      ];

      // Add all products to Firestore
      const productsRef = collection(this.firestore, 'products');
      for (const product of products) {
        await addDoc(productsRef, product);
      }

      console.log('Products seeded successfully');
    } catch (error) {
      console.error('Error seeding products:', error);
      throw error;
    }
  }
}
