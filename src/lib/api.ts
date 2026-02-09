import apiClient from './apiClient';
import { API_V1 } from './constants';

// ============ AUTH API ============
export const authAPI = {
  login: async (email: string, password: string) => {
    const params = new URLSearchParams();
    params.append('username', email);
    params.append('password', password);
    return apiClient.post('/auth/login', params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
  },

  refresh: async () => {
    return apiClient.post('/auth/refresh');
  },

  logout: async () => {
    return apiClient.post('/auth/logout');
  },

  register: async (data: { email: string; password: string; full_name?: string }) => {
    return apiClient.post('/users/', data);
  },

  forgotPassword: async (email: string) => {
    return apiClient.post(`/auth/password-recovery/${email}`);
  },

  resetPassword: async (token: string, newPassword: string) => {
    return apiClient.post('/auth/reset-password/', {
      token,
      new_password: newPassword,
    });
  },

  verifyEmail: async (token: string) => {
    return apiClient.post('/auth/verify-email', { token });
  },
};

// ============ USER API ============
export const userAPI = {
  getCurrentUser: async () => {
    return apiClient.get('/users/me');
  },

  updateProfile: async (data: {
    full_name?: string;
    phone_number?: string;
  }) => {
    return apiClient.patch(`${API_V1}/users/me`, data);
  },

  uploadProfileImage: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post(`${API_V1}/users/me/profile-image`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  updatePassword: async (currentPassword: string, newPassword: string) => {
    return apiClient.patch(`${API_V1}/users/me/password`, {
      current_password: currentPassword,
      new_password: newPassword,
    });
  },
};

// ============ ADDRESS API ============
export const addressAPI = {
  getAddresses: async () => {
    return apiClient.get(`${API_V1}/addresses/`);
  },

  getDefaultAddress: async () => {
    return apiClient.get(`${API_V1}/addresses/default`);
  },

  getAddress: async (addressId: number) => {
    return apiClient.get(`${API_V1}/addresses/${addressId}`);
  },

  createAddress: async (data: {
    full_name: string;
    phone_number: string;
    street: string;
    city: string;
    state?: string;
    postal_code?: string;
    country?: string;
    is_default?: boolean;
    address_type?: string;
  }) => {
    return apiClient.post(`${API_V1}/addresses/`, data);
  },

  updateAddress: async (addressId: number, data: {
    full_name?: string;
    phone_number?: string;
    street?: string;
    city?: string;
    state?: string;
    postal_code?: string;
    country?: string;
    is_default?: boolean;
    address_type?: string;
  }) => {
    return apiClient.patch(`${API_V1}/addresses/${addressId}`, data);
  },

  deleteAddress: async (addressId: number) => {
    return apiClient.delete(`${API_V1}/addresses/${addressId}`);
  },

  setDefaultAddress: async (addressId: number) => {
    return apiClient.post(`${API_V1}/addresses/${addressId}/set-default`);
  },
};

// ============ PRODUCTS API ============
export const productsAPI = {
  getProducts: async (params?: {
    skip?: number;
    limit?: number;
    search?: string;
    category_id?: number;
    category_slug?: string;
    flash_deals_only?: boolean;
    trending_only?: boolean;
  }) => {
    // Normalize boolean parameters - axios serializes booleans as "true"/"false" strings
    // Backend expects string "true"/"false" or "1"/"0", so this should work correctly
    const normalizedParams: any = { ...params };
    if (normalizedParams.flash_deals_only !== undefined) {
      // Convert boolean to string for consistent handling
      normalizedParams.flash_deals_only = normalizedParams.flash_deals_only ? 'true' : 'false';
    }
    if (normalizedParams.trending_only !== undefined) {
      normalizedParams.trending_only = normalizedParams.trending_only ? 'true' : 'false';
    }
    return apiClient.get(`${API_V1}/catalog/products`, { params: normalizedParams });
  },

  getProduct: async (slug: string) => {
    return apiClient.get(`${API_V1}/catalog/products/${slug}`);
  },

  createProduct: async (data: any) => {
    return apiClient.post(`${API_V1}/catalog/products`, data);
  },

  updateProduct: async (slug: string, data: any) => {
    return apiClient.patch(`${API_V1}/catalog/products/${slug}`, data);
  },

  deleteProduct: async (slug: string) => {
    return apiClient.delete(`${API_V1}/catalog/products/${slug}`);
  },

  getCategories: async (params?: { skip?: number; limit?: number; search?: string }) => {
    return apiClient.get(`${API_V1}/catalog/categories`, { params });
  },

  createCategory: async (data: { name: string; description?: string; image_url?: string; icon?: string; parent_id?: number }) => {
    return apiClient.post(`${API_V1}/catalog/categories`, data);
  },

  // Product Images
  uploadProductImages: async (productSlug: string, files: File[]) => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });
    return apiClient.post(`${API_V1}/catalog/products/${productSlug}/images`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  uploadVariantImages: async (variantId: number, files: File[]) => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });
    return apiClient.post(`${API_V1}/catalog/variants/${variantId}/images`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  deleteImage: async (imageId: number) => {
    return apiClient.delete(`${API_V1}/catalog/images/${imageId}`);
  },

  setMainImage: async (imageId: number) => {
    return apiClient.patch(`${API_V1}/catalog/images/${imageId}/set-main`);
  },

  updateCategory: async (slug: string, data: { name?: string; description?: string; image_url?: string; icon?: string; parent_id?: number }) => {
    return apiClient.patch(`${API_V1}/catalog/categories/${slug}`, data);
  },

  uploadCategoryImage: async (slug: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post(`${API_V1}/catalog/categories/${slug}/upload-image`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  deleteCategory: async (slug: string) => {
    return apiClient.delete(`${API_V1}/catalog/categories/${slug}`);
  },
};

// ============ CART API ============
export const cartAPI = {
  getCart: async () => {
    // Session ID is automatically added by apiClient interceptor
    return apiClient.get(`${API_V1}/cart/`);
  },

  addItem: async (variantId: number, quantity: number) => {
    // Session ID is automatically added by apiClient interceptor
    return apiClient.post(`${API_V1}/cart/items`, {
      variant_id: variantId,
      quantity,
    });
  },

  updateItem: async (itemId: number, quantity: number) => {
    // Session ID is automatically added by apiClient interceptor
    return apiClient.patch(`${API_V1}/cart/items/${itemId}`, { quantity });
  },

  removeItem: async (itemId: number) => {
    // Session ID is automatically added by apiClient interceptor
    return apiClient.delete(`${API_V1}/cart/items/${itemId}`);
  },

  mergeCart: async (sessionId: string) => {
    return apiClient.post(`${API_V1}/cart/merge`, { session_id: sessionId });
  },
};

// ============ WISHLIST API ============
export const wishlistAPI = {
  getWishlist: async () => {
    return apiClient.get(`${API_V1}/wishlist/`);
  },

  addItem: async (variantId: number) => {
    return apiClient.post(`${API_V1}/wishlist/items`, { variant_id: variantId });
  },

  removeItem: async (variantId: number) => {
    return apiClient.delete(`${API_V1}/wishlist/items/${variantId}`);
  },
};

// ============ ORDERS API ============
export const ordersAPI = {
  getOrders: async () => {
    return apiClient.get(`${API_V1}/orders/`);
  },

  getOrder: async (orderId: number) => {
    return apiClient.get(`${API_V1}/orders/${orderId}`);
  },

  createOrder: async (data: {
    shipping_address?: {
      street: string;
      city: string;
      state?: string;
      postal_code?: string;
      country: string;
    };
    shipping_address_id?: number;
    billing_address_id?: number;
    payment_method?: string;
    payment_method_id?: string;
    promo_code?: string;
  }) => {
    return apiClient.post(`${API_V1}/orders/`, data);
  },

  // Admin
  getAllOrders: async (params?: {
    skip?: number;
    limit?: number;
    status?: string;
    date_from?: string;
    date_to?: string;
    search?: string;
  }) => {
    return apiClient.get(`${API_V1}/orders/admin/all`, { params });
  },

  getOrderAdmin: async (orderId: number) => {
    return apiClient.get(`${API_V1}/orders/admin/${orderId}`);
  },

  deleteOrder: async (orderId: number) => {
    return apiClient.delete(`${API_V1}/orders/admin/${orderId}`);
  },

  updateOrderStatus: async (orderId: number, status: string) => {
    return apiClient.patch(`${API_V1}/orders/${orderId}/status`, { status });
  },
};

// ============ REVIEWS API ============
export const reviewsAPI = {
  getReviews: async (productSlug: string) => {
    return apiClient.get(`${API_V1}/products/${productSlug}/reviews`);
  },

  createReview: async (productSlug: string, data: { rating: number; comment: string }) => {
    return apiClient.post(`${API_V1}/products/${productSlug}/reviews`, data);
  },

  // Admin endpoints
  getAllReviews: async (params?: { skip?: number; limit?: number; search?: string }) => {
    return apiClient.get(`${API_V1}/admin/reviews`, { params });
  },

  deleteReview: async (reviewId: number) => {
    return apiClient.delete(`${API_V1}/admin/reviews/${reviewId}`);
  },

  approveReview: async (reviewId: number, isApproved: boolean) => {
    return apiClient.patch(`${API_V1}/admin/reviews/${reviewId}/approve`, { is_approved: isApproved });
  },
};

// ============ PROMO CODE API ============
export const promoAPI = {
  getPromoCodes: async (params?: { skip?: number; limit?: number; search?: string }) => {
    return apiClient.get(`${API_V1}/promo/promo-codes`, { params });
  },

  createPromoCode: async (data: any) => {
    return apiClient.post(`${API_V1}/promo/promo-codes`, data);
  },

  updatePromoCode: async (id: number, data: any) => {
    return apiClient.patch(`${API_V1}/promo/promo-codes/${id}`, data);
  },

  deletePromoCode: async (id: number) => {
    return apiClient.delete(`${API_V1}/promo/promo-codes/${id}`);
  },

  validatePromoCode: async (code: string, totalAmount: number) => {
    return apiClient.post(`${API_V1}/promo/promo-codes/validate`, {
      code,
      total_amount: totalAmount,
    });
  },
};

// ============ PAGES API ============
export const pagesAPI = {
  getPages: async (params?: { skip?: number; limit?: number; published_only?: boolean; search?: string }) => {
    return apiClient.get(`${API_V1}/pages/`, { params });
  },

  getFooterPages: async () => {
    return apiClient.get(`${API_V1}/pages/footer`);
  },

  getPageBySlug: async (slug: string) => {
    return apiClient.get(`${API_V1}/pages/${slug}`);
  },

  createPage: async (data: {
    title: string;
    slug?: string;
    content: string;
    meta_description?: string;
    is_published?: boolean;
    show_in_footer?: boolean;
    footer_order?: number;
    page_type?: string;
  }) => {
    return apiClient.post(`${API_V1}/pages/`, data);
  },

  updatePage: async (pageId: number, data: {
    title?: string;
    slug?: string;
    content?: string;
    meta_description?: string;
    is_published?: boolean;
    show_in_footer?: boolean;
    footer_order?: number;
    page_type?: string;
  }) => {
    return apiClient.patch(`${API_V1}/pages/${pageId}`, data);
  },

  deletePage: async (pageId: number) => {
    return apiClient.delete(`${API_V1}/pages/${pageId}`);
  },

  uploadPageImage: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post(`${API_V1}/pages/upload-image`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
};

// ============ NEWSLETTER API ============
export const newsletterAPI = {
  subscribe: async (email: string) => {
    return apiClient.post(`${API_V1}/newsletter/subscribe`, { email });
  },
};

// ============ CONTACT API ============
export const contactAPI = {
  submit: async (data: {
    name: string;
    email: string;
    subject: string;
    message: string;
    submission_type?: 'feedback' | 'grievance';
  }) => {
    return apiClient.post(`${API_V1}/contact/`, data);
  },
};

// ============ ADMIN API ============
export const adminAPI = {
  getStats: async () => {
    return apiClient.get(`${API_V1}/admin/stats`);
  },

  getStatsCharts: async (days?: number) => {
    return apiClient.get(`${API_V1}/admin/stats/charts`, {
      params: days != null ? { days } : undefined,
    });
  },

  // Users
  getUsers: async (params?: { skip?: number; limit?: number; search?: string }) => {
    return apiClient.get(`${API_V1}/admin/users`, { params });
  },

  getUser: async (userId: number) => {
    return apiClient.get(`${API_V1}/admin/users/${userId}`);
  },

  createUser: async (data: {
    email: string;
    password: string;
    full_name?: string;
    is_active?: boolean;
    group_ids?: number[];
  }) => {
    return apiClient.post(`${API_V1}/admin/users`, data);
  },

  updateUser: async (userId: number, data: {
    email?: string;
    full_name?: string;
    is_active?: boolean;
    password?: string;
    group_ids?: number[];
  }) => {
    return apiClient.patch(`${API_V1}/admin/users/${userId}`, data);
  },

  deleteUser: async (userId: number) => {
    return apiClient.delete(`${API_V1}/admin/users/${userId}`);
  },

  updateUserRole: async (userId: number, isSuperuser: boolean) => {
    return apiClient.patch(`${API_V1}/admin/users/${userId}/role`, { is_superuser: isSuperuser });
  },

  // User Groups
  getGroups: async () => {
    return apiClient.get(`${API_V1}/admin/groups`);
  },

  getGroup: async (groupId: number) => {
    return apiClient.get(`${API_V1}/admin/groups/${groupId}`);
  },

  createGroup: async (data: {
    name: string;
    description?: string;
    permission_ids?: number[];
  }) => {
    return apiClient.post(`${API_V1}/admin/groups`, data);
  },

  updateGroup: async (groupId: number, data: {
    name?: string;
    description?: string;
    permission_ids?: number[];
  }) => {
    return apiClient.patch(`${API_V1}/admin/groups/${groupId}`, data);
  },

  deleteGroup: async (groupId: number) => {
    return apiClient.delete(`${API_V1}/admin/groups/${groupId}`);
  },

  // Permissions
  getPermissions: async () => {
    return apiClient.get(`${API_V1}/admin/permissions`);
  },

  createPermission: async (data: {
    name: string;
    codename: string;
    description?: string;
  }) => {
    return apiClient.post(`${API_V1}/admin/permissions`, data);
  },

  deletePermission: async (permissionId: number) => {
    return apiClient.delete(`${API_V1}/admin/permissions/${permissionId}`);
  },
};

// ============ SITE CONFIG API ============
export const siteConfigAPI = {
  getConfig: async () => {
    return apiClient.get(`${API_V1}/site-config`);
  },

  updateConfig: async (data: {
    site_title?: string;
    meta_description?: string;
    meta_keywords?: string;
    contact_email?: string;
    contact_phone?: string;
    contact_address?: string;
    social_links?: Record<string, string | null>;
  }) => {
    return apiClient.patch(`${API_V1}/site-config`, data);
  },

  uploadLogo: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post(`${API_V1}/site-config/upload-logo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  uploadFavicon: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post(`${API_V1}/site-config/upload-favicon`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};
