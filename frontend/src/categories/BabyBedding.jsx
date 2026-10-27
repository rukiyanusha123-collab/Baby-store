import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import axiosInstance from '../api/axiosInstance';
import { useAuth } from '../context/useAuth.js';

const REFRESH_INTERVAL = 15000;
const ITEMS_PER_PAGE = 8;

const BEDDING_CATEGORIES = new Set([
  'Bedding',
  'Bedding Sets',
  'Sleeping Bags',
  'Pillowcases',
  'Baby Blankets',
  'Mattress Covers',
  'Cot Quilts',
  'Swaddle Blankets',
  'Crib Sheets',
  'Pillow Sets',
  'Bedsheets',
]);

const money = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const getProductList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.products)) return data.data.products;
  return [];
};

const getWishlistProducts = (data) => {
  const products = data?.wishlist?.products;

  if (!Array.isArray(products)) return [];

  return products.map((item) =>
    typeof item === 'string' ? { _id: item } : item
  );
};

const BabyBedding = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [maxPrice, setMaxPrice] = useState('');
  const [selectedAge, setSelectedAge] = useState('All Ages');
  const [availability, setAvailability] = useState('all');
  const [sortBy, setSortBy] = useState('featured');
  const [showAll, setShowAll] = useState(false);

  const [message, setMessage] = useState('');
  const [wishlist, setWishlist] = useState([]);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [busyProduct, setBusyProduct] = useState('');

  const toastTimerRef = useRef(null);
  const requestIdRef = useRef(0);

    const loadProducts = useCallback(async (signal) => {
    const requestId = ++requestIdRef.current;

    try {
      setLoadError('');

      // Sorting and filtering will happen in the frontend.
      // Do not send category or sorting parameters to the backend.
     const response = await axiosInstance.get('/products', {
  params: {
    category: [...BEDDING_CATEGORIES].join(','),
    sort: sortBy,
    search: search.trim(),
    maxPrice: maxPrice || undefined,
    age: selectedAge !== 'All Ages' ? selectedAge : undefined,
    availability,
  },
  signal,
});

      if (signal?.aborted || requestId !== requestIdRef.current) {
        return;
      }

      const allProducts = getProductList(response.data);

      // First, select active Baby Bedding products only.
      const beddingProducts = allProducts.filter((product) => {
        const category = String(product.category || '').trim();

        const isActive =
          product.isActive !== false && product.isActive !== 0;

        return (
          isActive &&
          BEDDING_CATEGORIES.has(category)
        );
      });

      setProducts(beddingProducts);
    } catch (error) {
      if (
        signal?.aborted ||
        error.name === 'CanceledError' ||
        error.code === 'ERR_CANCELED'
      ) {
        return;
      }

      console.error('Failed to load bedding products:', error);

      setLoadError(
        'We could not load the bedding collection. Please try again.'
      );

      setProducts([]);
    } finally {
      if (!signal?.aborted && requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [sortBy, search, maxPrice, selectedAge, availability]);

  useEffect(() => {
    const controller = new AbortController();

    const startTimer = setTimeout(() => {
      setLoading(true);
      loadProducts(controller.signal);
    }, 0);

    const refreshTimer = setInterval(() => {
      loadProducts(controller.signal);
    }, REFRESH_INTERVAL);

    return () => {
      clearTimeout(startTimer);
      clearInterval(refreshTimer);
      controller.abort();
    };
  }, [loadProducts]);

  // Toast message
  const notify = useCallback((text) => {
    setMessage(text);

    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }

    toastTimerRef.current = setTimeout(() => {
      setMessage('');
    }, 2500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Load wishlist
  const loadWishlist = useCallback(async () => {
    if (!user) {
      setWishlist([]);
      return;
    }

    try {
      setWishlistLoading(true);

      const response = await axiosInstance.get('/wishlist');

      setWishlist(getWishlistProducts(response.data));
    } catch (error) {
      if (
        error.response?.status !== 401 &&
        error.response?.status !== 403
      ) {
        console.error('Failed to load wishlist:', error);
      }
    } finally {
      setWishlistLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadWishlist();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadWishlist]);

  useEffect(() => {
    const handleWishlistUpdate = () => {
      loadWishlist();
    };

    window.addEventListener(
      'wishlistUpdated',
      handleWishlistUpdate
    );

    return () => {
      window.removeEventListener(
        'wishlistUpdated',
        handleWishlistUpdate
      );
    };
  }, [loadWishlist]);

  const isWishlisted = (productId) =>
    wishlist.some(
      (item) => String(item._id) === String(productId)
    );

  // IMPORTANT: Filter and sort the category's products locally.
  const filteredProducts = products
    .filter((product) => {
      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        !searchText ||
        String(product.name || '').toLowerCase().includes(searchText) ||
        String(product.description || '').toLowerCase().includes(searchText) ||
        String(product.category || '').toLowerCase().includes(searchText);

      const matchesPrice =
        maxPrice === '' ||
        Number(product.price) <= Number(maxPrice);

      const matchesAge =
        selectedAge === 'All Ages' ||
        String(product.age || '').trim() === selectedAge;

      const stock = Number(product.stock) || 0;

      const matchesAvailability =
        availability === 'all' ||
        (availability === 'in-stock' && stock > 0) ||
        (availability === 'out-of-stock' && stock <= 0);

      return (
        matchesSearch &&
        matchesPrice &&
        matchesAge &&
        matchesAvailability
      );
    })
    .sort((a, b) => {
      if (sortBy === 'price-low') {
        return Number(a.price || 0) - Number(b.price || 0);
      }

      if (sortBy === 'price-high') {
        return Number(b.price || 0) - Number(a.price || 0);
      }

      if (sortBy === 'newest') {
        return (
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
        );
      }

      return 0;
    });

  const visibleProducts = showAll
    ? filteredProducts
    : filteredProducts.slice(0, ITEMS_PER_PAGE);

  const resetFilters = () => {
    setSearch('');
    setMaxPrice('');
    setSelectedAge('All Ages');
    setAvailability('all');
    setSortBy('featured');
    setShowAll(false);
  };

  const retryLoading = () => {
    setLoading(true);
    setLoadError('');
    loadProducts();
  };

    const toggleWishlist = async (product) => {
    if (!user) {
      notify('Please login to use your wishlist.');
      navigate('/login');
      return;
    }

    const productId = product._id;

    try {
      setBusyProduct(String(productId));

      if (isWishlisted(productId)) {
        await axiosInstance.delete(`/wishlist/${productId}`);

        setWishlist((previous) =>
          previous.filter(
            (item) => String(item._id) !== String(productId)
          )
        );

        notify('Removed from your wishlist.');
      } else {
        await axiosInstance.post('/wishlist', {
          productId,
        });

        setWishlist((previous) => [
          ...previous,
          { ...product, _id: productId },
        ]);

        notify('Added to your wishlist!');
      }

      window.dispatchEvent(new Event('wishlistUpdated'));
    } catch (error) {
      console.error('Wishlist update failed:', error);

      notify(
        error.response?.data?.message ||
          'Could not update wishlist. Please try again.'
      );
    } finally {
      setBusyProduct('');
    }
  };

  const addToCart = async (product) => {
    if (!user) {
      notify('Please login to add products to your cart.');
      navigate('/login');
      return;
    }

    if (Number(product.stock) <= 0) {
      notify('Sorry, this product is out of stock.');
      return;
    }

    try {
      setBusyProduct(String(product._id));

      await axiosInstance.post('/cart', {
        productId: product._id,
        quantity: 1,
      });

      window.dispatchEvent(new Event('cartUpdated'));

      notify(`${product.name} added to cart!`);
    } catch (error) {
      console.error('Add to cart failed:', error);

      notify(
        error.response?.data?.message ||
          'Could not add this product to your cart.'
      );
    } finally {
      setBusyProduct('');
    }
  };

    return (
    <div className="min-h-screen bg-[#F8F7F0] text-[#34443B]">
      <Navbar />

      {message && (
        <div
          role="status"
          className="fixed right-4 top-24 z-50 max-w-sm rounded-2xl bg-[#496A57] px-5 py-3 text-sm font-medium text-white shadow-lg"
        >
          {message}
        </div>
      )}

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#E6EFE3] via-[#F8F4E8] to-[#F4E9D9] px-5 py-14 sm:px-8 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <p className="mb-4 inline-flex rounded-full border border-[#C9D8C6] bg-white/70 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#58735C]">
              Soft essentials · Lovely little layers
            </p>

            <h1 className="text-4xl font-semibold leading-tight tracking-tight text-[#34483A] sm:text-5xl lg:text-6xl">
              Baby Bedding
              <span className="mt-2 block font-serif italic text-[#8A9D7C]">
                Soft little dreams
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-sm leading-7 text-[#69776A] sm:text-base">
              Create a cosy little space for your baby with soft
              blankets, comfy bedding sets, sleeping bags and everyday
              sleep essentials made for peaceful moments.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <span className="rounded-full bg-white/80 px-4 py-2 text-sm text-[#60755F]">
                ✿ Soft essentials
              </span>
              <span className="rounded-full bg-white/80 px-4 py-2 text-sm text-[#60755F]">
                ♡ Everyday comfort
              </span>
              <span className="rounded-full bg-white/80 px-4 py-2 text-sm text-[#60755F]">
                ☁ Lovely little layers
              </span>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Search and sorting */}
        <div className="flex flex-col gap-4 rounded-3xl border border-[#E5E7D9] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-md">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-[#879783]">
              ⌕
            </span>

            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setShowAll(false);
              }}
              placeholder="Search blankets, bedding sets..."
              className="w-full rounded-2xl border border-[#E3E7DC] bg-[#FBFCF8] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#8BA68B] focus:ring-2 focus:ring-[#DDE9D9]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowFilters((previous) => !previous)}
              className="rounded-2xl border border-[#DCE4D7] px-4 py-3 text-sm font-medium text-[#526B54] transition hover:bg-[#F0F5EC]"
            >
              {showFilters ? 'Hide Filters' : 'Show Filters'}
            </button>

            <select
              value={sortBy}
              onChange={(event) => {
                setSortBy(event.target.value);
                setShowAll(false);
              }}
              aria-label="Sort products"
              className="rounded-2xl border border-[#DCE4D7] bg-white px-4 py-3 text-sm outline-none focus:border-[#8BA68B]"
            >
              <option value="featured">Featured</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="newest">Newest</option>
            </select>
          </div>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="mt-4 grid gap-5 rounded-3xl border border-[#E5E7D9] bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="maxPrice"
                className="mb-2 block text-sm font-semibold text-[#526653]"
              >
                Maximum price (₹)
              </label>

              <input
                id="maxPrice"
                type="number"
                min="0"
                value={maxPrice}
                onChange={(event) => {
                  setMaxPrice(event.target.value);
                  setShowAll(false);
                }}
                placeholder="Enter maximum price"
                className="w-full rounded-xl border border-[#DCE4D7] px-3 py-2.5 text-sm outline-none focus:border-[#8BA68B]"
              />
            </div>

            <div>
              <label
                htmlFor="selectedAge"
                className="mb-2 block text-sm font-semibold text-[#526653]"
              >
                Baby's age
              </label>

              <select
                id="selectedAge"
                value={selectedAge}
                onChange={(event) => {
                  setSelectedAge(event.target.value);
                  setShowAll(false);
                }}
                className="w-full rounded-xl border border-[#DCE4D7] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#8BA68B]"
              >
                <option value="All Ages">All Ages</option>
                <option value="0–12 Months">0–12 Months</option>
                <option value="12–24 Months">12–24 Months</option>
                <option value="2–4 Years">2–4 Years</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="availability"
                className="mb-2 block text-sm font-semibold text-[#526653]"
              >
                Availability
              </label>

              <select
                id="availability"
                value={availability}
                onChange={(event) => {
                  setAvailability(event.target.value);
                  setShowAll(false);
                }}
                className="w-full rounded-xl border border-[#DCE4D7] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#8BA68B]"
              >
                <option value="all">All Products</option>
                <option value="in-stock">In Stock</option>
                <option value="out-of-stock">Out of Stock</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={resetFilters}
                className="w-full rounded-xl bg-[#EAF0E5] px-4 py-2.5 text-sm font-semibold text-[#526B54] transition hover:bg-[#DCE8D6]"
              >
                Clear All Filters
              </button>
            </div>
          </div>
        )}

        {/* Product heading */}
        <div className="mb-6 mt-12 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#899B7D]">
              Made for little moments
            </p>

            <h2 className="mt-2 font-serif text-3xl text-[#3E5543] sm:text-4xl">
              Little Sleep Essentials
            </h2>

            <p className="mt-2 text-sm text-[#7B8778]">
              Discover their favourite cosy companions.
            </p>
          </div>

          <p className="text-sm text-[#778475]">
            {loading
              ? 'Finding lovely products...'
              : `${filteredProducts.length} products`}
          </p>
        </div>

        {/* Error */}
        {loadError && !loading && (
          <div className="rounded-3xl border border-[#E8D8C7] bg-[#FFF9F0] p-6 text-center">
            <p className="font-medium text-[#765B45]">{loadError}</p>

            <button
              type="button"
              onClick={retryLoading}
              className="mt-4 rounded-full bg-[#617B61] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4D684E]"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="overflow-hidden rounded-3xl border border-[#E5E7D9] bg-white p-3"
              >
                <div className="aspect-[4/4.3] animate-pulse rounded-2xl bg-[#EDF0E7]" />
                <div className="mt-4 h-4 w-3/4 animate-pulse rounded bg-[#EDF0E7]" />
                <div className="mt-3 h-3 w-full animate-pulse rounded bg-[#F1F2EC]" />
                <div className="mt-3 h-5 w-1/3 animate-pulse rounded bg-[#EDF0E7]" />
                <div className="mt-4 h-10 animate-pulse rounded-xl bg-[#EDF0E7]" />
              </div>
            ))}
          </div>
        )}

        {/* Products */}
        {!loading && !loadError && filteredProducts.length > 0 && (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {visibleProducts.map((product) => {
                const productId = product._id;
                const outOfStock = Number(product.stock) <= 0;
                const wishlisted = isWishlisted(productId);
                const isBusy = busyProduct === String(productId);

                return (
                  <article
                    key={productId}
                    className="group overflow-hidden rounded-3xl border border-[#E5E7D9] bg-white p-3 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="relative overflow-hidden rounded-2xl bg-[#F1F2E8]">
                      <Link to={`/product/${productId}`}>
                        <img
                          src={product.image || '/placeholder.png'}
                          alt={product.name}
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.onerror = null;
                            event.currentTarget.src = '/placeholder.png';
                          }}
                          className="aspect-[4/4.3] w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      </Link>

                      <span className="absolute left-3 top-3 max-w-[70%] truncate rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#60755F] shadow-sm">
                        {product.category || 'Baby Bedding'}
                      </span>

                      <button
                        type="button"
                        onClick={() => toggleWishlist(product)}
                        disabled={isBusy || wishlistLoading}
                        aria-label={
                          wishlisted
                            ? 'Remove from wishlist'
                            : 'Add to wishlist'
                        }
                        className={`absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-xl shadow-sm transition hover:scale-110 disabled:opacity-50 ${
                          wishlisted
                            ? 'text-rose-500'
                            : 'text-[#80917B]'
                        }`}
                      >
                        {wishlisted ? '♥' : '♡'}
                      </button>

                      {outOfStock && (
                        <span className="absolute bottom-3 left-3 rounded-full bg-[#735E58] px-3 py-1.5 text-xs font-semibold text-white">
                          Out of stock
                        </span>
                      )}
                    </div>

                    <div className="px-2 pb-2 pt-4">
                      <p className="text-xs font-medium uppercase tracking-wider text-[#96A18C]">
                        {product.age || 'Little ones'}
                      </p>

                      <Link to={`/product/${productId}`}>
                        <h3 className="mt-2 line-clamp-2 min-h-12 text-base font-semibold text-[#394D3C] transition hover:text-[#829779]">
                          {product.name}
                        </h3>
                      </Link>

                      <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-[#7B8677]">
                        {product.description ||
                          'A lovely little essential for your baby’s cosy space.'}
                      </p>

                      <div className="mt-4 flex items-center justify-between gap-2">
                        <span className="text-lg font-semibold text-[#526A51]">
                          {money(product.price)}
                        </span>

                        <span
                          className={`text-xs font-medium ${
                            outOfStock
                              ? 'text-rose-500'
                              : 'text-[#7B9877]'
                          }`}
                        >
                          {outOfStock
                            ? 'Unavailable'
                            : `${product.stock} available`}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
                        <button
                          type="button"
                          onClick={() => addToCart(product)}
                          disabled={outOfStock || isBusy}
                          className="rounded-xl bg-[#637D61] px-3 py-3 text-sm font-semibold text-white transition hover:bg-[#4F694F] disabled:cursor-not-allowed disabled:bg-[#B9C4B4]"
                        >
                          {isBusy ? 'Please wait...' : 'Add to Cart'}
                        </button>

                        <Link
                          to={`/product/${productId}`}
                          className="flex items-center justify-center rounded-xl border border-[#DCE4D7] px-4 text-sm font-semibold text-[#5A7258] transition hover:bg-[#F0F5EC]"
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
              <div className="mt-10 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowAll((previous) => !previous)}
                  className="rounded-full border border-[#AFC0A7] bg-white px-7 py-3 text-sm font-semibold text-[#526B54] transition hover:bg-[#EAF0E5]"
                >
                  {showAll ? 'Show Less' : 'View More Bedding'}
                </button>
              </div>
            )}
          </>
        )}

        {/* Empty state */}
        {!loading && !loadError && filteredProducts.length === 0 && (
          <div className="rounded-3xl border border-dashed border-[#CBD7C3] bg-white px-5 py-16 text-center">
            <div className="text-5xl">☁</div>

            <h3 className="mt-5 font-serif text-2xl text-[#405744]">
              No cosy finds just yet
            </h3>

            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#7B8778]">
              We couldn't find bedding products matching your current
              search or filters. Try clearing your filters or searching
              for something else.
            </p>

            <button
              type="button"
              onClick={resetFilters}
              className="mt-6 rounded-full bg-[#637D61] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#4F694F]"
            >
              Clear Filters
            </button>
          </div>
        )}

        {/* Bottom banner */}
        <section className="mt-16 overflow-hidden rounded-[2rem] bg-gradient-to-r from-[#E4EDE0] via-[#F4F0E4] to-[#F1E6D9] px-6 py-10 text-center sm:px-10 sm:py-14">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#80947A]">
            A little comfort goes a long way
          </p>

          <h2 className="mx-auto mt-3 max-w-2xl font-serif text-3xl text-[#405744] sm:text-4xl">
            Make their little corner feel like home.
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-[#778475]">
            From bedtime blankets to soft sleeping essentials, find
            thoughtful little touches for their everyday comfort.
          </p>

          <button
            type="button"
            onClick={resetFilters}
            className="mt-6 rounded-full bg-[#637D61] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#4F694F]"
          >
            Explore All Bedding
          </button>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default BabyBedding;