import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axiosInstance from '../api/axiosInstance';

const initialForm = {
  name: '',
  description: '',
  price: '',
  category: '',
  image: '',
  stock: '',
  isActive: true,
};

const categories = [
  'Girls Clothing',
  'Boys Clothing',
  'Daily Wear',
  'Shoes',
  'Toys',
  'Diapers & Wipes',
  'Baby Skincare',
  'Feeding',
  'Baby Bedding',
  'Baby Strollers',
  'Baby Accessories',
  'Baby Healthcare',
  'Baby Gifts',
];

function AdminProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadProduct = useCallback(async (signal) => {
    try {
      setLoading(true);
      setError('');

      const response = await axiosInstance.get(`/products/${id}`, {
        signal,
      });

      const product = response.data.product || response.data;

      setForm({
        name: product.name || '',
        description: product.description || '',
        price: product.price ?? '',
        category: product.category || '',
        image: product.image || '',
        stock: product.stock ?? '',
        isActive: product.isActive ?? true,
      });
    } catch (err) {
      if (err.code !== 'ERR_CANCELED') {
        setError(
          err.response?.data?.message ||
            'Unable to load product details.',
        );
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [id]);

  useEffect(() => {
    if (!isEditing) return undefined;

    const controller = new AbortController();

    const fetchProduct = async () => {
      await loadProduct(controller.signal);
    };

    fetchProduct();

    return () => controller.abort();
  }, [isEditing, loadProduct]);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (
      !form.name.trim() ||
      !form.description.trim() ||
      !form.category
    ) {
      setError('Please fill in all required fields.');
      return;
    }

    if (form.price === '' || Number(form.price) < 0) {
      setError('Please enter a valid product price.');
      return;
    }

    if (
      form.stock === '' ||
      Number(form.stock) < 0 ||
      !Number.isInteger(Number(form.stock))
    ) {
      setError('Please enter a valid whole-number stock quantity.');
      return;
    }

    const productData = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      category: form.category,
      image: form.image.trim(),
      stock: Number(form.stock),
      isActive: form.isActive,
    };

    try {
      setSaving(true);

      if (isEditing) {
        await axiosInstance.put(`/products/${id}`, productData);
      } else {
        await axiosInstance.post('/products', productData);
      }

      navigate('/admin/products');
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to save product. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'mt-2 w-full rounded-xl border border-[#dce3d8] bg-white px-4 py-3 text-sm text-[#344638] outline-none transition focus:border-[#7b9679] focus:ring-2 focus:ring-[#7b9679]/20';

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center text-sm text-[#657568]">
        Loading product details...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#a66f5b]">
            Product Management
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#304536]">
            {isEditing ? 'Edit Product' : 'Add New Product'}
          </h1>
          <p className="mt-2 text-sm text-[#758075]">
            {isEditing
              ? 'Update the product information below.'
              : 'Add a new little essential to your store.'}
          </p>
        </div>

        <Link
          to="/admin/products"
          className="rounded-xl border border-[#dce3d8] bg-white px-4 py-2.5 text-sm font-medium text-[#526653] transition hover:bg-[#f1f4ed]"
        >
          ← Back to Products
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-3xl border border-[#e5e9df] bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="name"
              className="text-sm font-semibold text-[#425545]"
            >
              Product Name *
            </label>
            <input
              id="name"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="e.g. Soft Cotton Baby Romper"
              className={inputClass}
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="description"
              className="text-sm font-semibold text-[#425545]"
            >
              Description *
            </label>
            <textarea
              id="description"
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Describe the product..."
              rows={4}
              className={inputClass}
              required
            />
          </div>

          <div>
            <label
              htmlFor="price"
              className="text-sm font-semibold text-[#425545]"
            >
              Price (₹) *
            </label>
            <input
              id="price"
              name="price"
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={handleChange}
              placeholder="0.00"
              className={inputClass}
              required
            />
          </div>

          <div>
            <label
              htmlFor="stock"
              className="text-sm font-semibold text-[#425545]"
            >
              Stock Quantity *
            </label>
            <input
              id="stock"
              name="stock"
              type="number"
              min="0"
              step="1"
              value={form.stock}
              onChange={handleChange}
              placeholder="e.g. 25"
              className={inputClass}
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="category"
              className="text-sm font-semibold text-[#425545]"
            >
              Category *
            </label>
            <select
              id="category"
              name="category"
              value={form.category}
              onChange={handleChange}
              className={inputClass}
              required
            >
              <option value="">Select a category</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
              {form.category &&
                !categories.includes(form.category) && (
                  <option value={form.category}>
                    {form.category}
                  </option>
                )}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="image"
              className="text-sm font-semibold text-[#425545]"
            >
              Product Image URL
            </label>
            <input
              id="image"
              name="image"
              type="url"
              value={form.image}
              onChange={handleChange}
              placeholder="https://example.com/product-image.jpg"
              className={inputClass}
            />

            {form.image && (
              <div className="mt-4 flex items-center gap-4 rounded-2xl bg-[#f6f7f1] p-3">
                <img
                  src={form.image}
                  alt="Product preview"
                  className="h-20 w-20 rounded-xl bg-white object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none';
                  }}
                />
                <p className="text-xs text-[#758075]">
                  Image preview
                </p>
              </div>
            )}
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-[#f5f7f1] p-4">
          <input
            type="checkbox"
            name="isActive"
            checked={form.isActive}
            onChange={handleChange}
            className="h-4 w-4 accent-[#718b70]"
          />
          <span>
            <span className="block text-sm font-semibold text-[#425545]">
              Active Product
            </span>
            <span className="mt-1 block text-xs text-[#7b8679]">
              Active products can be displayed in the store.
            </span>
          </span>
        </label>

        <div className="flex flex-wrap justify-end gap-3 border-t border-[#edf0e9] pt-5">
          <Link
            to="/admin/products"
            className="rounded-xl border border-[#dce3d8] px-5 py-3 text-sm font-medium text-[#526653] transition hover:bg-[#f5f7f1]"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#718b70] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#5e775e] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving
              ? 'Saving...'
              : isEditing
                ? 'Save Changes'
                : 'Add Product'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default AdminProductForm;