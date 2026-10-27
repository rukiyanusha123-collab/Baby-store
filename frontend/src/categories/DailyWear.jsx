import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import axiosInstance from '../api/axiosInstance';

const money = (price) => `$${Number(price || 0).toFixed(2)}`;

const ITEMS_PER_PAGE = 8;

function getProductsFromResponse(responseData) {
  if (Array.isArray(responseData)) return responseData;
  if (Array.isArray(responseData?.products)) return responseData.products;
  if (Array.isArray(responseData?.data?.products)) {
    return responseData.data.products;
  }
  if (Array.isArray(responseData?.data)) return responseData.data;
  return [];
}

export default function DailyWear() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [maxPrice, setMaxPrice] = useState(1000);
  const [selectedAge, setSelectedAge] = useState('All Ages');
  const [sortBy, setSortBy] = useState('default');
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);

  const [wishlistIds, setWishlistIds] = useState([]);
  const [toast, setToast] = useState('');
  const [busyId, setBusyId] = useState('');

  // Fetch Daily Wear products with backend filtering and sorting.
  const fetchProducts = useCallback(
    async (signal) => {
      try {
        const params = {
          category: 'Daily Wear',
          sort:
            sortBy === 'default'
              ? 'featured'
              : sortBy,
          maxPrice,
        };

        if (search.trim()) {
          params.search = search.trim();
        }

        if (selectedAge !== 'All Ages') {
          params.age = selectedAge;
        }

        const response = await axiosInstance.get('/products', {
          params,
          signal,
        });

        const dailyWearProducts = getProductsFromResponse(
          response.data
        ).filter((product) => product.isActive !== false);

        if (!signal?.aborted) {
          setProducts(dailyWearProducts);
          setError('');
          setVisibleCount(ITEMS_PER_PAGE);
        }
      } catch (err) {
        if (!signal?.aborted) {
          setProducts([]);
          setError(
            err.response?.data?.message ||
              'Unable to load products. Please check your connection and try again.'
          );
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [search, maxPrice, selectedAge, sortBy]
  );

  // Reload products whenever search, filters or sorting changes.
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
  }, [fetchProducts, retryCount]);

  // Refresh products every 15 seconds.
  useEffect(() => {
    const controller = new AbortController();

    const interval = setInterval(() => {
      fetchProducts(controller.signal);
    }, 15000);

    return () => {
      clearInterval(interval);
      controller.abort();
    };
  }, [fetchProducts]);

  // Load the signed-in user's wishlist.
  useEffect(() => {
    let cancelled = false;

    async function fetchWishlist() {
      if (!localStorage.getItem('token')) {
        setWishlistIds([]);
        return;
      }

      try {
        const response = await axiosInstance.get('/wishlist');
        const data = response.data;

        const wishlistProducts = Array.isArray(data?.wishlist?.products)
          ? data.wishlist.products
          : Array.isArray(data?.products)
            ? data.products
            : Array.isArray(data?.wishlist)
              ? data.wishlist
              : [];

        if (!cancelled) {
          setWishlistIds(
            wishlistProducts
              .map((item) => {
                const product = item.productId || item.product || item;

                return String(
                  product?._id || product?.id || item.productId || ''
                );
              })
              .filter(Boolean)
          );
        }
      } catch {
        if (!cancelled) {
          setWishlistIds([]);
        }
      }
    }

    fetchWishlist();

    return () => {
      cancelled = true;
    };
  }, []);

  // Clear toast messages automatically.
  useEffect(() => {
    if (!toast) return undefined;

    const timer = setTimeout(() => setToast(''), 2800);

    return () => clearTimeout(timer);
  }, [toast]);

  // Backend already handles search, price, age and sorting.
  const filteredProducts = products;

  const displayedProducts = filteredProducts.slice(0, visibleCount);

  async function handleAddToCart(product) {
    const productId = product._id || product.id;

    if (!localStorage.getItem('token')) {
      setToast('Please login to add products to your cart.');
      return;
    }

    if (!product._id) {
      setToast('This product does not have a valid backend ID.');
      return;
    }

    if (Number(product.stock ?? 0) <= 0) {
      setToast('Sorry, this product is currently out of stock.');
      return;
    }

    setBusyId(String(productId));

    try {
      await axiosInstance.post('/cart', {
        productId,
        quantity: 1,
      });

      window.dispatchEvent(new Event('cartUpdated'));
      setToast(`${product.name} added to your cart!`);
    } catch (err) {
      setToast(
        err.response?.data?.message ||
          'Unable to add this product to your cart.'
      );
    } finally {
      setBusyId('');
    }
  }

  async function handleWishlist(product) {
    const productId = product._id || product.id;

    if (!localStorage.getItem('token')) {
      setToast('Please login to use your wishlist.');
      return;
    }

    if (!product._id) {
      setToast('This product does not have a valid backend ID.');
      return;
    }

    const id = String(productId);
    const alreadySaved = wishlistIds.includes(id);

    setBusyId(id);

    try {
      if (alreadySaved) {
        await axiosInstance.delete(`/wishlist/${productId}`);

        setWishlistIds((current) =>
          current.filter((item) => item !== id)
        );

        setToast('Removed from your wishlist.');
      } else {
        await axiosInstance.post('/wishlist', { productId });

        setWishlistIds((current) =>
          current.includes(id) ? current : [...current, id]
        );

        setToast(`${product.name} added to your wishlist!`);
      }

      window.dispatchEvent(new Event('wishlistUpdated'));
    } catch (err) {
      setToast(
        err.response?.data?.message ||
          'Unable to update your wishlist.'
      );
    } finally {
      setBusyId('');
    }
  }

  function resetFilters() {
    setSearch('');
    setMaxPrice(1000);
    setSelectedAge('All Ages');
    setSortBy('default');
    setVisibleCount(ITEMS_PER_PAGE);
  }

  function retryLoading() {
    setRetryCount((count) => count + 1);
  }

  return (
    <div className="min-h-screen bg-[#f8f8ed] text-[#34483b]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8 lg:px-12">
        <Link
          to="/home"
          className="mb-6 inline-flex text-sm font-medium text-[#7d8b70] transition hover:text-[#40563d]"
        >
          ← Back to Home
        </Link>

        <section className="mb-8 rounded-[26px] border border-[#e0e7d7] bg-gradient-to-r from-[#edf2d9] via-[#fff8dc] to-[#e2f0ee] px-6 py-7 sm:px-9">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-[#72856a]">
            Everyday little favourites
          </p>

          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Baby Daily Wear
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-[#657568] sm:text-base">
            Soft fabrics and comfy outfits for all their little everyday adventures.
          </p>

          <p className="mt-4 text-sm font-semibold text-[#72856a]">
            {products.length} products to explore
          </p>
        </section>

        <section className="mb-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-[#849482]">
              ⌕
            </span>

            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setVisibleCount(ITEMS_PER_PAGE);
              }}
              placeholder="Search daily wear..."
              className="w-full rounded-2xl border border-[#dce5d4] bg-white px-11 py-3.5 text-sm outline-none focus:border-[#9db79b] focus:ring-2 focus:ring-[#dcebd5]"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((current) => !current)}
            className="rounded-2xl border border-[#cbd9c2] bg-[#e8efdf] px-5 py-3 text-sm font-semibold transition hover:bg-[#dce8d1]"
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
            className="rounded-2xl border border-[#dce5d4] bg-white px-4 py-3 text-sm outline-none focus:border-[#9db79b]"
          >
            <option value="default">Sort: Featured</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="name">Name: A to Z</option>
          </select>
        </section>

        {showFilters && (
          <section className="mb-7 grid gap-5 rounded-3xl border border-[#dce5d4] bg-white p-5 sm:grid-cols-2 sm:p-6">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <label
                  htmlFor="dailywear-price"
                  className="text-sm font-bold"
                >
                  Maximum price
                </label>

                <span className="rounded-full bg-[#f0f3df] px-3 py-1 text-sm font-bold">
                  {money(maxPrice)}
                </span>
              </div>

              <input
                id="dailywear-price"
                type="range"
                min="0"
                max="1000"
                step="25"
                value={maxPrice}
                onChange={(event) => {
                  setMaxPrice(Number(event.target.value));
                  setVisibleCount(ITEMS_PER_PAGE);
                }}
                className="w-full accent-[#829a75]"
              />

              <div className="mt-1 flex justify-between text-xs text-[#849482]">
                <span>$0</span>
                <span>$1000</span>
              </div>
            </div>

            <div>
              <label
                htmlFor="dailywear-age"
                className="mb-3 block text-sm font-bold"
              >
                Age group
              </label>

              <select
                id="dailywear-age"
                value={selectedAge}
                onChange={(event) => {
                  setSelectedAge(event.target.value);
                  setVisibleCount(ITEMS_PER_PAGE);
                }}
                className="w-full rounded-xl border border-[#dce5d4] bg-[#fbfcf7] px-4 py-3 text-sm outline-none focus:border-[#9db79b]"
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
                className="rounded-xl px-4 py-2 text-sm font-semibold text-[#6c8462] transition hover:bg-[#f0f3e8]"
              >
                Reset Search & Filters
              </button>
            </div>
          </section>
        )}

        <div className="mb-5 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#849482]">
              The little wardrobe
            </p>

            <h2 className="mt-1 text-xl font-bold sm:text-2xl">
              Comfy Everyday Picks
            </h2>
          </div>

          <span className="text-sm text-[#849482]">
            {filteredProducts.length} products
          </span>
        </div>

        {loading ? (
          <div className="py-20 text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#dce5d4] border-t-[#829a75]" />

            <p className="mt-4 text-sm text-[#849482]">
              Loading daily wear products...
            </p>
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-red-100 bg-white px-6 py-14 text-center">
            <p className="font-bold text-[#604653]">
              Could not load products
            </p>

            <p className="mt-2 text-sm text-[#849482]">
              {error}
            </p>

            <button
              type="button"
              onClick={retryLoading}
              className="mt-5 rounded-full bg-[#829a75] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#6e8761]"
            >
              Try Again
            </button>
          </div>
        ) : displayedProducts.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {displayedProducts.map((product, index) => {
              const productId = product._id || product.id;
              const saved = wishlistIds.includes(String(productId));
              const isBusy = busyId === String(productId);
              const outOfStock = Number(product.stock ?? 0) <= 0;

              return (
                <article
                  key={productId}
                  className="group overflow-hidden rounded-[24px] border border-[#e2e7d8] bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                >
                  <div
                    className={`relative overflow-hidden ${
                      index % 3 === 0
                        ? 'bg-[#eef0dc]'
                        : index % 3 === 1
                          ? 'bg-[#e4efed]'
                          : 'bg-[#fff1d9]'
                    }`}
                  >
                    <Link
                      to={product._id ? `/product/${product._id}` : '#'}
                      className="block"
                    >
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name || 'Baby daily wear product'}
                          loading="lazy"
                          className="h-60 w-full object-cover transition duration-500 group-hover:scale-105"
                          onError={(event) => {
                            event.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="flex h-60 items-center justify-center text-6xl">
                          👕
                        </div>
                      )}
                    </Link>

                    <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-bold text-[#64775c] shadow-sm">
                      {product.age || 'All Ages'}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleWishlist(product)}
                      disabled={isBusy}
                      aria-label={
                        saved ? 'Remove from wishlist' : 'Add to wishlist'
                      }
                      className={`absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-xl shadow-sm transition hover:scale-110 disabled:opacity-50 ${
                        saved ? 'text-rose-500' : 'text-[#82917b]'
                      }`}
                    >
                      {saved ? '♥' : '♡'}
                    </button>
                  </div>

                  <div className="p-4">
                    <Link
                      to={product._id ? `/product/${product._id}` : '#'}
                      className="block"
                    >
                      <h3 className="min-h-12 font-bold leading-6 text-[#394b3e] transition hover:text-[#829a75]">
                        {product.name}
                      </h3>

                      <p className="mt-1 min-h-10 text-xs leading-5 text-[#879185]">
                        {product.description ||
                          'A lovely everyday essential for your little one.'}
                      </p>

                      <p className="mt-3 text-lg font-extrabold text-[#627a58]">
                        {money(product.price)}
                      </p>
                    </Link>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleAddToCart(product)}
                        disabled={isBusy || outOfStock}
                        className="rounded-xl bg-[#dfe9d5] px-3 py-3 text-xs font-bold text-[#40563d] transition hover:bg-[#cdddc1] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {outOfStock
                          ? 'Out of Stock'
                          : isBusy
                            ? 'Please wait...'
                            : 'Add to Cart'}
                      </button>

                      <Link
                        to={product._id ? `/product/${product._id}` : '#'}
                        className="rounded-xl border border-[#dce5d4] px-3 py-3 text-center text-xs font-bold text-[#61765a] transition hover:bg-[#f6f8ef]"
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
          <div className="rounded-3xl border border-dashed border-[#d5dfcb] bg-white px-6 py-16 text-center">
            <div className="text-4xl">🧸</div>

            <p className="mt-4 text-lg font-bold">
              No Daily Wear products available
            </p>

            <p className="mt-2 text-sm leading-6 text-[#849482]">
              Products added by the admin with the Daily Wear category will
              appear here.
            </p>

            <button
              type="button"
              onClick={retryLoading}
              className="mt-5 rounded-xl bg-[#e5eddc] px-5 py-3 text-sm font-bold text-[#52694a] transition hover:bg-[#d8e5cd]"
            >
              Refresh Products
            </button>
          </div>
        )}

        {!loading && !error && filteredProducts.length > ITEMS_PER_PAGE && (
          <div className="mt-10 text-center">
            {visibleCount < filteredProducts.length ? (
              <button
                type="button"
                onClick={() =>
                  setVisibleCount((count) =>
                    Math.min(
                      count + ITEMS_PER_PAGE,
                      filteredProducts.length
                    )
                  )
                }
                className="rounded-full border border-[#bfcfb3] bg-white px-8 py-3.5 text-sm font-bold text-[#52694a] shadow-sm transition hover:bg-[#eaf0e2]"
              >
                View More Products ↓
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setVisibleCount(ITEMS_PER_PAGE)}
                className="rounded-full border border-[#bfcfb3] bg-white px-8 py-3.5 text-sm font-bold text-[#52694a] transition hover:bg-[#eaf0e2]"
              >
                Show Less ↑
              </button>
            )}
          </div>
        )}

        {toast && (
          <div
            role="status"
            className="fixed bottom-5 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl bg-[#34483b] px-5 py-4 text-center text-sm font-semibold text-white shadow-xl"
          >
            {toast}
          </div>
        )}

        <section className="mt-12 rounded-3xl border border-[#e0e7d7] bg-[#eef2e4] px-6 py-6 text-center">
          <p className="text-sm font-bold text-[#627a58]">
            Made for little moves and big discoveries
          </p>

          <p className="mt-2 text-xs leading-5 text-[#7c8977]">
            Comfortable everyday outfits for every tiny adventure.
          </p>
        </section>
      </main>

      <Footer />
    </div>
  );
}