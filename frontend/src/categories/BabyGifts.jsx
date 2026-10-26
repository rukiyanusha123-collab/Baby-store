import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import axiosInstance from '../api/axiosInstance';
import { useAuth } from '../context/useAuth.js';

const REFRESH_INTERVAL = 15000;
const ITEMS_PER_PAGE = 8;

const money = (price) => `$${Number(price || 0).toFixed(2)}`;

const getProductList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.data?.products)) return data.data.products;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

function BabyGifts() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [maxPrice, setMaxPrice] = useState(100);
  const [selectedAge, setSelectedAge] = useState('All Ages');
  const [sortBy, setSortBy] = useState('default');
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [wishlistLoading, setWishlistLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [busyId, setBusyId] = useState('');
  const toastTimerRef = useRef(null);

  // Load active Baby Gifts products from the backend.
  const fetchProducts = useCallback(async (signal) => {
    try {
      const response = await axiosInstance.get('/products', { signal });
      const allProducts = getProductList(response.data);

      const activeGifts = allProducts.filter((product) => {
        const category = String(product.category || '')
          .trim()
          .toLowerCase();

        return (
          product.isActive !== false &&
          category === 'baby gifts'
        );
      });

      setProducts(activeGifts);
      setLoadError('');
    } catch (error) {
      if (error.name === 'CanceledError' || error.code === 'ERR_CANCELED') {
        return;
      }

      setLoadError('Unable to load baby gifts. Please try again.');
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  // Fetch products initially and refresh the list every 15 seconds.
  useEffect(() => {
    const controller = new AbortController();
    let timeoutId;

    timeoutId = setTimeout(() => {
      fetchProducts(controller.signal);
    }, 0);

    const intervalId = setInterval(() => {
      fetchProducts(controller.signal);
    }, REFRESH_INTERVAL);

    return () => {
      controller.abort();
      clearTimeout(timeoutId);
      clearInterval(intervalId);
    };
  }, [fetchProducts]);

  // Show a temporary notification.
  const notify = useCallback((text) => {
    setToast(text);

    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }

    toastTimerRef.current = setTimeout(() => {
      setToast('');
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Load the current user's wishlist.
  const fetchWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setWishlistIds([]);
      setWishlistLoading(false);
      return;
    }

    try {
      const response = await axiosInstance.get('/wishlist');
      const data = response.data;

      const savedProducts =
        data?.wishlist?.products ||
        data?.products ||
        data?.wishlist ||
        [];

      const ids = Array.isArray(savedProducts)
        ? savedProducts.map((item) =>
            String(
              typeof item === 'string'
                ? item
                : item?._id || item?.productId?._id || item?.productId || ''
            )
          ).filter(Boolean)
        : [];

      setWishlistIds(ids);
    } catch {
      setWishlistIds([]);
    } finally {
      setWishlistLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    let cancelled = false;

    const timerId = setTimeout(() => {
      if (!cancelled) {
        fetchWishlist();
      }
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timerId);
    };
  }, [fetchWishlist]);

  // Search, price filter, age filter and sorting.
  const filteredProducts = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    const result = products.filter((product) => {
      const name = String(product.name || '').toLowerCase();
      const description = String(product.description || '').toLowerCase();
      const category = String(product.category || '').toLowerCase();

      const matchesSearch =
        !searchText ||
        name.includes(searchText) ||
        description.includes(searchText) ||
        category.includes(searchText);

      const matchesPrice = Number(product.price || 0) <= maxPrice;

      const productAge = String(product.age || 'All Ages');
      const matchesAge =
        selectedAge === 'All Ages' ||
        productAge === selectedAge ||
        productAge === 'All Ages';

      return matchesSearch && matchesPrice && matchesAge;
    });

    if (sortBy === 'price-low') {
      result.sort(
        (a, b) => Number(a.price || 0) - Number(b.price || 0)
      );
    } else if (sortBy === 'price-high') {
      result.sort(
        (a, b) => Number(b.price || 0) - Number(a.price || 0)
      );
    } else if (sortBy === 'name') {
      result.sort((a, b) =>
        String(a.name || '').localeCompare(String(b.name || ''))
      );
    }

    return result;
  }, [products, search, maxPrice, selectedAge, sortBy]);

  const displayedProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount]
  );

  // Reset all search and filter options.
  const resetFilters = useCallback(() => {
    setSearch('');
    setMaxPrice(100);
    setSelectedAge('All Ages');
    setSortBy('default');
    setVisibleCount(ITEMS_PER_PAGE);
  }, []);

    // Add a product to the cart.
  const handleAddToCart = useCallback(async (product) => {
    if (!isAuthenticated) {
      notify('Please login to add products to your cart.');
      navigate('/login');
      return;
    }

    if (Number(product.stock ?? 0) <= 0) {
      notify('Sorry, this product is out of stock.');
      return;
    }

    const productId = String(product._id);
    setBusyId(productId);

    try {
      await axiosInstance.post('/cart', {
        productId: product._id,
        quantity: 1,
      });

      window.dispatchEvent(new Event('cartUpdated'));
      notify(`${product.name} added to your cart!`);
    } catch (error) {
      if (error.response?.status === 401) {
        notify('Please login to add products to your cart.');
        navigate('/login');
      } else {
        notify(
          error.response?.data?.message ||
            'Unable to add this product to your cart.'
        );
      }
    } finally {
      setBusyId('');
    }
  }, [isAuthenticated, navigate, notify]);

  // Add or remove a product from the wishlist.
  const handleWishlist = useCallback(async (product) => {
    if (!isAuthenticated) {
      notify('Please login to use your wishlist.');
      navigate('/login');
      return;
    }

    const productId = String(product._id);
    const alreadySaved = wishlistIds.includes(productId);

    setBusyId(productId);

    try {
      if (alreadySaved) {
        await axiosInstance.delete(`/wishlist/${productId}`);

        setWishlistIds((current) =>
          current.filter((id) => id !== productId)
        );

        notify('Removed from your wishlist.');
      } else {
        await axiosInstance.post('/wishlist', {
          productId: product._id,
        });

        setWishlistIds((current) =>
          current.includes(productId)
            ? current
            : [...current, productId]
        );

        notify(`${product.name} added to your wishlist!`);
      }

      window.dispatchEvent(new Event('wishlistUpdated'));
    } catch (error) {
      if (error.response?.status === 401) {
        notify('Please login to use your wishlist.');
        navigate('/login');
      } else {
        notify(
          error.response?.data?.message ||
            'Unable to update your wishlist.'
        );
      }
    } finally {
      setBusyId('');
    }
  }, [isAuthenticated, navigate, notify, wishlistIds]);

  return (
    <div className="min-h-screen bg-[#fbf5ff] text-[#493b58]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8 lg:px-12">
        <Link
          to="/home"
          className="mb-6 inline-flex text-sm font-medium text-[#937ca6] transition hover:text-[#634a78]"
        >
          ← Back to Home
        </Link>

        {/* Hero section */}
        <section className="mb-8 overflow-hidden rounded-[26px] border border-[#eadcf4] bg-gradient-to-r from-[#f4e9ff] via-[#fff0e8] to-[#f9e8f0] px-6 py-8 sm:px-9 sm:py-10">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-[#9b7bb0]">
            Little gifts, lots of love
          </p>

          <h1 className="text-3xl font-extrabold tracking-tight text-[#493b58] sm:text-4xl">
            Baby Gifts
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-[#88788f] sm:text-base">
            Thoughtful little surprises for welcoming babies, celebrating
            milestones and sharing love.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {['Newborn Gifts', 'Birthday Surprises', 'Keepsakes'].map(
              (item) => (
                <span
                  key={item}
                  className="rounded-full border border-white/80 bg-white/70 px-4 py-2 text-xs font-semibold text-[#8d70a1]"
                >
                  {item}
                </span>
              )
            )}
          </div>

          <p className="mt-5 text-sm font-semibold text-[#9b7bb0]">
            {loading
              ? 'Finding lovely gifts...'
              : `${products.length} gifts to explore`}
          </p>
        </section>

        {/* Search and sorting */}
        <section className="mb-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-[#b09bbd]">
              ⌕
            </span>

            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setVisibleCount(ITEMS_PER_PAGE);
              }}
              placeholder="Search baby gifts..."
              aria-label="Search baby gifts"
              className="w-full rounded-2xl border border-[#eadcf4] bg-white px-11 py-3.5 text-sm outline-none transition focus:border-[#c4a3d8] focus:ring-2 focus:ring-[#f0e2fa]"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((current) => !current)}
            aria-expanded={showFilters}
            className="rounded-2xl border border-[#e2cfea] bg-[#f2e7fb] px-5 py-3 text-sm font-semibold transition hover:bg-[#e8d7f5]"
          >
            {showFilters ? 'Hide Filters −' : 'Show Filters +'}
          </button>

          <select
            value={sortBy}
            onChange={(event) => {
              setSortBy(event.target.value);
              setVisibleCount(ITEMS_PER_PAGE);
            }}
            aria-label="Sort gifts"
            className="rounded-2xl border border-[#eadcf4] bg-white px-4 py-3 text-sm outline-none focus:border-[#c4a3d8]"
          >
            <option value="default">Sort: Featured</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="name">Name: A to Z</option>
          </select>
        </section>

        {/* Filters */}
        {showFilters && (
          <section className="mb-7 grid gap-5 rounded-3xl border border-[#eadcf4] bg-white p-5 sm:grid-cols-2 sm:p-6">
            <div>
              <div className="mb-3 flex items-center justify-between gap-3">
                <label htmlFor="gift-price" className="text-sm font-bold">
                  Maximum price
                </label>

                <span className="rounded-full bg-[#f8eafa] px-3 py-1 text-sm font-bold text-[#795b8e]">
                  {money(maxPrice)}
                </span>
              </div>

              <input
                id="gift-price"
                type="range"
                min="0"
                max="100"
                step="5"
                value={maxPrice}
                onChange={(event) => {
                  setMaxPrice(Number(event.target.value));
                  setVisibleCount(ITEMS_PER_PAGE);
                }}
                className="w-full accent-[#b18acb]"
              />

              <div className="mt-1 flex justify-between text-xs text-[#a392ad]">
                <span>$0</span>
                <span>$100</span>
              </div>
            </div>

            <div>
              <label
                htmlFor="gift-age"
                className="mb-3 block text-sm font-bold"
              >
                Age group
              </label>

              <select
                id="gift-age"
                value={selectedAge}
                onChange={(event) => {
                  setSelectedAge(event.target.value);
                  setVisibleCount(ITEMS_PER_PAGE);
                }}
                className="w-full rounded-xl border border-[#eadcf4] bg-[#fffbff] px-4 py-3 text-sm outline-none focus:border-[#c4a3d8]"
              >
                <option value="All Ages">All Ages</option>
                <option value="0–2 Years">0–2 Years</option>
                <option value="2–4 Years">2–4 Years</option>
                <option value="4–6 Years">4–6 Years</option>
                <option value="6–8 Years">6–8 Years</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-[#9474a8] transition hover:bg-[#faf2ff]"
              >
                Reset Search & Filters
              </button>
            </div>
          </section>
        )}

        {/* Products heading */}
        <div className="mb-5 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b09bbd]">
              Made for little moments
            </p>

            <h2 className="mt-1 text-xl font-bold text-[#493b58] sm:text-2xl">
              Gifts to Make Them Smile
            </h2>
          </div>

          <span className="text-sm text-[#a392ad]">
            {filteredProducts.length} products
          </span>
        </div>

        {/* Product cards continue in Part 3 */}
                {/* Product cards */}
        {loading && products.length === 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, index) => (
              <div
                key={index}
                className="animate-pulse overflow-hidden rounded-[24px] border border-[#eddef2] bg-white"
              >
                <div className="h-60 bg-[#f4e9ff]" />
                <div className="space-y-3 p-4">
                  <div className="h-4 w-3/4 rounded bg-[#f0e3fa]" />
                  <div className="h-3 w-full rounded bg-[#f0e3fa]" />
                  <div className="h-5 w-1/3 rounded bg-[#f0e3fa]" />
                  <div className="h-10 rounded-xl bg-[#f0e3fa]" />
                </div>
              </div>
            ))}
          </div>
        ) : loadError && products.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#e3d2ed] bg-white px-6 py-16 text-center">
            <div className="text-4xl">🎁</div>

            <h3 className="mt-4 text-lg font-bold text-[#493b58]">
              We couldn't load the gifts
            </h3>

            <p className="mt-2 text-sm text-[#a392ad]">
              Please check your connection and try again.
            </p>

            <button
              type="button"
              onClick={() => {
                setLoading(true);
                fetchProducts();
              }}
              className="mt-5 rounded-xl bg-[#f0e3fa] px-5 py-3 text-sm font-bold text-[#694d7d] transition hover:bg-[#e4d1f3]"
            >
              Try Again
            </button>
          </div>
        ) : displayedProducts.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {displayedProducts.map((product, index) => {
              const productId = String(product._id);
              const isWishlisted = wishlistIds.includes(productId);
              const isBusy = busyId === productId;
              const outOfStock = Number(product.stock ?? 0) <= 0;

              const imageBackgrounds = [
                'bg-[#f4e9ff]',
                'bg-[#fff0e8]',
                'bg-[#f9e8f0]',
                'bg-[#edf5e9]',
              ];

              return (
                <article
                  key={product._id}
                  className="group overflow-hidden rounded-[24px] border border-[#eddef2] bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                >
                  {/* Image and wishlist */}
                  <div
                    className={`relative overflow-hidden ${
                      imageBackgrounds[index % imageBackgrounds.length]
                    }`}
                  >
                    <Link
                      to={`/product/${encodeURIComponent(product._id)}`}
                      state={{ product }}
                      className="block"
                    >
                      <img
                        src={product.image || '/placeholder.png'}
                        alt={product.name || 'Baby gift'}
                        loading="lazy"
                        className="h-60 w-full object-cover transition duration-500 group-hover:scale-105"
                        onError={(event) => {
                          event.currentTarget.onerror = null;
                          event.currentTarget.src = '/placeholder.png';
                        }}
                      />
                    </Link>

                    <span className="absolute left-3 top-3 max-w-[70%] truncate rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-bold text-[#9272a5] shadow-sm">
                      {product.age || 'All Ages'}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleWishlist(product)}
                      disabled={isBusy || wishlistLoading}
                      aria-label={
                        isWishlisted
                          ? 'Remove from wishlist'
                          : 'Add to wishlist'
                      }
                      aria-pressed={isWishlisted}
                      className={`absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-xl shadow-sm transition hover:scale-110 disabled:cursor-not-allowed disabled:opacity-50 ${
                        isWishlisted
                          ? 'text-rose-500'
                          : 'text-[#a38bb2]'
                      }`}
                    >
                      {isWishlisted ? '♥' : '♡'}
                    </button>

                    {outOfStock && (
                      <span className="absolute inset-x-0 bottom-0 bg-[#493b58]/80 px-3 py-2 text-center text-xs font-bold text-white">
                        Out of Stock
                      </span>
                    )}
                  </div>

                  {/* Product details */}
                  <div className="p-4">
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#b09bbd]">
                      {product.category || 'Baby Gifts'}
                    </p>

                    <Link
                      to={`/product/${encodeURIComponent(product._id)}`}
                      state={{ product }}
                      className="block"
                    >
                      <h3 className="min-h-12 line-clamp-2 font-bold leading-6 text-[#493b58] transition hover:text-[#a17ab8]">
                        {product.name}
                      </h3>

                      <p className="mt-1 min-h-10 line-clamp-2 text-xs leading-5 text-[#a092a8]">
                        {product.description ||
                          'A thoughtful gift for your little one.'}
                      </p>
                    </Link>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <p className="text-lg font-extrabold text-[#9a75b2]">
                        {money(product.price)}
                      </p>

                      <span
                        className={`text-[11px] font-semibold ${
                          outOfStock
                            ? 'text-rose-500'
                            : 'text-[#8a9b81]'
                        }`}
                      >
                        {outOfStock
                          ? 'Unavailable'
                          : Number(product.stock) <= 5
                            ? `Only ${product.stock} left`
                            : 'In stock'}
                      </span>
                    </div>

                    {/* Cart and details buttons */}
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleAddToCart(product)}
                        disabled={isBusy || outOfStock}
                        className="rounded-xl bg-[#f0e3fa] px-3 py-3 text-xs font-bold text-[#694d7d] transition hover:bg-[#e4d1f3] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {outOfStock
                          ? 'Out of Stock'
                          : isBusy
                            ? 'Please wait...'
                            : 'Add to Cart'}
                      </button>

                      <Link
                        to={`/product/${encodeURIComponent(product._id)}`}
                        state={{ product }}
                        className="rounded-xl border border-[#eadcf4] px-3 py-3 text-center text-xs font-bold text-[#9272a5] transition hover:bg-[#fcf6ff]"
                      >
                        View Details
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-[#e3d2ed] bg-white px-6 py-16 text-center">
            <div className="text-4xl">🎁</div>

            <h3 className="mt-4 text-lg font-bold text-[#493b58]">
              {loadError
                ? 'Unable to refresh gifts'
                : 'No gifts match your search'}
            </h3>

            <p className="mt-2 text-sm leading-6 text-[#a392ad]">
              {loadError
                ? 'Your available products may still be displayed. Please try refreshing.'
                : 'Try another search term or adjust your filters to discover more gifts.'}
            </p>

            <button
              type="button"
              onClick={() => {
                if (loadError) {
                  setLoading(true);
                  fetchProducts();
                } else {
                  resetFilters();
                }
              }}
              className="mt-5 rounded-xl bg-[#f0e3fa] px-5 py-3 text-sm font-bold text-[#694d7d] transition hover:bg-[#e4d1f3]"
            >
              {loadError ? 'Try Again' : 'Clear Search & Filters'}
            </button>
          </div>
        )}

        {/* View More / Show Less */}
        {!loading && filteredProducts.length > ITEMS_PER_PAGE && (
          <div className="mt-10 text-center">
            {visibleCount < filteredProducts.length ? (
              <button
                type="button"
                onClick={() =>
                  setVisibleCount((current) =>
                    Math.min(current + ITEMS_PER_PAGE, filteredProducts.length)
                  )
                }
                className="rounded-full border border-[#ddc7e9] bg-white px-8 py-3.5 text-sm font-bold text-[#795b8e] shadow-sm transition hover:bg-[#f7edfc]"
              >
                View More Products ↓
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setVisibleCount(ITEMS_PER_PAGE);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="rounded-full border border-[#ddc7e9] bg-white px-8 py-3.5 text-sm font-bold text-[#795b8e] transition hover:bg-[#f7edfc]"
              >
                Show Less ↑
              </button>
            )}
          </div>
        )}

        {/* Gift message */}
        <section className="mt-12 rounded-3xl border border-[#eadcf4] bg-gradient-to-r from-[#f7edfc] to-[#fff0e8] px-6 py-8 text-center">
          <p className="text-sm font-bold text-[#795b8e]">
            A little gift, a lot of love ♡
          </p>

          <p className="mt-2 text-xs leading-5 text-[#a092a8]">
            Thoughtful surprises for the sweetest little milestones.
          </p>
        </section>

        {/* Toast notification */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl bg-[#493b58] px-5 py-4 text-center text-sm font-semibold text-white shadow-xl"
          >
            {toast}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default BabyGifts;