import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import axiosInstance from '../api/axiosInstance';

const REFRESH_INTERVAL = 15000;
const ITEMS_PER_PAGE = 8;
const DEFAULT_MAX_PRICE = 15;

const money = (price) => `$${Number(price || 0).toFixed(2)}`;

const getProductList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.data?.products)) return data.data.products;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

const getWishlistIds = (data) => {
  const wishlist = Array.isArray(data)
    ? data
    : data?.wishlist?.products ||
      data?.products ||
      data?.wishlist ||
      data?.data?.products ||
      [];

  return wishlist
    .map((item) =>
      String(
        item?._id ||
          item?.productId?._id ||
          item?.productId ||
          item?.product?._id ||
          item?.product ||
          ''
      )
    )
    .filter(Boolean);
};

function BabySkincare() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [category, setCategory] = useState('All');
  const [age, setAge] = useState('All');
  const [maxPrice, setMaxPrice] = useState(DEFAULT_MAX_PRICE);
  const [sortBy, setSortBy] = useState('featured');
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [toast, setToast] = useState(null);
  const [busyId, setBusyId] = useState('');
  const toastTimer = useRef(null);

  const notify = useCallback((text, type = 'success') => {
    if (toastTimer.current) clearTimeout(toastTimer.current);

    setToast({ text, type });
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const fetchProducts = useCallback(async (signal) => {
    try {
      const response = await axiosInstance.get('/products', { signal });
      const allProducts = getProductList(response.data);

      const skincare = allProducts.filter((product) => {
        const productCategory = String(product.category || '')
          .trim()
          .toLowerCase();

        return (
          product.isActive !== false &&
          ([
            'skincare',
            'skin care',
            'baby skincare',
            'baby skin care',
            'face care',
            'body care',
            'baby wash',
            'hair care',
            'baby shampoo',
            'baby lotion',
            'baby soap',
          ].includes(productCategory) ||
            productCategory.includes('skincare'))
        );
      });

      if (!signal?.aborted) {
        setProducts(skincare);
        setLoadError('');
      }
    } catch (error) {
      if (error.name !== 'CanceledError' && error.code !== 'ERR_CANCELED') {
        if (!signal?.aborted) {
          setLoadError(
            error.response?.data?.message ||
              'Unable to load skincare products. Please try again.'
          );
        }
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const initialFetch = setTimeout(() => {
      fetchProducts(controller.signal);
    }, 0);

    const interval = setInterval(() => {
      fetchProducts(controller.signal);
    }, REFRESH_INTERVAL);

    return () => {
      clearTimeout(initialFetch);
      clearInterval(interval);
      controller.abort();
    };
  }, [fetchProducts]);

  const loadWishlist = useCallback(async () => {
    try {
      const response = await axiosInstance.get('/wishlist');
      setWishlistIds(getWishlistIds(response.data));
    } catch {
      setWishlistIds([]);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadWishlist();
    }, 0);

    const handleWishlistUpdate = () => {
      loadWishlist();
    };

    window.addEventListener('wishlistUpdated', handleWishlistUpdate);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('wishlistUpdated', handleWishlistUpdate);
    };
  }, [loadWishlist]);

  const categories = useMemo(
    () => [
      ...new Set(products.map((product) => product.category).filter(Boolean)),
    ],
    [products]
  );

  const filteredProducts = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    const result = products.filter((product) => {
      const searchableText = [
        product.name,
        product.description,
        product.category,
        product.age,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const matchesSearch = searchableText.includes(searchTerm);
      const matchesCategory =
        category === 'All' || product.category === category;
      const matchesAge = age === 'All' || product.age === age;
      const matchesPrice = Number(product.price || 0) <= maxPrice;

      return (
        matchesSearch && matchesCategory && matchesAge && matchesPrice
      );
    });

    if (sortBy === 'price-low') {
      result.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    }

    if (sortBy === 'price-high') {
      result.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    }

    if (sortBy === 'name') {
      result.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }

    return result;
  }, [products, search, category, age, maxPrice, sortBy]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setAge('All');
    setMaxPrice(DEFAULT_MAX_PRICE);
    setSortBy('featured');
    setVisibleCount(ITEMS_PER_PAGE);
  };

  const handleAddToCart = useCallback(
    async (product) => {
      const productId = String(product._id);

      if (Number(product.stock ?? 0) <= 0) {
        notify('Sorry, this product is currently out of stock.', 'error');
        return;
      }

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
          notify('Please login to add products to your cart.', 'error');
          navigate('/login');
        } else {
          notify(
            error.response?.data?.message ||
              'Could not add product. Please try again.',
            'error'
          );
        }
      } finally {
        setBusyId('');
      }
    },
    [navigate, notify]
  );

  const handleAddToWishlist = useCallback(
    async (product) => {
      const productId = String(product._id);

      if (wishlistIds.includes(productId)) {
        notify('This product is already in your wishlist.', 'error');
        return;
      }

      setBusyId(productId);

      try {
        await axiosInstance.post('/wishlist', {
          productId: product._id,
        });

        setWishlistIds((current) =>
          current.includes(productId) ? current : [...current, productId]
        );

        window.dispatchEvent(new Event('wishlistUpdated'));
        notify(`${product.name} added to your wishlist!`);
      } catch (error) {
        if (error.response?.status === 401) {
          notify('Please login to save your wishlist.', 'error');
          navigate('/login');
        } else {
          notify(
            error.response?.data?.message ||
              'Could not update wishlist. Please try again.',
            'error'
          );
        }
      } finally {
        setBusyId('');
      }
    },
    [navigate, notify, wishlistIds]
  );

  return (
    <div className="min-h-screen bg-[#f8f5ef] text-[#39483e]">
      <Navbar />

      {toast && (
        <div className="pointer-events-none fixed right-4 top-24 z-[100] w-[calc(100%-2rem)] max-w-sm sm:right-6">
          <div
            role="status"
            aria-live="polite"
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-xl ${
              toast.type === 'success'
                ? 'border-[#d5e3cc] bg-[#f5faef] text-[#526b50]'
                : 'border-[#efd0ca] bg-[#fff4f1] text-[#a65349]'
            }`}
          >
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold shadow-sm">
              {toast.type === 'success' ? '✓' : '!'}
            </span>

            <p className="flex-1 pt-1 text-sm font-medium">{toast.text}</p>

            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => {
                if (toastTimer.current) clearTimeout(toastTimer.current);
                setToast(null);
              }}
              className="ml-1 text-lg leading-none opacity-60 hover:opacity-100"
            >
              ×
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <section className="relative mb-8 overflow-hidden rounded-[2rem] border border-[#e6dfd2] bg-gradient-to-br from-[#edf1e5] via-[#fbf8f0] to-[#f6e9df] px-5 py-9 sm:px-10 sm:py-12">
          <div className="pointer-events-none absolute -right-8 -top-12 h-44 w-44 rounded-full bg-[#dce6d1]/70 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 right-28 h-40 w-40 rounded-full bg-[#f0d7c8]/60 blur-2xl" />

          <div className="relative max-w-2xl">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-[#a47d66]">
              Gentle everyday care
            </p>

            <h1 className="text-3xl font-bold tracking-tight text-[#39483e] sm:text-5xl">
              Baby Skincare
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-[#7d857a] sm:text-base">
              Little moments of care for your little one. Explore gentle
              essentials for bath time, moisturising and everyday routines.
            </p>

            <div className="mt-6 flex flex-wrap gap-2 text-xs font-medium text-[#64775b]">
              <span className="rounded-full border border-[#d8dfcf] bg-white/80 px-3 py-2">
                Everyday essentials
              </span>
              <span className="rounded-full border border-[#d8dfcf] bg-white/80 px-3 py-2">
                Little care rituals
              </span>
              <span className="rounded-full border border-[#d8dfcf] bg-white/80 px-3 py-2">
                Made for little routines
              </span>
            </div>
          </div>
        </section>

        <section className="mb-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#9a9e91]">
              ⌕
            </span>

            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setVisibleCount(ITEMS_PER_PAGE);
              }}
              placeholder="Search baby skincare..."
              aria-label="Search skincare products"
              className="w-full rounded-2xl border border-[#e7dfd2] bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#b5c3a7] focus:ring-2 focus:ring-[#e4eadc]"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((shown) => !shown)}
            aria-expanded={showFilters}
            className="rounded-2xl border border-[#d8dfcf] bg-white px-5 py-3 text-sm font-semibold text-[#64775b] transition hover:bg-[#eef2e8]"
          >
            {showFilters ? 'Hide Filters −' : 'Show Filters +'}
          </button>

          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            aria-label="Sort products"
            className="rounded-2xl border border-[#e7dfd2] bg-white px-4 py-3 text-sm outline-none focus:border-[#b5c3a7]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="name">Name: A to Z</option>
          </select>
        </section>

        {showFilters && (
          <section className="mb-8 grid gap-5 rounded-3xl border border-[#e7dfd2] bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="skincare-category"
                className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#8d796b]"
              >
                Product type
              </label>

              <select
                id="skincare-category"
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  setVisibleCount(ITEMS_PER_PAGE);
                }}
                className="w-full rounded-xl border border-[#e7dfd2] bg-[#fcfaf6] px-3 py-2.5 text-sm"
              >
                <option value="All">All Products</option>
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="skincare-age"
                className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#8d796b]"
              >
                Baby age
              </label>

              <select
                id="skincare-age"
                value={age}
                onChange={(event) => {
                  setAge(event.target.value);
                  setVisibleCount(ITEMS_PER_PAGE);
                }}
                className="w-full rounded-xl border border-[#e7dfd2] bg-[#fcfaf6] px-3 py-2.5 text-sm"
              >
                <option value="All">All Ages</option>
                <option value="0–2 Years">0–2 Years</option>
                <option value="2–4 Years">2–4 Years</option>
                <option value="4–6 Years">4–6 Years</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="skincare-price"
                className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#8d796b]"
              >
                Maximum price: {money(maxPrice)}
              </label>

              <input
                id="skincare-price"
                type="range"
                min="3"
                max="15"
                step="0.5"
                value={maxPrice}
                onChange={(event) => {
                  setMaxPrice(Number(event.target.value));
                  setVisibleCount(ITEMS_PER_PAGE);
                }}
                className="mt-3 w-full accent-[#91a582]"
              />

              <div className="mt-1 flex justify-between text-xs text-[#999589]">
                <span>$3</span>
                <span>$15</span>
              </div>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={resetFilters}
                className="w-full rounded-xl bg-[#edf1e7] px-4 py-2.5 text-sm font-semibold text-[#64775b] transition hover:bg-[#dfe7d5]"
              >
                Reset Filters
              </button>
            </div>
          </section>
        )}

        <section>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-[#7d857a]">
              {loading
                ? 'Loading skincare products...'
                : `${filteredProducts.length} products found`}
            </p>

            <p className="text-xs text-[#a09a8d]">
              Thoughtful care for little ones
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {Array.from({ length: 8 }, (_, index) => (
                <div
                  key={index}
                  className="animate-pulse overflow-hidden rounded-2xl border border-[#e9e2d7] bg-white"
                >
                  <div className="h-40 bg-[#e9ede2] sm:h-56" />
                  <div className="space-y-3 p-4">
                    <div className="h-3 w-1/3 rounded bg-[#e9ede2]" />
                    <div className="h-4 w-4/5 rounded bg-[#e9ede2]" />
                    <div className="h-3 w-full rounded bg-[#f0eee7]" />
                    <div className="h-5 w-1/3 rounded bg-[#e9ede2]" />
                    <div className="h-9 rounded-lg bg-[#e9ede2]" />
                  </div>
                </div>
              ))}
            </div>
          ) : loadError && products.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#e5d5c9] bg-white px-5 py-16 text-center">
              <p className="text-lg font-semibold text-[#39483e]">
                We couldn't load the skincare collection
              </p>

              <p className="mt-2 text-sm text-[#8d9387]">{loadError}</p>

              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setLoadError('');
                  fetchProducts();
                }}
                className="mt-5 rounded-xl bg-[#91a582] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#758b65]"
              >
                Try Again
              </button>
            </div>
          ) : visibleProducts.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {visibleProducts.map((product) => {
                const productId = String(product._id);
                const isWishlisted = wishlistIds.includes(productId);
                const isBusy = busyId === productId;
                const outOfStock = Number(product.stock ?? 0) <= 0;
                const detailsPath = `/product/${encodeURIComponent(productId)}`;

                return (
                  <article
                    key={productId}
                    className="group overflow-hidden rounded-2xl border border-[#e9e2d7] bg-white transition duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-[#d6dfcd]/50"
                  >
                    <div className="relative overflow-hidden bg-[#f1eee5]">
                      <Link
                        to={detailsPath}
                        state={{ product }}
                        aria-label={`View ${product.name} details`}
                        className="block"
                      >
                        <img
                          src={product.image || '/placeholder.png'}
                          alt={product.name}
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.onerror = null;
                            event.currentTarget.src = '/placeholder.png';
                          }}
                          className="h-40 w-full object-cover transition duration-500 group-hover:scale-105 sm:h-56"
                        />
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleAddToWishlist(product)}
                        disabled={isBusy}
                        aria-label={
                          isWishlisted
                            ? `${product.name} is in wishlist`
                            : `Add ${product.name} to wishlist`
                        }
                        className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60 ${
                          isWishlisted
                            ? 'border-[#d6aaa2] bg-[#fff0ec] text-[#b86f67]'
                            : 'border-white/80 bg-white/90 text-[#78866b] hover:bg-[#f5f7f1]'
                        }`}
                      >
                        <span className="text-lg">
                          {isWishlisted ? '♥' : '♡'}
                        </span>
                      </button>

                      {outOfStock && (
                        <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#a65349]">
                          Out of stock
                        </span>
                      )}
                    </div>

                    <div className="p-3 sm:p-4">
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-[#a47d66]">
                          {product.category || 'Baby Skincare'}
                        </p>

                        {product.age && (
                          <span className="shrink-0 text-[9px] text-[#8d9387]">
                            {product.age}
                          </span>
                        )}
                      </div>

                      <Link
                        to={detailsPath}
                        state={{ product }}
                        className="line-clamp-1 text-sm font-semibold text-[#39483e] hover:text-[#829873] sm:text-base"
                      >
                        {product.name}
                      </Link>

                      <p className="mt-1 line-clamp-2 min-h-8 text-xs leading-4 text-[#8d9387]">
                        {product.description}
                      </p>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <p className="text-base font-bold text-[#64775b]">
                          {money(product.price)}
                        </p>

                        {!outOfStock && (
                          <span className="text-[10px] text-[#8d9387]">
                            {product.stock} left
                          </span>
                        )}
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleAddToCart(product)}
                          disabled={isBusy || outOfStock}
                          className="rounded-lg bg-[#91a582] px-2 py-2.5 text-xs font-semibold text-white transition hover:bg-[#758b65] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isBusy ? 'Please wait...' : 'Add to Cart'}
                        </button>

                        <Link
                          to={detailsPath}
                          state={{ product }}
                          className="rounded-lg border border-[#d8dfcf] bg-[#f5f7f1] px-2 py-2.5 text-center text-xs font-semibold text-[#64775b] transition hover:bg-[#e8eee1]"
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
            <div className="rounded-3xl border border-dashed border-[#d8dfcf] bg-white px-5 py-16 text-center">
              <div className="mb-3 text-3xl">🌿</div>

              <p className="text-lg font-semibold text-[#39483e]">
                No skincare products found
              </p>

              <p className="mt-2 text-sm text-[#8d9387]">
                Try changing your search or filters to discover more products.
              </p>

              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-xl bg-[#91a582] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#758b65]"
              >
                Clear Filters
              </button>
            </div>
          )}

          {!loading && visibleCount < filteredProducts.length && (
            <div className="mt-10 flex flex-col items-center">
              <p className="mb-3 text-xs text-[#8d9387]">
                Showing {visibleProducts.length} of {filteredProducts.length}
              </p>

              <button
                type="button"
                onClick={() =>
                  setVisibleCount((count) => count + ITEMS_PER_PAGE)
                }
                className="rounded-xl bg-[#91a582] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#758b65]"
              >
                View More Products
              </button>
            </div>
          )}
        </section>

        <section className="mt-12 rounded-3xl border border-[#e6dfd2] bg-[#f0f2e9] px-5 py-7 text-center sm:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#a47d66]">
            A little care goes a long way
          </p>

          <p className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-[#647064]">
            Discover everyday essentials for your little one's skincare
            routine. Always check product labels and age recommendations
            before use.
          </p>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default BabySkincare;