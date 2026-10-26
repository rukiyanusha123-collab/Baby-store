import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import axiosInstance from '../api/axiosInstance';

const money = (price) =>
  `$${Number(price || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [addingToCart, setAddingToCart] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadProduct = async () => {
      try {
        const response = await axiosInstance.get(`/products/${id}`);
        const data = response.data;

        const foundProduct =
          data?.product ||
          data?.data?.product ||
          data?.data ||
          data;

        if (!cancelled) {
          if (foundProduct?._id || foundProduct?.id) {
            setProduct(foundProduct);
          } else {
            setProduct(null);
          }
          setQuantity(1);
        }
      } catch (error) {
        if (!cancelled) {
          setProduct(null);
          toast.error(
            error.response?.data?.message ||
              'Unable to load product details.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadProduct();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const checkLogin = () => {
    if (!localStorage.getItem('token')) {
      toast.error('Please login to continue.');
      navigate('/login');
      return false;
    }
    return true;
  };

  const handleAddToCart = async () => {
    if (!checkLogin()) return;

    if (!product?._id && !product?.id) {
      toast.error('Product details are unavailable.');
      return;
    }

    try {
      setAddingToCart(true);

      await axiosInstance.post('/cart', {
        productId: product._id || product.id,
        quantity,
      });

      toast.success('Product added to cart successfully! 💗');
      navigate('/cart');
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          'Unable to add this product to cart.'
      );
    } finally {
      setAddingToCart(false);
    }
  };

  const handleBuyNow = () => {
    if (!checkLogin()) return;

    if (!product?._id && !product?.id) {
      toast.error('Product details are unavailable. Please try again.');
      return;
    }

    // Direct checkout: this does NOT add the product to the cart.
    navigate('/checkout', {
      state: {
        buyNow: {
          product,
          productId: String(product._id || product.id),
          quantity,
          fromCart: false,
        },
      },
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFF9F6]">
        <Toaster position="top-center" />
        <Navbar />
        <main className="flex min-h-[60vh] items-center justify-center">
          <p className="text-[#806572]">Loading product details...</p>
        </main>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-[#FFF9F6]">
        <Toaster position="top-center" />
        <Navbar />
        <main className="flex min-h-[60vh] items-center justify-center px-4">
          <div className="max-w-md text-center">
            <div className="text-5xl">🧸</div>
            <h2 className="mt-4 text-2xl font-semibold text-[#604653]">
              Product Details Unavailable
            </h2>
            <p className="mt-3 text-[#806572]">
              This product could not be loaded. Return to the products page
              and try again.
            </p>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="mt-6 rounded-full bg-[#D97991] px-6 py-3 font-medium text-white"
            >
              Go Back
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const stock = Number(product.stock ?? 0);
  const price = Number(product.price ?? 0);

  return (
    <div className="min-h-screen bg-[#FFF9F6]">
      <Toaster position="top-center" />
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-8 text-sm font-medium text-[#806572] hover:text-[#C76680]"
        >
          ← Back to shopping
        </button>

        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="flex min-h-[380px] items-center justify-center overflow-hidden rounded-3xl border border-pink-100 bg-white sm:min-h-[520px]">
            {product.image ? (
              <img
                src={product.image}
                alt={product.name || 'Baby product'}
                className="h-[380px] w-full object-cover sm:h-[520px]"
              />
            ) : (
              <span className="text-6xl">🧸</span>
            )}
          </div>

          <div className="flex flex-col justify-center">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-[#C76680]">
              {product.category || 'Baby Essentials'}
            </p>

            <h1 className="text-3xl font-semibold text-[#604653] sm:text-5xl">
              {product.name || 'Baby Product'}
            </h1>

            <p className="mt-5 text-3xl font-semibold text-[#C76680]">
              {money(price)}
            </p>

            <span
              className={`mt-5 w-fit rounded-full px-4 py-2 text-sm ${
                stock > 0
                  ? 'bg-green-50 text-green-700'
                  : 'bg-red-50 text-red-600'
              }`}
            >
              {stock > 0 ? `In stock: ${stock}` : 'Out of stock'}
            </span>

            <div className="mt-8">
              <h2 className="text-lg font-semibold text-[#604653]">
                Product Description
              </h2>
              <p className="mt-3 leading-7 text-[#806572]">
                {product.description ||
                  'A lovely essential for your little one.'}
              </p>
            </div>

            <div className="mt-8">
              <label
                htmlFor="quantity"
                className="mb-3 block text-sm font-semibold text-[#604653]"
              >
                Quantity
              </label>

              <div className="inline-flex items-center overflow-hidden rounded-full border border-pink-200 bg-white">
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((current) => Math.max(1, current - 1))
                  }
                  disabled={quantity <= 1}
                  className="px-5 py-3 text-lg disabled:opacity-40"
                >
                  −
                </button>

                <span id="quantity" className="min-w-12 text-center">
                  {quantity}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setQuantity((current) => Math.min(stock, current + 1))
                  }
                  disabled={quantity >= stock}
                  className="px-5 py-3 text-lg disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>

            <div className="mt-7 rounded-2xl bg-[#FCEBF0] p-5">
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#806572]">Total price</span>
                <span className="text-2xl font-semibold text-[#604653]">
                  {money(price * quantity)}
                </span>
              </div>
            </div>

            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={stock <= 0 || addingToCart}
                className="rounded-full bg-[#D97991] px-6 py-4 font-semibold text-white hover:bg-[#C76680] disabled:opacity-50"
              >
                {addingToCart ? 'Adding...' : 'Add to Cart'}
              </button>

              <button
                type="button"
                onClick={handleBuyNow}
                disabled={stock <= 0}
                className="rounded-full border border-[#D97991] bg-white px-6 py-4 font-semibold text-[#C76680] hover:bg-pink-50 disabled:opacity-50"
              >
                Buy Now
              </button>
            </div>

            <p className="mt-5 text-center text-sm text-[#9B8390]">
              Buy directly without adding this product to your cart ♡
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default ProductDetails;