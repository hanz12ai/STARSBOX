export interface Product {
  id?: string;
  name: string;
  description: string;
  category: 'Coffee' | 'Hot Coffee' | 'Others';
  price: number;
  imageUrl: string;
  rating: number;
  reviewCount: number;
  customizations: ProductCustomizations;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ProductCustomizations {
  milkOptions: string[];
  sizeOptions: string[];
  sugarLevels: string[];
}

export interface FavoriteItem {
  id?: string;
  userId: string;
  productId: string;
  name: string;
  milk: string;
  size: string;
  sugar: string;
  price: number;
  imageUrl?: string;
  createdAt?: Date;
}
