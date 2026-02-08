import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from './store/authStore';
import { ROUTES } from './lib/constants';

// Layouts
import MainLayout from './layouts/MainLayout';
import AuthLayout from './layouts/AuthLayout';
import AdminLayout from './layouts/AdminLayout';
import DocumentHead from './components/DocumentHead';

// Auth Pages
// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import VerifyEmail from './pages/auth/VerifyEmail';

// Public Pages
import Home from './pages/public/Home';
import ProductList from './pages/public/ProductList';
import ProductDetail from './pages/public/ProductDetail';
import Cart from './pages/public/Cart';
import Checkout from './pages/public/Checkout';
import DynamicPage from './pages/public/DynamicPage';
import Contact from './pages/public/Contact';
import StoreLocation from './pages/public/StoreLocation';

// User Pages
import Profile from './pages/user/Profile';
import Addresses from './pages/user/Addresses';
import Orders from './pages/user/Orders';
import Wishlist from './pages/user/Wishlist';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';
import AdminProducts from './pages/admin/Products';
import AdminOrders from './pages/admin/Orders';
import AdminCategories from './pages/admin/Categories';
import AdminUsers from './pages/admin/Users';
import AdminUserGroups from './pages/admin/UserGroups';
import AdminReviews from './pages/admin/Reviews';
import AdminPages from './pages/admin/Pages';
import AdminPromoCodes from './pages/admin/PromoCodes';
import AdminSiteSettings from './pages/admin/SiteSettings';
import AdminProfile from './pages/admin/Profile';

// Error Pages
import NotFound from './pages/errors/NotFound';
import Unauthorized from './pages/errors/Unauthorized';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// Protected Route wrapper
const ProtectedRoute = ({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) => {
  const { isAuthenticated, user } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  if (adminOnly && !user?.is_superuser) {
    return <Navigate to={ROUTES.UNAUTHORIZED} replace />;
  }

  return <>{children}</>;
};

// Public Route wrapper - redirects authenticated users away from auth pages
const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuthStore();

  if (isAuthenticated) {
    return <Navigate to={ROUTES.HOME} replace />;
  }

  return <>{children}</>;
};

function SessionExpiryHandler() {
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  useEffect(() => {
    const onExpired = () => {
      logout();
      navigate(ROUTES.LOGIN, { replace: true });
    };
    window.addEventListener('auth:sessionExpired', onExpired);
    return () => window.removeEventListener('auth:sessionExpired', onExpired);
  }, [logout, navigate]);
  return null;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <DocumentHead />
        <SessionExpiryHandler />
        <Routes>
          {/* Public Routes with MainLayout (includes Auth pages) */}
          <Route element={<MainLayout />}>
            <Route path={ROUTES.HOME} element={<Home />} />
            <Route path={ROUTES.PRODUCTS} element={<ProductList />} />
            <Route path={ROUTES.PRODUCT_DETAIL} element={<ProductDetail />} />
            <Route path={ROUTES.CART} element={<Cart />} />
            <Route path={ROUTES.CHECKOUT} element={<Checkout />} />
            <Route path={ROUTES.PAGE} element={<DynamicPage />} />
            <Route path={ROUTES.CONTACT} element={<Contact />} />
            <Route path={ROUTES.STORE_LOCATION} element={<StoreLocation />} />
            
            {/* Auth Routes - Public only (redirect if authenticated) */}
            <Route path={ROUTES.LOGIN} element={<PublicRoute><Login /></PublicRoute>} />
            <Route path={ROUTES.REGISTER} element={<PublicRoute><Register /></PublicRoute>} />
            <Route path="/auth/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
            <Route path="/auth/reset-password" element={<PublicRoute><ResetPassword /></PublicRoute>} />
            <Route path="/auth/verify-email" element={<PublicRoute><VerifyEmail /></PublicRoute>} />
            
            {/* Error Pages */}
            <Route path={ROUTES.UNAUTHORIZED} element={<Unauthorized />} />
            <Route path={ROUTES.NOT_FOUND} element={<NotFound />} />
            
            {/* User Routes */}
            <Route path={ROUTES.PROFILE} element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path={ROUTES.ADDRESSES} element={<ProtectedRoute><Addresses /></ProtectedRoute>} />
            <Route path={ROUTES.ORDERS} element={<ProtectedRoute><Orders /></ProtectedRoute>} />
            <Route path={ROUTES.WISHLIST} element={<ProtectedRoute><Wishlist /></ProtectedRoute>} />
            
            {/* Catch-all 404 route - must be last */}
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Admin Routes */}
          <Route element={<AdminLayout />}>
            <Route path={ROUTES.ADMIN_DASHBOARD} element={<ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>} />
            <Route path={ROUTES.ADMIN_PRODUCTS} element={<ProtectedRoute adminOnly><AdminProducts /></ProtectedRoute>} />
            <Route path={ROUTES.ADMIN_CATEGORIES} element={<ProtectedRoute adminOnly><AdminCategories /></ProtectedRoute>} />
            <Route path={ROUTES.ADMIN_ORDERS} element={<ProtectedRoute adminOnly><AdminOrders /></ProtectedRoute>} />
            <Route path={ROUTES.ADMIN_USERS} element={<ProtectedRoute adminOnly><AdminUsers /></ProtectedRoute>} />
            <Route path={ROUTES.ADMIN_GROUPS} element={<ProtectedRoute adminOnly><AdminUserGroups /></ProtectedRoute>} />
            <Route path={ROUTES.ADMIN_REVIEWS} element={<ProtectedRoute adminOnly><AdminReviews /></ProtectedRoute>} />
            <Route path={ROUTES.ADMIN_PAGES} element={<ProtectedRoute adminOnly><AdminPages /></ProtectedRoute>} />
            <Route path={ROUTES.ADMIN_PROMO} element={<ProtectedRoute adminOnly><AdminPromoCodes /></ProtectedRoute>} />
            <Route path={ROUTES.ADMIN_SITE_SETTINGS} element={<ProtectedRoute adminOnly><AdminSiteSettings /></ProtectedRoute>} />
            <Route path={ROUTES.ADMIN_PROFILE} element={<ProtectedRoute adminOnly><AdminProfile /></ProtectedRoute>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
