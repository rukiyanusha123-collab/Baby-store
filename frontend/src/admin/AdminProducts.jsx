
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosInstance from '../api/axiosInstance';

const REFRESH_INTERVAL = 15000;
const ITEMS_PER_PAGE = 10;

const formatCurrency = (price) =>
  `₹${Number(price || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  })}`;

const getProductList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.products)) return data.products;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const loadProducts = useCallback(async (showLoader = false, signal) => {
    if (signal?.aborted) return;

    if (showLoader) setLoading(true);
    setError('');

    try {
      const response = await axiosInstance.get('/products', { signal });

      if (signal?.aborted) return;

      setProducts(getProductList(response.data));
    } catch (err) {
      if (!signal?.aborted && err.code !== 'ERR_CANCELED') {
        setError(
          err.response?.data?.message ||
            'Unable to load products. Please try again.'
        );
      }
    } finally {
      if (!signal?.aborted && showLoader) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const initialTimer = setTimeout(() => {
      loadProducts(true, controller.signal);
    }, 0);

    const intervalId = setInterval(() => {
      loadProducts(false, controller.signal);
    }, REFRESH_INTERVAL);

    return () => {
      clearTimeout(initialTimer);
      controller.abort();
      clearInterval(intervalId);
    };
  }, [loadProducts]);

  const categories = [
    'All',
    ...new Set(products.map((product) => product.category).filter(Boolean)),
  ];

  const filteredProducts = products.filter((product) => {
    const searchText = search.trim().toLowerCase();

    const matchesSearch =
      String(product.name || '').toLowerCase().includes(searchText) ||
      String(product.category || '').toLowerCase().includes(searchText) ||
      String(product._id || '').toLowerCase().includes(searchText);

    const matchesCategory =
      category === 'All' || product.category === category;

    return matchesSearch && matchesCategory;
  });

  const visibleProducts = filteredProducts.slice(0, visibleCount);

  const lowStockCount = products.filter(
    (product) => Number(product.stock || 0) <= 5
  ).length;

  const handleDelete = async (product) => {
    const confirmed = window.confirm(
      `Are you sure you want to remove "${product.name}" from the store?`
    );

    if (!confirmed) return;

    setDeletingId(product._id);
    setError('');
    setMessage('');

    try {
      await axiosInstance.delete(`/products/${product._id}`);

      setProducts((currentProducts) =>
        currentProducts.filter((item) => item._id !== product._id)
      );

      setMessage(`${product.name} was removed successfully.`);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to delete this product. Please try again.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleSearchChange = (event) => {
    setSearch(event.target.value);
    setVisibleCount(ITEMS_PER_PAGE);
  };

  const handleCategoryChange = (event) => {
    setCategory(event.target.value);
    setVisibleCount(ITEMS_PER_PAGE);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#9B795E]">
            Store inventory
          </p>
          <h2 className="mt-3 font-serif text-3xl font-semibold text-[#344B3D] sm:text-4xl">
            Products
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#858B7D]">
            Keep your product collection organised and up to date.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => loadProducts(true)}
            disabled={loading}
            className="rounded-xl border border-[#DDE3D6] bg-[#FFFEFA] px-4 py-3 text-sm font-semibold text-[#526B50] transition hover:bg-[#E8EEE3] disabled:opacity-50"
          >
            Refresh
          </button>

          <Link
            to="/admin/products/new"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#526B50] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#40563F]"
          >
            <span className="text-lg">+</span>
            Add new product
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E6E9DE] bg-[#FFFEFA] p-5">
          <p className="text-sm text-[#858B7D]">Total products</p>
          <p className="mt-3 text-3xl font-bold text-[#344B3D]">
            {loading ? '—' : products.length}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6E9DE] bg-[#FFFEFA] p-5">
          <p className="text-sm text-[#858B7D]">Categories</p>
          <p className="mt-3 text-3xl font-bold text-[#526B50]">
            {loading ? '—' : Math.max(categories.length - 1, 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6E9DE] bg-[#FFFEFA] p-5">
          <p className="text-sm text-[#858B7D]">Low stock items</p>
          <p className="mt-3 text-3xl font-bold text-[#A76F4E]">
            {loading ? '—' : lowStockCount}
          </p>
        </div>
      </section>

      {message && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#D8E5D1] bg-[#F0F6EB] px-4 py-3 text-sm text-[#496644]"
        >
          <span>{message}</span>
          <button
            type="button"
            onClick={() => setMessage('')}
            className="font-semibold"
            aria-label="Dismiss message"
          >
            ✕
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-xl border border-[#E8D5C7] bg-[#FFF6EF] px-4 py-3 text-sm text-[#95684D] sm:flex-row sm:items-center"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => loadProducts(true)}
            className="shrink-0 font-semibold underline underline-offset-4"
          >
            Try again
          </button>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-[#E6E9DE] bg-[#FFFEFA] shadow-sm">
        <div className="border-b border-[#ECEDE5] p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h3 className="font-bold text-[#344B3D]">Product catalogue</h3>

              <p className="mt-1 text-sm text-[#92988B]">
                {loading
                  ? 'Loading your products...'
                  : `${filteredProducts.length} product${filteredProducts.length === 1 ? '' : 's'} found`}
              </p>

              <p className="mt-1 text-xs text-[#A0A396]">
                Automatically refreshes every 15 seconds.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:w-[500px]">
              <div>
                <label
                  htmlFor="product-search"
                  className="mb-1.5 block text-xs font-semibold text-[#687463]"
                >
                  Search products
                </label>

                <input
                  id="product-search"
                  type="search"
                  value={search}
                  onChange={handleSearchChange}
                  placeholder="Search name or category..."
                  className="w-full rounded-xl border border-[#DDE3D6] bg-white px-4 py-3 text-sm text-[#344B3D] outline-none transition placeholder:text-[#A0A396] focus:border-[#819879] focus:ring-4 focus:ring-[#E8EEE3]"
                />
              </div>

              <div>
                <label
                  htmlFor="product-category"
                  className="mb-1.5 block text-xs font-semibold text-[#687463]"
                >
                  Filter by category
                </label>

                <select
                  id="product-category"
                  value={category}
                  onChange={handleCategoryChange}
                  className="w-full rounded-xl border border-[#DDE3D6] bg-white px-4 py-3 text-sm text-[#344B3D] outline-none transition focus:border-[#819879] focus:ring-4 focus:ring-[#E8EEE3]"
                >
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center">
            <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#E4EADF] border-t-[#526B50]" />
            <p className="mt-4 text-sm text-[#858B7D]">
              Loading product catalogue...
            </p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F0F3EA] text-3xl text-[#73876A]">
              ◇
            </div>
            <h3 className="mt-5 font-semibold text-[#465342]">
              No products found
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#92988B]">
              Try another search or category. You can also add a new product
              to your catalogue.
            </p>
            <Link
              to="/admin/products/new"
              className="mt-5 inline-flex rounded-xl bg-[#526B50] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#40563F]"
            >
              Add product
            </Link>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 sm:px-6">
              <p className="text-sm text-[#858B7D]">
                Showing {visibleProducts.length} of {filteredProducts.length} products
              </p>

              {(search || category !== 'All') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setCategory('All');
                    setVisibleCount(ITEMS_PER_PAGE);
                  }}
                  className="text-sm font-semibold text-[#526B50] hover:underline"
                >
                  Clear filters
                </button>
              )}
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead className="bg-[#F7F8F2]">
                  <tr>
                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-[#92988B] sm:px-6">
                      Product
                    </th>
                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-[#92988B]">
                      Category
                    </th>
                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-[#92988B]">
                      Price
                    </th>
                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-[#92988B]">
                      Stock
                    </th>
                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-[#92988B]">
                      Status
                    </th>
                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-[#92988B]">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#ECEDE5]">
                  {visibleProducts.map((product) => (
                    <tr
                      key={product._id}
                      className="transition hover:bg-[#FAFAF6]"
                    >
                      <td className="px-5 py-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={product.name || 'Product'}
                              loading="lazy"
                              className="h-14 w-14 shrink-0 rounded-xl border border-[#ECEDE5] bg-white object-cover"
                            />
                          ) : (
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#F0F3EA] text-xl text-[#73876A]">
                              ◇
                            </div>
                          )}

                          <div className="min-w-0">
                            <p className="max-w-[220px] truncate text-sm font-semibold text-[#465342]">
                              {product.name || 'Unnamed product'}
                            </p>
                            <p className="mt-1 text-xs text-[#A0A396]">
                              ID: {String(product._id || '').slice(-8)}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm text-[#858B7D]">
                        {product.category || 'Uncategorised'}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-[#465342]">
                        {formatCurrency(product.price)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`text-sm font-semibold ${
                            Number(product.stock || 0) <= 5
                              ? 'text-[#B36E4D]'
                              : 'text-[#587151]'
                          }`}
                        >
                          {Number(product.stock || 0)}
                        </span>
                        {Number(product.stock || 0) <= 5 && (
                          <p className="mt-1 text-xs text-[#B36E4D]">
                            Low stock
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            product.isActive === false
                              ? 'bg-[#F8E8E4] text-[#A45F4D]'
                              : 'bg-[#E8EEE3] text-[#587151]'
                          }`}
                        >
                          {product.isActive === false ? 'Inactive' : 'Active'}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/admin/products/edit/${product._id}`}
                            className="rounded-lg border border-[#DDE3D6] px-3 py-2 text-xs font-semibold text-[#526B50] transition hover:bg-[#E8EEE3]"
                          >
                            Edit
                          </Link>

                          <button
                            type="button"
                            onClick={() => handleDelete(product)}
                            disabled={deletingId === product._id}
                            className="rounded-lg border border-[#EBD8D0] px-3 py-2 text-xs font-semibold text-[#A45F4D] transition hover:bg-[#FFF0E9] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {deletingId === product._id ? 'Removing...' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {visibleCount < filteredProducts.length && (
              <div className="flex flex-col items-center gap-2 px-5 py-7 sm:px-6">
                <button
                  type="button"
                  onClick={() =>
                    setVisibleCount((current) => current + ITEMS_PER_PAGE)
                  }
                  className="rounded-xl bg-[#526B50] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#40563F]"
                >
                  View More Products
                </button>
                <p className="text-xs text-[#A0A396]">
                  {filteredProducts.length - visibleProducts.length} more product(s) available
                </p>
              </div>
            )}
          </>
        )}
      </section>

      <p className="text-center text-xs text-[#A0A396]">
        Keep your catalogue accurate and your little customers happy.
      </p>
    </div>
  );
}
