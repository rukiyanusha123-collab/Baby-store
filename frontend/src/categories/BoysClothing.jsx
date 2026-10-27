import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import axiosInstance from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';

const ITEMS_PER_PAGE = 8;

function normalizeWishlist(data) {
  const products =
    data?.wishlist?.products ??
    data?.products ??
    data?.wishlist ??
    data?.data?.products ??
    [];

  if (!Array.isArray(products)) return [];

  return products
    .map((item) => {
      if (typeof item === 'string') return item;

      return String(
        item?._id ??
        item?.productId?._id ??
        item?.productId ??
        ''
      );
    })
    .filter(Boolean);
}

function getProductList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.data?.products)) return data.data.products;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function BoysClothing() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [wishlist, setWishlist] = useState([]);
  const [notice, setNotice] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Fetch products from backend using category, search, filters and sorting.
  const fetchProducts = useCallback(async (signal) => {
    try {
      const params = {
        category: 'Boys Clothing',
        sort: sortBy,
      };

      if (search.trim()) {
        params.search = search.trim();
      }

      if (minPrice !== '') {
        params.minPrice = Number(minPrice);
      }

      if (maxPrice !== '') {
        params.maxPrice = Number(maxPrice);
      }

      const response = await axiosInstance.get('/products', {
        params,
        signal,
      });

      const boysClothing = getProductList(response.data).filter(
        (product) => product.isActive !== false
      );

      if (!signal?.aborted) {
        setProducts(boysClothing);
        setLoadError('');
        setVisibleCount(ITEMS_PER_PAGE);
      }
    } catch (error) {
      if (!signal?.aborted) {
        setLoadError(
          error.response?.data?.message ||
            'Unable to load boys clothing products.'
        );
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [search, minPrice, maxPrice, sortBy]);

  // Reload products when search, price filters or sorting changes.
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
  }, [fetchProducts]);

  // Automatically refresh the current category.
  useEffect(() => {
    const interval = setInterval(() => {
      fetchProducts();
    }, 15000);

    return () => clearInterval(interval);
  }, [fetchProducts]);

  useEffect(() => {
    if (!notice) return undefined;

    const timer = setTimeout(() => setNotice(null), 3000);

    return () => clearTimeout(timer);
  }, [notice]);

  const fetchWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setWishlist([]);
      return;
    }

    try {
      const response = await axiosInstance.get('/wishlist');
      setWishlist(normalizeWishlist(response.data));
    } catch (error) {
      if (
        error.response?.status !== 401 &&
        error.response?.status !== 403
      ) {
        console.error('Unable to load wishlist:', error);
      }
    }
  }, [isAuthenticated]);

  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(() => {
      if (!cancelled) {
        fetchWishlist();
      }
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [fetchWishlist]);

  // The backend has already filtered and sorted the products.
  const filteredProducts = useMemo(() => products, [products]);

  const clearFilters = () => {
    setSearch('');
    setSortBy('featured');
    setMinPrice('');
    setMaxPrice('');
    setVisibleCount(ITEMS_PER_PAGE);
  };

  const toggleWishlist = async (product) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    const productId = String(product._id);
    const isSaved = wishlist.includes(productId);

    try {
      if (isSaved) {
        await axiosInstance.delete(`/wishlist/${productId}`);

        setWishlist((previous) =>
          previous.filter((id) => id !== productId)
        );

        setNotice({
          type: 'success',
          message: 'Removed from your wishlist.',
        });
      } else {
        await axiosInstance.post('/wishlist', { productId });

        setWishlist((previous) => [
          ...new Set([...previous, productId]),
        ]);

        setNotice({
          type: 'success',
          message: 'Added to your wishlist!',
        });
      }

      window.dispatchEvent(new Event('wishlistUpdated'));
    } catch (error) {
      setNotice({
        type: 'error',
        message:
          error.response?.data?.message ||
          'Unable to update wishlist. Please try again.',
      });
    }
  };

  const addToCart = async (product) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (Number(product.stock ?? 0) <= 0) {
      setNotice({
        type: 'error',
        message: 'This product is out of stock.',
      });
      return;
    }

    try {
      await axiosInstance.post('/cart', {
        productId: product._id,
        quantity: 1,
      });

      window.dispatchEvent(new Event('cartUpdated'));

      setNotice({
        type: 'success',
        message: `${product.name} added to your cart!`,
      });
    } catch (error) {
      setNotice({
        type: 'error',
        message:
          error.response?.data?.message ||
          'Unable to add this product to your cart.',
      });
    }
  };

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#fbfaf6] text-[#34483d]">
        {/* Text-only hero */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#edf4e9] via-[#f8f5e9] to-[#f6eee4] px-4 py-16 sm:px-8 sm:py-24">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#dce8d3]/70 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-16 h-64 w-64 rounded-full bg-[#eadfd0]/70 blur-3xl" />

          <div className="relative mx-auto max-w-4xl text-center">
            <p className="mb-5 text-xs font-bold uppercase tracking-[0.3em] text-[#829777] sm:text-sm">
              Little styles, big smiles
            </p>

            <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight text-[#34483d] sm:text-6xl lg:text-7xl">
              Boys' Clothing
              <span className="mt-3 block text-2xl font-normal italic text-[#9b8265] sm:text-4xl">
                Made for little adventures.
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-sm leading-7 text-[#68766a] sm:text-base sm:leading-8">
              From playful everyday outfits to little wardrobe
              essentials, discover comfortable styles made for
              growing, exploring and creating happy memories.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-xs text-[#68766a] sm:gap-5 sm:text-sm">
              <span className="rounded-full border border-[#dce5d5] bg-white/60 px-4 py-2">
                Soft & Comfortable
              </span>

              <span className="rounded-full border border-[#dce5d5] bg-white/60 px-4 py-2">
                Everyday Favourites
              </span>

              <span className="rounded-full border border-[#dce5d5] bg-white/60 px-4 py-2">
                Little Adventures
              </span>
            </div>

            <a
              href="#boys-collection"
              className="mt-9 inline-flex items-center gap-3 rounded-full bg-[#526b55] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#3f5743]"
            >
              Explore Collection
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </section>

        {/* Collection */}
        <section
          id="boys-collection"
          className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16"
        >
          {notice && (
            <div
              role="status"
              className={`fixed right-4 top-24 z-50 max-w-sm rounded-2xl px-5 py-4 text-sm font-medium shadow-lg ${
                notice.type === 'success'
                  ? 'border border-[#d4e4ce] bg-[#f0f7ed] text-[#456044]'
                  : 'border border-red-200 bg-red-50 text-red-700'
              }`}
            >
              {notice.message}
            </div>
          )}

          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-[#9b8265]">
                Thoughtfully chosen
              </p>

              <h2 className="font-serif text-3xl font-semibold text-[#34483d] sm:text-4xl">
                The Boys' Collection
              </h2>

              <p className="mt-3 max-w-xl text-sm leading-6 text-[#788176]">
                Everyday favourites, playful outfits and comfortable
                essentials for every little adventure.
              </p>
            </div>

            <p className="text-sm text-[#788176]">
              {filteredProducts.length} products to explore
            </p>
          </div>

          {/* Search and sorting */}
          <div className="mb-6 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#829777]">
                ⌕
              </span>

              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setVisibleCount(ITEMS_PER_PAGE);
                }}
                placeholder="Search boys' clothing..."
                aria-label="Search boys' clothing"
                className="w-full rounded-full border border-[#e3e8dc] bg-white py-3 pl-11 pr-4 text-sm text-[#34483d] outline-none transition placeholder:text-[#a0a99b] focus:border-[#829777] focus:ring-2 focus:ring-[#e7eee1]"
              />
            </div>

            <select
              value={sortBy}
              onChange={(event) => {
                setSortBy(event.target.value);
                setVisibleCount(ITEMS_PER_PAGE);
              }}
              aria-label="Sort products"
              className="rounded-full border border-[#e3e8dc] bg-white px-5 py-3 text-sm text-[#526b55] outline-none focus:border-[#829777]"
            >
              <option value="featured">Featured</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="name">Name: A to Z</option>
            </select>

            <button
              type="button"
              onClick={() => setShowFilters((previous) => !previous)}
              className="rounded-full border border-[#dce5d5] bg-[#f0f5eb] px-5 py-3 text-sm font-semibold text-[#526b55] transition hover:bg-[#e5eddc]"
            >
              {showFilters ? 'Hide Filters −' : 'Price Filters +'}
            </button>
          </div>

          {/* Price filters */}
          {showFilters && (
            <div className="mb-8 rounded-3xl border border-[#e3e8dc] bg-white p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-semibold text-[#526b55]">
                  Filter by price ($)
                </h3>

                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-sm font-medium text-[#9b8265] underline underline-offset-4 hover:text-[#526b55]"
                >
                  Clear all filters
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm text-[#788176]">
                  Minimum price
                  <input
                    type="number"
                    min="0"
                    value={minPrice}
                    onChange={(event) => {
                      setMinPrice(event.target.value);
                      setVisibleCount(ITEMS_PER_PAGE);
                    }}
                    placeholder="Enter minimum price"
                    className="mt-2 w-full rounded-xl border border-[#e3e8dc] bg-[#fbfaf6] px-4 py-3 text-sm text-[#34483d] outline-none focus:border-[#829777]"
                  />
                </label>

                <label className="text-sm text-[#788176]">
                  Maximum price
                  <input
                    type="number"
                    min="0"
                    value={maxPrice}
                    onChange={(event) => {
                      setMaxPrice(event.target.value);
                      setVisibleCount(ITEMS_PER_PAGE);
                    }}
                    placeholder="Enter maximum price"
                    className="mt-2 w-full rounded-xl border border-[#e3e8dc] bg-[#fbfaf6] px-4 py-3 text-sm text-[#34483d] outline-none focus:border-[#829777]"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Active filters */}
          {(search || minPrice !== '' || maxPrice !== '') && (
            <div className="mb-6 flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#788176]">
                Active filters:
              </span>

              {search && (
                <span className="rounded-full bg-[#edf4e9] px-3 py-1.5 text-xs text-[#526b55]">
                  Search: {search}
                </span>
              )}

              {minPrice !== '' && (
                <span className="rounded-full bg-[#edf4e9] px-3 py-1.5 text-xs text-[#526b55]">
                  Min: ${minPrice}
                </span>
              )}

              {maxPrice !== '' && (
                <span className="rounded-full bg-[#edf4e9] px-3 py-1.5 text-xs text-[#526b55]">
                  Max: ${maxPrice}
                </span>
              )}

              <button
                type="button"
                onClick={clearFilters}
                className="px-2 py-1 text-xs font-semibold text-[#9b8265] hover:text-[#526b55]"
              >
                Clear
              </button>
            </div>
          )}

          {/* Products */}
          {loading ? (
            <div className="py-20 text-center">
              <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#e3e8dc] border-t-[#526b55]" />

              <p className="mt-4 text-sm text-[#788176]">
                Finding little wardrobe favourites...
              </p>
            </div>
          ) : loadError && products.length === 0 ? (
            <div className="rounded-3xl border border-red-200 bg-red-50 px-6 py-12 text-center">
              <p className="text-lg font-semibold text-red-700">
                Products could not be loaded
              </p>

              <p className="mt-2 text-sm text-red-600">
                {loadError}
              </p>

              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  fetchProducts();
                }}
                className="mt-5 rounded-full bg-[#526b55] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#3f5743]"
              >
                Try Again
              </button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-3xl border border-[#e3e8dc] bg-white px-6 py-16 text-center">
              <div className="text-4xl" aria-hidden="true">
                ♡
              </div>

              <h3 className="mt-4 font-serif text-2xl font-semibold text-[#34483d]">
                No little favourites found
              </h3>

              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#788176]">
                Try another search or clear your filters to explore the
                collection.
              </p>

              <button
                type="button"
                onClick={clearFilters}
                className="mt-6 rounded-full bg-[#526b55] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#3f5743]"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredProducts.slice(0, visibleCount).map((product) => {
                  const productId = String(product._id);
                  const isWishlisted = wishlist.includes(productId);
                  const isOutOfStock = Number(product.stock ?? 0) <= 0;

                  return (
                    <article
                      key={productId}
                      className="group overflow-hidden rounded-[1.5rem] border border-[#e8e9df] bg-white transition duration-300 hover:-translate-y-1 hover:shadow-[0_14px_35px_rgba(70,88,65,0.10)]"
                    >
                      <div className="relative overflow-hidden bg-[#f4f1e9]">
                        <button
                          type="button"
                          onClick={() => navigate(`/product/${productId}`)}
                          aria-label={`View ${product.name} details`}
                          className="block w-full text-left"
                        >
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={product.name}
                              loading="lazy"
                              onError={(event) => {
                                event.currentTarget.onerror = null;
                                event.currentTarget.style.display = 'none';
                              }}
                              className="h-64 w-full object-cover transition duration-500 group-hover:scale-[1.04] sm:h-72"
                            />
                          ) : (
                            <div className="flex h-64 items-center justify-center sm:h-72">
                              <span className="text-5xl text-[#a4b29a]">
                                ♡
                              </span>
                            </div>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleWishlist(product)}
                          aria-label={
                            isWishlisted
                              ? `Remove ${product.name} from wishlist`
                              : `Add ${product.name} to wishlist`
                          }
                          aria-pressed={isWishlisted}
                          className={`absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full border shadow-sm transition ${
                            isWishlisted
                              ? 'border-[#e8c9c6] bg-[#fff0ee] text-[#c66c69]'
                              : 'border-white/80 bg-white/90 text-[#657363] hover:bg-[#fff0ee] hover:text-[#c66c69]'
                          }`}
                        >
                          <span className="text-xl leading-none">
                            {isWishlisted ? '♥' : '♡'}
                          </span>
                        </button>

                        {isOutOfStock && (
                          <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#9b5e59]">
                            Out of stock
                          </span>
                        )}
                      </div>

                      <div className="p-4 sm:p-5">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#9b8265]">
                            Little wardrobe
                          </span>

                          {product.age && (
                            <span className="rounded-full bg-[#f0f4eb] px-2.5 py-1 text-[10px] text-[#657363]">
                              {product.age}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => navigate(`/product/${productId}`)}
                          className="line-clamp-1 text-left font-serif text-lg font-semibold text-[#34483d] transition hover:text-[#829777]"
                        >
                          {product.name}
                        </button>

                        <p className="mt-2 min-h-[2.5rem] text-sm leading-5 text-[#858b7f]">
                          {product.description ||
                            'A lovely everyday essential for your little one.'}
                        </p>

                        <div className="mt-4 flex items-center justify-between gap-3">
                          <p className="text-lg font-semibold text-[#526b55]">
                            ${Number(product.price || 0).toFixed(2)}
                          </p>

                          <span className="text-xs text-[#92998d]">
                            {isOutOfStock
                              ? 'Currently unavailable'
                              : 'Ready for little adventures'}
                          </span>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/product/${productId}`)}
                            className="rounded-full border border-[#dce5d5] px-3 py-2.5 text-xs font-semibold text-[#526b55] transition hover:bg-[#f0f5eb] sm:text-sm"
                          >
                            View Details
                          </button>

                          <button
                            type="button"
                            disabled={isOutOfStock}
                            onClick={() => addToCart(product)}
                            className="rounded-full bg-[#526b55] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-[#3f5743] disabled:cursor-not-allowed disabled:bg-[#c5cbbf] sm:text-sm"
                          >
                            Add to Cart
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {filteredProducts.length > 8 && (
                <div className="mt-12 flex flex-col items-center">
                  <p className="mb-4 text-sm text-[#858b7f]">
                    Showing {Math.min(visibleCount, filteredProducts.length)}{' '}
                    of {filteredProducts.length} products
                  </p>

                  {visibleCount < filteredProducts.length ? (
                    <button
                      type="button"
                      onClick={() => {
                        setVisibleCount((previous) => previous + 8);
                      }}
                      className="rounded-full border border-[#cbd8c2] bg-white px-8 py-3.5 text-sm font-semibold text-[#526b55] transition hover:bg-[#edf4e9]"
                    >
                      View More Products
                      <span className="ml-2" aria-hidden="true">
                        ↓
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setVisibleCount(8);
                        document
                          .getElementById('boys-collection')
                          ?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="rounded-full border border-[#cbd8c2] bg-white px-8 py-3.5 text-sm font-semibold text-[#526b55] transition hover:bg-[#edf4e9]"
                    >
                      Show Less
                      <span className="ml-2" aria-hidden="true">
                        ↑
                      </span>
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          <div className="mt-16 rounded-[2rem] bg-gradient-to-r from-[#edf4e9] via-[#f8f5e9] to-[#f4e9df] px-6 py-9 text-center sm:px-12 sm:py-12">
            <p className="font-serif text-2xl italic text-[#526b55] sm:text-3xl">
              Little outfits, lifelong memories.
            </p>

            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[#788176]">
              Thoughtful everyday styles for all the little moments
              that make growing up so special.
            </p>
          </div>
        </section>
      </main>
    </>
  );
}

export default BoysClothing;