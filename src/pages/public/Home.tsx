import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ROUTES, API_URL } from '../../lib/constants';
import { productsAPI, cartAPI } from '../../lib/api';
import { sessionManager } from '../../lib/sessionManager';
import Toast from '../../components/Toast';
import heroImg0 from '../../assets/images/product_spotlight.jpg';
import heroImg1 from '../../assets/images/product_spotlight_1.jpg';
import heroImg2 from '../../assets/images/product_spotlight_2.jpg';

const TRENDING_LIMIT = 8;
const FLASH_DEAL_LIMIT = 8;
const LATEST_LIMIT = 8;
const CATEGORIES_LIMIT = 10;
const HERO_SLIDE_INTERVAL_MS = 5000;
const HERO_CAROUSEL_IMAGES = [heroImg0, heroImg1, heroImg2];

/** Live-updating countdown for flash deal end time. Shows negative (ended) time when past end. */
function FlashDealCountdown({ endTime }: { endTime: string | null | undefined }) {
  const end = endTime ? new Date(endTime).getTime() : 0;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!end) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [end]);

  if (!end) return null;
  const diffMs = end - now;
  const totalSeconds = Math.abs(Math.floor(diffMs / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  const isEnded = diffMs <= 0;

  if (isEnded) {
    return (
      <p className="text-xs text-slate-500 mb-2 font-medium">
        Ended {days}d {hours}h {pad(minutes)}m ago
      </p>
    );
  }
  return (
    <p className="text-xs text-slate-600 mb-2 font-medium tabular-nums">
      Ends in {days}d {hours}h {pad(minutes)}m {pad(seconds)}s
    </p>
  );
}

export default function Home() {
  const queryClient = useQueryClient();
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [heroLoaded, setHeroLoaded] = useState(false);
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);
  const heroImageUrls = HERO_CAROUSEL_IMAGES;

  useEffect(() => {
    const t = setTimeout(() => setHeroLoaded(true), 100);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (heroImageUrls.length <= 1) return;
    const id = setInterval(() => {
      setHeroSlideIndex((i) => (i + 1) % heroImageUrls.length);
    }, HERO_SLIDE_INTERVAL_MS);
    return () => clearInterval(id);
  }, [heroImageUrls.length]);

  const { data: categories = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await productsAPI.getCategories({ limit: CATEGORIES_LIMIT });
      return res.data;
    },
  });

  const { data: flashDealProducts = [], isLoading: flashDealLoading } = useQuery({
    queryKey: ['products', 'flash-deals'],
    queryFn: async () => {
      const res = await productsAPI.getProducts({ limit: FLASH_DEAL_LIMIT, flash_deals_only: true });
      return res.data;
    },
  });

  const { data: trendingData = [], isLoading: trendingLoading } = useQuery({
    queryKey: ['products', 'trending'],
    queryFn: async () => {
      const res = await productsAPI.getProducts({ limit: TRENDING_LIMIT, trending_only: true });
      return res.data;
    },
  });

  const { data: latestProducts = [], isLoading: latestLoading } = useQuery({
    queryKey: ['products', 'latest'],
    queryFn: async () => {
      const res = await productsAPI.getProducts({ limit: LATEST_LIMIT });
      return res.data;
    },
  });

  const { data: fallbackProducts = [] } = useQuery({
    queryKey: ['products', 'home-fallback'],
    queryFn: async () => {
      const res = await productsAPI.getProducts({ limit: 4 });
      return res.data;
    },
    enabled: !trendingLoading && trendingData.length === 0,
  });

  const trendingProducts = trendingData.length > 0 ? trendingData : fallbackProducts;

  const addToCartMutation = useMutation({
    mutationFn: ({ variantId }: { variantId: number }) => cartAPI.addItem(variantId, 1),
    onSuccess: (response) => {
      const cart = response?.data;
      if (cart?.session_id) sessionManager.setSessionId(cart.session_id);
      queryClient.setQueryData(['cart'], cart ?? null);
      setToast({ message: 'Added to cart!', type: 'success' });
    },
    onError: () => setToast({ message: 'Could not add to cart', type: 'error' }),
  });

  const formatPrice = (price: number) => `Rs. ${price.toLocaleString('en-NP')}`;

  const getProductImage = (product: any) => {
    if (product?.images?.length) {
      const url = product.images[0].url;
      return url.startsWith('http') ? url : `${API_URL}/${url}`;
    }
    if (product?.variants?.[0]?.images?.length) {
      const url = product.variants[0].images[0].url;
      return url.startsWith('http') ? url : `${API_URL}/${url}`;
    }
    return 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=400';
  };

  const getProductPrice = (product: any) => {
    if (product?.variants?.[0] == null) return 0;
    const base = parseFloat(product.variants[0].price);
    if (product.is_flash_deal && product.flash_deal_price != null) return parseFloat(product.flash_deal_price);
    if (product.discount_percentage) return base * (1 - parseFloat(product.discount_percentage) / 100);
    if (product.discount_amount) return base - parseFloat(product.discount_amount);
    return base;
  };

  const getFirstVariantId = (product: any) => product?.variants?.[0]?.id ?? 0;

  const renderProductCard = (product: any, options?: { showFlashBadge?: boolean; showTrendingBadge?: boolean }) => (
    <div
      key={product.id}
      className="group relative bg-white rounded-[2.5rem] p-4 transition-all duration-500 hover:shadow-[0_20px_50px_rgba(49,119,145,0.1)] border border-slate-100"
    >
      <div className="relative aspect-square rounded-[2rem] bg-slate-50 overflow-hidden mb-6">
        <Link to={`/products/${product.slug}`}>
          <img
            src={getProductImage(product)}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-110 transition duration-700"
          />
        </Link>
        {options?.showFlashBadge && product.is_flash_deal && (
          <span className="absolute top-3 left-3 bg-red-500 text-white text-xs font-black uppercase px-3 py-1.5 rounded-xl shadow-lg">
            Flash Deal
          </span>
        )}
        {options?.showFlashBadge && product.is_flash_deal && (
          <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-green-500 text-white text-[10px] font-black uppercase px-2.5 py-1.5 rounded-xl shadow-lg">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
            </span>
            <i className="fa-solid fa-satellite-dish text-[10px]" aria-hidden />
            <span>Live</span>
          </div>
        )}
        {options?.showTrendingBadge && product.is_trending && !options?.showFlashBadge && (
          <span className="absolute top-3 right-3 text-xs font-bold text-[#a8cc45] bg-[#a8cc45]/10 px-2 py-1 rounded-lg">
            NEW
          </span>
        )}
        <div className="absolute inset-0 bg-[#317791]/20 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-3">
          <Link
            to={`/products/${product.slug}`}
            className="bg-white text-[#317791] w-12 h-12 rounded-xl hover:bg-[#a8cc45] hover:text-white transition flex items-center justify-center"
          >
            <i className="fa-solid fa-eye" />
          </Link>
          <button
            type="button"
            onClick={() => {
              const variantId = getFirstVariantId(product);
              if (variantId) addToCartMutation.mutate({ variantId });
              else setToast({ message: 'Product not available', type: 'error' });
            }}
            disabled={addToCartMutation.isPending || !getFirstVariantId(product)}
            className="bg-white text-[#317791] w-12 h-12 rounded-xl hover:bg-[#a8cc45] hover:text-white transition flex items-center justify-center disabled:opacity-50"
          >
            <i className="fa-solid fa-cart-plus" />
          </button>
        </div>
      </div>
      <div className="px-3 pb-4">
        <div className="flex justify-between items-start mb-2">
          <Link to={`/products/${product.slug}`}>
            <h4 className="font-bold text-lg text-slate-800 leading-tight hover:text-[#317791] transition line-clamp-2">
              {product.name}
            </h4>
          </Link>
        </div>
        {options?.showFlashBadge && product.is_flash_deal && (
          <FlashDealCountdown endTime={product.flash_deal_end} />
        )}
        <div className="flex items-center justify-between gap-2">
          <span className="text-2xl font-black text-slate-900">
            {formatPrice(getProductPrice(product))}
          </span>
          {product.is_flash_deal && product.variants?.[0]?.price && (
            <span className="text-sm text-slate-400 line-through">
              {formatPrice(parseFloat(product.variants[0].price))}
            </span>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="bg-[#f8fafc] text-slate-900" style={{ fontFamily: "'Outfit', sans-serif" }}>
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* Hero - no nav here; MainLayout provides header */}
      <header className="hero-mesh min-h-[85vh] pt-14 pb-20 flex items-center relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center relative z-10">
          <div className="space-y-8">
            <div
              className={`inline-flex items-center gap-2 glass-panel py-2 px-4 rounded-full text-[10px] font-black uppercase tracking-widest text-white border border-white/20 transition-all duration-1000 ${
                heroLoaded ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-[#a8cc45] animate-ping" />
              Live in Nepal: Season 2026
            </div>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-black text-white leading-none">
              Tech. Style.
              <br />
              <span className="text-[#a8cc45]">Reimagined.</span>
            </h2>
            <p className="text-lg sm:text-xl text-white/80 max-w-lg leading-relaxed">
              Discover a curated collection of premium gadgets and essentials delivered straight to your door across Nepal.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                to={ROUTES.PRODUCTS}
                className="bg-[#a8cc45] text-slate-900 px-8 py-4 rounded-2xl font-bold shadow-xl shadow-[#a8cc45]/20 hover:-translate-y-1 transition-all active:scale-95"
              >
                Shop Collection
              </Link>
              <Link
                to={ROUTES.PRODUCTS}
                className="glass-panel text-white px-8 py-4 rounded-2xl font-bold hover:bg-white/10 transition border border-white/20"
              >
                Browse All
              </Link>
            </div>
          </div>

          <div className="relative group hidden lg:block">
            <div className="relative z-10 rounded-[3rem] overflow-hidden aspect-square border-[12px] border-white/10 shadow-2xl transform group-hover:rotate-2 transition-transform duration-700">
              <div className="relative w-full h-full">
                {heroImageUrls.map((url, idx) => (
                  <img
                    key={url}
                    src={url}
                    alt={`Hero slide ${idx + 1}`}
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
                      idx === heroSlideIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'
                    }`}
                  />
                ))}
              </div>
              {heroImageUrls.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setHeroSlideIndex((i) => (i - 1 + heroImageUrls.length) % heroImageUrls.length)}
                    className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-white/20 hover:bg-white/40 text-white backdrop-blur-sm transition flex items-center justify-center"
                    aria-label="Previous slide"
                  >
                    <i className="fa-solid fa-chevron-left" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroSlideIndex((i) => (i + 1) % heroImageUrls.length)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-white/20 hover:bg-white/40 text-white backdrop-blur-sm transition flex items-center justify-center"
                    aria-label="Next slide"
                  >
                    <i className="fa-solid fa-chevron-right" />
                  </button>
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-2">
                    {heroImageUrls.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setHeroSlideIndex(idx)}
                        className={`w-2.5 h-2.5 rounded-full transition ${
                          idx === heroSlideIndex ? 'bg-[#a8cc45] scale-110' : 'bg-white/50 hover:bg-white/80'
                        }`}
                        aria-label={`Go to slide ${idx + 1}`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
            <div className="absolute -top-6 -left-6 z-30 glass-panel p-6 rounded-3xl shadow-2xl animate-bounce border border-white/20" style={{ animationDuration: '4s' }}>
              <p className="text-[10px] font-bold text-slate-400 uppercase">Starting From</p>
              <p className="text-2xl font-black text-[#317791]">Rs. 1,200</p>
            </div>
          </div>
        </div>
        <div className="absolute top-1/2 left-1/4 w-96 h-96 bg-[#a8cc45]/30 rounded-full blur-[120px] pointer-events-none" />
      </header>

      {/* Category pills */}
      <section className="max-w-7xl mx-auto px-6 -mt-12 relative z-20">
        <div className="flex flex-wrap justify-center gap-4">
          {categoriesLoading ? (
            <div className="text-slate-500 text-sm font-semibold py-2">Loading categories...</div>
          ) : categories.length > 0 ? (
            categories.map((cat: any) => (
              <Link
                key={cat.id}
                to={`${ROUTES.PRODUCTS}?category=${cat.slug}`}
                className="glass-panel px-8 py-4 rounded-2xl font-bold text-slate-700 hover:bg-[#317791] hover:text-white transition-all duration-300 hover:shadow-lg hover:-translate-y-1 border border-white/40"
              >
                {cat.name}
              </Link>
            ))
          ) : (
            ['Laptops', 'Watches', 'Audio', 'Footwear', 'Gaming'].map((name) => (
              <Link
                key={name}
                to={ROUTES.PRODUCTS}
                className="glass-panel px-8 py-4 rounded-2xl font-bold text-slate-700 hover:bg-[#317791] hover:text-white transition-all duration-300 hover:shadow-lg hover:-translate-y-1 border border-white/40"
              >
                {name}
              </Link>
            ))
          )}
        </div>
      </section>

      {/* Flash Deal */}
      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-12">
          <div>
            <span className="text-red-500 font-bold text-sm tracking-widest uppercase">Limited Time</span>
            <h3 className="text-3xl sm:text-4xl font-black mt-2 text-slate-900">Flash Deals</h3>
          </div>
          <Link
            to={`${ROUTES.PRODUCTS}?flash_deals=true`}
            className="text-[#317791] font-bold flex items-center gap-2 group"
          >
            View all deals
            <i className="fa-solid fa-arrow-right group-hover:translate-x-2 transition" />
          </Link>
        </div>

        {flashDealLoading ? (
          <div className="flex justify-center py-16">
            <div className="w-10 h-10 border-4 border-[#317791] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : flashDealProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
            {flashDealProducts.slice(0, 4).map((product: any) => renderProductCard(product, { showFlashBadge: true }))}
          </div>
        ) : (
          <div className="text-center py-12 text-slate-500 bg-slate-50 rounded-3xl border border-slate-100">
            <p className="mb-4">No active flash deals right now. Check back soon!</p>
            <Link
              to={ROUTES.PRODUCTS}
              className="inline-block bg-[#317791] text-white px-6 py-3 rounded-2xl font-bold hover:bg-[#2a6a80] transition"
            >
              Browse all products
            </Link>
          </div>
        )}
      </section>

      {/* Trending Now */}
      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-12">
          <div>
            <span className="text-[#317791] font-bold text-sm tracking-widest uppercase">Curated For You</span>
            <h3 className="text-3xl sm:text-4xl font-black mt-2 text-slate-900">Trending Now</h3>
          </div>
          <Link
            to={`${ROUTES.PRODUCTS}?trending=true`}
            className="text-[#317791] font-bold flex items-center gap-2 group"
          >
            Browse Full Catalog
            <i className="fa-solid fa-arrow-right group-hover:translate-x-2 transition" />
          </Link>
        </div>

        {trendingLoading ? (
          <div className="flex justify-center py-16">
            <div className="w-10 h-10 border-4 border-[#317791] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
            {(trendingProducts.length ? trendingProducts : []).slice(0, 4).map((product: any) =>
              renderProductCard(product, { showTrendingBadge: true })
            )}
          </div>
        )}

        {!trendingLoading && (!trendingProducts || trendingProducts.length === 0) && (
          <div className="text-center py-12 text-slate-500">
            <p className="mb-4">No trending products yet.</p>
            <Link
              to={ROUTES.PRODUCTS}
              className="inline-block bg-[#317791] text-white px-6 py-3 rounded-2xl font-bold hover:bg-[#2a6a80] transition"
            >
              Browse all products
            </Link>
          </div>
        )}
      </main>

      {/* All Latest */}
      <section className="max-w-7xl mx-auto px-6 py-16 pb-24">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-12">
          <div>
            <span className="text-[#317791] font-bold text-sm tracking-widest uppercase">Just In</span>
            <h3 className="text-3xl sm:text-4xl font-black mt-2 text-slate-900">All Latest</h3>
          </div>
          <Link
            to={ROUTES.PRODUCTS}
            className="text-[#317791] font-bold flex items-center gap-2 group"
          >
            View all products
            <i className="fa-solid fa-arrow-right group-hover:translate-x-2 transition" />
          </Link>
        </div>

        {latestLoading ? (
          <div className="flex justify-center py-16">
            <div className="w-10 h-10 border-4 border-[#317791] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
            {latestProducts.slice(0, 4).map((product: any) => renderProductCard(product))}
          </div>
        )}

        {!latestLoading && latestProducts.length === 0 && (
          <div className="text-center py-12 text-slate-500">
            <p className="mb-4">No products yet.</p>
            <Link
              to={ROUTES.PRODUCTS}
              className="inline-block bg-[#317791] text-white px-6 py-3 rounded-2xl font-bold hover:bg-[#2a6a80] transition"
            >
              Browse products
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
