import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import axiosInstance from '../api/axiosInstance';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

const money = (price) =>
  `$${Number(price || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const getCartItems = (response) => {
  const data = response?.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.cart?.items)) return data.cart.items;
  if (Array.isArray(data?.data?.items)) return data.data.items;
  if (Array.isArray(data?.data?.cart?.items)) return data.data.cart.items;
  return [];
};

const getProduct = (item) =>
  item?.product || item?.productId || item;

const getProductId = (item) => {
  const product = getProduct(item);
  const id = product?._id || product?.id;
  return typeof id === 'object' ? id?._id || id?.id : id;
};

function Cart() {
  const navigate = useNavigate();
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');

  useEffect(() => {
    let cancelled = false;

    const loadCart = async () => {
      try {
        const response = await axiosInstance.get('/cart');
        if (!cancelled) {
          setCartItems(getCartItems(response));
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(
            error.response?.data?.message || 'Unable to load your cart.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadCart();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleOrderThisProduct = (item) => {
    const product = getProduct(item);
    const productId = getProductId(item);
    const quantity = Math.max(1, Number(item?.quantity) || 1);

    if (!productId) {
      toast.error('Product details are unavailable.');
      return;
    }

    navigate('/checkout', {
      state: {
        buyNow: {
          product,
          productId,
          quantity,
          fromCart: true,
        },
      },
    });
  };

  const handleQuantityChange = async (item, change) => {
    const productId = getProductId(item);
    const currentQuantity = Math.max(1, Number(item.quantity) || 1);
    const newQuantity = currentQuantity + change;
    const product = getProduct(item);
    const stock = Number(product?.stock);

    if (!productId || newQuantity < 1) return;

    if (change > 0 && Number.isFinite(stock) && newQuantity > stock) {
      toast.error('Maximum available stock reached.');
      return;
    }

    const previousItems = cartItems;

    // Update the quantity immediately in the UI.
    setCartItems((items) =>
      items.map((cartItem) =>
        getProductId(cartItem) === productId
          ? { ...cartItem, quantity: newQuantity }
          : cartItem
      )
    );

    try {
      await axiosInstance.put(`/cart/${productId}`, {
        quantity: newQuantity,
      });
    } catch (error) {
      // Restore the previous quantity if the backend update fails.
      setCartItems(previousItems);

      toast.error(
        error.response?.data?.message ||
          'Unable to update product quantity.'
      );
    }
  };

  const handleRemove = async (item) => {
    const productId = getProductId(item);

    if (!productId) {
      toast.error('Unable to identify this product.');
      return;
    }

    setBusyId(productId);

    try {
      await axiosInstance.delete(`/cart/${productId}`);

      setCartItems((previousItems) =>
        previousItems.filter(
          (cartItem) => getProductId(cartItem) !== productId
        )
      );

      toast.success('Product removed from cart.');
    } catch (error) {
      toast.error(
        error.response?.data?.message || 'Unable to remove this product.'
      );
    } finally {
      setBusyId('');
    }
  };

  const totalItems = cartItems.reduce(
    (total, item) => total + Math.max(1, Number(item.quantity) || 1),
    0
  );

  const totalPrice = cartItems.reduce((total, item) => {
    const product = getProduct(item);
    const price = Number(item.price ?? product?.price) || 0;
    const quantity = Math.max(1, Number(item.quantity) || 1);
    return total + price * quantity;
  }, 0);

  return (
    <div className="min-h-screen bg-[#fffaf7] text-[#594b48]">
      <Toaster position="top-right" />
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.25em] text-[#bd8b91]">
            Your little one's favourites
          </p>
          <h1 className="text-3xl font-bold text-[#594b48] sm:text-4xl">
            My Shopping Cart
          </h1>
          <p className="mt-2 text-[#8c7b76]">
            Everything you picked with love, all in one place.
          </p>
        </div>

        {loading ? (
          <div className="rounded-3xl bg-white p-12 text-center shadow-sm">
            <p className="text-lg font-medium">Loading your cart...</p>
          </div>
        ) : cartItems.length === 0 ? (
          <div className="rounded-3xl border border-[#f0dfda] bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#fff0ed] text-4xl">
              ♡
            </div>
            <h2 className="text-2xl font-bold">Your cart is waiting!</h2>
            <p className="mx-auto mt-3 max-w-md text-[#8c7b76]">
              You haven't added anything yet. Explore our little collection
              and find something lovely.
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="mt-7 rounded-full bg-[#c98f96] px-7 py-3 font-semibold text-white transition hover:bg-[#a96375]"
            >
              Continue Shopping
            </button>
          </div>
        ) : (
          <div className="grid items-start gap-8 lg:grid-cols-[1fr_340px]">
            <section className="space-y-5">
              {cartItems.map((item, index) => {
                const product = getProduct(item);
                const productId = getProductId(item) || `item-${index}`;
                const quantity = Math.max(1, Number(item.quantity) || 1);
                const price = Number(item.price ?? product?.price) || 0;
                const stock = Number(product?.stock);
                const isBusy = busyId === productId;

                return (
                  <article
                    key={productId}
                    className="flex flex-col gap-5 rounded-3xl border border-[#f1e2dc] bg-white p-4 shadow-sm sm:flex-row sm:p-5"
                  >
                    <div className="h-48 w-full shrink-0 overflow-hidden rounded-2xl bg-[#f9efea] sm:h-40 sm:w-40">
                      {product?.image ? (
                        <img
                          src={product.image}
                          alt={product.name || 'Baby product'}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-4xl">
                          ♡
                        </div>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-[#bd8b91]">
                            {product?.category || 'Baby Essentials'}
                          </p>
                          <h2 className="mt-1 text-xl font-bold text-[#594b48]">
                            {product?.name || 'Baby Product'}
                          </h2>
                        </div>
                        <p className="text-lg font-bold text-[#ad737c]">
                          {money(price * quantity)}
                        </p>
                      </div>

                      <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#8c7b76]">
                        {product?.description ||
                          'A lovely pick for your little one.'}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-[#8c7b76]">
                        <span>Quantity</span>

                        <div className="flex items-center gap-3 rounded-full border border-[#efd9df] bg-[#fff8f8] px-2 py-1">
                          <button
                            type="button"
                            disabled={quantity <= 1}
                            onClick={() => handleQuantityChange(item, -1)}
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg font-bold text-[#a66f77] transition hover:bg-[#f8e5e9] disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label="Decrease quantity"
                          >
                            −
                          </button>

                          <span className="min-w-5 text-center font-semibold text-[#594b48]">
                            {quantity}
                          </span>

                          <button
                            type="button"
                            disabled={
                              Number.isFinite(stock) && quantity >= stock
                            }
                            onClick={() => handleQuantityChange(item, 1)}
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg font-bold text-[#a66f77] transition hover:bg-[#f8e5e9] disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>

                        <span>•</span>
                        <span>{money(price)} each</span>
                      </div>

                      <div className="mt-5 flex flex-wrap gap-3 sm:mt-auto sm:pt-5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRemove(item)}
                          className="rounded-full border border-[#e8c9c5] px-5 py-2.5 text-sm font-semibold text-[#a66f77] transition hover:bg-[#fff0ed] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isBusy ? 'Removing...' : 'Remove'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOrderThisProduct(item)}
                          className="rounded-full bg-[#c98f96] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#b87982]"
                        >
                          Order This Product
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>

            <aside className="rounded-3xl border border-[#f1e2dc] bg-white p-6 shadow-sm lg:sticky lg:top-6">
              <h2 className="text-xl font-bold">Order Summary</h2>

              <div className="mt-6 space-y-4 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-[#8c7b76]">Products</span>
                  <span className="font-semibold">{totalItems} items</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#8c7b76]">Subtotal</span>
                  <span className="font-semibold">{money(totalPrice)}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#8c7b76]">Shipping</span>
                  <span className="font-semibold text-[#6c987d]">Free</span>
                </div>
              </div>

              <div className="my-6 border-t border-dashed border-[#ead8d2]" />

              <div className="flex items-center justify-between gap-4">
                <span className="font-bold">Total</span>
                <span className="text-2xl font-bold text-[#ad737c]">
                  {money(totalPrice)}
                </span>
              </div>

              <p className="mt-3 text-xs leading-5 text-[#8c7b76]">
                Want only one product? Use its individual Order This Product
                button above.
              </p>

              <button
                type="button"
                onClick={() => navigate('/')}
                className="mt-6 w-full rounded-full border border-[#e8c9c5] px-5 py-3 font-semibold text-[#a66f77] transition duration-300 hover:border-[#c98f96] hover:bg-[#fcebed] hover:text-[#98566b] hover:shadow-sm"
              >
                Continue Shopping
              </button>
            </aside>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default Cart;