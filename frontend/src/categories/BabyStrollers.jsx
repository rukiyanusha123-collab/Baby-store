import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import axiosInstance from '../api/axiosInstance';
import { useAuth } from '../context/useAuth.js';

const ITEMS_PER_PAGE = 8;
const REFRESH_INTERVAL = 15000;
const money = (price) => `$${Number(price || 0).toFixed(2)}`;

const getProductList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.data?.products)) return data.data.products;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

const getWishlistProducts = (data) => {
  const list =
    data?.wishlist?.products ||
    data?.products ||
    data?.wishlist ||
    data?.data?.products ||
    [];

  return Array.isArray(list) ? list : [];
};

function BabyStrollers() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [maxPrice, setMaxPrice] = useState('300');
  const [ageFilter, setAgeFilter] = useState('All Ages');
  const [sortBy, setSortBy] = useState('featured');
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
  const [wishlist, setWishlist] = useState([]);
  const [toast, setToast] = useState('');
  const [busyProduct, setBusyProduct] = useState('');

  const toastTimerRef = useRef(null);

  const showToast = useCallback((message) => {
    setToast(message);

    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }

    toastTimerRef.current = setTimeout(() => {
      setToast('');
    }, 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Fetch stroller products using backend category, filters and sorting.
  const fetchProducts = useCallback(async (signal) => {
    try {
      const params = {
        category: 'Baby Strollers',
        sort: sortBy,
      };

      if (search.trim()) {
        params.search = search.trim();
      }

      // Default value means no maximum-price restriction.
      if (maxPrice !== '300') {
        params.maxPrice = Number(maxPrice);
      }

      if (ageFilter !== 'All Ages') {
        params.age = ageFilter;
      }

      const response = await axiosInstance.get('/products', {
        params,
        signal,
      });

      const strollerProducts = getProductList(response.data).filter(
        (product) => product.isActive !== false
      );

      if (!signal?.aborted) {
        setProducts(strollerProducts);
        setLoadError('');
        setVisibleCount(ITEMS_PER_PAGE);
      }
    } catch (error) {
      if (!signal?.aborted) {
        setLoadError(
          error.response?.data?.message ||
            'Could not load stroller products. Please try again.'
        );
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [search, maxPrice, ageFilter, sortBy]);

  // Refetch products whenever search, filters or sorting change.
  useEffect(() => {
    const controller = new AbortController();

    const timer = setTimeout(() => {
      setLoading(true);
      fetchProducts(controller.signal);
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [fetchProducts]);

  // Refresh products periodically.
  useEffect(() => {
    const interval = setInterval(() => {
      fetchProducts();
    }, REFRESH_INTERVAL);

    return () => {
      clearInterval(interval);
    };
  }, [fetchProducts]);

  const fetchWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setWishlist([]);
      return;
    }

    try {
      const response = await axiosInstance.get('/wishlist');
      const savedProducts = getWishlistProducts(response.data);

      setWishlist(
        savedProducts
          .map((item) => {
            if (typeof item === 'string') {
              return item;
            }

            return String(
              item?._id ||
              item?.productId?._id ||
              item?.productId ||
              ''
            );
          })
          .filter(Boolean)
      );
    } catch (error) {
      if (
        error.response?.status !== 401 &&
        error.response?.status !== 403
      ) {
        console.error('Could not load wishlist:', error);
      }
    }
  }, [isAuthenticated]);

  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(() => {
      if (!cancelled) {
        fetchWishlist();
      }
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [fetchWishlist]);

  // Products are already filtered and sorted by the backend.
  const filteredProducts = useMemo(() => products, [products]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);

  const resetFilters = () => {
    setSearch('');
    setMaxPrice('300');
    setAgeFilter('All Ages');
    setSortBy('featured');
    setVisibleCount(ITEMS_PER_PAGE);
  };

  const addToCart = async (product) => {
    if (!isAuthenticated) {
      showToast('Please sign in to add items to your cart.');
      navigate('/login');
      return;
    }

    if (Number(product.stock ?? 0) < 1) {
      showToast('Sorry, this product is out of stock.');
      return;
    }

    setBusyProduct(String(product._id));

    try {
      await axiosInstance.post('/cart', {
        productId: product._id,
        quantity: 1,
      });

      window.dispatchEvent(new Event('cartUpdated'));
      showToast(`${product.name} added to your cart!`);
    } catch (error) {
      if (error.response?.status === 401) {
        showToast('Your session may have expired. Please sign in again.');
        navigate('/login');
      } else {
        showToast(
          error.response?.data?.message ||
            'Could not add this item to your cart.'
        );
      }
    } finally {
      setBusyProduct('');
    }
  };

  const toggleWishlist = async (product) => {
    if (!isAuthenticated) {
      showToast('Please sign in to use your wishlist.');
      navigate('/login');
      return;
    }

    const productId = String(product._id);
    const alreadySaved = wishlist.includes(productId);

    setBusyProduct(productId);

    try {
      if (alreadySaved) {
        await axiosInstance.delete(`/wishlist/${productId}`);
      } else {
        await axiosInstance.post('/wishlist', { productId });
      }

      await fetchWishlist();

      window.dispatchEvent(new Event('wishlistUpdated'));

      showToast(
        alreadySaved
          ? 'Removed from your wishlist.'
          : 'Added to your wishlist!'
      );
    } catch (error) {
      if (error.response?.status === 401) {
        showToast('Please sign in again to update your wishlist.');
        navigate('/login');
      } else {
        showToast(
          error.response?.data?.message ||
            'Could not update your wishlist.'
        );
      }
    } finally {
      setBusyProduct('');
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f3ff] text-[#34304a]">
      <Navbar />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 top-24 z-[100] max-w-sm rounded-2xl border border-[#ded7f4] bg-white px-5 py-4 text-sm font-semibold text-[#51457c] shadow-xl"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f0edff]">
              ✓
            </span>

            <p className="flex-1 pt-1">{toast}</p>

            <button
              type="button"
              onClick={() => {
                if (toastTimerRef.current) {
                  clearTimeout(toastTimerRef.current);
                }

                setToast('');
              }}
              aria-label="Dismiss notification"
              className="text-lg leading-none opacity-60 hover:opacity-100"
            >
              ×
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="mb-8 overflow-hidden rounded-3xl border border-[#e7e2f5] bg-gradient-to-r from-[#eeebff] via-[#f7f5ff] to-[#e9f5ff] px-6 py-8 sm:px-10 sm:py-10">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-[#8274b7]">
            Little journeys, lovely memories
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-[#34304a] sm:text-4xl">
            Baby Strollers
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-[#77718d] sm:text-base">
            Discover comfortable little rides made for everyday adventures
            with your baby.
          </p>

          <p className="mt-4 text-sm font-medium text-[#8274b7]">
            {filteredProducts.length} lovely finds to explore
          </p>
        </section>

        <div className="mb-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-[#968abf]">
              ⌕
            </span>

            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setVisibleCount(ITEMS_PER_PAGE);
              }}
              placeholder="Search strollers..."
              aria-label="Search strollers"
              className="w-full rounded-2xl border border-[#e5e0f3] bg-white py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-[#a89ad9] focus:ring-2 focus:ring-[#e7e1ff]"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((previous) => !previous)}
            className="rounded-2xl border border-[#ded7f2] bg-white px-5 py-3 text-sm font-semibold text-[#6d609e] transition hover:bg-[#f0edff]"
          >
            {showFilters ? 'Hide Filters −' : 'Show Filters +'}
          </button>

          <select
            value={sortBy}
            onChange={(event) => {
              setSortBy(event.target.value);
              setVisibleCount(ITEMS_PER_PAGE);
            }}
            aria-label="Sort products"
            className="rounded-2xl border border-[#e5e0f3] bg-white px-4 py-3 text-sm outline-none focus:border-[#a89ad9]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="name">Name: A to Z</option>
          </select>
        </div>

        {showFilters && (
          <section
            className="mb-8 grid gap-5 rounded-3xl border border-[#e5e0f3] bg-white p-5 sm:grid-cols-2 lg:grid-cols-3"
            aria-label="Product filters"
          >
            <div>
              <label
                htmlFor="stroller-price"
                className="mb-2 block text-sm font-semibold text-[#51496e]"
              >
                Maximum price
              </label>

              <select
                id="stroller-price"
                value={maxPrice}
                onChange={(event) => {
                  setMaxPrice(event.target.value);
                  setVisibleCount(ITEMS_PER_PAGE);
                }}
                className="w-full rounded-xl border border-[#e5e0f3] bg-[#fbfaff] px-3 py-3 text-sm outline-none"
              >
                <option value="300">All prices (up to $300)</option>
                <option value="100">Under $100</option>
                <option value="150">Under $150</option>
                <option value="200">Under $200</option>
                <option value="250">Under $250</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="stroller-age"
                className="mb-2 block text-sm font-semibold text-[#51496e]"
              >
                Baby's age
              </label>

              <select
                id="stroller-age"
                value={ageFilter}
                onChange={(event) => {
                  setAgeFilter(event.target.value);
                  setVisibleCount(ITEMS_PER_PAGE);
                }}
                className="w-full rounded-xl border border-[#e5e0f3] bg-[#fbfaff] px-3 py-3 text-sm outline-none"
              >
                <option value="All Ages">All ages</option>
                <option value="0–3 Years">0–3 Years</option>
                <option value="6 Months">6 Months and above</option>
                <option value="0–2 Years">0–2 Years</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={resetFilters}
                className="w-full rounded-xl bg-[#f0edff] px-4 py-3 text-sm font-semibold text-[#6d609e] transition hover:bg-[#e7e1ff]"
              >
                Clear all filters
              </button>
            </div>
          </section>
        )}

        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#34304a]">
              Find their happy ride
            </h2>

            <p className="mt-1 text-sm text-[#89829f]">
              Thoughtful picks for little passengers.
            </p>
          </div>

          <span className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#8274b7] shadow-sm">
            {filteredProducts.length} products
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="animate-pulse overflow-hidden rounded-3xl border border-[#e7e2f5] bg-white p-4"
              >
                <div className="h-56 rounded-2xl bg-[#eeebff]" />
                <div className="mt-4 h-4 w-3/4 rounded bg-[#eeebff]" />
                <div className="mt-3 h-3 w-full rounded bg-[#f1eff8]" />
                <div className="mt-5 h-9 rounded-xl bg-[#eeebff]" />
              </div>
            ))}
          </div>
        ) : loadError && products.length === 0 ? (
          <div className="rounded-3xl border border-[#e7e2f5] bg-white px-6 py-16 text-center">
            <p className="text-xl font-bold text-[#403956]">
              Products could not be loaded
            </p>

            <p className="mt-2 text-sm text-[#89829b]">
              {loadError}
            </p>

            <button
              type="button"
              onClick={() => {
                setLoading(true);
                fetchProducts();
              }}
              className="mt-5 rounded-full bg-[#8c7fc1] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#7768b0]"
            >
              Try Again
            </button>
          </div>
        ) : filteredProducts.length > 0 ? (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {visibleProducts.map((product, index) => {
                const productId = String(product._id);
                const isWishlisted = wishlist.includes(productId);
                const isBusy = busyProduct === productId;

                return (
                  <article
                    key={productId}
                    className="group overflow-hidden rounded-3xl border border-[#e7e2f5] bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div
                      className={`relative overflow-hidden ${
                        index % 3 === 0
                          ? 'bg-[#eeebff]'
                          : index % 3 === 1
                            ? 'bg-[#e9f5ff]'
                            : 'bg-[#fdf2f4]'
                      }`}
                    >
                      <Link
                        to={`/product/${productId}`}
                        state={{ product }}
                        aria-label={`View ${product.name}`}
                      >
                        <img
                          src={product.image}
                          alt={product.name || 'Baby stroller'}
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.onerror = null;
                            event.currentTarget.src = '/placeholder.png';
                          }}
                          className="h-64 w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      </Link>

                      <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-[#7669a5] shadow-sm">
                        Little journeys
                      </span>

                      <button
                        type="button"
                        onClick={() => toggleWishlist(product)}
                        disabled={isBusy}
                        aria-label={
                          isWishlisted
                            ? 'Remove from wishlist'
                            : 'Add to wishlist'
                        }
                        className={`absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-xl shadow-sm transition hover:scale-105 disabled:opacity-50 ${
                          isWishlisted
                            ? 'text-rose-500'
                            : 'text-[#9c91b7]'
                        }`}
                      >
                        {isWishlisted ? '♥' : '♡'}
                      </button>
                    </div>

                    <div className="p-4">
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9a90bb]">
                        {product.age || 'All Ages'}
                      </p>

                      <Link
                        to={`/product/${productId}`}
                        state={{ product }}
                        className="block min-h-[48px] text-base font-bold leading-6 text-[#403956] transition hover:text-[#8274b7]"
                      >
                        {product.name}
                      </Link>

                      <p className="mt-2 line-clamp-2 min-h-[40px] text-xs leading-5 text-[#89829b]">
                        {product.description}
                      </p>

                      <div className="mt-4 flex items-center justify-between gap-2">
                        <span className="text-lg font-bold text-[#51457c]">
                          {money(product.price)}
                        </span>

                        <span
                          className={`text-[11px] font-medium ${
                            Number(product.stock) > 0
                              ? 'text-[#729b8a]'
                              : 'text-rose-500'
                          }`}
                        >
                          {Number(product.stock) > 0
                            ? `${product.stock} in stock`
                            : 'Out of stock'}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => addToCart(product)}
                          disabled={
                            isBusy || Number(product.stock ?? 0) < 1
                          }
                          className="rounded-xl bg-[#8c7fc1] px-3 py-3 text-xs font-semibold text-white transition hover:bg-[#7768b0] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isBusy ? 'Please wait...' : 'Add to Cart'}
                        </button>

                        <Link
                          to={`/product/${productId}`}
                          state={{ product }}
                          className="rounded-xl border border-[#e3def2] bg-[#faf9ff] px-3 py-3 text-center text-xs font-semibold text-[#6d609e] transition hover:bg-[#f0edff]"
                        >
                          View Details
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {visibleCount < filteredProducts.length && (
              <div className="mt-10 text-center">
                <p className="mb-3 text-xs text-[#89829f]">
                  Showing {visibleProducts.length} of {filteredProducts.length}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setVisibleCount((count) => count + ITEMS_PER_PAGE);
                  }}
                  className="rounded-full border border-[#dcd4f2] bg-white px-8 py-3.5 text-sm font-bold text-[#6d609e] shadow-sm transition hover:border-[#b7a9e6] hover:bg-[#f0edff]"
                >
                  View More Products
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-3xl border border-[#e7e2f5] bg-white px-6 py-16 text-center">
            <p className="text-4xl">☁️</p>

            <h3 className="mt-4 text-xl font-bold text-[#403956]">
              No strollers found
            </h3>

            <p className="mt-2 text-sm text-[#89829b]">
              Try another search or clear your filters.
            </p>

            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-full bg-[#8c7fc1] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#7768b0]"
            >
              Clear Filters
            </button>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default BabyStrollers;