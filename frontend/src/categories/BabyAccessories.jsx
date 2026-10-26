import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

function BabyAccessories() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [maxPrice, setMaxPrice] = useState('30');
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

  const loadProducts = useCallback(async (signal) => {
    if (signal?.aborted) return;

    try {
      const response = await axiosInstance.get('/products', { signal });

      if (signal?.aborted) return;

      const list = getProductList(response.data);

      setProducts(
        list.filter(
          (product) =>
            product.isActive !== false &&
            product.category === 'Baby Accessories'
        )
      );

      setLoadError('');
    } catch (error) {
      if (!signal?.aborted && error.code !== 'ERR_CANCELED') {
        setLoadError(
          error.response?.data?.message ||
            'Could not load accessories. Please try again.'
        );
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  // Fetch products without directly calling the function
  // inside the effect body.
    useEffect(() => {
      const controller = new AbortController();

      const initialLoadId = setTimeout(() => {
        loadProducts(controller.signal);
      }, 0);

      const intervalId = setInterval(() => {
        loadProducts(controller.signal);
      }, REFRESH_INTERVAL);

      return () => {
        controller.abort();
        clearTimeout(initialLoadId);
        clearInterval(intervalId);
      };
    }, [loadProducts]);

  // Clear the toast timer when the component unmounts.
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Load the user's wishlist.
  useEffect(() => {
    let cancelled = false;

    const fetchWishlist = async () => {
      if (!isAuthenticated) {
        setWishlist([]);
        return;
      }

      try {
        const response = await axiosInstance.get('/wishlist');

        if (cancelled) return;

        const savedProducts =
          response.data?.wishlist?.products || [];

        setWishlist(
          savedProducts
            .map((item) =>
              typeof item === 'string' ? item : item._id
            )
            .filter(Boolean)
        );
      } catch (error) {
        if (
          !cancelled &&
          error.response?.status !== 401 &&
          error.response?.status !== 403
        ) {
          console.error('Could not load wishlist:', error);
        }
      }
    };

    fetchWishlist();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  // Search, filter and sort products.
  const filteredProducts = useMemo(() => {
    let result = products.filter((product) => {
      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        `${product.name || ''} ${product.description || ''} ${
          product.category || ''
        }`
          .toLowerCase()
          .includes(searchText);

      const matchesPrice =
        Number(product.price || 0) <= Number(maxPrice);

      const age = String(product.age || '');

      const matchesAge =
        ageFilter === 'All Ages' ||
        age.includes(ageFilter) ||
        (ageFilter === '0–2 Years' &&
          /0.?2 Years/i.test(age)) ||
        (ageFilter === '0–3 Years' &&
          /0.?3 Years/i.test(age)) ||
        (ageFilter === '1–4 Years' &&
          /1.?4 Years/i.test(age));

      return matchesSearch && matchesPrice && matchesAge;
    });

    if (sortBy === 'price-low') {
      result = [...result].sort(
        (a, b) => Number(a.price) - Number(b.price)
      );
    }

    if (sortBy === 'price-high') {
      result = [...result].sort(
        (a, b) => Number(b.price) - Number(a.price)
      );
    }

    if (sortBy === 'name') {
      result = [...result].sort((a, b) =>
        String(a.name || '').localeCompare(
          String(b.name || '')
        )
      );
    }

    return result;
  }, [products, search, maxPrice, ageFilter, sortBy]);
    // Add product to cart.
  const addToCart = async (product) => {
    if (!isAuthenticated) {
      showToast('Please sign in to add items to your cart.');
      navigate('/login');
      return;
    }

    setBusyProduct(product._id);

    try {
      await axiosInstance.post('/cart', {
        productId: product._id,
        quantity: 1,
      });

      window.dispatchEvent(new Event('cartUpdated'));
      showToast(`${product.name} added to your cart!`);
    } catch (error) {
      showToast(
        error.response?.data?.message ||
          'Could not add this item to your cart.'
      );
    } finally {
      setBusyProduct('');
    }
  };

  // Add or remove product from wishlist.
  const toggleWishlist = async (product) => {
    if (!isAuthenticated) {
      showToast('Please sign in to use your wishlist.');
      navigate('/login');
      return;
    }

    const alreadySaved = wishlist.includes(product._id);
    setBusyProduct(product._id);

    try {
      if (alreadySaved) {
        await axiosInstance.delete(`/wishlist/${product._id}`);
      } else {
        await axiosInstance.post('/wishlist', {
          productId: product._id,
        });
      }

      const response = await axiosInstance.get('/wishlist');
      const savedProducts =
        response.data?.wishlist?.products || [];

      setWishlist(
        savedProducts
          .map((item) =>
            typeof item === 'string' ? item : item._id
          )
          .filter(Boolean)
      );

      window.dispatchEvent(new Event('wishlistUpdated'));

      showToast(
        alreadySaved
          ? 'Removed from your wishlist.'
          : 'Added to your wishlist!'
      );
    } catch (error) {
      showToast(
        error.response?.data?.message ||
          'Could not update your wishlist.'
      );
    } finally {
      setBusyProduct('');
    }
  };

  // Reset all filters.
  const resetFilters = () => {
    setSearch('');
    setMaxPrice('30');
    setAgeFilter('All Ages');
    setSortBy('featured');
    setVisibleCount(ITEMS_PER_PAGE);
  };

  return (
    <div className="min-h-screen bg-[#fff9ed] text-[#443b32]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Page hero section */}
        <div className="mb-8 rounded-3xl border border-[#f2e5c9] bg-gradient-to-r from-[#fff0dc] via-[#fff9e9] to-[#e8f5e9] px-6 py-8 sm:px-10">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-[#a77a48]">
            Little things, lots of love
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-[#443b32] sm:text-4xl">
            Baby Accessories
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-[#8b7a67] sm:text-base">
            Sweet everyday essentials for little adventures,
            tiny treasures and happy moments.
          </p>

          <p className="mt-4 text-sm font-medium text-[#a77a48]">
            {loading
              ? 'Loading lovely finds...'
              : `${filteredProducts.length} lovely finds to explore`}
          </p>
        </div>

        {/* Toast message */}
        {toast && (
          <div
            role="status"
            className="fixed right-4 top-5 z-50 max-w-sm rounded-2xl border border-[#f0dfbd] bg-white px-5 py-4 text-sm font-semibold text-[#85613b] shadow-xl"
          >
            {toast}
          </div>
        )}

        {/* Loading error */}
        {loadError && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <span>{loadError}</span>

            <button
              type="button"
              onClick={() => {
                setLoading(true);
                loadProducts();
              }}
              className="font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* Search, filters and sorting */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-[#b99a76]">
              ⌕
            </span>

            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setVisibleCount(ITEMS_PER_PAGE);
              }}
              placeholder="Search baby accessories..."
              aria-label="Search baby accessories"
              className="w-full rounded-2xl border border-[#f0e5d2] bg-white py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-[#d6b58b] focus:ring-2 focus:ring-[#f8e9d2]"
            />
          </div>

          <button
            type="button"
            onClick={() =>
              setShowFilters((previous) => !previous)
            }
            className="rounded-2xl border border-[#eadcc6] bg-white px-5 py-3 text-sm font-semibold text-[#99754c] transition hover:bg-[#fff0dc]"
          >
            {showFilters ? 'Hide Filters −' : 'Show Filters +'}
          </button>

          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            aria-label="Sort products"
            className="rounded-2xl border border-[#f0e5d2] bg-white px-4 py-3 text-sm outline-none focus:border-[#d6b58b]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="name">Name: A to Z</option>
          </select>
        </div>

        {/* Filter options */}
        {showFilters && (
          <section
            className="mb-8 grid gap-5 rounded-3xl border border-[#f0e5d2] bg-white p-5 sm:grid-cols-2 lg:grid-cols-3"
            aria-label="Product filters"
          >
            <div>
              <label
                htmlFor="accessory-price"
                className="mb-2 block text-sm font-semibold text-[#655344]"
              >
                Maximum price
              </label>

              <select
                id="accessory-price"
                value={maxPrice}
                onChange={(event) => {
                  setMaxPrice(event.target.value);
                  setVisibleCount(ITEMS_PER_PAGE);
                }}
                className="w-full rounded-xl border border-[#f0e5d2] bg-[#fffdf8] px-3 py-3 text-sm outline-none"
              >
                <option value="30">All prices (up to $30)</option>
                <option value="10">Under $10</option>
                <option value="15">Under $15</option>
                <option value="20">Under $20</option>
                <option value="25">Under $25</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="accessory-age"
                className="mb-2 block text-sm font-semibold text-[#655344]"
              >
                Baby's age
              </label>

              <select
                id="accessory-age"
                value={ageFilter}
                onChange={(event) => {
                  setAgeFilter(event.target.value);
                  setVisibleCount(ITEMS_PER_PAGE);
                }}
                className="w-full rounded-xl border border-[#f0e5d2] bg-[#fffdf8] px-3 py-3 text-sm outline-none"
              >
                <option value="All Ages">All ages</option>
                <option value="0–2 Years">0–2 Years</option>
                <option value="0–3 Years">0–3 Years</option>
                <option value="1–4 Years">1–4 Years</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={resetFilters}
                className="w-full rounded-xl bg-[#fff0dc] px-4 py-3 text-sm font-semibold text-[#99754c] transition hover:bg-[#fbe5c7]"
              >
                Clear all filters
              </button>
            </div>
          </section>
        )}

        {/* Product section heading */}
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#443b32]">
              Everyday little essentials
            </h2>

            <p className="mt-1 text-sm text-[#9a8977]">
              Thoughtful picks for your little one.
            </p>
          </div>

          <span className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#a77a48] shadow-sm">
            {filteredProducts.length} products
          </span>
        </div>

                {/* Loading state */}
        {loading ? (
          <div className="rounded-3xl border border-[#f0e5d2] bg-white px-6 py-16 text-center">
            <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#f0e5d2] border-t-[#c69b6d]" />
            <p className="mt-4 text-sm text-[#9a8977]">
              Loading accessories...
            </p>
          </div>
        ) : filteredProducts.length > 0 ? (
          <>
            {/* Product cards */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {filteredProducts
                .slice(0, visibleCount)
                .map((product, index) => (
                  <article
                    key={product._id}
                    className="group overflow-hidden rounded-3xl border border-[#f0e5d2] bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div
                      className={`relative overflow-hidden ${
                        index % 3 === 0
                          ? 'bg-[#fff0dc]'
                          : index % 3 === 1
                            ? 'bg-[#e8f5e9]'
                            : 'bg-[#fff6c9]'
                      }`}
                    >
                      <Link
                        to={`/product/${product._id}`}
                        aria-label={`View ${product.name}`}
                      >
                        <img
                          src={product.image}
                          alt={product.name || 'Baby accessory'}
                          loading="lazy"
                          className="h-64 w-full object-cover transition duration-500 group-hover:scale-105"
                          onError={(event) => {
                            event.currentTarget.style.visibility = 'hidden';
                          }}
                        />
                      </Link>

                      <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-[#99754c] shadow-sm">
                        Little essentials
                      </span>

                      {/* Wishlist button */}
                      <button
                        type="button"
                        onClick={() => toggleWishlist(product)}
                        disabled={busyProduct === product._id}
                        aria-label={
                          wishlist.includes(product._id)
                            ? 'Remove from wishlist'
                            : 'Add to wishlist'
                        }
                        className={`absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-xl shadow-sm transition hover:scale-105 disabled:opacity-50 ${
                          wishlist.includes(product._id)
                            ? 'text-rose-500'
                            : 'text-[#b39c82]'
                        }`}
                      >
                        {wishlist.includes(product._id) ? '♥' : '♡'}
                      </button>
                    </div>

                    <div className="p-4">
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#b39a7c]">
                        {product.age || 'All Ages'}
                      </p>

                      <Link
                        to={`/product/${product._id}`}
                        className="block min-h-[48px] text-base font-bold leading-6 text-[#514538] transition hover:text-[#a77a48]"
                      >
                        {product.name}
                      </Link>

                      <p className="mt-2 line-clamp-2 min-h-[40px] text-xs leading-5 text-[#9a8977]">
                        {product.description}
                      </p>

                      <div className="mt-4 flex items-center justify-between gap-2">
                        <span className="text-lg font-bold text-[#80613f]">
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
                            ? 'In stock'
                            : 'Out of stock'}
                        </span>
                      </div>

                      {/* Cart and details buttons */}
                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => addToCart(product)}
                          disabled={
                            busyProduct === product._id ||
                            Number(product.stock) < 1
                          }
                          className="rounded-xl bg-[#c69b6d] px-3 py-3 text-xs font-semibold text-white transition hover:bg-[#ad8052] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {busyProduct === product._id
                            ? 'Please wait...'
                            : 'Add to Cart'}
                        </button>

                        <Link
                          to={`/product/${product._id}`}
                          className="rounded-xl border border-[#f0e5d2] bg-[#fffdf8] px-3 py-3 text-center text-xs font-semibold text-[#99754c] transition hover:bg-[#fff0dc]"
                        >
                          View Details
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
            </div>

            {/* View more products */}
            {visibleCount < filteredProducts.length && (
              <div className="mt-10 text-center">
                <button
                  type="button"
                  onClick={() =>
                    setVisibleCount(
                      (count) => count + ITEMS_PER_PAGE
                    )
                  }
                  className="rounded-full border border-[#eadcc6] bg-white px-8 py-3.5 text-sm font-bold text-[#99754c] shadow-sm transition hover:border-[#d6b58b] hover:bg-[#fff0dc]"
                >
                  View More Products
                </button>
              </div>
            )}
          </>
        ) : (
          /* Empty state */
          <div className="rounded-3xl border border-[#f0e5d2] bg-white px-6 py-16 text-center">
            <p className="text-4xl">🌼</p>

            <h3 className="mt-4 text-xl font-bold text-[#514538]">
              {loadError
                ? 'Products could not be loaded'
                : 'No accessories found'}
            </h3>

            <p className="mt-2 text-sm text-[#9a8977]">
              {loadError
                ? 'Please try loading the products again.'
                : 'Try another search or clear your filters.'}
            </p>

            <button
              type="button"
              onClick={() => {
                if (loadError) {
                  setLoading(true);
                  loadProducts();
                } else {
                  resetFilters();
                }
              }}
              className="mt-5 rounded-full bg-[#c69b6d] px-6 py-3 text-sm font-semibold text-white hover:bg-[#ad8052]"
            >
              {loadError ? 'Try Again' : 'Clear Filters'}
            </button>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default BabyAccessories;