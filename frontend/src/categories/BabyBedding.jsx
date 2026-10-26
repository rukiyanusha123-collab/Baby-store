import {
  useCallback,
  useEffect,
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

const BEDDING_CATEGORIES = [
  'baby bedding',
  'bedding',
  'baby blankets',
  'blankets',
  'baby bedsheets',
  'bedsheets',
  'bed sheets',
  'crib sheets',
  'baby pillows',
  'pillows',
  'swaddles',
  'baby swaddles',
  'cot quilts',
  'mattress covers',
  'sleeping bags',
  'duvets',
  'comforters',
  'quilts',
  'cot sheets',
  'bed linen',
  'sleep sacks',
  'bedding sets',
  'pillowcases',
];

const money = (price) => `$${Number(price || 0).toFixed(2)}`;

const normalizeText = (value) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');

const getProductList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.products)) return data.data.products;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.items)) return data.items;

  return [];
};

// Only accept products belonging to a bedding category.
// Product names/descriptions alone cannot make a product a bedding item.
const isBeddingProduct = (product) => {
  const category = normalizeText(product?.category);

  return BEDDING_CATEGORIES.includes(category);
};

const getWishlistProducts = (data) => {
  const products = data?.wishlist?.products;

  if (!Array.isArray(products)) return [];

  return products.map((item) =>
    typeof item === 'string' ? { _id: item } : item
  );
};

function BabyBedding() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [maxPrice, setMaxPrice] = useState('100');
  const [selectedAge, setSelectedAge] = useState('All Ages');
  const [availability, setAvailability] = useState('All Products');
  const [sortBy, setSortBy] = useState('featured');
  const [showAll, setShowAll] = useState(false);
  const [message, setMessage] = useState('');
  const [wishlist, setWishlist] = useState([]);
  const [wishlistLoading, setWishlistLoading] = useState(true);
  const [busyProduct, setBusyProduct] = useState(null);

  const toastTimerRef = useRef(null);

  const loadProducts = useCallback(async (signal) => {
    if (signal?.aborted) return;

    try {
      setLoadError('');

      // Fetch products without a category parameter.
      // Filtering is performed below using the exact category name.
      const response = await axiosInstance.get('/products', {
        params: { sort: 'featured' },
        signal,
      });

      if (signal?.aborted) return;

      const productList = getProductList(response.data);

      // Keep active products that belong to a bedding category only.
      let result = productList
        .filter(
          (product) =>
            product &&
            product.isActive !== false &&
            isBeddingProduct(product)
        )
        .map((product) => ({
          ...product,
          _id: product._id || product.id,
          name: product.name || 'Baby Bedding',
          description:
            product.description ||
            'A cozy essential for your little one.',
          price: Number(product.price) || 0,
          age: product.age || 'All Ages',
          image:
            product.image ||
            (Array.isArray(product.images) ? product.images[0] : '') ||
            '',
          stock: Number(product.stock) || 0,
        }))
        .filter((product) => product._id);

      // Search only inside the bedding products.
      if (search.trim()) {
        const searchText = normalizeText(search);

        result = result.filter((product) => {
          const name = normalizeText(product.name);
          const description = normalizeText(product.description);
          const category = normalizeText(product.category);

          return (
            name.includes(searchText) ||
            description.includes(searchText) ||
            category.includes(searchText)
          );
        });
      }

      // Maximum price filter.
      if (maxPrice !== '') {
        result = result.filter(
          (product) => product.price <= Number(maxPrice)
        );
      }

      // Age group filter.
      if (selectedAge !== 'All Ages') {
        result = result.filter(
          (product) =>
            normalizeText(product.age) === normalizeText(selectedAge)
        );
      }

      // Stock availability filter.
      if (availability === 'In Stock') {
        result = result.filter((product) => product.stock > 0);
      } else if (availability === 'Out of Stock') {
        result = result.filter((product) => product.stock <= 0);
      }

      // Sorting.
      if (sortBy === 'price-low') {
        result.sort((a, b) => a.price - b.price);
      } else if (sortBy === 'price-high') {
        result.sort((a, b) => b.price - a.price);
      } else if (sortBy === 'name') {
        result.sort((a, b) =>
          String(a.name).localeCompare(String(b.name))
        );
      }

      if (signal?.aborted) return;

      setProducts(result);
    } catch (error) {
      if (
        !signal?.aborted &&
        error.code !== 'ERR_CANCELED'
      ) {
        setLoadError(
          error.response?.data?.message ||
            'Could not load baby bedding. Please try again.'
        );
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [search, maxPrice, selectedAge, availability, sortBy]);

  // Load products when filters change and refresh every 15 seconds.
  useEffect(() => {
    const controller = new AbortController();

    const initialLoadId = setTimeout(() => {
      loadProducts(controller.signal);
    }, 300);

    const intervalId = setInterval(() => {
      loadProducts(controller.signal);
    }, REFRESH_INTERVAL);

    return () => {
      controller.abort();
      clearTimeout(initialLoadId);
      clearInterval(intervalId);
    };
  }, [loadProducts]);

  // Show notification messages.
  const notify = useCallback((text) => {
    setMessage(text);

    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }

    toastTimerRef.current = setTimeout(() => {
      setMessage('');
      toastTimerRef.current = null;
    }, 2500);
  }, []);

  // Clear notification timer when the page unmounts.
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Load wishlist for the signed-in user.
  useEffect(() => {
    let cancelled = false;

    const loadWishlist = async () => {
      if (!isAuthenticated) {
        setWishlist([]);
        setWishlistLoading(false);
        return;
      }

      setWishlistLoading(true);

      try {
        const response = await axiosInstance.get('/wishlist');

        if (cancelled) return;

        setWishlist(getWishlistProducts(response.data));
      } catch (error) {
        if (
          !cancelled &&
          error.response?.status !== 401 &&
          error.response?.status !== 403
        ) {
          console.error('Could not load wishlist:', error);
        }
      } finally {
        if (!cancelled) {
          setWishlistLoading(false);
        }
      }
    };

    const timerId = setTimeout(loadWishlist, 0);

    return () => {
      cancelled = true;
      clearTimeout(timerId);
    };
  }, [isAuthenticated]);

  const filteredProducts = products;

  const visibleProducts = showAll
    ? filteredProducts
    : filteredProducts.slice(0, ITEMS_PER_PAGE);

  // Retry product loading.
  const retryLoading = () => {
    setLoading(true);
    setLoadError('');
    loadProducts();
  };

  // Add a product to cart.
  const addToCart = async (product) => {
    if (!isAuthenticated) {
      notify('Please sign in to add items to your cart.');
      navigate('/login');
      return;
    }

    if (Number(product.stock || 0) <= 0) {
      notify('Sorry, this product is out of stock.');
      return;
    }

    setBusyProduct(product._id);

    try {
      await axiosInstance.post('/cart', {
        productId: product._id,
        quantity: 1,
      });

      window.dispatchEvent(new Event('cartUpdated'));
      notify(`${product.name} added to your cart!`);
    } catch (error) {
      notify(
        error.response?.data?.message ||
          'Could not add to cart. Please try again.'
      );
    } finally {
      setBusyProduct(null);
    }
  };

  // Add or remove a product from wishlist.
  const toggleWishlist = async (product) => {
    if (!isAuthenticated) {
      notify('Please sign in to use your wishlist.');
      navigate('/login');
      return;
    }

    if (busyProduct === product._id) return;

    const exists = wishlist.some(
      (item) =>
        String(item?._id || item?.productId) === String(product._id)
    );

    setBusyProduct(product._id);

    try {
      if (exists) {
        await axiosInstance.delete(`/wishlist/${product._id}`);
      } else {
        await axiosInstance.post('/wishlist', {
          productId: product._id,
        });
      }

      const response = await axiosInstance.get('/wishlist');

      setWishlist(getWishlistProducts(response.data));

      window.dispatchEvent(new Event('wishlistUpdated'));

      notify(
        exists
          ? 'Removed from your wishlist.'
          : `${product.name} added to your wishlist!`
      );
    } catch (error) {
      if (
        error.response?.status === 401 ||
        error.response?.status === 403
      ) {
        notify('Please sign in to update your wishlist.');
      } else {
        notify(
          error.response?.data?.message ||
            'Could not update wishlist. Please try again.'
        );
      }
    } finally {
      setBusyProduct(null);
    }
  };

  // Reset filters.
  const resetFilters = () => {
    setSearch('');
    setMaxPrice('100');
    setSelectedAge('All Ages');
    setAvailability('All Products');
    setSortBy('featured');
    setShowAll(false);
  };

  return (
    <div className="min-h-screen bg-[#f8fcf7] text-[#40554b]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="mb-8 rounded-[2rem] border border-[#e0ecdf] bg-gradient-to-r from-[#edf6e9] via-[#fff3e8] to-[#eaf7f2] px-6 py-7 sm:px-9">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-[#718b76]">
            Soft little dreams
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-[#40554b] sm:text-4xl">
            Baby Bedding
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-[#6b7d70] sm:text-base">
            Cozy blankets, gentle sheets and lovely little touches
            for your baby's sleep space.
          </p>

          <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-full bg-white/80 px-4 py-2">
              Soft essentials
            </span>
            <span className="rounded-full bg-white/80 px-4 py-2">
              Lovely little layers
            </span>
            <span className="rounded-full bg-white/80 px-4 py-2">
              Everyday comfort
            </span>
          </div>

          <p className="mt-5 text-sm font-medium text-[#718b76]">
            {loading
              ? 'Loading lovely bedding...'
              : `${filteredProducts.length} products to explore`}
          </p>
        </section>

        {message && (
          <div
            role="status"
            className="fixed right-4 top-5 z-50 max-w-[90vw] rounded-2xl bg-[#40554b] px-5 py-3 text-sm font-semibold text-white shadow-xl"
          >
            {message}
          </div>
        )}

        {loadError && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <span>{loadError}</span>

            <button
              type="button"
              onClick={retryLoading}
              className="font-semibold underline"
            >
              Try Again
            </button>
          </div>
        )}

        <section className="mb-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg text-[#8aa18c]">
              ⌕
            </span>

            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setShowAll(false);
              }}
              placeholder="Search blankets, sheets, bedding sets..."
              aria-label="Search baby bedding"
              className="w-full rounded-2xl border border-[#dce9dc] bg-white py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-[#9ab79c] focus:ring-2 focus:ring-[#e1efdf]"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((current) => !current)}
            className="rounded-2xl border border-[#dce9dc] bg-[#edf6e9] px-5 py-3 text-sm font-semibold transition hover:bg-[#e1efdf]"
          >
            {showFilters ? 'Hide Filters −' : 'Show Filters +'}
          </button>

          <select
            value={sortBy}
            onChange={(event) => {
              setSortBy(event.target.value);
              setShowAll(false);
            }}
            aria-label="Sort products"
            className="rounded-2xl border border-[#dce9dc] bg-white px-4 py-3 text-sm outline-none focus:border-[#9ab79c]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="name">Name: A to Z</option>
          </select>
        </section>

        {showFilters && (
          <section className="mb-7 grid gap-4 rounded-3xl border border-[#e0ecdf] bg-[#f0f7ed] p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                className="mb-2 block text-sm font-semibold"
                htmlFor="bedding-price"
              >
                Maximum price ($)
              </label>

              <input
                id="bedding-price"
                type="number"
                min="0"
                value={maxPrice}
                onChange={(event) => {
                  setMaxPrice(event.target.value);
                  setShowAll(false);
                }}
                className="w-full rounded-xl border border-[#dce9dc] bg-white px-3 py-2.5 outline-none focus:border-[#9ab79c]"
              />
            </div>

            <div>
              <label
                className="mb-2 block text-sm font-semibold"
                htmlFor="bedding-age"
              >
                Age group
              </label>

              <select
                id="bedding-age"
                value={selectedAge}
                onChange={(event) => {
                  setSelectedAge(event.target.value);
                  setShowAll(false);
                }}
                className="w-full rounded-xl border border-[#dce9dc] bg-white px-3 py-2.5 outline-none focus:border-[#9ab79c]"
              >
                <option value="All Ages">All Ages</option>
                <option value="0–12 Months">0–12 Months</option>
                <option value="12–24 Months">12–24 Months</option>
                <option value="2–4 Years">2–4 Years</option>
              </select>
            </div>

            <div>
              <label
                className="mb-2 block text-sm font-semibold"
                htmlFor="bedding-stock"
              >
                Availability
              </label>

              <select
                id="bedding-stock"
                value={availability}
                onChange={(event) => {
                  setAvailability(event.target.value);
                  setShowAll(false);
                }}
                className="w-full rounded-xl border border-[#dce9dc] bg-white px-3 py-2.5 outline-none focus:border-[#9ab79c]"
              >
                <option value="All Products">All Products</option>
                <option value="In Stock">In Stock</option>
                <option value="Out of Stock">Out of Stock</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={resetFilters}
                className="w-full rounded-xl bg-white px-4 py-2.5 text-sm font-semibold transition hover:bg-[#e4eee0]"
              >
                Clear Filters
              </button>
            </div>
          </section>
        )}

        <section className="pb-12">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-[0.2em] text-[#8aa18c]">
                Made for peaceful moments
              </p>

              <h2 className="text-2xl font-bold text-[#40554b] sm:text-3xl">
                Little Sleep Essentials
              </h2>

              <p className="mt-2 text-sm text-[#7b8b7e]">
                Thoughtfully chosen comfort for your little one's space.
              </p>
            </div>

            {!loading && (
              <p className="text-sm text-[#718b76]">
                Showing {visibleProducts.length} of {filteredProducts.length}
              </p>
            )}
          </div>

          {loading && products.length === 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }, (_, index) => (
                <div
                  key={index}
                  className="animate-pulse overflow-hidden rounded-3xl border border-[#e0ecdf] bg-white"
                >
                  <div className="aspect-[4/4.2] bg-[#eaf2e7]" />

                  <div className="space-y-3 p-4">
                    <div className="h-3 w-1/3 rounded bg-[#eaf2e7]" />
                    <div className="h-4 w-4/5 rounded bg-[#eaf2e7]" />
                    <div className="h-4 w-1/3 rounded bg-[#eaf2e7]" />
                    <div className="h-10 rounded-xl bg-[#eaf2e7]" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#cddfcd] bg-white px-5 py-16 text-center">
              <div className="mb-4 text-5xl">🛏️</div>

              <h3 className="text-xl font-bold text-[#40554b]">
                No bedding found
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#7b8b7e]">
                We couldn't find products in the Baby Bedding category
                matching your search or filters. Try another search or
                clear your filters.
              </p>

              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 rounded-full bg-[#dcebd7] px-6 py-3 text-sm font-semibold text-[#40554b] transition hover:bg-[#cddfc7]"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {visibleProducts.map((product) => {
                  const productId = String(product._id);

                  const isWishlisted = wishlist.some(
                    (item) =>
                      String(item?._id || item?.productId) === productId
                  );

                  const isBusy = busyProduct === product._id;
                  const outOfStock = Number(product.stock || 0) <= 0;

                  return (
                    <article
                      key={product._id}
                      className="group overflow-hidden rounded-3xl border border-[#e1ebe0] bg-white transition duration-300 hover:-translate-y-1 hover:border-[#cbdcc8] hover:shadow-[0_14px_35px_rgba(76,105,79,0.10)]"
                    >
                      <div className="relative overflow-hidden bg-[#f0f5ed]">
                        <Link
                          to={`/product/${encodeURIComponent(product._id)}`}
                          className="block aspect-[4/4.2] overflow-hidden"
                          aria-label={`View ${product.name}`}
                        >
                          <img
                            src={product.image || '/placeholder.png'}
                            alt={product.name || 'Baby bedding product'}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                            onError={(event) => {
                              event.currentTarget.onerror = null;
                              event.currentTarget.src = '/placeholder.png';
                            }}
                          />
                        </Link>

                        <span className="absolute left-3 top-3 max-w-[70%] truncate rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-[#617a62] shadow-sm">
                          {product.category || 'Baby Bedding'}
                        </span>

                        <button
                          type="button"
                          onClick={() => toggleWishlist(product)}
                          disabled={isBusy || wishlistLoading}
                          aria-label={
                            isWishlisted
                              ? `Remove ${product.name} from wishlist`
                              : `Add ${product.name} to wishlist`
                          }
                          aria-pressed={isWishlisted}
                          className={`absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full shadow-sm transition ${
                            isWishlisted
                              ? 'bg-[#f7e4e4] text-rose-500'
                              : 'bg-white/90 text-[#708674] hover:bg-[#f7e4e4] hover:text-rose-500'
                          } disabled:cursor-not-allowed disabled:opacity-60`}
                        >
                          <span className="text-xl">
                            {isWishlisted ? '♥' : '♡'}
                          </span>
                        </button>

                        {outOfStock && (
                          <div className="absolute inset-x-0 bottom-0 bg-[#40554b]/85 px-3 py-2 text-center text-xs font-bold text-white">
                            Out of Stock
                          </div>
                        )}
                      </div>

                      <div className="p-4">
                        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#91a18e]">
                          {product.age || 'Little ones'}
                        </p>

                        <Link
                          to={`/product/${encodeURIComponent(product._id)}`}
                          className="line-clamp-2 min-h-[3rem] text-base font-bold leading-6 text-[#40554b] transition hover:text-[#7c987b]"
                        >
                          {product.name}
                        </Link>

                        <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-xs leading-5 text-[#829084]">
                          {product.description}
                        </p>

                        <div className="mt-4 flex items-center justify-between gap-2">
                          <span className="text-lg font-bold text-[#526e55]">
                            {money(product.price)}
                          </span>

                          <span
                            className={`text-[11px] font-semibold ${
                              outOfStock
                                ? 'text-rose-500'
                                : product.stock <= 5
                                  ? 'text-amber-600'
                                  : 'text-[#789477]'
                            }`}
                          >
                            {outOfStock
                              ? 'Unavailable'
                              : product.stock <= 5
                                ? `Only ${product.stock} left`
                                : 'In stock'}
                          </span>
                        </div>

                        <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
                          <button
                            type="button"
                            onClick={() => addToCart(product)}
                            disabled={isBusy || outOfStock}
                            className="rounded-xl bg-[#dcebd7] px-3 py-3 text-xs font-bold text-[#40554b] transition hover:bg-[#cbdcc5] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {isBusy
                              ? 'Please wait...'
                              : outOfStock
                                ? 'Out of Stock'
                                : 'Add to Cart'}
                          </button>

                          <Link
                            to={`/product/${encodeURIComponent(product._id)}`}
                            aria-label={`View details for ${product.name}`}
                            className="flex items-center justify-center rounded-xl border border-[#dce9dc] bg-[#fbfdf9] px-4 text-xs font-bold text-[#526e55] transition hover:bg-[#edf6e9]"
                          >
                            View
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {filteredProducts.length > ITEMS_PER_PAGE && (
                <div className="mt-9 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowAll((current) => !current)}
                    className="rounded-full border border-[#cadcc7] bg-white px-8 py-3 text-sm font-bold text-[#526e55] transition hover:bg-[#edf6e9]"
                  >
                    {showAll ? 'Show Less' : 'Explore All Bedding'}
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        <section className="mb-10 rounded-3xl border border-[#e1ebe0] bg-gradient-to-r from-[#edf6e9] to-[#fff3e8] px-6 py-8 text-center sm:px-10">
          <p className="text-2xl" aria-hidden="true">
            ☁️ 🌿
          </p>

          <h2 className="mt-3 text-xl font-bold text-[#40554b] sm:text-2xl">
            Sweet dreams start with little comforts
          </h2>

          <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-[#718275]">
            Discover soft layers and cozy essentials to make bedtime
            feel a little more special.
          </p>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default BabyBedding;