import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import axiosInstance from '../api/axiosInstance';

const FEEDING_KEYWORDS = [
  'feeding',
  'bottle',
  'spoon',
  'bowl',
  'bib',
  'plate',
  'cup',
  'suction',
  'snack pot',
  'food jar',
  'mealtime',
  'sippy',
  'sterilizer',
  'high chair',
  'bottle warmer',
  'breast pump',
  'milk storage',
  'food feeder',
  'weaning',
  'teether feeder',
];

function getProductsFromResponse(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.data?.products)) return data.data.products;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function getProductId(product) {
  const value =
    product?._id ||
    product?.id ||
    product?.product?._id ||
    product?.product?.id ||
    '';

  return String(value);
}

function getFeedingCategory(product) {
  const values = [
    product?.category,
    product?.type,
    product?.subcategory,
    product?.subCategory,
  ]
    .filter(Boolean)
    .map((value) => String(value).toLowerCase().trim());

  const isFeedingProduct = values.some((value) =>
    FEEDING_KEYWORDS.some((keyword) => value.includes(keyword))
  );

  if (!isFeedingProduct) return '';

  return (
    product?.category ||
    product?.type ||
    product?.subcategory ||
    product?.subCategory ||
    'Baby Feeding'
  );
}

function getWishlistProductId(item) {
  return getProductId(item?.product || item?.productId || item);
}

function getWishlistFromResponse(data) {
  const wishlist =
    data?.wishlist?.products ||
    data?.products ||
    data?.wishlist ||
    [];

  return Array.isArray(wishlist) ? wishlist : [];
}

function getSavedWishlist() {
  try {
    const saved = JSON.parse(localStorage.getItem('wishlist') || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function isFeedingProduct(product) {
  const categoryValues = [
    product?.category,
    product?.type,
    product?.subcategory,
    product?.subCategory,
  ]
    .filter(Boolean)
    .map((value) => String(value).toLowerCase().trim());

  // First, check whether the product belongs to another known category.
  const unrelatedCategories = [
    'baby accessories',
    'accessories',
    'baby bedding',
    'bedding',
    'mattress covers',
    'baby skincare',
    'skincare',
    'baby clothing',
    'boys clothing',
    'girls clothing',
    'shoes',
    'toys',
    'diapers',
    'diapers & wipes',
    'strollers',
    'baby gifts',
    'gifts',
    'healthcare',
  ];

  const belongsToOtherCategory = categoryValues.some((value) =>
    unrelatedCategories.some(
      (category) =>
        value === category ||
        value.startsWith(`${category} `)
    )
  );

  if (belongsToOtherCategory) return false;

  // A product must match a feeding-related category/type field.
  return categoryValues.some((value) =>
    FEEDING_KEYWORDS.some((keyword) => value.includes(keyword))
  );
}

function BabyFeeding() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [category, setCategory] = useState('All');
  const [age, setAge] = useState('All');
  const [maxPrice, setMaxPrice] = useState(20);
  const [sortBy, setSortBy] = useState('featured');
  const [visibleCount, setVisibleCount] = useState(8);

  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('success');
  const [addingProduct, setAddingProduct] = useState('');

  const [wishlistItems, setWishlistItems] = useState(getSavedWishlist);

  useEffect(() => {
    if (!message) return undefined;

    const timer = setTimeout(() => {
      setMessage('');
    }, 3500);

    return () => clearTimeout(timer);
  }, [message]);

  const showMessage = (text, type = 'success') => {
    setMessage(text);
    setMessageType(type);
  };

  // Fetch products using backend filters.
  const fetchProducts = useCallback(
    async ({ showLoading = true, isRefresh = false } = {}) => {
      if (showLoading) setLoading(true);
      if (isRefresh) setRefreshing(true);

      setLoadError('');

      try {
        const params = {
          category: 'feeding',
          search: search.trim(),
          sort: sortBy,
          maxPrice,
        };

        if (category !== 'All') {
          params.productCategory = category;
        }

        if (age !== 'All') {
          params.age = age;
        }

        const response = await axiosInstance.get('/products', {
          params,
        });

        const fetchedProducts = getProductsFromResponse(response.data);

        const validProducts = fetchedProducts
          .filter((product) => {
            if (!product || product.isActive === false) {
              return false;
            }

            // Prevent unrelated categories from appearing here.
            return isFeedingProduct(product);
          })
          .map((product) => {
            const feedingCategory = getFeedingCategory(product);

            return {
              ...product,
              _id: getProductId(product),
              price: Number(product.price),
              category:
                feedingCategory ||
                product.category ||
                product.type ||
                product.subcategory ||
                product.subCategory ||
                'Baby Feeding',
            };
          })
          .filter(
            (product) =>
              product._id &&
              Number.isFinite(product.price) &&
              product.price >= 0
          );

        setProducts(validProducts);
        setVisibleCount(8);
      } catch (error) {
        setLoadError(
          error.response?.data?.message ||
            'Could not load feeding products. Please try again.'
        );

        setProducts([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [search, category, age, maxPrice, sortBy]
  );

  // Fetch again whenever search, category, age, price or sorting changes.
  useEffect(() => {
    const timer = setTimeout(
      () => {
        fetchProducts();
      },
      search.trim() ? 350 : 0
    );

    return () => clearTimeout(timer);
  }, [fetchProducts, search]);

  // Load wishlist asynchronously.
  const fetchWishlist = useCallback(async () => {
    try {
      const response = await axiosInstance.get('/wishlist');
      const wishlist = getWishlistFromResponse(response.data);

      setWishlistItems(wishlist);
      localStorage.setItem('wishlist', JSON.stringify(wishlist));
    } catch {
      setWishlistItems(getSavedWishlist());
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadWishlist = async () => {
      try {
        const response = await axiosInstance.get('/wishlist');

        if (cancelled) return;

        const wishlist = getWishlistFromResponse(response.data);

        setWishlistItems(wishlist);
        localStorage.setItem('wishlist', JSON.stringify(wishlist));
      } catch {
        if (cancelled) return;

        setWishlistItems(getSavedWishlist());
      }
    };

    const timer = setTimeout(loadWishlist, 0);

    const handleWishlistUpdate = () => {
      fetchWishlist();
    };

    window.addEventListener('wishlistUpdated', handleWishlistUpdate);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      window.removeEventListener(
        'wishlistUpdated',
        handleWishlistUpdate
      );
    };
  }, [fetchWishlist]);

  const categories = useMemo(
    () => [
      'All',
      ...new Set(
        products.map((product) => product.category).filter(Boolean)
      ),
    ],
    [products]
  );

  const ages = useMemo(
    () => [
      'All',
      ...new Set(products.map((product) => product.age).filter(Boolean)),
    ],
    [products]
  );

  const filteredProducts = products;
  const visibleProducts = filteredProducts.slice(0, visibleCount);

  const handleAddToCart = async (product) => {
    if (addingProduct) return;

    const productId = getProductId(product);

    if (!productId) {
      showMessage('This product has an invalid ID.', 'error');
      return;
    }

    if (Number(product.stock ?? 0) <= 0) {
      showMessage('Sorry, this product is currently out of stock.', 'error');
      return;
    }

    setAddingProduct(productId);
    showMessage(`Adding ${product.name} to your cart...`, 'info');

    try {
      await axiosInstance.post('/cart', {
        productId,
        quantity: 1,
      });

      window.dispatchEvent(new Event('cartUpdated'));

      showMessage(
        `${product.name} added to cart successfully!`,
        'success'
      );
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        (error.response?.status === 401
          ? 'Please log in to add products to your cart.'
          : 'Could not add this product. Please check your login and try again.');

      showMessage(errorMessage, 'error');
    } finally {
      setAddingProduct('');
    }
  };

  const handleAddToWishlist = async (product) => {
    const productId = getProductId(product);

    if (!productId) {
      showMessage('This product has an invalid ID.', 'error');
      return;
    }

    try {
      const response = await axiosInstance.get('/wishlist');
      const serverWishlist = getWishlistFromResponse(response.data);

      const currentWishlist =
        serverWishlist.length > 0 ? serverWishlist : wishlistItems;

      const alreadyAdded = currentWishlist.some(
        (item) => getWishlistProductId(item) === productId
      );

      if (alreadyAdded) {
        showMessage('This product is already in your wishlist!', 'info');
        return;
      }

      await axiosInstance.post('/wishlist', { productId });

      const updatedWishlist = [...currentWishlist, product];

      setWishlistItems(updatedWishlist);
      localStorage.setItem('wishlist', JSON.stringify(updatedWishlist));

      window.dispatchEvent(new Event('wishlistUpdated'));

      showMessage(
        `${product.name} added to your wishlist!`,
        'success'
      );
    } catch (error) {
      showMessage(
        error.response?.data?.message ||
          'Could not update wishlist. Please log in and try again.',
        'error'
      );
    }
  };

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setAge('All');
    setMaxPrice(20);
    setSortBy('featured');
    setVisibleCount(8);
  };

  return (
    <div className="min-h-screen bg-[#fffdf4] text-[#394657]">
      <Navbar />

      {message && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed right-4 top-24 z-[100] flex max-w-[calc(100%-2rem)] items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg sm:right-6 sm:max-w-md ${
            messageType === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : messageType === 'info'
                ? 'border-sky-200 bg-sky-50 text-sky-800'
                : 'border-green-200 bg-green-50 text-green-800'
          }`}
        >
          <span className="flex-1">{message}</span>

          <button
            type="button"
            onClick={() => setMessage('')}
            aria-label="Dismiss message"
            className="ml-2 text-lg font-bold leading-none opacity-70 hover:opacity-100"
          >
            ×
          </button>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-7">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.24em] text-[#8a9e87]">
            Little mealtime essentials
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-[#394657] sm:text-4xl">
            Baby Feeding
          </h1>

          <p className="mt-2 text-sm text-[#778292]">
            Thoughtful little essentials for happier mealtimes.
          </p>

          <div className="mt-4 h-1.5 w-20 rounded-full bg-[#f0d77a]" />
        </div>

        <div className="mb-6 flex flex-col gap-3 sm:flex-row">
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setVisibleCount(8);
            }}
            placeholder="Search feeding products..."
            className="min-w-0 flex-1 rounded-xl border border-[#e8e1c9] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#c9dce9] focus:ring-2 focus:ring-[#eaf5fc]"
          />

          <button
            type="button"
            onClick={() => setShowFilters((shown) => !shown)}
            className="rounded-xl border border-[#cfe2e9] bg-[#edf7fb] px-5 py-3 text-sm font-semibold text-[#527b8c] transition hover:bg-[#dff0f7]"
          >
            {showFilters ? 'Hide Filters −' : 'Show Filters +'}
          </button>

          <select
            value={sortBy}
            onChange={(event) => {
              setSortBy(event.target.value);
              setVisibleCount(8);
            }}
            className="rounded-xl border border-[#e8e1c9] bg-white px-4 py-3 text-sm outline-none focus:border-[#c9dce9]"
            aria-label="Sort products"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="name">Name: A to Z</option>
          </select>

          <button
            type="button"
            onClick={() =>
              fetchProducts({
                showLoading: false,
                isRefresh: true,
              })
            }
            disabled={refreshing}
            className="rounded-xl border border-[#e8e1c9] bg-white px-4 py-3 text-sm font-semibold text-[#527b8c] transition hover:bg-[#edf7fb] disabled:opacity-60"
          >
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {showFilters && (
          <div className="mb-8 grid gap-5 rounded-2xl border border-[#eee5c8] bg-[#fff9e8] p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#8c8059]">
                Product type
              </label>

              <select
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  setVisibleCount(8);
                }}
                className="w-full rounded-xl border border-[#e8e1c9] bg-white px-3 py-2.5 text-sm"
              >
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item === 'All' ? 'All Products' : item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#8c8059]">
                Baby age
              </label>

              <select
                value={age}
                onChange={(event) => {
                  setAge(event.target.value);
                  setVisibleCount(8);
                }}
                className="w-full rounded-xl border border-[#e8e1c9] bg-white px-3 py-2.5 text-sm"
              >
                {ages.map((item) => (
                  <option key={item} value={item}>
                    {item === 'All' ? 'All Ages' : item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#8c8059]">
                Maximum price: ${maxPrice.toFixed(2)}
              </label>

              <input
                type="range"
                min="4"
                max="20"
                step="1"
                value={maxPrice}
                onChange={(event) => {
                  setMaxPrice(Number(event.target.value));
                  setVisibleCount(8);
                }}
                className="mt-3 w-full accent-[#d4b957]"
              />

              <div className="mt-1 flex justify-between text-xs text-[#92876a]">
                <span>$4</span>
                <span>$20</span>
              </div>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={resetFilters}
                className="w-full rounded-xl bg-[#f4e7b4] px-4 py-2.5 text-sm font-semibold text-[#78672f] transition hover:bg-[#edda8d]"
              >
                Reset Filters
              </button>
            </div>
          </div>
        )}

        <div className="mb-5 flex items-center justify-between gap-3">
          <p className="text-sm text-[#778292]">
            {loading
              ? 'Loading products...'
              : `${filteredProducts.length} products found`}
          </p>

          <p className="text-xs text-[#8a9e87]">
            Made for little mealtimes
          </p>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-[#eee7d2] bg-white px-5 py-16 text-center">
            <p className="text-sm text-[#778292]">
              Loading the latest feeding products...
            </p>
          </div>
        ) : loadError ? (
          <div className="rounded-2xl border border-dashed border-red-200 bg-white px-5 py-16 text-center">
            <p className="text-lg font-semibold text-[#394657]">
              Products could not be loaded
            </p>

            <p className="mt-2 text-sm text-[#8993a0]">
              {loadError}
            </p>

            <button
              type="button"
              onClick={() => fetchProducts()}
              className="mt-4 rounded-xl bg-[#dceef5] px-5 py-2.5 text-sm font-semibold text-[#426e80]"
            >
              Try Again
            </button>
          </div>
        ) : visibleProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {visibleProducts.map((product, index) => {
              const productId = getProductId(product);

              const isWishlisted = wishlistItems.some(
                (item) => getWishlistProductId(item) === productId
              );

              return (
                <article
                  key={productId}
                  className="group overflow-hidden rounded-2xl border border-[#eee7d2] bg-white transition duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-[#dce9e8]/50"
                >
                  <Link
                    to={`/product/${productId}`}
                    className={`block overflow-hidden ${
                      index % 3 === 0
                        ? 'bg-[#fff4cf]'
                        : index % 3 === 1
                          ? 'bg-[#eaf6fb]'
                          : 'bg-[#edf5e9]'
                    }`}
                  >
                    <img
                      src={product.image || product.imageUrl}
                      alt={product.name || 'Baby feeding product'}
                      loading="lazy"
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src =
                          'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=600';
                      }}
                      className="h-40 w-full object-cover transition duration-500 group-hover:scale-105 sm:h-56"
                    />
                  </Link>

                  <div className="p-3 sm:p-4">
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#8a9e87]">
                      {product.category}
                    </p>

                    <Link
                      to={`/product/${productId}`}
                      className="line-clamp-2 min-h-10 text-sm font-semibold text-[#394657] transition hover:text-[#648b9a] sm:text-base"
                    >
                      {product.name}
                    </Link>

                    <p className="mt-1 line-clamp-2 min-h-8 text-xs leading-5 text-[#8993a0]">
                      {product.description}
                    </p>

                    <p className="mt-3 text-base font-bold text-[#527b8c]">
                      ${product.price.toFixed(2)}
                    </p>

                    <p className="mt-1 text-xs text-[#929aa5]">
                      {product.age || 'All Ages'}
                    </p>

                    <div className="mt-3 grid grid-cols-1 gap-2">
                      <button
                        type="button"
                        onClick={() => handleAddToCart(product)}
                        disabled={
                          addingProduct === productId ||
                          Number(product.stock ?? 0) <= 0
                        }
                        className="rounded-lg bg-[#dceef5] px-2 py-2.5 text-xs font-semibold text-[#426e80] transition hover:bg-[#c7e4ef] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                      >
                        {addingProduct === productId
                          ? 'Adding...'
                          : Number(product.stock ?? 0) <= 0
                            ? 'Out of Stock'
                            : 'Add to Cart'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleAddToWishlist(product)}
                        className={`rounded-lg border px-2 py-2.5 text-xs font-semibold transition sm:text-sm ${
                          isWishlisted
                            ? 'border-[#e9c6c6] bg-[#fff0f0] text-[#b45d69]'
                            : 'border-[#e9dfb9] bg-[#fff9e8] text-[#8a7541] hover:bg-[#f8edc9]'
                        }`}
                      >
                        {isWishlisted ? '♥ Wishlisted' : '♡ Wishlist'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#e7dfc5] bg-white px-5 py-16 text-center">
            <p className="text-lg font-semibold text-[#394657]">
              No products found
            </p>

            <p className="mt-2 text-sm text-[#8993a0]">
              Try changing your search or filters, or check the feeding product
              categories in your database.
            </p>

            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-xl bg-[#dceef5] px-5 py-2.5 text-sm font-semibold text-[#426e80]"
            >
              Clear Filters
            </button>
          </div>
        )}

        {!loading &&
          !loadError &&
          visibleCount < filteredProducts.length && (
            <div className="mt-10 flex flex-col items-center">
              <p className="mb-3 text-xs text-[#8993a0]">
                Showing {visibleProducts.length} of {filteredProducts.length}
              </p>

              <button
                type="button"
                onClick={() => setVisibleCount((count) => count + 8)}
                className="rounded-xl bg-[#f4e7b4] px-7 py-3 text-sm font-semibold text-[#78672f] transition hover:bg-[#edda8d]"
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

export default BabyFeeding;