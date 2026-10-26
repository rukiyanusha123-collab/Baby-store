import { useMemo, useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import axiosInstance from '../api/axiosInstance';

const money = (price) => `$${Number(price || 0).toFixed(2)}`;

function getProductsFromResponse(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.data?.products)) return data.data.products;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function getProductType(product) {
  const values = [
    product.category,
    product.type,
    product.subcategory,
  ]
    .filter(Boolean)
    .map((value) => String(value).trim().toLowerCase());

  if (values.some((value) => value.includes('diaper'))) {
    return 'Diapers';
  }

  if (values.some((value) => value.includes('wipe'))) {
    return 'Wipes';
  }

  return '';
}

function getProductId(product) {
  const value = product._id || product.id;
  return value ? String(value) : '';
}

function DiapersWipes() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [category, setCategory] = useState('All');
  const [age, setAge] = useState('All');
  const [maxPrice, setMaxPrice] = useState(25);
  const [sortBy, setSortBy] = useState('featured');
  const [visibleCount, setVisibleCount] = useState(8);

  const [wishlistIds, setWishlistIds] = useState([]);
  const [toast, setToast] = useState({
    message: '',
    type: 'success',
  });
  const [busyId, setBusyId] = useState('');

  const toastTimer = useRef(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });

    if (toastTimer.current) {
      clearTimeout(toastTimer.current);
    }

    toastTimer.current = setTimeout(() => {
      setToast({ message: '', type: 'success' });
    }, 3000);
  };

  // Fetch current products from the backend.
  useEffect(() => {
    let cancelled = false;

    async function fetchProducts() {
      setLoading(true);
      setError('');

      try {
        const response = await axiosInstance.get('/products');
        const serverProducts = getProductsFromResponse(response.data);

        const activeProducts = serverProducts.filter(
          (product) => product.isActive !== false
        );

        const diaperAndWipeProducts = activeProducts.filter(
          (product) => getProductType(product) !== ''
        );

        if (!cancelled) {
          setProducts(diaperAndWipeProducts);
        }
      } catch (err) {
        if (!cancelled) {
          setProducts([]);
          setError(
            err.response?.data?.message ||
              'Unable to load products. Please check your connection and try again.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchProducts();

    return () => {
      cancelled = true;
    };
  }, [retryCount]);

  // Fetch the current user's wishlist from the backend.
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

        const savedProducts = Array.isArray(data?.wishlist?.products)
          ? data.wishlist.products
          : Array.isArray(data?.products)
            ? data.products
            : Array.isArray(data?.wishlist)
              ? data.wishlist
              : [];

        const ids = savedProducts
          .map((item) => {
            const product = item.productId || item.product || item;

            if (typeof product === 'string') {
              return product;
            }

            return getProductId(product);
          })
          .filter(Boolean);

        if (!cancelled) {
          setWishlistIds(ids);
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

  useEffect(() => {
    return () => {
      if (toastTimer.current) {
        clearTimeout(toastTimer.current);
      }
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const result = products.filter((product) => {
      const productType = getProductType(product);

      const productName = String(product.name || '');
      const description = String(product.description || '');
      const searchText = `${productName} ${description}`.toLowerCase();

      const matchesSearch = searchText.includes(
        search.trim().toLowerCase()
      );

      const matchesCategory =
        category === 'All' || productType === category;

      const productAge = String(product.age || 'All Ages');
      const matchesAge = age === 'All' || productAge === age;

      const matchesPrice = Number(product.price || 0) <= maxPrice;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesAge &&
        matchesPrice
      );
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
  }, [products, search, category, age, maxPrice, sortBy]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);

  async function handleAddToCart(product) {
    const productId = product._id;

    if (!localStorage.getItem('token')) {
      showToast('Please login to add products to your cart.', 'error');
      return;
    }

    if (!productId) {
      showToast('This product does not have a valid backend ID.', 'error');
      return;
    }

    if (Number(product.stock ?? 0) <= 0) {
      showToast('Sorry, this product is out of stock.', 'error');
      return;
    }

    setBusyId(String(productId));

    try {
      await axiosInstance.post('/cart', {
        productId,
        quantity: 1,
      });

      window.dispatchEvent(new Event('cartUpdated'));
      showToast(`${product.name} added to cart!`, 'success');
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          'Could not add product. Please login and try again.',
        'error'
      );
    } finally {
      setBusyId('');
    }
  }

  async function handleAddToWishlist(product) {
    const productId = product._id;

    if (!localStorage.getItem('token')) {
      showToast('Please login to use your wishlist.', 'error');
      return;
    }

    if (!productId) {
      showToast('This product does not have a valid backend ID.', 'error');
      return;
    }

    const id = String(productId);
    const alreadyAdded = wishlistIds.includes(id);

    setBusyId(id);

    try {
      if (alreadyAdded) {
        await axiosInstance.delete(`/wishlist/${productId}`);

        setWishlistIds((current) =>
          current.filter((item) => item !== id)
        );

        showToast('Removed from your wishlist.', 'success');
      } else {
        await axiosInstance.post('/wishlist', { productId });

        setWishlistIds((current) =>
          current.includes(id) ? current : [...current, id]
        );

        showToast(`${product.name} added to wishlist!`, 'success');
      }

      window.dispatchEvent(new Event('wishlistUpdated'));
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          'Could not update wishlist. Please try again.',
        'error'
      );
    } finally {
      setBusyId('');
    }
  }

  function resetFilters() {
    setSearch('');
    setCategory('All');
    setAge('All');
    setMaxPrice(25);
    setSortBy('featured');
    setVisibleCount(8);
  }

  function refreshProducts() {
    setRetryCount((count) => count + 1);
  }

  return (
    <div className="min-h-screen bg-[#f5f3ff] text-[#34304a]">
      <Navbar />

      {toast.message && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed right-4 top-5 z-[100] flex max-w-[calc(100%-2rem)] items-center gap-3 rounded-2xl border px-5 py-4 shadow-xl sm:right-6 sm:top-6 ${
            toast.type === 'success'
              ? 'border-emerald-200 bg-white text-emerald-800'
              : 'border-rose-200 bg-white text-rose-800'
          }`}
        >
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-lg font-bold ${
              toast.type === 'success'
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-rose-100 text-rose-700'
            }`}
          >
            {toast.type === 'success' ? '✓' : '!'}
          </span>

          <span className="text-sm font-medium">{toast.message}</span>

          <button
            type="button"
            onClick={() => {
              if (toastTimer.current) {
                clearTimeout(toastTimer.current);
              }

              setToast({ message: '', type: 'success' });
            }}
            aria-label="Close notification"
            className="ml-2 text-lg leading-none opacity-60 transition hover:opacity-100"
          >
            ×
          </button>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-[#9285ca]">
            Little essentials
          </p>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Diapers & Wipes
          </h1>

          <p className="mt-2 text-sm text-[#77718b]">
            Everyday essentials for your little one's care routine.
          </p>
        </div>

        <div className="mb-6 flex flex-col gap-3 sm:flex-row">
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setVisibleCount(8);
            }}
            placeholder="Search diapers and wipes..."
            className="min-w-0 flex-1 rounded-2xl border border-[#e0dcf4] bg-white px-4 py-3 text-sm outline-none focus:border-[#a49add] focus:ring-2 focus:ring-[#e5e0ff]"
          />

          <button
            type="button"
            onClick={() => setShowFilters((shown) => !shown)}
            className="rounded-2xl border border-[#cfc8ee] bg-white px-5 py-3 text-sm font-semibold text-[#655a91] transition hover:bg-[#eeebff]"
          >
            {showFilters ? 'Hide Filters' : 'Show Filters'}
          </button>

          <select
            value={sortBy}
            onChange={(event) => {
              setSortBy(event.target.value);
              setVisibleCount(8);
            }}
            aria-label="Sort products"
            className="rounded-2xl border border-[#e0dcf4] bg-white px-4 py-3 text-sm outline-none focus:border-[#a49add]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="name">Name: A to Z</option>
          </select>
        </div>

        {showFilters && (
          <div className="mb-8 grid gap-5 rounded-3xl border border-[#e6e1f7] bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="diaper-category"
                className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#827a9d]"
              >
                Product type
              </label>

              <select
                id="diaper-category"
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  setVisibleCount(8);
                }}
                className="w-full rounded-xl border border-[#e5e0f2] bg-[#faf9ff] px-3 py-2.5 text-sm"
              >
                <option value="All">All Products</option>
                <option value="Diapers">Diapers</option>
                <option value="Wipes">Wipes</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="diaper-age"
                className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#827a9d]"
              >
                Baby age
              </label>

              <select
                id="diaper-age"
                value={age}
                onChange={(event) => {
                  setAge(event.target.value);
                  setVisibleCount(8);
                }}
                className="w-full rounded-xl border border-[#e5e0f2] bg-[#faf9ff] px-3 py-2.5 text-sm"
              >
                <option value="All">All Ages</option>
                <option value="0–3 Months">0–3 Months</option>
                <option value="3–6 Months">3–6 Months</option>
                <option value="6–12 Months">6–12 Months</option>
                <option value="12–24 Months">12–24 Months</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="diaper-price"
                className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#827a9d]"
              >
                Maximum price: {money(maxPrice)}
              </label>

              <input
                id="diaper-price"
                type="range"
                min="0"
                max="1000"
                step="1"
                value={maxPrice}
                onChange={(event) => {
                  setMaxPrice(Number(event.target.value));
                  setVisibleCount(8);
                }}
                className="mt-3 w-full accent-[#9387cf]"
              />

              <div className="mt-1 flex justify-between text-xs text-[#928ba8]">
                <span>$0</span>
                <span>$1000</span>
              </div>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={resetFilters}
                className="w-full rounded-xl bg-[#eeeaff] px-4 py-2.5 text-sm font-semibold text-[#655a91] transition hover:bg-[#e0dafc]"
              >
                Reset Filters
              </button>
            </div>
          </div>
        )}

        <div className="mb-5 flex items-center justify-between gap-3">
          <p className="text-sm text-[#77718b]">
            {filteredProducts.length} products found
          </p>

          <button
            type="button"
            onClick={refreshProducts}
            disabled={loading}
            className="text-xs font-semibold text-[#8173bf] transition hover:text-[#655a91] disabled:opacity-50"
          >
            {loading ? 'Refreshing...' : 'Refresh Products ↻'}
          </button>
        </div>

        {loading ? (
          <div className="py-16 text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#e0dcf4] border-t-[#9285ca]" />

            <p className="mt-4 text-sm text-[#77718b]">
              Loading the latest products...
            </p>
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-rose-100 bg-white px-5 py-16 text-center">
            <p className="text-lg font-semibold text-[#51496f]">
              Could not load products
            </p>

            <p className="mt-2 text-sm text-[#918ba3]">
              {error}
            </p>

            <button
              type="button"
              onClick={refreshProducts}
              className="mt-5 rounded-xl bg-[#9285ca] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#7769b2]"
            >
              Try Again
            </button>
          </div>
        ) : visibleProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {visibleProducts.map((product, index) => {
              const productId = getProductId(product);
              const productType = getProductType(product);
              const isSaved = wishlistIds.includes(productId);
              const isBusy = busyId === productId;
              const isOutOfStock = Number(product.stock ?? 0) <= 0;

              return (
                <article
                  key={productId || `${product.name}-${index}`}
                  className="group overflow-hidden rounded-2xl border border-[#e7e2f5] bg-white transition duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-[#d8d1f0]/40"
                >
                  <div className="relative overflow-hidden bg-[#f1efff]">
                    <Link
                      to={product._id ? `/product/${product._id}` : '#'}
                      className="block"
                    >
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name || 'Baby care product'}
                          loading="lazy"
                          className="h-40 w-full object-cover transition duration-500 group-hover:scale-105 sm:h-56"
                          onError={(event) => {
                            event.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="flex h-40 items-center justify-center text-5xl sm:h-56">
                          🧸
                        </div>
                      )}
                    </Link>

                    <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-[#7769b2] sm:left-3 sm:top-3 sm:text-xs">
                      {product.age || 'All Ages'}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleAddToWishlist(product)}
                      disabled={isBusy}
                      aria-label={
                        isSaved
                          ? 'Remove from wishlist'
                          : 'Add to wishlist'
                      }
                      className={`absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-xl shadow-sm transition hover:scale-110 disabled:opacity-50 sm:right-3 sm:top-3 ${
                        isSaved ? 'text-rose-500' : 'text-[#8173bf]'
                      }`}
                    >
                      {isSaved ? '♥' : '♡'}
                    </button>
                  </div>

                  <div className="p-3 sm:p-4">
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#9b91c5]">
                      {productType}
                    </p>

                    <Link
                      to={product._id ? `/product/${product._id}` : '#'}
                      className="block text-sm font-semibold text-[#39344f] hover:text-[#8173bf] sm:text-base"
                    >
                      <span className="line-clamp-2">
                        {product.name}
                      </span>
                    </Link>

                    <p className="mt-1 line-clamp-2 min-h-8 text-xs leading-4 text-[#918ba3]">
                      {product.description ||
                        'A gentle essential for your little one.'}
                    </p>

                    <p className="mt-3 text-base font-bold text-[#655a91]">
                      {money(product.price)}
                    </p>

                    <p className="mt-1 text-[11px] text-[#918ba3]">
                      {isOutOfStock
                        ? 'Currently unavailable'
                        : `${product.stock} in stock`}
                    </p>

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleAddToCart(product)}
                        disabled={isBusy || isOutOfStock}
                        className="rounded-lg bg-[#9285ca] px-2 py-2 text-xs font-semibold text-white transition hover:bg-[#7769b2] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isOutOfStock
                          ? 'Out of Stock'
                          : isBusy
                            ? 'Please wait...'
                            : 'Add to Cart'}
                      </button>

                      <Link
                        to={product._id ? `/product/${product._id}` : '#'}
                        className="rounded-lg border border-[#d9d2f4] bg-[#f7f5ff] px-2 py-2 text-center text-xs font-semibold text-[#6e619e] transition hover:bg-[#eeeaff]"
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
          <div className="rounded-3xl border border-dashed border-[#d9d2f4] bg-white px-5 py-16 text-center">
            <div className="text-4xl">🧸</div>

            <p className="mt-4 text-lg font-semibold text-[#51496f]">
              No products found
            </p>

            <p className="mt-2 text-sm leading-6 text-[#918ba3]">
              Products assigned to the Diapers or Wipes category by the admin
              will appear here. You can also try changing your search or filters.
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-[#d9d2f4] bg-[#f7f5ff] px-5 py-2.5 text-sm font-semibold text-[#6e619e] transition hover:bg-[#eeeaff]"
              >
                Clear Filters
              </button>

              <button
                type="button"
                onClick={refreshProducts}
                className="rounded-xl bg-[#9285ca] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#7769b2]"
              >
                Refresh Products
              </button>
            </div>
          </div>
        )}

        {filteredProducts.length > 8 && (
          <div className="mt-10 flex flex-col items-center">
            <p className="mb-3 text-xs text-[#918ba3]">
              Showing {visibleProducts.length} of {filteredProducts.length}
            </p>

            {visibleCount < filteredProducts.length ? (
              <button
                type="button"
                onClick={() =>
                  setVisibleCount((count) =>
                    Math.min(count + 8, filteredProducts.length)
                  )
                }
                className="rounded-xl bg-[#9285ca] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#7769b2]"
              >
                View More Products ↓
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setVisibleCount(8)}
                className="rounded-xl border border-[#d9d2f4] bg-white px-7 py-3 text-sm font-semibold text-[#6e619e] transition hover:bg-[#eeeaff]"
              >
                Show Less ↑
              </button>
            )}
          </div>
        )}

        <section className="mt-12 rounded-3xl border border-[#e6e1f7] bg-gradient-to-r from-[#eeebff] via-[#faf8ff] to-[#f4edff] px-6 py-7 text-center">
          <p className="text-sm font-bold text-[#655a91]">
            Little essentials, everyday comfort
          </p>

          <p className="mt-2 text-xs leading-5 text-[#918ba3]">
            Thoughtful everyday care for your little one's changing routine.
          </p>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default DiapersWipes;