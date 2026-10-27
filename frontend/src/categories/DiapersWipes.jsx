import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import axiosInstance from '../api/axiosInstance';

const ITEMS_PER_PAGE = 8;

function getProductsFromResponse(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.data?.products)) return data.data.products;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function getProductType(product) {
  const category = String(product?.category || '').trim().toLowerCase();

  if (category === 'diapers' || category === 'baby diapers') {
    return 'Diapers';
  }

  if (category === 'wipes' || category === 'baby wipes') {
    return 'Wipes';
  }

  return '';
}

function DiapersWipes() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [category, setCategory] = useState('All');
  const [age, setAge] = useState('All');
  const [maxPrice, setMaxPrice] = useState(25);
  const [sortBy, setSortBy] = useState('featured');
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
  const [message, setMessage] = useState('');

  const requestIdRef = useRef(0);

  // Fetch all matching products in one backend request.
  const fetchProducts = useCallback(
    async (signal) => {
      const requestId = ++requestIdRef.current;

      try {
        setLoading(true);
        setError('');

        const params = {
          category: category === 'All' ? 'Diapers,Wipes' : category,
          sort: sortBy,
          maxPrice,
        };

        if (search.trim()) {
          params.search = search.trim();
        }

        if (age !== 'All') {
          params.age = age;
        }

        const response = await axiosInstance.get('/products', {
          params,
          signal,
        });

        if (
          signal?.aborted ||
          requestId !== requestIdRef.current
        ) {
          return;
        }

        const responseProducts = getProductsFromResponse(response.data);

        const uniqueProducts = new Map();

        responseProducts.forEach((product) => {
          const productType = getProductType(product);
          const productId = String(product?._id || product?.id || '');

          if (
            product.isActive !== false &&
            product.isActive !== 0 &&
            productType &&
            productId
          ) {
            uniqueProducts.set(productId, product);
          }
        });

        let fetchedProducts = Array.from(uniqueProducts.values());

        // Keep the complete list globally sorted.
        if (sortBy === 'price-low') {
          fetchedProducts.sort(
            (a, b) => Number(a.price || 0) - Number(b.price || 0)
          );
        } else if (sortBy === 'price-high') {
          fetchedProducts.sort(
            (a, b) => Number(b.price || 0) - Number(a.price || 0)
          );
        } else if (sortBy === 'name') {
          fetchedProducts.sort((a, b) =>
            String(a.name || '').localeCompare(String(b.name || ''))
          );
        }

        setProducts(fetchedProducts);
      } catch (err) {
        if (
          err.name === 'CanceledError' ||
          err.code === 'ERR_CANCELED' ||
          signal?.aborted
        ) {
          return;
        }

        if (requestId === requestIdRef.current) {
          setProducts([]);
          setError(
            err.response?.data?.message ||
              'Unable to load diapers and wipes. Please try again.'
          );
        }
      } finally {
        if (
          !signal?.aborted &&
          requestId === requestIdRef.current
        ) {
          setLoading(false);
        }
      }
    },
    [category, search, age, maxPrice, sortBy]
  );

  // Fetch again whenever search, filters or sorting changes.
  useEffect(() => {
    const controller = new AbortController();

    const timerId = setTimeout(() => {
      fetchProducts(controller.signal);
    }, 250);

    return () => {
      controller.abort();
      clearTimeout(timerId);
    };
  }, [fetchProducts]);

  // Filter the already-fetched products by selected product type.
  const filteredProducts = useMemo(() => {
    return products.filter(
      (product) => category === 'All' || getProductType(product) === category
    );
  }, [products, category]);

  // Display only the first 8 products initially.
  const visibleProducts = filteredProducts.slice(0, visibleCount);

  const handleAddToCart = async (product) => {
    try {
      await axiosInstance.post('/cart', {
        productId: product._id || product.id,
        quantity: 1,
      });

      setMessage(`${product.name} added to cart!`);
      window.dispatchEvent(new Event('cartUpdated'));
    } catch (err) {
      setMessage(
        err.response?.data?.message ||
          'Could not add product. Please login and try again.'
      );
    }
  };

  const handleAddToWishlist = (product) => {
    try {
      const wishlist = JSON.parse(
        localStorage.getItem('wishlist') || '[]'
      );

      const alreadyAdded = wishlist.some(
        (item) =>
          String(item._id || item.id) ===
          String(product._id || product.id)
      );

      if (alreadyAdded) {
        setMessage('This product is already in your wishlist!');
        return;
      }

      localStorage.setItem(
        'wishlist',
        JSON.stringify([...wishlist, product])
      );

      window.dispatchEvent(new Event('wishlistUpdated'));
      setMessage(`${product.name} added to wishlist!`);
    } catch {
      setMessage('Could not update wishlist. Please try again.');
    }
  };

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setAge('All');
    setMaxPrice(25);
    setSortBy('featured');
    setVisibleCount(ITEMS_PER_PAGE);
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#f5f3ff] text-[#34304a]">
      <Navbar />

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
              setVisibleCount(ITEMS_PER_PAGE);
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
              setVisibleCount(ITEMS_PER_PAGE);
            }}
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
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#827a9d]">
                Product type
              </label>

              <select
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  setVisibleCount(ITEMS_PER_PAGE);
                }}
                className="w-full rounded-xl border border-[#e5e0f2] bg-[#faf9ff] px-3 py-2.5 text-sm"
              >
                <option value="All">All Products</option>
                <option value="Diapers">Diapers</option>
                <option value="Wipes">Wipes</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#827a9d]">
                Baby age
              </label>

              <select
                value={age}
                onChange={(event) => {
                  setAge(event.target.value);
                  setVisibleCount(ITEMS_PER_PAGE);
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
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#827a9d]">
                Maximum price: ${maxPrice.toFixed(2)}
              </label>

              <input
                type="range"
                min="4"
                max="25"
                step="1"
                value={maxPrice}
                onChange={(event) => {
                  setMaxPrice(Number(event.target.value));
                  setVisibleCount(ITEMS_PER_PAGE);
                }}
                className="mt-3 w-full accent-[#9387cf]"
              />

              <div className="mt-1 flex justify-between text-xs text-[#928ba8]">
                <span>$4</span>
                <span>$25</span>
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

        {message && (
          <div
            role="status"
            className="mb-5 flex items-center justify-between rounded-xl border border-[#d9d2f4] bg-white px-4 py-3 text-sm text-[#655a91]"
          >
            <span>{message}</span>

            <button
              type="button"
              onClick={() => setMessage('')}
              aria-label="Dismiss message"
              className="ml-3 font-bold"
            >
              ×
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm text-red-600"
          >
            {error}
          </div>
        )}

        <div className="mb-5 flex items-center justify-between">
          <p className="text-sm text-[#77718b]">
            {loading
              ? 'Loading products...'
              : `${filteredProducts.length} products found`}
          </p>

          <p className="text-xs text-[#9992ae]">
            Soft essentials for little ones
          </p>
        </div>

        {loading && products.length === 0 ? (
          <div className="rounded-3xl border border-[#e7e2f5] bg-white px-5 py-16 text-center">
            <p className="text-sm text-[#77718b]">
              Loading diapers and wipes...
            </p>
          </div>
        ) : visibleProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {visibleProducts.map((product) => (
              <article
                key={product._id || product.id}
                className="group overflow-hidden rounded-2xl border border-[#e7e2f5] bg-white transition duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-[#d8d1f0]/40"
              >
                <Link
                  to={`/product/${product._id || product.id}`}
                  className="block overflow-hidden bg-[#f1efff]"
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                    className="h-40 w-full object-cover transition duration-500 group-hover:scale-105 sm:h-56"
                  />
                </Link>

                <div className="p-3 sm:p-4">
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#9b91c5]">
                    {product.category}
                  </p>

                  <Link
                    to={`/product/${product._id || product.id}`}
                    className="line-clamp-1 text-sm font-semibold text-[#39344f] hover:text-[#8173bf] sm:text-base"
                  >
                    {product.name}
                  </Link>

                  <p className="mt-1 line-clamp-1 text-xs text-[#918ba3]">
                    {product.description}
                  </p>

                  <p className="mt-3 text-base font-bold text-[#655a91]">
                    ${Number(product.price || 0).toFixed(2)}
                  </p>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleAddToCart(product)}
                      className="rounded-lg bg-[#9285ca] px-2 py-2 text-xs font-semibold text-white transition hover:bg-[#7769b2]"
                    >
                      Add to Cart
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAddToWishlist(product)}
                      className="rounded-lg border border-[#d9d2f4] bg-[#f7f5ff] px-2 py-2 text-xs font-semibold text-[#6e619e] transition hover:bg-[#eeeaff]"
                    >
                      ♡ Wishlist
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : !loading ? (
          <div className="rounded-3xl border border-dashed border-[#d9d2f4] bg-white px-5 py-16 text-center">
            <p className="text-lg font-semibold text-[#51496f]">
              No products found
            </p>

            <p className="mt-2 text-sm text-[#918ba3]">
              Try changing your search or filters.
            </p>

            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-xl bg-[#9285ca] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Clear Filters
            </button>
          </div>
        ) : null}

        {!loading && visibleCount < filteredProducts.length && (
          <div className="mt-10 flex flex-col items-center">
            <p className="mb-3 text-xs text-[#918ba3]">
              Showing {visibleProducts.length} of {filteredProducts.length}
            </p>

            <button
              type="button"
              onClick={() =>
                setVisibleCount((count) => count + ITEMS_PER_PAGE)
              }
              className="rounded-xl bg-[#9285ca] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#7769b2]"
            >
              View More Products
            </button>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default DiapersWipes;