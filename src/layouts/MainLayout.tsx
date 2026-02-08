import { useState, useEffect } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { useSiteConfig } from '../store/siteConfigStore';
import { ROUTES, API_BASE_URL } from '../lib/constants';
import { authAPI, cartAPI, productsAPI, pagesAPI, newsletterAPI } from '../lib/api';
import Breadcrumbs from '../components/Breadcrumbs';
import LogoutConfirmModal from '../components/LogoutConfirmModal';

// Declare Alpine.js types
declare global {
  interface Window {
    Alpine: any;
  }
}

export default function MainLayout() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const { logoUrl, siteTitle, contact, socialLinks } = useSiteConfig();
  const navigate = useNavigate();
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [newsletterMessage, setNewsletterMessage] = useState('');

  // Fetch cart to get item count
  const { data: cart } = useQuery({
    queryKey: ['cart'],
    queryFn: async () => {
      try {
        // Session ID is automatically handled by apiClient interceptor
        const res = await cartAPI.getCart();
        return res.data;
      } catch {
        return { items: [] };
      }
    },
    refetchInterval: 5000, // Refetch every 5 seconds
  });

  // Fetch categories for dropdown
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await productsAPI.getCategories();
      return res.data;
    },
  });

  // Fetch footer pages
  const { data: footerPages = [] } = useQuery({
    queryKey: ['footer-pages'],
    queryFn: async () => {
      try {
        const res = await pagesAPI.getFooterPages();
        return res.data;
      } catch {
        return [];
      }
    },
  });

  const cartItemCount = cart?.items?.reduce((sum: number, item: any) => sum + item.quantity, 0) || 0;

  const handleLogoutClick = () => {
    setShowLogoutModal(true);
  };

  const handleLogoutConfirm = async () => {
    setIsLoggingOut(true);
    try {
      await authAPI.logout();
    } catch (error) {
      console.error('Logout error:', error);
      // Still logout locally even if API call fails
    } finally {
      logout();
      setShowLogoutModal(false);
      setIsLoggingOut(false);
      navigate(ROUTES.HOME);
    }
  };

  const handleLogoutCancel = () => {
    setShowLogoutModal(false);
  };

  const handleCategoryClick = (categorySlug: string) => {
    setCategoriesOpen(false);
    setMobileCategoriesOpen(false);
    setMobileMenuOpen(false);
    navigate(`${ROUTES.PRODUCTS}?category=${categorySlug}`);
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = newsletterEmail.trim();
    if (!email) return;
    setNewsletterStatus('loading');
    setNewsletterMessage('');
    try {
      const res = await newsletterAPI.subscribe(email);
      setNewsletterStatus('success');
      setNewsletterMessage(res?.data?.msg || 'Thank you for subscribing!');
      setNewsletterEmail('');
    } catch (err: any) {
      setNewsletterStatus('error');
      setNewsletterMessage(err.response?.data?.detail || 'Something went wrong.');
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    if (searchQuery.trim()) navigate(`${ROUTES.PRODUCTS}?search=${encodeURIComponent(searchQuery.trim())}&page=1`);
    else navigate(ROUTES.PRODUCTS);
    setSearchQuery('');
  };

  // Close mobile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (mobileMenuOpen && !target.closest('nav')) {
        setMobileMenuOpen(false);
        setMobileCategoriesOpen(false);
      }
    };

    if (mobileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [mobileMenuOpen]);

  // Close user dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (userMenuOpen && !target.closest('[data-user-menu]')) {
        setUserMenuOpen(false);
      }
    };
    if (userMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [userMenuOpen]);

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col">
      {/* Navbar with hero gradient */}
      <nav className="fixed top-4 left-0 right-0 z-50 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto nav-hero-gradient rounded-2xl py-2 px-6 sm:px-8 border border-white/30 flex flex-col gap-0 shadow-xl">
          <div className="flex items-center justify-between min-h-[3.25rem]">
          <div className="flex items-center gap-8 lg:gap-12">
            {/* Logo - larger, navbar height kept by reduced py */}
            <Link to={ROUTES.HOME} className="flex-shrink-0 flex items-center">
              {logoUrl ? (
                <img src={logoUrl} alt={siteTitle} className="h-12 sm:h-14 max-w-[260px] object-contain brightness-0 invert" />
              ) : (
                <span className="text-3xl sm:text-4xl font-extrabold tracking-tighter text-white leading-none">
                  Sasto<span className="text-[#a8cc45]">Ho</span>
                </span>
              )}
            </Link>
            {/* Desktop nav links - light text on gradient */}
            <div className="hidden lg:flex gap-6 xl:gap-8 text-sm font-semibold text-white/90">
              <Link to={ROUTES.HOME} className="hover:text-white transition-colors">
                Home
              </Link>
              <Link to={ROUTES.PRODUCTS} className="hover:text-white transition-colors">
                Products
              </Link>
              <div className="relative">
                <button
                  onClick={() => setCategoriesOpen(!categoriesOpen)}
                  className="flex items-center gap-1 hover:text-white transition-colors focus:outline-none"
                >
                  Categories
                  <svg className={`w-4 h-4 transition-transform ${categoriesOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {categoriesOpen && (
                  <div className="absolute top-full left-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-slate-100 py-2 z-50">
                    <button
                      onClick={() => { setCategoriesOpen(false); navigate(ROUTES.PRODUCTS); }}
                      className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#317791] transition"
                    >
                      All Categories
                    </button>
                    {categories.map((category: any) => (
                      <button
                        key={category.id}
                        onClick={() => handleCategoryClick(category.slug)}
                        className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#317791] transition"
                      >
                        {category.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <Link to={`${ROUTES.PRODUCTS}?flash_deals=true`} className="hover:text-white transition-colors">
                Deals
              </Link>
            </div>
          </div>

          {/* Right: search (inline or modal), cart, admin, user */}
          <div className="flex items-center gap-4 sm:gap-6 flex-shrink-0">
            {/* Search: inline field when open, else icon */}
            <div className="flex-shrink-0">
            {searchOpen ? (
              <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-xs sm:max-w-sm">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products..."
                  className="flex-1 min-w-0 rounded-xl bg-white/95 text-slate-800 px-4 py-2 text-sm border border-white/40 focus:outline-none focus:ring-2 focus:ring-[#a8cc45]/50"
                  autoFocus
                  onBlur={() => { if (!searchQuery.trim()) setSearchOpen(false); }}
                />
                <button type="submit" className="p-2 text-white hover:text-[#a8cc45] transition rounded-lg" aria-label="Search">
                  <i className="fa-solid fa-magnifying-glass text-lg" />
                </button>
                <button type="button" onClick={() => { setSearchOpen(false); setSearchQuery(''); }} className="p-2 text-white/80 hover:text-white transition rounded-lg" aria-label="Close search">
                  <i className="fa-solid fa-times text-lg" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setSearchOpen(true);
                }}
                onMouseDown={(e) => e.stopPropagation()}
                className="text-white/90 hover:text-white transition p-2 min-w-[44px] min-h-[44px] flex items-center justify-center"
                aria-label="Search products"
              >
                <i className="fa-solid fa-magnifying-glass text-lg pointer-events-none" />
              </button>
            )}
            </div>
            <div className="h-6 w-px bg-white/30 hidden sm:block" />
            <Link to={ROUTES.CART} className="relative p-2 group">
              <i className="fa-solid fa-cart-shopping text-white/90 text-lg group-hover:text-white transition" />
              {cartItemCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-[#a8cc45] text-slate-900 text-[10px] font-bold min-w-[18px] h-[18px] px-1.5 py-0.5 rounded-full flex items-center justify-center ring-2 ring-white/80">
                  {cartItemCount > 99 ? '99+' : cartItemCount}
                </span>
              )}
            </Link>
            {isAuthenticated ? (
              <div className="relative flex items-center gap-2 sm:gap-3" data-user-menu>
                {user?.is_superuser && (
                  <Link
                    to={ROUTES.ADMIN_DASHBOARD}
                    className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-md hidden sm:inline-block border border-white/30"
                  >
                    Admin
                  </Link>
                )}
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center justify-center rounded-full ring-2 ring-white/40 hover:ring-[#a8cc45] focus:outline-none transition overflow-hidden"
                  aria-label="User menu"
                >
                  {user?.profile_image ? (
                    <img
                      src={`${API_BASE_URL}${user.profile_image}`}
                      alt={user?.full_name || 'User'}
                      className="w-9 h-9 rounded-full object-cover hover:scale-110 transition"
                    />
                  ) : (
                    <span className="w-9 h-9 rounded-full bg-white/20 text-white flex items-center justify-center">
                      <i className="fa-solid fa-user text-sm" />
                    </span>
                  )}
                </button>
                {userMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-100 py-2 z-50">
                    <div className="px-4 py-3 border-b border-slate-100">
                      <p className="text-sm font-bold text-slate-900 truncate">{user?.full_name || 'Account'}</p>
                      <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                    </div>
                    <Link
                      to={ROUTES.PROFILE}
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#317791] transition"
                    >
                      <i className="fa-solid fa-user w-4 mr-3 text-slate-400" />
                      Profile
                    </Link>
                    <Link
                      to={ROUTES.ORDERS}
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#317791] transition"
                    >
                      <i className="fa-solid fa-clipboard-list w-4 mr-3 text-slate-400" />
                      My Orders
                    </Link>
                    <button
                      onClick={() => { setUserMenuOpen(false); handleLogoutClick(); }}
                      className="flex items-center w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition"
                    >
                      <i className="fa-solid fa-right-from-bracket w-4 mr-3" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link to={ROUTES.LOGIN} className="text-sm font-semibold text-white/90 hover:text-white transition hidden sm:inline">
                  Login
                </Link>
                <Link
                  to={ROUTES.REGISTER}
                  className="bg-[#a8cc45] hover:bg-[#96b83d] text-slate-900 px-4 py-2 rounded-xl text-sm font-bold shadow-md transition"
                >
                  Register
                </Link>
              </>
            )}

            {/* Mobile menu button */}
            <div className="lg:hidden flex items-center">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-lg text-white/90 hover:text-white hover:bg-white/10 focus:outline-none"
                aria-label="Toggle menu"
              >
                {!mobileMenuOpen ? (
                  <svg 
                    className="h-6 w-6" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                ) : (
                  <svg 
                    className="h-6 w-6" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                )}
              </button>
            </div>
          </div>
          </div>

          {/* Mobile Menu - below the bar (light text on gradient) */}
          {mobileMenuOpen && (
            <div className="lg:hidden pt-3 mt-3 border-t border-white/20 animate-in slide-in-from-top-2 duration-200">
              <div className="py-2 space-y-1">
                <Link to={ROUTES.HOME} onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2.5 rounded-lg text-white/90 hover:bg-white/10 hover:text-white transition font-medium">Home</Link>
                <Link to={ROUTES.PRODUCTS} onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2.5 rounded-lg text-white/90 hover:bg-white/10 hover:text-white transition font-medium">Products</Link>
                <Link to={`${ROUTES.PRODUCTS}?flash_deals=true`} onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2.5 rounded-lg text-white/90 hover:bg-white/10 hover:text-white transition font-medium">Deals</Link>
                <div className="px-3 py-2">
                  <button onClick={() => setMobileCategoriesOpen(!mobileCategoriesOpen)} className="w-full flex items-center justify-between py-2 rounded-lg text-white/90 hover:bg-white/10 hover:text-white transition font-medium">
                    <span>Categories</span>
                    <svg className={`w-4 h-4 transition-transform ${mobileCategoriesOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                  </button>
                  {mobileCategoriesOpen && (
                    <div className="mt-1 ml-3 space-y-1">
                      <button onClick={() => { setMobileCategoriesOpen(false); setMobileMenuOpen(false); navigate(ROUTES.PRODUCTS); }} className="block w-full text-left py-2 text-sm text-white/80 hover:text-white transition">All Categories</button>
                      {categories.map((category: any) => (
                        <button key={category.id} onClick={() => handleCategoryClick(category.slug)} className="block w-full text-left py-2 text-sm text-white/80 hover:text-white transition">{category.name}</button>
                      ))}
                    </div>
                  )}
                </div>
                {isAuthenticated ? (
                  <>
                    <div className="flex items-center gap-3 px-3 py-2 border-t border-white/20 mt-2 pt-3">
                      {user?.profile_image ? (
                        <img src={`${API_BASE_URL}${user.profile_image}`} alt="" className="w-10 h-10 rounded-full object-cover ring-2 ring-white/40" />
                      ) : (
                        <span className="w-10 h-10 rounded-full bg-white/20 text-white flex items-center justify-center"><i className="fa-solid fa-user" /></span>
                      )}
                      <span className="font-semibold text-white">{user?.full_name || 'Account'}</span>
                    </div>
                    <Link to={ROUTES.PROFILE} onClick={() => setMobileMenuOpen(false)} className="flex items-center px-3 py-2.5 rounded-lg text-white/90 hover:bg-white/10 hover:text-white transition"><i className="fa-solid fa-user w-4 mr-3 text-white/60" />Profile</Link>
                    <Link to={ROUTES.ORDERS} onClick={() => setMobileMenuOpen(false)} className="flex items-center px-3 py-2.5 rounded-lg text-white/90 hover:bg-white/10 hover:text-white transition"><i className="fa-solid fa-clipboard-list w-4 mr-3 text-white/60" />My Orders</Link>
                    {user?.is_superuser && (
                      <Link to={ROUTES.ADMIN_DASHBOARD} onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2.5 rounded-lg bg-white/20 text-white font-bold hover:bg-white/30 transition border border-white/30">Admin</Link>
                    )}
                    <button onClick={() => { handleLogoutClick(); setMobileMenuOpen(false); }} className="flex items-center w-full px-3 py-2.5 rounded-lg text-red-200 hover:bg-red-500/20 transition"><i className="fa-solid fa-right-from-bracket w-4 mr-3" />Logout</button>
                  </>
                ) : (
                  <>
                    <div className="border-t border-white/20 mt-2 pt-3" />
                    <Link to={ROUTES.LOGIN} onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2.5 rounded-lg text-white/90 hover:bg-white/10 hover:text-white transition font-medium">Login</Link>
                    <Link to={ROUTES.REGISTER} onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2.5 rounded-lg bg-[#a8cc45] text-slate-900 font-bold hover:bg-[#96b83d] transition">Register</Link>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Main Content - pt to clear fixed nav */}
      <main className="flex-1 flex flex-col pt-24">
        <Breadcrumbs />
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-[#1a1a1a] text-gray-300 pt-20 pb-10 mt-20">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
            <div className="space-y-6">
              {logoUrl ? (
                <img src={logoUrl} alt={siteTitle} className="h-14 sm:h-16 max-w-[220px] object-contain brightness-0 invert" />
              ) : (
                <span className="text-2xl font-black tracking-tighter text-white">
                  <span className="text-yellow-400">Sasto</span>Ho
                </span>
              )}
              <p className="text-sm leading-relaxed">
                {contact.address || 'Leading the digital shopping revolution. Quality, trust, and speed delivered to your doorstep.'}
              </p>
              {(contact.email || contact.phone) && (
                <div className="space-y-1 text-sm">
                  {contact.email && (
                    <a href={`mailto:${contact.email}`} className="block hover:text-yellow-400 transition">{contact.email}</a>
                  )}
                  {contact.phone && (
                    <a href={`tel:${contact.phone}`} className="block hover:text-yellow-400 transition">{contact.phone}</a>
                  )}
                </div>
              )}
              {Object.keys(socialLinks).some(k => socialLinks[k]) && (
                <div className="flex gap-3 pt-2">
                  {socialLinks.facebook && (
                    <a href={socialLinks.facebook} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-yellow-400 transition p-1.5 rounded-lg hover:bg-white/5" aria-label="Facebook">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                    </a>
                  )}
                  {socialLinks.twitter && (
                    <a href={socialLinks.twitter} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-yellow-400 transition p-1.5 rounded-lg hover:bg-white/5" aria-label="X (Twitter)">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                    </a>
                  )}
                  {socialLinks.instagram && (
                    <a href={socialLinks.instagram} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-yellow-400 transition p-1.5 rounded-lg hover:bg-white/5" aria-label="Instagram">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
                    </a>
                  )}
                  {socialLinks.linkedin && (
                    <a href={socialLinks.linkedin} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-yellow-400 transition p-1.5 rounded-lg hover:bg-white/5" aria-label="LinkedIn">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
                    </a>
                  )}
                  {socialLinks.youtube && (
                    <a href={socialLinks.youtube} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-yellow-400 transition p-1.5 rounded-lg hover:bg-white/5" aria-label="YouTube">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
                    </a>
                  )}
                </div>
              )}
            </div>

            <div>
              <h4 className="text-white font-bold mb-6">Quick Navigation</h4>
              <ul className="space-y-4 text-sm">
                <li><Link to={ROUTES.PRODUCTS} className="hover:text-yellow-400 transition">Shop All</Link></li>
                <li><Link to={ROUTES.PRODUCTS} className="hover:text-yellow-400 transition">All Categories</Link></li>
                <li><Link to={`${ROUTES.PRODUCTS}?flash_deals=true`} className="hover:text-yellow-400 transition">Flash Deals</Link></li>
                <li><Link to={ROUTES.STORE_LOCATION} className="hover:text-yellow-400 transition">Store Location</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-bold mb-6">Customer Care</h4>
              <ul className="space-y-4 text-sm">
                <li><Link to={ROUTES.CONTACT} className="hover:text-yellow-400 transition">Contact Support</Link></li>
                {footerPages.map((page: any) => (
                  <li key={page.id}>
                    <Link to={`/page/${page.slug}`} className="hover:text-yellow-400 transition">
                      {page.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-white font-bold mb-6">Stay Updated</h4>
              <p className="text-sm mb-4">Subscribe to receive exclusive deals and news.</p>
              <form onSubmit={handleNewsletterSubmit} className="relative">
                <input
                  type="email"
                  placeholder="Email Address"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  required
                  disabled={newsletterStatus === 'loading'}
                  className="w-full bg-white/5 border border-white/10 rounded-lg py-3 px-4 focus:outline-none focus:border-yellow-400 text-sm disabled:opacity-60"
                />
                <button type="submit" disabled={newsletterStatus === 'loading'} className="absolute right-2 top-1.5 bg-yellow-400 text-blue-900 font-bold px-4 py-1.5 rounded-md text-xs disabled:opacity-60">JOIN</button>
              </form>
              {newsletterStatus === 'success' && <p className="text-green-400 text-xs mt-2">{newsletterMessage}</p>}
              {newsletterStatus === 'error' && <p className="text-red-400 text-xs mt-2">{newsletterMessage}</p>}
            </div>
          </div>

          <div className="pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between items-center text-xs text-gray-500">
            <p>&copy; 2026 SastoHo Pvt. Ltd. All Rights Reserved.</p>
            <div className="flex flex-wrap gap-6 mt-4 md:mt-0 justify-center md:justify-end">
              {footerPages
                .filter((page: any) => ['policy', 'page'].includes(page.page_type))
                .map((page: any) => (
                  <Link key={page.id} to={`/page/${page.slug}`} className="hover:text-white transition">
                    {page.title}
                  </Link>
                ))}
            </div>
          </div>
        </div>
      </footer>

      <LogoutConfirmModal
        isOpen={showLogoutModal}
        onClose={handleLogoutCancel}
        onConfirm={handleLogoutConfirm}
        isLoading={isLoggingOut}
      />
    </div>
  );
}
