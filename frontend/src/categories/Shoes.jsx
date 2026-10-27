import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ProductCard from '../components/ProductCard';
import { useAuth } from '../context/useAuth.js';
import axiosInstance from '../api/axiosInstance';

const getProductsFromResponse = (response) => {
  const data = response?.data;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.products)) return data.data.products;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.items)) return data.items;

  return [];
};

const normalizeValue = (value) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[-_]/g, ' ')
    .replace(/\s+/g, ' ');

const isShoesProduct = (product) => {
  const category = normalizeValue(product?.category);
  const type = normalizeValue(product?.type);
  const subcategory = normalizeValue(
    product?.subcategory || product?.subCategory
  );

  const values = [category, type, subcategory];

  const shoeKeywords = [
    'shoe',
    'shoes',
    'baby shoe',
    'baby shoes',
    'footwear',
    'baby footwear',
    'kids shoe',
    'kids shoes',
    'kids footwear',
  ];

  return values.some((value) =>
    shoeKeywords.some(
      (keyword) => value === keyword || value.includes(keyword)
    )
  );
};

function Shoes() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [visibleProducts, setVisibleProducts] = useState(8);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('success');

  const showMessage = useCallback((text, type = 'success') => {
    setMessage(text);
    setMessageType(type);
  }, []);

  useEffect(() => {
    if (!message) return undefined;

    const timeout = window.setTimeout(() => {
      setMessage('');
    }, 3000);

    return () => window.clearTimeout(timeout);
  }, [message]);

  // Fetch shoes and apply search, price and sorting filters in the backend.
  const fetchProducts = useCallback(
    async ({ showLoader = false } = {}) => {
      try {
        if (showLoader) setLoading(true);

        setError('');

        const params = {
          category: 'shoes',
          sort: sortBy,
        };

        if (searchTerm.trim()) {
          params.search = searchTerm.trim();
        }

        if (minPrice !== '') {
          params.minPrice = minPrice;
        }

        if (maxPrice !== '') {
          params.maxPrice = maxPrice;
        }

        const response = await axiosInstance.get('/products', {
          params,
        });

        const allProducts = getProductsFromResponse(response);

        const activeShoes = allProducts
          .filter(
            (product) =>
              product &&
              product.isActive !== false &&
              isShoesProduct(product)
          )
          .map((product) => ({
            ...product,
            price: Number(product.price),
          }))
          .filter(
            (product) =>
              (product._id || product.id) &&
              Number.isFinite(product.price) &&
              product.price >= 0
          );

        setProducts(activeShoes);
        setVisibleProducts(8);
      } catch (err) {
        console.error(
          'Failed to fetch shoes:',
          err?.response?.data || err
        );

        setError(
          err?.response?.data?.message ||
            'Unable to load shoes. Please try again.'
        );

        setProducts([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [searchTerm, minPrice, maxPrice, sortBy]
  );

  // Reload products when the search, price or sort options change.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchProducts();
    }, searchTerm.trim() ? 350 : 0);

    return () => window.clearTimeout(timer);
  }, [fetchProducts, searchTerm]);

  const filteredProducts = useMemo(() => {
    return products;
  }, [products]);

  const displayedProducts = filteredProducts.slice(0, visibleProducts);

  const invalidPriceRange =
    minPrice !== '' &&
    maxPrice !== '' &&
    Number(minPrice) > Number(maxPrice);

  const checkLogin = () => {
    const token = localStorage.getItem('token');

    if (!token || !isAuthenticated) {
      navigate('/register', { replace: true });
      return false;
    }

    return true;
  };

  const handleAddToCart = async (product) => {
    if (!checkLogin()) return;

    const productId = product?._id || product?.id;

    if (!productId) {
      showMessage('Product ID is missing. Cannot add this item.', 'error');
      return;
    }

    if (Number(product.stock ?? 0) <= 0) {
      showMessage('Sorry, this product is out of stock.', 'error');
      return;
    }

    try {
      await axiosInstance.post('/cart', {
        productId,
        quantity: 1,
      });

      showMessage(`${product.name} added to cart successfully!`);

      window.dispatchEvent(new Event('cartUpdated'));
    } catch (err) {
      console.error(
        'Add to cart error:',
        err?.response?.data || err
      );

      showMessage(
        err?.response?.data?.message ||
          'Failed to add product to cart. Please try again.',
        'error'
      );
    }
  };

  const handleAddToWishlist = async (product) => {
    if (!checkLogin()) return;

    const productId = product?._id || product?.id;

    if (!productId) {
      showMessage('Product ID is missing. Cannot add to wishlist.', 'error');
      return;
    }

    try {
      const response = await axiosInstance.post('/wishlist', {
        productId,
      });

      showMessage(
        response?.data?.message ||
          `${product.name} added to wishlist successfully!`
      );

      window.dispatchEvent(new Event('wishlistUpdated'));
    } catch (err) {
      console.error(
        'Add to wishlist error:',
        err?.response?.data || err
      );

      showMessage(
        err?.response?.data?.message ||
          'Failed to add product to wishlist. Please try again.',
        'error'
      );
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchProducts();
  };

  const clearFilters = () => {
    setSearchTerm('');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('featured');
    setVisibleProducts(8);
  };

  const handleSearchChange = (event) => {
    setSearchTerm(event.target.value);
    setVisibleProducts(8);
  };

  const handleSortChange = (event) => {
    setSortBy(event.target.value);
    setVisibleProducts(8);
  };

  const handleMinPriceChange = (event) => {
    setMinPrice(event.target.value);
    setVisibleProducts(8);
  };

  const handleMaxPriceChange = (event) => {
    setMaxPrice(event.target.value);
    setVisibleProducts(8);
  };

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#FFFCF8] px-4 py-8 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <Link
            to="/"
            className="text-sm font-medium text-[#557E8A] transition hover:text-[#D98D73]"
          >
            ← Back to Home
          </Link>

          <section className="mt-8 border-b border-[#DCE8E9] pb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#D98D73]">
              LITTLE STEPS · LOVELY DAYS
            </p>

            <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#355B68] sm:text-5xl">
              Shoes for Little Adventures
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-7 text-[#7E8E91] sm:text-base">
              From tiny first steps to everyday play, discover comfortable
              little shoes with a touch of charm.
            </p>
          </section>

          <section className="mt-8">
            <div className="flex flex-col gap-3 rounded-2xl border border-[#E0E9E8] bg-white p-4 shadow-sm sm:flex-row sm:items-center">
              <input
                type="search"
                value={searchTerm}
                onChange={handleSearchChange}
                placeholder="Search sneakers, sandals, flats..."
                aria-label="Search shoes"
                className="min-w-0 flex-1 rounded-full border border-[#E0E9E8] bg-[#FFFCF8] px-5 py-3.5 text-sm text-[#355B68] outline-none transition placeholder:text-[#A0ACAD] focus:border-[#80AEB7] focus:ring-2 focus:ring-[#80AEB7]/20"
              />

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  aria-expanded={showFilters}
                  onClick={() => setShowFilters((current) => !current)}
                  className={`rounded-full border px-5 py-3 text-sm font-medium transition ${
                    showFilters
                      ? 'border-[#80AEB7] bg-[#E7F1F1] text-[#355B68]'
                      : 'border-[#E0E9E8] bg-[#F5F8F7] text-[#557E8A] hover:bg-[#E7F1F1]'
                  }`}
                >
                  Filters {showFilters ? '−' : '+'}
                </button>

                <select
                  aria-label="Sort products"
                  value={sortBy}
                  onChange={handleSortChange}
                  className="min-w-36 rounded-full border border-[#E0E9E8] bg-white px-4 py-3 text-sm text-[#355B68] outline-none focus:border-[#80AEB7]"
                >
                  <option value="featured">Featured</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="name">Name: A to Z</option>
                </select>
              </div>
            </div>

            {showFilters && (
              <div className="mt-3 rounded-2xl border border-[#E0E9E8] bg-[#F0F6F5] p-5 shadow-sm">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <label
                      htmlFor="shoe-min-price"
                      className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#557E8A]"
                    >
                      From price
                    </label>

                    <input
                      id="shoe-min-price"
                      type="number"
                      min="0"
                      value={minPrice}
                      onChange={handleMinPriceChange}
                      placeholder="Minimum price"
                      className="w-full rounded-xl border border-[#D4E3E3] bg-white px-4 py-3 text-sm text-[#355B68] outline-none focus:border-[#80AEB7] focus:ring-2 focus:ring-[#80AEB7]/20"
                    />
                  </div>

                  <div className="flex-1">
                    <label
                      htmlFor="shoe-max-price"
                      className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#557E8A]"
                    >
                      To price
                    </label>

                    <input
                      id="shoe-max-price"
                      type="number"
                      min="0"
                      value={maxPrice}
                      onChange={handleMaxPriceChange}
                      placeholder="Maximum price"
                      className="w-full rounded-xl border border-[#D4E3E3] bg-white px-4 py-3 text-sm text-[#355B68] outline-none focus:border-[#80AEB7] focus:ring-2 focus:ring-[#80AEB7]/20"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={clearFilters}
                    className="rounded-xl bg-[#F4DCCF] px-6 py-3 text-sm font-semibold text-[#875C4B] transition hover:bg-[#EFCDBB]"
                  >
                    Clear filters
                  </button>
                </div>

                {invalidPriceRange && (
                  <p className="mt-3 text-sm text-rose-600">
                    To price should be greater than or equal to From price.
                  </p>
                )}
              </div>
            )}
          </section>

          <section className="mt-10">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="inline-flex rounded-full bg-[#F4DCCF] px-4 py-2 text-xs font-semibold text-[#875C4B]">
                  THE LITTLE SHOE EDIT
                </span>

                <h2 className="mt-4 text-2xl font-bold text-[#355B68] sm:text-3xl">
                  Find Their Favourite Pair
                </h2>

                <p className="mt-2 text-sm text-[#7E8E91]">
                  {loading
                    ? 'Loading products...'
                    : invalidPriceRange
                      ? 'Please check your price range.'
                      : `${filteredProducts.length} styles found`}
                </p>
              </div>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="self-start rounded-full border border-[#D4E3E3] px-5 py-2.5 text-sm font-semibold text-[#557E8A] transition hover:bg-[#E7F1F1] disabled:opacity-60 sm:self-auto"
              >
                {refreshing ? 'Refreshing...' : 'Refresh products'}
              </button>
            </div>

            {message && (
              <div
                role="status"
                aria-live="polite"
                className={`mt-5 rounded-xl border px-4 py-3 text-sm ${
                  messageType === 'error'
                    ? 'border-red-200 bg-red-50 text-red-700'
                    : 'border-[#D4E3E3] bg-[#EAF4F2] text-[#355B68]'
                }`}
              >
                {message}
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mt-6 rounded-2xl border border-red-100 bg-red-50 p-5 text-center"
              >
                <p className="text-sm text-red-700">{error}</p>

                <button
                  type="button"
                  onClick={handleRefresh}
                  className="mt-4 rounded-full bg-[#557E8A] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#355B68]"
                >
                  Try Again
                </button>
              </div>
            )}

            {loading ? (
              <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, index) => (
                  <div
                    key={index}
                    className="animate-pulse rounded-2xl border border-[#E0E9E8] bg-white p-4"
                  >
                    <div className="aspect-square rounded-xl bg-[#E7F1F1]" />
                    <div className="mt-4 h-4 rounded bg-[#E7F1F1]" />
                    <div className="mt-3 h-4 w-2/3 rounded bg-[#E7F1F1]" />
                    <div className="mt-5 h-10 rounded-full bg-[#E7F1F1]" />
                  </div>
                ))}
              </div>
            ) : !error && invalidPriceRange ? (
              <div className="mt-8 rounded-3xl border border-dashed border-[#D4E3E3] bg-white px-6 py-16 text-center">
                <h3 className="text-xl font-bold text-[#355B68]">
                  Check your price range
                </h3>

                <p className="mt-2 text-sm text-[#7E8E91]">
                  Enter a maximum price greater than or equal to the minimum
                  price.
                </p>

                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 rounded-full bg-[#557E8A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#355B68]"
                >
                  Clear filters
                </button>
              </div>
            ) : !error && filteredProducts.length > 0 ? (
              <>
                <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {displayedProducts.map((product, index) => (
                    <ProductCard
                      key={product._id || product.id || index}
                      product={product}
                      onAddToCart={handleAddToCart}
                      onAddToWishlist={handleAddToWishlist}
                      onViewDetails={() =>
                        navigate(
                          `/product/${product._id || product.id}`,
                          { state: { product } }
                        )
                      }
                    />
                  ))}
                </div>

                {visibleProducts < filteredProducts.length && (
                  <div className="mt-10 flex justify-center">
                    <button
                      type="button"
                      onClick={() =>
                        setVisibleProducts((current) =>
                          Math.min(current + 8, filteredProducts.length)
                        )
                      }
                      className="rounded-full bg-[#557E8A] px-9 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#355B68] hover:shadow-md"
                    >
                      View More
                    </button>
                  </div>
                )}
              </>
            ) : !error ? (
              <div className="mt-8 rounded-3xl border border-dashed border-[#D4E3E3] bg-white px-6 py-16 text-center">
                <h3 className="text-xl font-bold text-[#355B68]">
                  No shoes found
                </h3>

                <p className="mt-2 text-sm text-[#7E8E91]">
                  Try another search or clear the filters. Also check that
                  the product category in Admin is set to Shoes.
                </p>

                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 rounded-full bg-[#557E8A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#355B68]"
                >
                  Clear filters
                </button>
              </div>
            ) : null}
          </section>

          <section className="mt-16 rounded-3xl border border-[#F0D8C9] bg-gradient-to-r from-[#FFF1E8] via-[#FFFCF8] to-[#E8F2F2] px-6 py-9 text-center sm:px-12">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#B77B64]">
              LITTLE FEET, BIG MEMORIES
            </p>

            <h2 className="mt-3 text-2xl font-bold text-[#355B68] sm:text-3xl">
              Every Tiny Step Is Special
            </h2>

            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-[#7E8E91]">
              Find a comfortable pair for first steps, playtime and all the
              little adventures still to come.
            </p>

            <Link
              to="/"
              className="mt-6 inline-block rounded-full bg-[#557E8A] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#355B68]"
            >
              Explore More
            </Link>
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}

export default Shoes;