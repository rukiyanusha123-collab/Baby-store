import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosInstance from '../api/axiosInstance';

const REFRESH_INTERVAL = 15000;
const PREVIEW_LIMIT = 10;

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  })}`; 

const formatDate = (date) => {
  if (!date) return 'Date unavailable';
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return 'Date unavailable';
  return parsedDate.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const getList = (data, key) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

const getCustomerName = (order) => {
  if (order.user && typeof order.user === 'object') {
    return order.user.name || order.user.email || 'Customer';
  }
  return 'Customer';
};

const getOrderAmount = (order) =>
  Number(order.totalAmount ?? order.totalPrice ?? order.total ?? 0);

const statusColors = {
  Pending: 'bg-[#F7E9DD] text-[#A76F4E]',
  Processing: 'bg-[#E6EDF3] text-[#607D97]',
  Shipped: 'bg-[#F3E9C9] text-[#9A7B35]',
  Delivered: 'bg-[#E8EEE3] text-[#587151]',
  Cancelled: 'bg-[#F4E3E3] text-[#A65C5C]',
};

const statusChartColors = {
  Pending: '#D5AE91',
  Processing: '#9CB5C8',
  Shipped: '#D7BD7A',
  Delivered: '#8CA184',
  Cancelled: '#D9A5A0',
};

const statCards = [
  {
    key: 'products',
    title: 'Total Products',
    description: 'Products in your store',
    icon: '◇',
    color: 'bg-[#E8EEE3] text-[#587151]',
    link: '/admin/products',
    action: 'Manage products',
  },
  {
    key: 'users',
    title: 'Total Customers',
    description: 'Registered customers',
    icon: '♧',
    color: 'bg-[#F7E9DD] text-[#A76F4E]',
    link: '/admin/users',
    action: 'View customers',
  },
  {
    key: 'orders',
    title: 'Total Orders',
    description: 'Orders received',
    icon: '▤',
    color: 'bg-[#E6EDF3] text-[#607D97]',
    link: '/admin/orders',
    action: 'View orders',
  },
  {
    key: 'revenue',
    title: 'Total Revenue',
    description: 'Revenue from delivered orders',
    icon: '₹',
    color: 'bg-[#F3E9C9] text-[#9A7B35]',
    link: '/admin/orders',
    action: 'Review sales',
  },
];

function SectionHeading({ title, description, link, linkText = 'View all' }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h3 className="text-lg font-bold text-[#344B3D]">{title}</h3>
        <p className="mt-1 text-sm text-[#92988B]">{description}</p>
      </div>
      <Link
        to={link}
        className="inline-flex w-fit shrink-0 items-center gap-2 rounded-xl border border-[#DDE3D6] bg-[#F7F8F2] px-4 py-2.5 text-sm font-semibold text-[#526B50] transition hover:border-[#C6D3BD] hover:bg-[#E8EEE3]"
      >
        {linkText} <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="px-5 py-10 text-center text-sm text-[#92988B]">
      {message}
    </div>
  );
}

function ViewMoreButton({ visibleCount, totalCount, onClick, itemName }) {
  if (visibleCount >= totalCount) return null;

  const remaining = totalCount - visibleCount;

  return (
    <div className="flex flex-col items-center gap-2 border-t border-[#ECEDE5] px-5 py-4">
      <p className="text-xs text-[#92988B]">
        {remaining} more {itemName} available
      </p>
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#526B50] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#40563F] focus:outline-none focus:ring-2 focus:ring-[#8CA184] focus:ring-offset-2"
      >
        View More {itemName.charAt(0).toUpperCase() + itemName.slice(1)}
        <span aria-hidden="true">↓</span>
      </button>
      <span className="text-xs text-[#A0A396]">
        Showing {visibleCount} of {totalCount}
      </span>
    </div>
  );
}

function ViewAllFooter({ count, itemName, link, linkText }) {
  return (
    <div className="flex flex-col gap-3 border-t border-[#ECEDE5] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-[#92988B]">
        Showing all {count} {itemName}
      </p>
      <Link
        to={link}
        className="inline-flex w-fit items-center gap-2 rounded-xl bg-[#526B50] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#40563F]"
      >
        {linkText} <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    products: 0,
    users: 0,
    orders: 0,
    revenue: 0,
  });

  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [recentOrders, setRecentOrders] = useState([]);
  const [statusBreakdown, setStatusBreakdown] = useState([]);
  const [monthlyRevenue, setMonthlyRevenue] = useState([]);

  const [visibleOrders, setVisibleOrders] = useState(PREVIEW_LIMIT);
  const [visibleProducts, setVisibleProducts] = useState(PREVIEW_LIMIT);
  const [visibleUsers, setVisibleUsers] = useState(PREVIEW_LIMIT);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

 const loadDashboard = useCallback(async (signal, silent = false) => {
  if (signal?.aborted) return;

  if (silent) {
    setRefreshing(true);
  } else {
    setLoading(true);
  }

  setError('');

  try {
    const requests = [
      axiosInstance.get('/products', { signal }),
      axiosInstance.get('/users', { signal }),
      axiosInstance.get('/orders/admin/all', { signal }),
      axiosInstance.get('/orders/analytics', { signal }),
      axiosInstance.get('/orders/revenue', { signal }),
    ];

    const results = await Promise.allSettled(requests);

    if (signal?.aborted) return;

    const [
      productsResult,
      usersResult,
      ordersResult,
      analyticsResult,
      revenueResult,
    ] = results;

    const errors = [];

    if (productsResult.status === 'rejected') errors.push('products');
    if (usersResult.status === 'rejected') errors.push('customers');
    if (ordersResult.status === 'rejected') errors.push('orders');
    if (analyticsResult.status === 'rejected') errors.push('analytics');
    if (revenueResult.status === 'rejected') errors.push('revenue');

    const productData =
      productsResult.status === 'fulfilled'
        ? productsResult.value.data
        : null;

    const userData =
      usersResult.status === 'fulfilled'
        ? usersResult.value.data
        : null;

    const orderData =
      ordersResult.status === 'fulfilled'
        ? ordersResult.value.data
        : null;

    const analyticsData =
      analyticsResult.status === 'fulfilled'
        ? analyticsResult.value.data
        : null;

    const revenueData =
      revenueResult.status === 'fulfilled'
        ? revenueResult.value.data
        : null;

    const productList = getList(productData, 'products').filter(
      (product) => product && product.isActive !== false
    );

    const userList = getList(userData, 'users').filter(
      (user) => user && user.role !== 'admin'
    );

    const orderList = getList(orderData, 'orders').sort(
      (a, b) =>
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime()
    );

    const totals = analyticsData?.totals || {};

    setProducts(productList);
    setUsers(userList);
    setRecentOrders(orderList);

    setStats({
      products: productList.length,
      users: userList.length,
      orders:
        totals.totalOrders ??
        orderData?.totalOrders ??
        orderList.length,
      revenue: Number(
        revenueData?.totalRevenue ?? totals.totalRevenue ?? 0
      ),
    });

    const rawStatuses = analyticsData?.statusBreakdown || [];

    setStatusBreakdown(
      Array.isArray(rawStatuses)
        ? rawStatuses
        : Object.entries(rawStatuses).map(([status, count]) => ({
            _id: status,
            count,
          }))
    );

    setMonthlyRevenue(
      Array.isArray(analyticsData?.monthlyRevenue)
        ? analyticsData.monthlyRevenue
        : []
    );

    if (errors.length === requests.length) {
      setError(
        'Dashboard data could not be loaded. Check your backend connection and API permissions.'
      );
    } else if (errors.length > 0) {
      setError(
        `Some information could not be loaded: ${errors.join(', ')}. Check the related API endpoint and permissions.`
      );
    }

    setLastUpdated(new Date());
  } catch {
    if (!signal?.aborted) {
      setError('Unable to load dashboard information. Please try again.');
    }
  } finally {
    if (!signal?.aborted) {
      setLoading(false);
      setRefreshing(false);
    }
  }
}, []);

  const handleRefresh = () => {
    loadDashboard(undefined, true);
  };

  useEffect(() => {
    const controller = new AbortController();

    const initialLoadId = setTimeout(() => {
      loadDashboard(controller.signal);
    }, 0);

    const intervalId = setInterval(() => {
      loadDashboard(controller.signal, true);
    }, REFRESH_INTERVAL);

    return () => {
      clearTimeout(initialLoadId);
      controller.abort();
      clearInterval(intervalId);
    };
  }, [loadDashboard]);

  const getMonthLabel = (date) =>
    date.toLocaleDateString('en-IN', { month: 'short' });

  const chartMonths = Array.from({ length: 6 }, (_, index) => {
    const now = new Date();
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);

    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      label: getMonthLabel(date),
      revenue: 0,
    };
  }).map((month) => {
    const match = monthlyRevenue.find((item) => {
      const year = item._id?.year ?? item.year;
      const monthNumber = item._id?.month ?? item.month;

      return Number(year) === month.year && Number(monthNumber) === month.month;
    });

    return {
      ...month,
      revenue: Number(
        match?.revenue ?? match?.totalRevenue ?? match?.total ?? 0
      ),
    };
  });

  const maxRevenue = Math.max(...chartMonths.map((month) => month.revenue), 1);

  const statusItems = [
    'Pending',
    'Processing',
    'Shipped',
    'Delivered',
    'Cancelled',
  ].map((status) => {
    const match = statusBreakdown.find(
      (item) =>
        String(item._id || item.status || '').toLowerCase() ===
        status.toLowerCase()
    );

    return {
      status,
      count: Number(match?.count ?? match?.total ?? 0),
      color: statusChartColors[status],
    };
  });

  const totalStatusOrders = statusItems.reduce(
    (total, item) => total + item.count,
    0
  );

  const maxStatusCount = Math.max(
    ...statusItems.map((item) => item.count),
    1
  );

  let currentAngle = 0;

  const donutSegments = statusItems.map((item) => {
    const percentage =
      totalStatusOrders > 0 ? (item.count / totalStatusOrders) * 100 : 0;

    const startAngle = currentAngle;
    currentAngle += (percentage / 100) * 360;

    return {
      ...item,
      percentage,
      startAngle,
      endAngle: currentAngle,
    };
  });

  const donutGradient =
    totalStatusOrders > 0
      ? `conic-gradient(${donutSegments
          .filter((item) => item.count > 0)
          .map(
            (item) =>
              `${item.color} ${item.startAngle}deg ${item.endAngle}deg`
          )
          .join(', ')})`
      : '#E9EDE4';

  const getProductName = (product) =>
    product.name || product.title || 'Unnamed product';

  const getUserName = (user) =>
    user.name || user.fullName || user.email || 'Customer';

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <section className="flex flex-col justify-between gap-5 rounded-3xl border border-[#E6E9DE] bg-[#FFFEFA] p-6 shadow-sm sm:p-8 md:flex-row md:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#9B795E]">
            Store overview
          </p>
          <h2 className="mt-3 font-serif text-3xl font-semibold text-[#344B3D] sm:text-4xl">
            Welcome to your workspace.
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[#858B7D]">
            Keep an eye on your products, customers and orders. Everything you
            need to manage your little store starts here.
          </p>
          <p className="mt-3 text-xs text-[#92988B]">
            {lastUpdated
              ? `Last updated: ${lastUpdated.toLocaleTimeString('en-IN')}`
              : 'Loading store data...'}{' '}
            · Auto-refresh every 15 seconds
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/admin/products/new"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#526B50] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#40563F]"
          >
            <span className="text-lg">+</span> Add product
          </Link>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing || loading}
            className="rounded-xl border border-[#DDE3D6] bg-white px-5 py-3 text-sm font-semibold text-[#52664E] transition hover:bg-[#F2F5EE] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {refreshing || loading ? 'Refreshing...' : 'Refresh data'}
          </button>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E8D5C7] bg-[#FFF6EF] p-4 sm:flex-row sm:items-center"
        >
          <p className="text-sm text-[#95684D]">{error}</p>
          <button
            type="button"
            onClick={handleRefresh}
            className="shrink-0 text-sm font-semibold text-[#95684D] underline underline-offset-4"
          >
            Try again
          </button>
        </div>
      )}

      <section>
        <div className="mb-5 flex items-end justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-[#344B3D]">At a glance</h3>
            <p className="mt-1 text-sm text-[#92988B]">
              A quick summary of your store.
            </p>
          </div>
          <span className="hidden rounded-full bg-[#E8EEE3] px-3 py-1.5 text-xs font-semibold text-[#587151] sm:inline-flex">
            Live store statistics
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((card) => (
            <article
              key={card.key}
              className="group rounded-2xl border border-[#E6E9DE] bg-[#FFFEFA] p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[#858B7D]">
                    {card.title}
                  </p>
                  <p className="mt-3 text-3xl font-bold tracking-tight text-[#344B3D]">
                    {loading
                      ? '—'
                      : card.key === 'revenue'
                        ? formatCurrency(stats.revenue)
                        : Number(stats[card.key] || 0).toLocaleString('en-IN')}
                  </p>
                </div>
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-xl font-semibold ${card.color}`}
                >
                  {card.icon}
                </span>
              </div>
              <p className="mt-3 text-xs text-[#A0A396]">
                {card.description}
              </p>
              <Link
                to={card.link}
                className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#526B50] transition group-hover:gap-3"
              >
                {card.action} <span aria-hidden="true">→</span>
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-[#E6E9DE] bg-[#FFFEFA] p-5 shadow-sm sm:p-6">
          <div className="mb-6">
            <h3 className="font-bold text-[#344B3D]">Monthly revenue</h3>
            <p className="mt-1 text-sm text-[#92988B]">
              Revenue from delivered orders over the last six months.
            </p>
          </div>

          {loading ? (
            <EmptyState message="Loading revenue analytics..." />
          ) : (
            <div className="flex h-56 items-end justify-around gap-3 border-b border-[#E6E9DE] pb-2">
              {chartMonths.map((month) => (
                <div
                  key={`${month.year}-${month.month}`}
                  className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                >
                  <span className="max-w-full truncate text-center text-[10px] font-medium text-[#858B7D] sm:text-xs">
                    {formatCurrency(month.revenue)}
                  </span>
                  <div className="flex h-36 w-full max-w-12 items-end overflow-hidden rounded-t-lg bg-[#F0F3EA]">
                    <div
                      className="w-full rounded-t-lg bg-[#8CA184] transition-all duration-500"
                      style={{
                        height: `${
                          month.revenue > 0
                            ? Math.max((month.revenue / maxRevenue) * 100, 4)
                            : 0
                        }%`,
                      }}
                      title={`${month.label}: ${formatCurrency(month.revenue)}`}
                    />
                  </div>
                  <span className="text-xs font-semibold text-[#687663]">
                    {month.label}
                  </span>
                </div>
              ))}
            </div>
          )}

          <p className="mt-4 text-xs text-[#A0A396]">
            Values are based on backend analytics. Months without delivered
            orders show zero revenue.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6E9DE] bg-[#FFFEFA] p-5 shadow-sm sm:p-6">
          <div className="mb-6">
            <h3 className="font-bold text-[#344B3D]">Order status overview</h3>
            <p className="mt-1 text-sm text-[#92988B]">
              Order distribution by status.
            </p>
          </div>

          {loading ? (
            <EmptyState message="Loading order analytics..." />
          ) : (
            <>
              <div className="grid grid-cols-1 items-center gap-8 py-3 md:grid-cols-2 md:gap-6">
                <div className="flex flex-col items-center">
                  <div
                    className="relative flex h-48 w-48 items-center justify-center rounded-full sm:h-52 sm:w-52"
                    style={{ background: donutGradient }}
                    role="img"
                    aria-label={`Order status donut chart showing ${totalStatusOrders} total orders`}
                  >
                    <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full border border-[#E6E9DE] bg-[#FFFEFA] shadow-inner">
                      <span className="text-xs font-medium text-[#92988B]">
                        Total orders
                      </span>
                      <span className="mt-1 text-3xl font-bold text-[#344B3D]">
                        {totalStatusOrders}
                      </span>
                      <span className="mt-1 text-[10px] text-[#92988B]">
                        All statuses
                      </span>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-[#92988B]">
                    Order distribution
                  </p>
                </div>

                <div className="w-full min-w-0 rounded-2xl border border-[#ECEDE5] bg-[#FBFCF8] p-4 sm:p-5">
                  <div className="mb-5 flex items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-[#344B3D]">
                        Status breakdown
                      </h4>
                      <p className="mt-1 text-xs text-[#92988B]">
                        Orders by status
                      </p>
                    </div>
                    <span className="rounded-lg bg-[#E8EEE3] px-2.5 py-1.5 text-xs font-bold text-[#587151]">
                      {totalStatusOrders} total
                    </span>
                  </div>

                  <div className="space-y-5">
                    {donutSegments.map((item) => {
                      const barWidth =
                        totalStatusOrders > 0
                          ? (item.count / maxStatusCount) * 100
                          : 0;

                      return (
                        <div key={item.status}>
                          <div className="mb-2 flex items-center justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: item.color }}
                              />
                              <span className="truncate text-xs font-semibold text-[#52604F] sm:text-sm">
                                {item.status}
                              </span>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              <span className="text-sm font-bold text-[#344B3D]">
                                {item.count}
                              </span>
                              <span className="w-12 text-right text-xs text-[#92988B]">
                                {item.percentage.toFixed(1)}%
                              </span>
                            </div>
                          </div>

                          <div
                            className="h-3 w-full overflow-hidden rounded-full bg-[#E9EDE4]"
                            role="progressbar"
                            aria-label={`${item.status} orders`}
                            aria-valuemin={0}
                            aria-valuemax={maxStatusCount}
                            aria-valuenow={item.count}
                          >
                            <div
                              className="h-full rounded-full transition-all duration-700 ease-out"
                              style={{
                                width: `${barWidth}%`,
                                minWidth: item.count > 0 ? '4px' : '0',
                                backgroundColor: item.color,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {totalStatusOrders === 0 && (
                    <p className="mt-4 text-center text-xs text-[#92988B]">
                      No order status data is available yet.
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {donutSegments.map((item) => (
                  <div
                    key={item.status}
                    className="rounded-xl border border-[#ECEDE5] bg-white p-3"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate text-xs font-medium text-[#858B7D]">
                        {item.status}
                      </span>
                    </div>
                    <p className="mt-2 text-xl font-bold text-[#344B3D]">
                      {item.count}
                    </p>
                    <p className="mt-1 text-xs text-[#92988B]">
                      {item.percentage.toFixed(1)}% of orders
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}

          <Link
            to="/admin/orders"
            className="mt-6 inline-flex text-sm font-semibold text-[#526B50] hover:underline"
          >
            Manage all orders →
          </Link>
        </div>
      </section>

      <section>
        <SectionHeading
          title="Recent orders"
          description={`Showing ${Math.min(visibleOrders, recentOrders.length)} of ${recentOrders.length} orders. Latest orders appear first.`}
          link="/admin/orders"
          linkText="View all orders"
        />

        <div className="overflow-hidden rounded-2xl border border-[#E6E9DE] bg-[#FFFEFA] shadow-sm">
          {loading ? (
            <EmptyState message="Loading recent orders..." />
          ) : recentOrders.length === 0 ? (
            <EmptyState message="No orders to show yet. New customer orders will appear here." />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left">
                  <thead className="bg-[#F7F8F2]">
                    <tr>
                      {['Customer', 'Date', 'Amount', 'Status'].map((heading) => (
                        <th
                          key={heading}
                          className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#92988B]"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEDE5]">
                    {recentOrders.slice(0, visibleOrders).map((order, index) => (
                      <tr
                        key={order._id || order.id || index}
                        className="transition hover:bg-[#FAFAF6]"
                      >
                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold text-[#465342]">
                            {getCustomerName(order)}
                          </p>
                          <p className="mt-1 text-xs text-[#A0A396]">
                            #{String(order._id || '').slice(-6).toUpperCase()}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-sm text-[#858B7D]">
                          {formatDate(order.createdAt)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-[#465342]">
                          {formatCurrency(getOrderAmount(order))}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                              statusColors[order.status] ||
                              'bg-[#EEF1E8] text-[#607454]'
                            }`}
                          >
                            {order.status || 'Pending'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ViewMoreButton
                visibleCount={Math.min(visibleOrders, recentOrders.length)}
                totalCount={recentOrders.length}
                onClick={() =>
                  setVisibleOrders((count) => count + PREVIEW_LIMIT)
                }
                itemName="orders"
              />

              <ViewAllFooter
                count={recentOrders.length}
                itemName="orders"
                link="/admin/orders"
                linkText="Manage all orders"
              />
            </>
          )}
        </div>
      </section>

      <section>
        <SectionHeading
          title="Products"
          description={`Showing ${Math.min(visibleProducts, products.length)} of ${products.length} active products.`}
          link="/admin/products"
          linkText="View all products"
        />

        <div className="overflow-hidden rounded-2xl border border-[#E6E9DE] bg-[#FFFEFA] shadow-sm">
          {loading ? (
            <EmptyState message="Loading products..." />
          ) : products.length === 0 ? (
            <EmptyState message="No active products found." />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left">
                  <thead className="bg-[#F7F8F2]">
                    <tr>
                      {['Product', 'Category', 'Price', 'Stock'].map((heading) => (
                        <th
                          key={heading}
                          className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#92988B]"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEDE5]">
                    {products.slice(0, visibleProducts).map((product, index) => (
                      <tr
                        key={product._id || product.id || index}
                        className="transition hover:bg-[#FAFAF6]"
                      >
                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold text-[#465342]">
                            {getProductName(product)}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-sm text-[#858B7D]">
                          {product.category || '—'}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-[#465342]">
                          {formatCurrency(product.price)}
                        </td>
                        <td className="px-5 py-4 text-sm text-[#858B7D]">
                          {Number(product.stock ?? 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ViewMoreButton
                visibleCount={Math.min(visibleProducts, products.length)}
                totalCount={products.length}
                onClick={() =>
                  setVisibleProducts((count) => count + PREVIEW_LIMIT)
                }
                itemName="products"
              />

              <ViewAllFooter
                count={products.length}
                itemName="products"
                link="/admin/products"
                linkText="Manage all products"
              />
            </>
          )}
        </div>
      </section>

      <section>
        <SectionHeading
          title="Customers"
          description={`Showing ${Math.min(visibleUsers, users.length)} of ${users.length} registered customers.`}
          link="/admin/users"
          linkText="View all customers"
        />

        <div className="overflow-hidden rounded-2xl border border-[#E6E9DE] bg-[#FFFEFA] shadow-sm">
          {loading ? (
            <EmptyState message="Loading customers..." />
          ) : users.length === 0 ? (
            <EmptyState message="No registered customers found." />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left">
                  <thead className="bg-[#F7F8F2]">
                    <tr>
                      {['Customer', 'Email', 'Role', 'Joined'].map((heading) => (
                        <th
                          key={heading}
                          className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#92988B]"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEDE5]">
                    {users.slice(0, visibleUsers).map((user, index) => (
                      <tr
                        key={user._id || user.id || index}
                        className="transition hover:bg-[#FAFAF6]"
                      >
                        <td className="px-5 py-4 text-sm font-semibold text-[#465342]">
                          {getUserName(user)}
                        </td>
                        <td className="px-5 py-4 text-sm text-[#858B7D]">
                          {user.email || '—'}
                        </td>
                        <td className="px-5 py-4">
                          <span className="inline-flex rounded-full bg-[#E8EEE3] px-3 py-1 text-xs font-semibold capitalize text-[#587151]">
                            {user.role || 'user'}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-sm text-[#858B7D]">
                          {formatDate(user.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ViewMoreButton
                visibleCount={Math.min(visibleUsers, users.length)}
                totalCount={users.length}
                onClick={() =>
                  setVisibleUsers((count) => count + PREVIEW_LIMIT)
                }
                itemName="customers"
              />

              <ViewAllFooter
                count={users.length}
                itemName="customers"
                link="/admin/users"
                linkText="Manage all customers"
              />
            </>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-[#E6E9DE] bg-[#FFFEFA] p-5 shadow-sm sm:p-6">
        <h3 className="font-bold text-[#344B3D]">Quick actions</h3>
        <p className="mt-1 text-sm text-[#92988B]">
          Common tasks, right at your fingertips.
        </p>

        <div className="mt-6 grid gap-3 md:grid-cols-3">
          <Link
            to="/admin/products/new"
            className="flex items-center gap-4 rounded-xl border border-[#E6E9DE] p-4 transition hover:border-[#C6D3BD] hover:bg-[#F6F8F1]"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8EEE3] text-xl text-[#587151]">
              +
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-[#465342]">
                Add a product
              </span>
              <span className="mt-1 block text-xs text-[#92988B]">
                Add a new item to your store.
              </span>
            </span>
            <span className="text-lg text-[#8D9785]">→</span>
          </Link>

          <Link
            to="/admin/orders"
            className="flex items-center gap-4 rounded-xl border border-[#E6E9DE] p-4 transition hover:border-[#D9C7B7] hover:bg-[#FBF5EF]"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F7E9DD] text-xl text-[#A76F4E]">
              ▤
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-[#465342]">
                Manage orders
              </span>
              <span className="mt-1 block text-xs text-[#92988B]">
                Review customer purchases.
              </span>
            </span>
            <span className="text-lg text-[#8D9785]">→</span>
          </Link>

          <Link
            to="/admin/users"
            className="flex items-center gap-4 rounded-xl border border-[#E6E9DE] p-4 transition hover:border-[#C8D7E3] hover:bg-[#F1F6FA]"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E6EDF3] text-xl text-[#607D97]">
              ♧
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-[#465342]">
                View customers
              </span>
              <span className="mt-1 block text-xs text-[#92988B]">
                Explore registered accounts.
              </span>
            </span>
            <span className="text-lg text-[#8D9785]">→</span>
          </Link>
        </div>

        <div className="mt-6 rounded-xl bg-[#F3F5ED] p-4">
          <p className="text-sm font-semibold text-[#52664E]">
            A little reminder
          </p>
          <p className="mt-2 text-xs leading-5 text-[#858B7D]">
            Keep product stock and order statuses up to date for a smoother
            shopping experience.
          </p>
        </div>
      </section>

      <footer className="pb-2 text-center text-xs text-[#A0A396]">
        Bellaby Admin · Thoughtful care for every little one.
      </footer>
    </div>
  );
}