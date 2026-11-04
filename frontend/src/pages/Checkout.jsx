
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import axiosInstance from '../api/axiosInstance';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

const initialAddress = {
  fullName: '',
  phone: '',
  house: '',
  street: '',
  city: '',
  district: '',
  state: '',
  pincode: '',
};

const money = (value) =>
  `$${Number(value || 0).toLocaleString('en-IN', {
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

const getQuantity = (item) =>
  Math.max(1, Number(item?.quantity) || 1);

const getItemPrice = (item) => {
  const product = getProduct(item);
  return Number(item?.price ?? product?.price) || 0;
};

function Checkout() {
  const location = useLocation();
  const navigate = useNavigate();

  const buyNow = location.state?.buyNow;
  const isBuyNow = Boolean(buyNow);

  const buyNowProduct = buyNow?.product;
  const buyNowProductId = String(
    buyNow?.productId ||
      buyNowProduct?._id ||
      buyNowProduct?.id ||
      ''
  );
  const buyNowQuantity = Math.max(1, Number(buyNow?.quantity) || 1);

  const [cartItems, setCartItems] = useState([]);
  const [loadingCart, setLoadingCart] = useState(
    () => !location.state?.buyNow
  );

  const [address, setAddress] = useState(initialAddress);
  const [loadingAddress, setLoadingAddress] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [showDemoPayment, setShowDemoPayment] = useState(false);
  const [pendingShippingAddress, setPendingShippingAddress] = useState('');

  useEffect(() => {
    let cancelled = false;

    const loadAddress = async () => {
      try {
        const response = await axiosInstance.get('/users/me');

        const user =
          response.data?.user ||
          response.data?.data?.user ||
          response.data?.data ||
          response.data;

        if (!cancelled && user) {
          setAddress({
            fullName: user.name || user.fullName || '',
            phone: String(user.phone || user.mobile || ''),
            house: user.house || user.houseName || '',
            street: user.street || '',
            city: user.city || '',
            district: user.district || '',
            state: user.state || '',
            pincode: String(user.pincode || user.pinCode || ''),
          });
        }
      } catch {
        if (!cancelled) {
          toast.error('Enter your delivery address below.');
        }
      } finally {
        if (!cancelled) {
          setLoadingAddress(false);
        }
      }
    };

    loadAddress();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (isBuyNow) return;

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
            error.response?.data?.message ||
              'Unable to load your cart.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingCart(false);
        }
      }
    };

    loadCart();

    return () => {
      cancelled = true;
    };
  }, [isBuyNow]);

  const checkoutItems = useMemo(() => {
    if (isBuyNow) {
      if (!buyNowProductId) return [];

      return [
        {
          product: buyNowProduct,
          productId: buyNowProductId,
          quantity: buyNowQuantity,
          price: Number(buyNowProduct?.price) || 0,
        },
      ];
    }

    return cartItems;
  }, [
    isBuyNow,
    buyNowProduct,
    buyNowProductId,
    buyNowQuantity,
    cartItems,
  ]);

  const totalItems = checkoutItems.reduce(
    (total, item) => total + getQuantity(item),
    0
  );

  const totalPrice = checkoutItems.reduce(
    (total, item) => total + getItemPrice(item) * getQuantity(item),
    0
  );

  const handleChange = (event) => {
    const { name, value } = event.target;

    setAddress((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const placeOrder = async (shippingAddress) => {
    setPlacingOrder(true);

    try {
      const orderData = isBuyNow
        ? {
            shippingAddress,
            buyNow: {
              productId: buyNowProductId,
              quantity: buyNowQuantity,
            },
          }
        : {
            shippingAddress,
          };

      await axiosInstance.post('/orders', orderData);

      toast.success('Order placed successfully! 💗');

      navigate('/my-orders', {
        replace: true,
        state: { orderPlaced: true },
      });
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          'Unable to place your order. Please try again.'
      );
    } finally {
      setPlacingOrder(false);
    }
  };

  const handlePlaceOrder = async (event) => {
    event.preventDefault();

    if (checkoutItems.length === 0) {
      toast.error('Your cart is empty.');
      return;
    }

    if (checkoutItems.some((item) => !getProductId(item))) {
      toast.error('Some product details are unavailable.');
      return;
    }

    const requiredFields = [
      ['fullName', 'Enter your full name.'],
      ['phone', 'Enter your mobile number.'],
      ['house', 'Enter your house or building name.'],
      ['street', 'Enter your street or locality.'],
      ['city', 'Enter your city or town.'],
      ['district', 'Enter your district.'],
      ['state', 'Enter your state.'],
      ['pincode', 'Enter your PIN code.'],
    ];

    for (const [field, message] of requiredFields) {
      if (!String(address[field] || '').trim()) {
        toast.error(message);
        return;
      }
    }

    const phone = address.phone.replace(/\D/g, '');
    const pincode = address.pincode.replace(/\D/g, '');

    if (!/^[6-9]\d{9}$/.test(phone)) {
      toast.error('Enter a valid 10-digit Indian mobile number.');
      return;
    }

    if (!/^\d{6}$/.test(pincode)) {
      toast.error('Enter a valid 6-digit PIN code.');
      return;
    }

    const shippingAddress = [
      address.fullName.trim(),
      phone,
      address.house.trim(),
      address.street.trim(),
      address.city.trim(),
      address.district.trim(),
      address.state.trim(),
      pincode,
    ].join(', ');

    if (paymentMethod === 'online') {
      setPendingShippingAddress(shippingAddress);
      setShowDemoPayment(true);
      return;
    }

    await placeOrder(shippingAddress);
  };

  const handleDemoPayment = async () => {
    setShowDemoPayment(false);
    await placeOrder(pendingShippingAddress);
  };

  const fields = [
    { name: 'fullName', label: 'Full Name', placeholder: 'Enter full name' },
    { name: 'phone', label: 'Mobile Number', placeholder: '10-digit mobile number' },
    { name: 'house', label: 'House / Building', placeholder: 'House or building name' },
    { name: 'street', label: 'Street / Locality', placeholder: 'Street or locality' },
    { name: 'city', label: 'City / Town', placeholder: 'Enter city or town' },
    { name: 'district', label: 'District', placeholder: 'Enter district' },
    { name: 'state', label: 'State', placeholder: 'Enter state' },
    { name: 'pincode', label: 'PIN Code', placeholder: '6-digit PIN code' },
  ];

  const isLoading = loadingAddress || loadingCart;

  return (
    <div className="min-h-screen bg-[#fff8f7] text-[#674c53]">
      <Toaster position="top-center" />
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#bd7c91]">
            Bellaby · Made with love
          </p>
          <h1 className="mt-2 text-3xl font-bold">Checkout</h1>
          <p className="mt-2 text-sm text-[#927780]">
            Confirm your delivery address and order your selected products.
          </p>
        </div>

        {isLoading ? (
          <section className="rounded-3xl border border-[#f1dce2] bg-white p-10 text-center shadow-sm">
            <p className="font-semibold">Loading your checkout...</p>
          </section>
        ) : checkoutItems.length === 0 ? (
          <section className="rounded-3xl border border-[#f1dce2] bg-white p-8 text-center shadow-sm">
            <h2 className="text-xl font-bold">No products selected</h2>
            <p className="mt-3 text-sm text-[#927780]">
              Your cart is empty. Add products before proceeding to checkout.
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="mt-6 rounded-xl bg-[#b96d87] px-6 py-3 font-semibold text-white"
            >
              Continue Shopping
            </button>
          </section>
        ) : (
          <form
            onSubmit={handlePlaceOrder}
            className="grid items-start gap-7 lg:grid-cols-[1fr_340px]"
          >
            <section className="rounded-3xl border border-[#f0dfe3] bg-white p-5 shadow-sm sm:p-8">
              <h2 className="text-xl font-bold">Delivery Address</h2>

              {loadingAddress && (
                <p className="mt-2 text-sm text-[#927780]">
                  Loading saved address...
                </p>
              )}

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                {fields.map((field) => (
                  <div key={field.name}>
                    <label
                      htmlFor={field.name}
                      className="mb-2 block text-sm font-semibold"
                    >
                      {field.label} *
                    </label>

                    <input
                      id={field.name}
                      name={field.name}
                      type="text"
                      value={address[field.name]}
                      onChange={handleChange}
                      placeholder={field.placeholder}
                      maxLength={
                        field.name === 'phone'
                          ? 10
                          : field.name === 'pincode'
                            ? 6
                            : undefined
                      }
                      required
                      className="w-full rounded-xl border border-[#efd9df] bg-[#fff8f8] px-4 py-3 outline-none focus:border-[#bd7c91] focus:ring-2 focus:ring-[#f8e3e9]"
                    />
                  </div>
                ))}
              </div>
            </section>

            <aside className="rounded-3xl border border-[#f0dfe3] bg-white p-6 shadow-sm lg:sticky lg:top-6">
              <h2 className="text-xl font-bold">Order Summary</h2>

              <div className="mt-5 max-h-80 space-y-4 overflow-y-auto">
                {checkoutItems.map((item, index) => {
                  const product = getProduct(item);
                  const quantity = getQuantity(item);
                  const price = getItemPrice(item);

                  return (
                    <div
                      key={getProductId(item) || index}
                      className="flex gap-4"
                    >
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-[#fbeef0]">
                        {product?.image ? (
                          <img
                            src={product.image}
                            alt={product?.name || 'Selected product'}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-3xl">
                            ♡
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="font-bold">
                          {product?.name || 'Selected product'}
                        </p>
                        <p className="mt-1 text-sm text-[#927780]">
                          Quantity: {quantity}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[#b96d87]">
                          {money(price * quantity)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="my-6 border-t border-dashed border-[#efd9df]" />

              <div className="space-y-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#927780]">Products</span>
                  <span className="font-semibold">{totalItems} items</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-[#927780]">Subtotal</span>
                  <span className="font-semibold">{money(totalPrice)}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-[#927780]">Shipping</span>
                  <span className="font-semibold text-green-700">Free</span>
                </div>
              </div>

              <div className="my-6 border-t border-[#efd9df]" />

              <div className="flex items-center justify-between gap-3">
                <span className="font-bold">Total</span>
                <span className="text-xl font-bold text-[#b96d87]">
                  {money(totalPrice)}
                </span>
              </div>

              <div className="mt-6">
                <h3 className="mb-3 font-bold">Payment Method</h3>

                <label className="mb-3 flex cursor-pointer items-center gap-3 rounded-xl border border-[#efd9df] p-3">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="accent-[#b96d87]"
                  />
                  <span className="text-sm font-semibold">
                    Cash on Delivery
                  </span>
                </label>

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#efd9df] p-3">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="online"
                    checked={paymentMethod === 'online'}
                    onChange={() => setPaymentMethod('online')}
                    className="accent-[#b96d87]"
                  />
                  <span className="text-sm font-semibold">
                    Online Payment (Demo)
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={placingOrder || isLoading}
                className="mt-7 w-full rounded-xl bg-[#b96d87] px-5 py-3.5 font-semibold text-white transition hover:bg-[#a85c76] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {placingOrder
                  ? 'Placing Order...'
                  : paymentMethod === 'online'
                    ? 'Continue to Payment'
                    : 'Place Order'}
              </button>

              <button
                type="button"
                onClick={() => navigate(-1)}
                disabled={placingOrder}
                className="mt-3 w-full rounded-xl border border-[#e9cbd4] px-5 py-3 font-semibold text-[#a85c76] hover:bg-[#fff5f7]"
              >
                Back
              </button>

              <p className="mt-4 text-center text-xs text-[#927780]">
                {isBuyNow
                  ? 'Only your selected product will be ordered.'
                  : 'All products in your cart will be placed in one order.'}
              </p>
            </aside>
          </form>
        )}
      </main>

      {showDemoPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-7 text-center shadow-xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#fff0f4] text-3xl">
              💳
            </div>

            <h2 className="mt-5 text-2xl font-bold">Demo Payment</h2>
            <p className="mt-2 text-sm text-[#927780]">
              This is a simulated payment for your Bellaby order. No real money will be charged.
            </p>

            <div className="my-6 rounded-2xl bg-[#fff8f8] p-4">
              <p className="text-sm text-[#927780]">Amount to pay</p>
              <p className="mt-1 text-2xl font-bold text-[#b96d87]">
                {money(totalPrice)}
              </p>
            </div>

            <button
              type="button"
              onClick={handleDemoPayment}
              disabled={placingOrder}
              className="w-full rounded-xl bg-[#b96d87] px-5 py-3.5 font-semibold text-white transition hover:bg-[#a85c76] disabled:opacity-60"
            >
              {placingOrder ? 'Processing...' : 'Pay Now'}
            </button>

            <button
              type="button"
              onClick={() => setShowDemoPayment(false)}
              disabled={placingOrder}
              className="mt-3 w-full rounded-xl border border-[#e9cbd4] px-5 py-3 font-semibold text-[#a85c76] hover:bg-[#fff5f7]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

export default Checkout;
