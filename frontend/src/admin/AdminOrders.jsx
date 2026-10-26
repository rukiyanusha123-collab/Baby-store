
import { useCallback, useEffect, useState } from 'react';
import axiosInstance from '../api/axiosInstance';

const REFRESH_INTERVAL = 15000;
const ITEMS_PER_PAGE = 10;

const orderStatuses = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

const formatMoney = (amount) =>
  `₹${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (date) => {
  if (!date) return '—';
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return '—';
  return parsedDate.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getStatusStyle = (status) => {
  const styles = {
    Pending: 'bg-amber-50 text-amber-700',
    Processing: 'bg-blue-50 text-blue-700',
    Shipped: 'bg-purple-50 text-purple-700',
    Delivered: 'bg-green-50 text-green-700',
    Cancelled: 'bg-red-50 text-red-700',
  };
  return styles[status] || 'bg-gray-100 text-gray-700';
};

const getOrderList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.orders)) return data.orders;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadOrders = useCallback(async (signal, silent = false) => {
    if (signal?.aborted) return;
    if (silent) setRefreshing(true);
    else setLoading(true);

    try {
      setError('');
      const response = await axiosInstance.get('/orders/admin/all', { signal });
      if (signal?.aborted) return;

      const orderList = getOrderList(response.data).sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
      );

      setOrders(orderList);
      setLastUpdated(new Date());
    } catch (err) {
      if (signal?.aborted || err.code === 'ERR_CANCELED') return;
      setError(
        err.response?.data?.message ||
          'Unable to load all orders. Check the backend API and admin permissions.'
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const initialTimer = setTimeout(() => {
      loadOrders(controller.signal);
    }, 0);

    const intervalId = setInterval(() => {
      loadOrders(controller.signal, true);
    }, REFRESH_INTERVAL);

    return () => {
      clearTimeout(initialTimer);
      controller.abort();
      clearInterval(intervalId);
    };
  }, [loadOrders]);

  const handleRefresh = () => loadOrders(undefined, true);

  const handleStatusChange = async (orderId, status) => {
    const previousStatus = orders.find((order) => order._id === orderId)?.status;
    if (!previousStatus || previousStatus === status) return;

    setUpdatingId(orderId);
    setError('');
    setNotice('');

    try {
      const response = await axiosInstance.put(`/orders/${orderId}/status`, { status });
      const updatedOrder = response.data?.order || response.data?.data;

      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order._id === orderId
            ? {
                ...order,
                ...(updatedOrder && typeof updatedOrder === 'object' ? updatedOrder : {}),
                status,
              }
            : order
        )
      );

      setNotice(`Order status updated to ${status}.`);
      setLastUpdated(new Date());
      await loadOrders(undefined, true);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to update order status. Please try again.'
      );
    } finally {
      setUpdatingId('');
    }
  };

  const filteredOrders = orders.filter((order) => {
    const searchText = search.trim().toLowerCase();
    const customer = order.user && typeof order.user === 'object' ? order.user : {};
    const matchesSearch =
      String(order._id || '').toLowerCase().includes(searchText) ||
      String(customer.name || '').toLowerCase().includes(searchText) ||
      String(customer.email || '').toLowerCase().includes(searchText);
    const matchesStatus = statusFilter === 'All' || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const visibleOrders = filteredOrders.slice(0, visibleCount);

  const totalRevenue = orders
    .filter((order) => order.status === 'Delivered')
    .reduce(
      (total, order) => total + Number(order.totalAmount ?? order.totalPrice ?? 0),
      0
    );

  const pendingOrders = orders.filter((order) => order.status === 'Pending').length;
  const deliveredOrders = orders.filter((order) => order.status === 'Delivered').length;
  const processingOrders = orders.filter((order) => order.status === 'Processing').length;

  const getCustomerName = (customer) =>
    customer.name || customer.email || 'Customer details unavailable';

  const getShippingAddress = (address) => {
    if (!address) return '';
    if (typeof address === 'string') return address;
    return Object.values(address)
      .filter((value) => typeof value === 'string' || typeof value === 'number')
      .join(', ');
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#a66f5b]">
            Order Management
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#304536]">
            Orders
          </h1>
          <p className="mt-2 text-sm text-[#758075]">
            Review customer orders and manage their delivery status.
          </p>
          <p className="mt-2 text-xs text-[#92988B]">
            {lastUpdated ? `Last updated: ${lastUpdated.toLocaleTimeString('en-IN')}` : 'Loading order data...'} · Auto-refresh every 15 seconds
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading || refreshing}
          className="rounded-xl bg-[#718b70] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5e775e] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading || refreshing ? 'Refreshing...' : 'Refresh Orders'}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#e5e9df] bg-white p-5">
          <p className="text-sm text-[#758075]">Total Orders</p>
          <p className="mt-3 text-3xl font-semibold text-[#304536]">{loading ? '—' : orders.length.toLocaleString('en-IN')}</p>
        </div>
        <div className="rounded-2xl border border-[#e5e9df] bg-white p-5">
          <p className="text-sm text-[#758075]">Pending Orders</p>
          <p className="mt-3 text-3xl font-semibold text-[#b17d35]">{loading ? '—' : pendingOrders}</p>
        </div>
        <div className="rounded-2xl border border-[#e5e9df] bg-white p-5">
          <p className="text-sm text-[#758075]">Delivered Orders</p>
          <p className="mt-3 text-3xl font-semibold text-[#718b70]">{loading ? '—' : deliveredOrders}</p>
          <p className="mt-1 text-xs text-[#92988B]">{loading ? '' : `${processingOrders} currently processing`}</p>
        </div>
        <div className="rounded-2xl border border-[#e5e9df] bg-white p-5">
          <p className="text-sm text-[#758075]">Delivered Revenue</p>
          <p className="mt-3 break-words text-2xl font-semibold text-[#a66f5b]">{loading ? '—' : formatMoney(totalRevenue)}</p>
        </div>
      </div>

      <div className="rounded-3xl border border-[#e5e9df] bg-white p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold text-[#304536]">Order Directory</h2>
          <p className="mt-1 text-sm text-[#758075]">Search orders or filter them by delivery status.</p>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setVisibleCount(ITEMS_PER_PAGE);
            }}
            placeholder="Search order ID or customer..."
            aria-label="Search orders"
            className="w-full rounded-xl border border-[#dce3d8] bg-[#fafbf8] px-4 py-3 text-sm text-[#344638] outline-none transition focus:border-[#7b9679] focus:ring-2 focus:ring-[#7b9679]/20"
          />
          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setVisibleCount(ITEMS_PER_PAGE);
            }}
            aria-label="Filter orders by status"
            className="w-full rounded-xl border border-[#dce3d8] bg-[#fafbf8] px-4 py-3 text-sm text-[#344638] outline-none focus:border-[#7b9679]"
          >
            <option value="All">All Statuses</option>
            {orderStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </div>

        {error && (
          <div role="alert" className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>
            <button type="button" onClick={handleRefresh} className="font-semibold underline underline-offset-4">Try again</button>
          </div>
        )}
        {notice && (
          <div role="status" className="mt-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">{notice}</div>
        )}

        {loading ? (
          <div className="py-16 text-center text-sm text-[#758075]">Loading orders...</div>
        ) : !error && filteredOrders.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-base font-semibold text-[#425545]">No orders found</p>
            <p className="mt-2 text-sm text-[#758075]">Try changing your search or filter.</p>
          </div>
        ) : !error && (
          <>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-[#758075]">
                Showing {visibleOrders.length} of {filteredOrders.length} matching orders
              </p>
              {(search || statusFilter !== 'All') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('All');
                    setVisibleCount(ITEMS_PER_PAGE);
                  }}
                  className="text-sm font-semibold text-[#526B50] hover:underline"
                >
                  Clear filters
                </button>
              )}
            </div>

            <div className="mt-4 space-y-4">
              {visibleOrders.map((order) => {
                const customer = order.user && typeof order.user === 'object' ? order.user : {};
                const items = Array.isArray(order.items) ? order.items : [];
                const itemCount = items.reduce((total, item) => total + Number(item.quantity || 1), 0);

                return (
                  <article key={order._id} className="rounded-2xl border border-[#e5e9df] p-4 transition hover:border-[#cbd7c6] sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wider text-[#879083]">Order ID</p>
                        <p className="mt-1 break-all font-semibold text-[#304536]">#{order._id}</p>
                        <p className="mt-2 text-sm text-[#758075]">Placed on {formatDate(order.createdAt)}</p>
                      </div>
                      <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusStyle(order.status)}`}>
                        {order.status || 'Pending'}
                      </span>
                    </div>

                    <div className="mt-5 grid gap-4 border-t border-[#edf0e9] pt-4 sm:grid-cols-2 xl:grid-cols-4">
                      <div>
                        <p className="text-xs text-[#879083]">Customer</p>
                        <p className="mt-1 font-medium text-[#344638]">{getCustomerName(customer)}</p>
                        <p className="mt-1 break-all text-xs text-[#758075]">{customer.email || '—'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[#879083]">Items</p>
                        <p className="mt-1 font-medium text-[#344638]">{itemCount} item(s)</p>
                        {items.length > 0 && (
                          <p className="mt-1 text-xs text-[#758075]">
                            {items.slice(0, 2).map((item) => {
                              const product = item.product || {};
                              return product.name || item.name || 'Product';
                            }).join(', ')}{items.length > 2 ? '…' : ''}
                          </p>
                        )}
                      </div>
                      <div>
                        <p className="text-xs text-[#879083]">Order Total</p>
                        <p className="mt-1 text-lg font-semibold text-[#a66f5b]">{formatMoney(order.totalAmount ?? order.totalPrice ?? 0)}</p>
                      </div>
                      <div>
                        <label htmlFor={`status-${order._id}`} className="text-xs font-medium text-[#879083]">Update Status</label>
                        <select
                          id={`status-${order._id}`}
                          value={order.status || 'Pending'}
                          disabled={updatingId === order._id}
                          onChange={(event) => handleStatusChange(order._id, event.target.value)}
                          className="mt-2 w-full rounded-xl border border-[#dce3d8] bg-white px-3 py-2.5 text-sm text-[#344638] outline-none focus:border-[#7b9679] disabled:opacity-60"
                        >
                          {orderStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                        </select>
                        {updatingId === order._id && <p className="mt-1 text-xs text-[#758075]">Updating...</p>}
                      </div>
                    </div>

                    {order.shippingAddress && (
                      <div className="mt-4 rounded-xl bg-[#f6f7f1] p-3">
                        <p className="text-xs font-semibold text-[#526653]">Shipping Address</p>
                        <p className="mt-1 whitespace-pre-line text-sm text-[#657568]">{getShippingAddress(order.shippingAddress)}</p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {visibleCount < filteredOrders.length && (
              <div className="mt-6 flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => setVisibleCount((current) => current + ITEMS_PER_PAGE)}
                  className="rounded-xl bg-[#718b70] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#5e775e]"
                >
                  View More Orders
                </button>
                <p className="text-xs text-[#92988B]">
                  {filteredOrders.length - visibleOrders.length} more order(s) available
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default AdminOrders;
