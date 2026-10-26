import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import axiosInstance from '../api/axiosInstance';
import { useAuth } from '../context/useAuth.js';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

const money = (price) =>
  `$${Number(price || 0).toLocaleString('en-IN')}`;

function MyOrders() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const hasToken = Boolean(localStorage.getItem('token'));
  const isLoggedIn = isAuthenticated && hasToken;

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(isLoggedIn);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login', { replace: true });
      return;
    }

    let isMounted = true;

    const fetchOrders = async () => {
      try {
        const response = await axiosInstance.get('/orders');
        const data = response.data;

        if (isMounted) {
          setOrders(Array.isArray(data.orders) ? data.orders : []);
          setError('');
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.response?.data?.message ||
              'Unable to load your orders. Please try again.'
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchOrders();

    return () => {
      isMounted = false;
    };
  }, [isLoggedIn, navigate]);

  const getProduct = (item) => {
    if (item.product && typeof item.product === 'object') {
      return item.product;
    }

    return null;
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case 'Delivered':
        return 'bg-green-100 text-green-700';
      case 'Cancelled':
        return 'bg-red-100 text-red-700';
      case 'Shipped':
        return 'bg-blue-100 text-blue-700';
      case 'Processing':
        return 'bg-purple-100 text-purple-700';
      default:
        return 'bg-amber-100 text-amber-700';
    }
  };

  if (!isLoggedIn) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#FFF9F5] text-[#49383D]">
      <Navbar />

      <main className="min-h-[65vh] px-4 py-10 sm:px-8 lg:px-16">
        <div className="mx-auto max-w-5xl">
          <Link
            to="/"
            className="text-sm font-semibold text-[#A8667D] hover:underline"
          >
            ← Continue Shopping
          </Link>

          <div className="mb-8 mt-5">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#B87991]">
              Little treasures, delivered with love
            </p>

            <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
              My Orders ♡
            </h1>

            <p className="mt-3 text-[#8C777B]">
              Keep track of your little one's essentials.
            </p>
          </div>

          {location.state?.orderPlaced && (
            <div className="mb-6 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-800">
              ♡ Your order has been placed successfully!
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {error}

              <button
                type="button"
                onClick={() => window.location.reload()}
                className="ml-2 font-semibold underline"
              >
                Try Again
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex min-h-[30vh] items-center justify-center text-[#8B6570]">
              Loading your orders...
            </div>
          ) : error ? (
            <section className="rounded-3xl border border-[#F3E5E4] bg-white p-8 text-center">
              <div className="text-5xl">💗</div>
              <h2 className="mt-4 text-xl font-bold">
                We couldn't load your orders
              </h2>
              <p className="mt-2 text-sm text-[#8C777B]">
                Please check your connection and try again.
              </p>
            </section>
          ) : orders.length === 0 ? (
            <section className="rounded-3xl border border-[#F3E5E4] bg-white px-6 py-14 text-center shadow-sm">
              <div className="text-6xl">🧸</div>

              <h2 className="mt-5 text-2xl font-bold">
                No orders yet
              </h2>

              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#8C777B]">
                Your little one's favourite essentials are waiting
                to be discovered. Start exploring our collection!
              </p>

              <Link
                to="/"
                className="mt-7 inline-flex rounded-full bg-[#D987A0] px-7 py-3 font-semibold text-white transition hover:bg-[#C77490]"
              >
                Explore Collection →
              </Link>
            </section>
          ) : (
            <div className="space-y-7">
              {orders.map((order) => (
                <article
                  key={order._id}
                  className="overflow-hidden rounded-3xl border border-[#F2E4E2] bg-white shadow-sm"
                >
                  <div className="flex flex-col gap-4 border-b border-[#F2E4E2] bg-[#FFFCFA] p-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#9C8589]">
                        Order ID
                      </p>

                      <p className="mt-1 break-all text-sm font-semibold">
                        {order._id}
                      </p>
                    </div>

                    <div>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#9C8589]">
                        Order Status
                      </p>

                      <span
                        className={`inline-flex rounded-full px-4 py-2 text-xs font-bold ${getStatusStyle(order.status)}`}
                      >
                        {order.status || 'Pending'}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-5 p-5 sm:p-7">
                    {Array.isArray(order.items) &&
                      order.items.map((item, index) => {
                        const product = getProduct(item);

                        return (
                          <div
                            key={product?._id || index}
                            className="flex gap-4"
                          >
                            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-[#FFF9F5] sm:h-28 sm:w-28">
                              {product?.image ? (
                                <img
                                  src={product.image}
                                  alt={product.name || 'Baby product'}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center text-4xl">
                                  🧸
                                </div>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <h3 className="font-bold sm:text-lg">
                                {product?.name || 'Baby Essential'}
                              </h3>

                              {product?.category && (
                                <p className="mt-1 text-sm text-[#8C777B]">
                                  {product.category}
                                </p>
                              )}

                              <p className="mt-2 text-sm text-[#7D7472]">
                                Quantity: {item.quantity}
                              </p>

                              <p className="mt-2 font-bold text-[#A8667D]">
                                {money(
                                  Number(item.price || 0) *
                                    Number(item.quantity || 1)
                                )}
                              </p>
                            </div>
                          </div>
                        );
                      })}

                    <div className="rounded-2xl bg-[#F0F7F0] p-5">
                      <p className="text-sm font-semibold text-[#647966]">
                        Delivery Address
                      </p>

                      <p className="mt-2 whitespace-pre-line text-sm leading-6 text-[#49383D]">
                        {order.shippingAddress}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-4 border-t border-[#F2E4E2] pt-5">
                      <span className="font-semibold">
                        Total Amount
                      </span>

                      <span className="text-xl font-bold text-[#A8667D]">
                        {money(order.totalAmount)}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default MyOrders;