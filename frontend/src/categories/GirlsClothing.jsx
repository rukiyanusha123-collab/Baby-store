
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

const isGirlsClothing = (product) => {
  const category = String(product?.category || '')
    .trim()
    .toLowerCase()
    .replace(/[-_]/g, ' ')
    .replace(/\s+/g, ' ');
  const type = String(product?.type || '').trim().toLowerCase();
  const subcategory = String(product?.subcategory || product?.subCategory || '')
    .trim()
    .toLowerCase();

  return (
    category === 'girls clothing' ||
    category === 'girl clothing' ||
    category === 'girls clothes' ||
    category === 'girl clothes' ||
    type === 'girls clothing' ||
    type === 'girl clothing' ||
    subcategory === 'girls clothing' ||
    subcategory === 'girl clothing'
  );
};

function GirlsClothing() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [visibleProducts, setVisibleProducts] = useState(8);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('success');

  const showMessage = useCallback((text, type = 'success') => {
    setMessageType(type);
    setMessage(text);
  }, []);

  const fetchProducts = useCallback(async () => {
    try {
      setError('');
      const response = await axiosInstance.get('/products');
      const allProducts = getProductsFromResponse(response);
      const activeGirlsProducts = allProducts.filter(
        (product) =>
          product &&
          product.isActive !== false &&
          isGirlsClothing(product)
      );
      setProducts(activeGirlsProducts);
    } catch (err) {
      console.error('Failed to fetch girls clothing:', err);
      setError(
        err?.response?.data?.message ||
          'Unable to load girls clothing. Please try again.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadProducts = async () => {
      try {
        const response = await axiosInstance.get('/products');
        if (cancelled) return;

        const allProducts = getProductsFromResponse(response);
        const activeGirlsProducts = allProducts.filter(
          (product) =>
            product &&
            product.isActive !== false &&
            isGirlsClothing(product)
        );

        setProducts(activeGirlsProducts);
        setError('');
      } catch (err) {
        if (cancelled) return;
        console.error('Failed to load girls clothing:', err);
        setError(
          err?.response?.data?.message ||
            'Unable to load girls clothing. Please try again.'
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!message) return undefined;
    const timeout = window.setTimeout(() => setMessage(''), 2500);
    return () => window.clearTimeout(timeout);
  }, [message]);

  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (search.trim()) {
      const searchText = search.trim().toLowerCase();
      result = result.filter((product) => {
        const searchableText = [
          product?.name,
          product?.description,
          product?.category,
          product?.type,
          product?.subcategory,
          product?.subCategory,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return searchableText.includes(searchText);
      });
    }

    if (sortBy === 'price-low') {
      result.sort((a, b) => Number(a?.price || 0) - Number(b?.price || 0));
    } else if (sortBy === 'price-high') {
      result.sort((a, b) => Number(b?.price || 0) - Number(a?.price || 0));
    } else if (sortBy === 'name') {
      result.sort((a, b) =>
        String(a?.name || '').localeCompare(String(b?.name || ''))
      );
    }

    return result;
  }, [products, search, sortBy]);

  const displayedProducts = filteredProducts.slice(0, visibleProducts);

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
      const errorMessage = 'Unable to add this product. Product ID is missing.';
      showMessage(errorMessage, 'error');
      window.alert(errorMessage);
      return;
    }

    try {
      await axiosInstance.post('/cart', {
        productId,
        quantity: 1,
      });

      const successMessage = `${product.name} added to cart successfully!`;
      showMessage(successMessage, 'success');
      window.alert(`✓ ${successMessage}`);

      window.dispatchEvent(new Event('cartUpdated'));
    } catch (err) {
      console.error('Add to cart error:', err?.response?.data || err);

      const errorMessage =
        err?.response?.data?.message || 'Failed to add product to cart.';

      showMessage(errorMessage, 'error');
      window.alert(errorMessage);
    }
  };

  const handleAddToWishlist = async (product) => {
    if (!checkLogin()) return;

    const productId = product?._id || product?.id;

    if (!productId) {
      const errorMessage = 'Unable to add this product to wishlist.';
      showMessage(errorMessage, 'error');
      return;
    }

    try {
      const response = await axiosInstance.post('/wishlist', { productId });

      showMessage(
        response?.data?.message || `${product.name} added to wishlist!`,
        'success'
      );

      window.dispatchEvent(new Event('wishlistUpdated'));
    } catch (err) {
      console.error('Add to wishlist error:', err?.response?.data || err);
      showMessage(
        err?.response?.data?.message || 'Failed to add product to wishlist.',
        'error'
      );
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchProducts();
  };

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#FFF9F6] px-4 py-10 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <Link
            to="/"
            className="text-sm font-medium text-[#9B687B] transition hover:text-[#D97991]"
          >
            ← Back to Home
          </Link>

          <div className="mt-8 text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#D97991]">
              Little Moments, Beautiful Memories
            </p>
            <h1 className="mt-3 text-3xl font-bold text-[#604653] sm:text-5xl">
              Girls Clothing
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[#9B858E] sm:text-base">
              Discover lovely little outfits made for everyday adventures,
              special celebrations and all the beautiful moments in between.
            </p>
          </div>

          <div className="mt-8 grid gap-4 rounded-2xl border border-pink-100 bg-white/80 p-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="girls-search"
                className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#9B687B]"
              >
                Search outfits
              </label>
              <input
                id="girls-search"
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setVisibleProducts(8);
                }}
                placeholder="Search dresses, frocks, outfits..."
                className="w-full rounded-xl border border-pink-100 bg-[#FFFCFB] px-4 py-3 text-sm text-[#604653] outline-none placeholder:text-[#B9A5AD] focus:border-[#D97991]"
              />
            </div>

            <div>
              <label
                htmlFor="girls-sort"
                className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#9B687B]"
              >
                Sort products
              </label>
              <select
                id="girls-sort"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="w-full rounded-xl border border-pink-100 bg-[#FFFCFB] px-4 py-3 text-sm text-[#604653] outline-none focus:border-[#D97991]"
              >
                <option value="default">Recommended</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="name">Name: A to Z</option>
              </select>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-b border-pink-100 pb-4">
            <p className="text-sm text-[#9B858E]">
              {loading
                ? 'Loading products...'
                : `${filteredProducts.length} beautiful styles`}
            </p>
            <div className="flex items-center gap-3">
              <p className="hidden text-sm font-medium text-[#604653] sm:block">
                Little Style Collection
              </p>
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="rounded-full border border-pink-200 px-4 py-2 text-xs font-semibold text-[#9B687B] transition hover:bg-pink-50 disabled:opacity-60"
              >
                {refreshing ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>
          </div>

          {message && (
            <div
              key={message}
              role="status"
              aria-live="polite"
              className={`mt-5 flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-sm ${
                messageType === 'error'
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : 'border-pink-200 bg-pink-50 text-[#9B687B]'
              }`}
            >
              <span aria-hidden="true" className="text-lg">
                {messageType === 'error' ? '!' : '✓'}
              </span>
              <span>{message}</span>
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
                className="mt-4 rounded-full bg-[#D97991] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#C86682]"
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
                  className="animate-pulse rounded-2xl border border-pink-100 bg-white p-4"
                >
                  <div className="aspect-square rounded-xl bg-pink-100" />
                  <div className="mt-4 h-4 rounded bg-pink-100" />
                  <div className="mt-3 h-4 w-2/3 rounded bg-pink-100" />
                  <div className="mt-5 h-10 rounded-full bg-pink-100" />
                </div>
              ))}
            </div>
          ) : !error && filteredProducts.length === 0 ? (
            <div className="mt-8 rounded-3xl border border-dashed border-pink-200 bg-white/80 px-5 py-14 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-pink-50 text-3xl text-[#D97991]">
                ♡
              </div>
              <h2 className="mt-4 text-xl font-bold text-[#604653]">
                No girls clothing found
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-7 text-[#9B858E]">
                No active products were found in the Girls Clothing category.
                Please check the category selected for the product in Admin.
              </p>
              <button
                type="button"
                onClick={handleRefresh}
                className="mt-5 rounded-full bg-[#D97991] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#C86682]"
              >
                Reload Products
              </button>
            </div>
          ) : (
            <>
              <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {displayedProducts.map((product, index) => (
                  <ProductCard
                    key={product._id || product.id || index}
                    product={product}
                    onAddToCart={handleAddToCart}
                    onAddToWishlist={handleAddToWishlist}
                    onViewDetails={() =>
                      navigate(`/product/${product._id || product.id}`, {
                        state: { product },
                      })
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
                    className="rounded-full bg-[#D97991] px-9 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#C86682] hover:shadow-md"
                  >
                    View More
                  </button>
                </div>
              )}
            </>
          )}

          <div className="mt-16 rounded-3xl bg-[#FCE7F3] px-6 py-10 text-center sm:px-12">
            <h2 className="text-2xl font-bold text-[#604653] sm:text-3xl">
              Made for Little Memories
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-[#806675]">
              From everyday essentials to special-occasion outfits, find
              something lovely for every little moment.
            </p>
            <Link
              to="/"
              className="mt-6 inline-block rounded-full bg-[#D97991] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#C86682]"
            >
              Explore More
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}

export default GirlsClothing;