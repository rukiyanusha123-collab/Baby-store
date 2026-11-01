import { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useAuth } from '../context/useAuth.js';
import axiosInstance from '../api/axiosInstance';

function getProductsFromResponse(response) {
  const data = response?.data;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.products)) return data.data.products;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.items)) return data.items;

  return [];
}

function isToyProduct(product) {
  const category = [
    product.category,
    product.type,
    product.subcategory,
    product.subCategory,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const keywords =
    /\b(toys?|soft toys?|wooden toys?|learning toys?|activity toys?|musical toys?|building toys?|puzzle toys?|sensory toys?|pretend play|figures?|rattles?|play mats?|blocks?|dolls?|stuffed animals?)\b/i;

  return keywords.test(category);
}

function Toys() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedType, setSelectedType] = useState('All');
  const [selectedAge, setSelectedAge] = useState('All');
  const [sortBy, setSortBy] = useState('featured');
  const [maxPrice, setMaxPrice] = useState(100);
  const [visibleCount, setVisibleCount] = useState(8);
  const [toast, setToast] = useState(null);

  const toastTimer = useRef(null);

  // Fetch and filter products through the backend API.
  useEffect(() => {
    let cancelled = false;

    const loadProducts = async () => {
      setLoading(true);
      setLoadError('');

      try {
        const params = {};

        if (search.trim()) {
          params.search = search.trim();
        }

        if (selectedType !== 'All') {
          params.category = selectedType;
        } else {
          params.category = 'Toys';
        }

        params.maxPrice = maxPrice;

        if (sortBy === 'price-low') {
          params.sort = 'price-asc';
        } else if (sortBy === 'price-high') {
          params.sort = 'price-desc';
        } else if (sortBy === 'name') {
          params.sort = 'name-asc';
        } else {
          params.sort = 'newest';
        }

        const response = await axiosInstance.get('/products', {
          params,
        });

        if (cancelled) return;

        const allProducts = getProductsFromResponse(response);

        const toyItems = allProducts
          .filter((product) => product && product.isActive !== false)
          .filter(isToyProduct)
          .map((product) => ({
            ...product,
            _id: product._id || product.id,
            name: product.name || 'Baby Toy',
            description:
              product.description || 'A little treasure for playtime.',
            price: Number(product.price) || 0,
            type:
              product.type ||
              product.subcategory ||
              product.subCategory ||
              product.category ||
              'Toys',
            age: product.age || 'All Ages',
            image:
              product.image ||
              (Array.isArray(product.images) ? product.images[0] : '') ||
              '',
            stock: Number(product.stock) || 0,
          }))
          .filter((product) => product._id);

        // Age is not currently a field in the backend Product schema.
        // Until that field is added, this filter is applied to returned data.
        const ageFilteredProducts =
          selectedAge === 'All'
            ? toyItems
            : toyItems.filter((product) => product.age === selectedAge);

        setProducts(ageFilteredProducts);
        setLoadError('');
      } catch (error) {
        if (cancelled) return;

        console.error('Failed to load toy products:', error);
        setProducts([]);
        setLoadError(
          error.response?.data?.message ||
            'Could not load toys. Please try again.'
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    const timer = setTimeout(loadProducts, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    retryCount,
    search,
    selectedType,
    selectedAge,
    maxPrice,
    sortBy,
  ]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) {
        clearTimeout(toastTimer.current);
      }
    };
  }, []);

  const showToast = (text, type = 'success') => {
    if (toastTimer.current) {
      clearTimeout(toastTimer.current);
    }

    setToast({ text, type });

    toastTimer.current = setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  const toyTypes = [
    'All',
    ...new Set(
      products.map((product) => product.type).filter(Boolean)
    ),
  ];

  const ageGroups = [
    'All',
    ...new Set(
      products.map((product) => product.age).filter(Boolean)
    ),
  ];

  const clearFilters = () => {
    setSearch('');
    setSelectedType('All');
    setSelectedAge('All');
    setMaxPrice(100);
    setSortBy('featured');
    setVisibleCount(8);
  };

  const checkLogin = () => {
    const token = localStorage.getItem('token');

    if (!token || !isAuthenticated) {
      navigate('/register', { replace: true });
      return false;
    }

    return true;
  };

  const handleAddToCart = async (event, product) => {
    event.preventDefault();
    event.stopPropagation();

    try {
      await axiosInstance.post('/cart', {
        productId: product._id,
        quantity: 1,
      });

      window.dispatchEvent(new Event('cartUpdated'));
      showToast(`${product.name} added to cart!`);
    } catch (error) {
      showToast(
        error.response?.data?.message ||
          'Could not add product. Please login and try again.',
        'error'
      );
    }
  };

  // Add product to wishlist using the backend API.
  const handleAddToWishlist = async (event, product) => {
    event.preventDefault();
    event.stopPropagation();

    if (!checkLogin()) return;

    const productId = product?._id || product?.id;

    if (!productId) {
      showToast('Product ID is missing. Cannot add to wishlist.', 'error');
      return;
    }

    try {
      const response = await axiosInstance.post('/wishlist', {
        productId,
      });

      showToast(
        response?.data?.message ||
          `${product.name} added to wishlist successfully!`
      );

      window.dispatchEvent(new Event('wishlistUpdated'));
    } catch (error) {
      console.error(
        'Add to wishlist error:',
        error?.response?.data || error
      );

      showToast(
        error.response?.data?.message ||
          'Failed to add product to wishlist. Please try again.',
        'error'
      );
    }
  };

  const retryLoading = () => {
    setRetryCount((count) => count + 1);
  };

  const visibleProducts = products.slice(0, visibleCount);

  return (
    <div className="min-h-screen bg-[#fffaf0] text-[#45382d]">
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

            <p className="flex-1 pt-1 text-sm font-medium">
              {toast.text}
            </p>

            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => {
                if (toastTimer.current) {
                  clearTimeout(toastTimer.current);
                }
                setToast(null);
              }}
              className="ml-1 text-lg leading-none opacity-60 hover:opacity-100"
            >
              ×
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-7">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-[#a66b45]">
            Bellaby · Little joys
          </p>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Toys & Playtime
          </h1>

          <p className="mt-2 max-w-lg text-sm leading-6 text-[#847466]">
            Little treasures for curious minds and happy moments.
          </p>
        </div>

        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a66b45]">
              ⌕
            </span>

            <input
              type="text"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setVisibleCount(8);
              }}
              placeholder="Find their next favourite toy..."
              className="w-full rounded-xl border border-[#eadcc9] bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#b77950] focus:ring-2 focus:ring-[#e9c6a8]"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((shown) => !shown)}
            className="rounded-xl border border-[#d9c3a7] bg-[#f4e5c9] px-5 py-3 text-sm font-semibold transition hover:bg-[#ecd6b1]"
          >
            {showFilters ? '− Hide Filters' : '☷ Filters'}
          </button>

          <select
            value={sortBy}
            onChange={(event) => {
              setSortBy(event.target.value);
              setVisibleCount(8);
            }}
            className="rounded-xl border border-[#eadcc9] bg-white px-4 py-3 text-sm outline-none focus:border-[#b77950]"
          >
            <option value="featured">Featured</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="name">Name: A to Z</option>
          </select>
        </div>

        {showFilters && (
          <div className="mb-6 grid gap-5 rounded-2xl border border-[#eadcc9] bg-[#fff4df] p-5 sm:grid-cols-3">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Toy type
              </label>

              <select
                value={selectedType}
                onChange={(event) => {
                  setSelectedType(event.target.value);
                  setVisibleCount(8);
                }}
                className="w-full rounded-lg border border-[#e5d2b7] bg-white p-3 text-sm outline-none"
              >
                {toyTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Age group
              </label>

              <select
                value={selectedAge}
                onChange={(event) => {
                  setSelectedAge(event.target.value);
                  setVisibleCount(8);
                }}
                className="w-full rounded-lg border border-[#e5d2b7] bg-white p-3 text-sm outline-none"
              >
                {ageGroups.map((age) => (
                  <option key={age} value={age}>
                    {age}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 flex items-center justify-between text-sm font-semibold">
                <span>Maximum price</span>
                <span>${maxPrice.toFixed(2)}</span>
              </label>

              <input
                type="range"
                min="5"
                max="100"
                step="1"
                value={maxPrice}
                onChange={(event) => {
                  setMaxPrice(Number(event.target.value));
                  setVisibleCount(8);
                }}
                className="mt-3 w-full accent-[#a66b45]"
              />

              <div className="mt-1 flex justify-between text-xs text-[#847466]">
                <span>$5</span>
                <span>$100</span>
              </div>
            </div>

            <button
              type="button"
              onClick={clearFilters}
              className="w-fit rounded-lg bg-[#a66b45] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#895637] sm:col-span-3"
            >
              Clear filters
            </button>
          </div>
        )}

        <div className="mb-5 flex items-center justify-between gap-3">
          <p className="text-sm text-[#847466]">
            <span className="font-bold text-[#45382d]">
              {products.length}
            </span>{' '}
            little finds
          </p>

          <span className="rounded-full bg-[#e7edce] px-3 py-1 text-xs font-semibold text-[#58633d]">
            Made for little explorers
          </span>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-[#eadcc9] bg-white px-5 py-16 text-center">
            <div className="mb-3 animate-bounce text-4xl">🧸</div>
            <h2 className="text-lg font-bold">
              Finding little treasures...
            </h2>
            <p className="mt-2 text-sm text-[#847466]">
              Please wait while we load the latest toys.
            </p>
          </div>
        ) : loadError ? (
          <div className="rounded-2xl border border-dashed border-[#d9c3a7] bg-white px-5 py-16 text-center">
            <div className="mb-3 text-4xl">🌷</div>
            <h2 className="text-lg font-bold">
              We couldn't load the toys
            </h2>
            <p className="mt-2 text-sm text-[#847466]">{loadError}</p>

            <button
              type="button"
              onClick={retryLoading}
              className="mt-5 rounded-xl bg-[#a66b45] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#895637]"
            >
              Try Again
            </button>
          </div>
        ) : visibleProducts.length > 0 ? (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
              {visibleProducts.map((product) => (
                <article
                  key={product._id}
                  className="group overflow-hidden rounded-2xl border border-[#eee2d2] bg-white transition duration-300 hover:-translate-y-1 hover:border-[#d9b18c] hover:shadow-lg"
                >
                  <Link
                    to={`/product/${product._id}`}
                    state={{ product }}
                    className="block overflow-hidden"
                  >
                    <div className="relative aspect-[4/5] overflow-hidden bg-[#f6ead9]">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.style.visibility = 'hidden';
                          }}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-5xl">
                          🧸
                        </div>
                      )}

                      <span className="absolute left-3 top-3 rounded-full bg-[#fff6df] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#8b603c]">
                        {product.type}
                      </span>
                    </div>
                  </Link>

                  <div className="p-3 sm:p-4">
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#a66b45]">
                      {product.age}
                    </p>

                    <Link
                      to={`/product/${product._id}`}
                      state={{ product }}
                      className="line-clamp-1 text-sm font-semibold text-[#45382d] transition hover:text-[#a66b45] sm:text-base"
                    >
                      {product.name}
                    </Link>

                    <p className="mt-1 line-clamp-2 min-h-8 text-xs leading-4 text-[#847466]">
                      {product.description}
                    </p>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-base font-bold text-[#765037]">
                        ${product.price.toFixed(2)}
                      </span>

                      <span className="text-xs text-[#847466]">
                        {product.stock > 0
                          ? `${product.stock} in stock`
                          : 'Out of stock'}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={product.stock <= 0}
                        onClick={(event) => handleAddToCart(event, product)}
                        className="rounded-lg bg-[#a66b45] px-2 py-2.5 text-xs font-semibold text-white transition hover:bg-[#895637] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Add to Cart
                      </button>

                      <button
                        type="button"
                        onClick={(event) =>
                          handleAddToWishlist(event, product)
                        }
                        className="rounded-lg border border-[#d9c3a7] bg-[#fff6e8] px-2 py-2.5 text-xs font-semibold text-[#8b603c] transition hover:bg-[#f4e5c9]"
                      >
                        ♡ Wishlist
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {visibleCount < products.length && (
              <div className="mt-10 flex flex-col items-center">
                <p className="mb-3 text-xs text-[#847466]">
                  Showing {visibleProducts.length} of {products.length}
                </p>

                <button
                  type="button"
                  onClick={() => setVisibleCount((count) => count + 8)}
                  className="rounded-xl border border-[#b77950] bg-[#a66b45] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#895637]"
                >
                  View More Toys
                </button>
              </div>
            )}

            {visibleCount >= products.length && products.length > 8 && (
              <div className="mt-8 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setVisibleCount(8);
                    window.scrollTo({
                      top: 0,
                      behavior: 'smooth',
                    });
                  }}
                  className="text-sm font-semibold text-[#a66b45] hover:underline"
                >
                  Show Less
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#d9c3a7] bg-white px-5 py-16 text-center">
            <div className="mb-3 text-4xl">🧸</div>

            <h2 className="text-lg font-bold">
              No toys found
            </h2>

            <p className="mt-2 text-sm text-[#847466]">
              Try a different search or clear your filters.
            </p>

            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 rounded-xl bg-[#a66b45] px-5 py-3 text-sm font-semibold text-white hover:bg-[#895637]"
            >
              Show all toys
            </button>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default Toys;