export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
export const API_BASE_URL = API_URL;
export const API_V1 = `${API_URL}/api/v1`;

export const ROUTES = {
  HOME: '/',
  LOGIN: '/auth/login',
  REGISTER: '/auth/register',
  VERIFY_EMAIL: '/auth/verify-email',
  PRODUCTS: '/products',
  PRODUCT_DETAIL: '/products/:slug',
  CART: '/cart',
  CHECKOUT: '/checkout',
  ADMIN_DASHBOARD: '/admin',
  ADMIN_PRODUCTS: '/admin/products',
  ADMIN_CATEGORIES: '/admin/categories',
  ADMIN_ORDERS: '/admin/orders',
  ADMIN_USERS: '/admin/users',
  ADMIN_GROUPS: '/admin/groups',
  ADMIN_REVIEWS: '/admin/reviews',
  ADMIN_PAGES: '/admin/pages',
  ADMIN_PROMO: '/admin/promo',
  ADMIN_SITE_SETTINGS: '/admin/site-settings',
  ADMIN_PROFILE: '/admin/profile',
  PAGE: '/page/:slug',
  PROFILE: '/profile',
  ADDRESSES: '/addresses',
  ORDERS: '/orders',
  WISHLIST: '/wishlist',
  CONTACT: '/contact',
  STORE_LOCATION: '/store-location',
  NOT_FOUND: '/404',
  UNAUTHORIZED: '/unauthorized',
} as const;

export const STORAGE_KEYS = {
  USER: 'user',
} as const;
