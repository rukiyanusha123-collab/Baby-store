
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosInstance from '../api/axiosInstance';

const REFRESH_INTERVAL = 15000;
const ITEMS_PER_PAGE = 10;

const getUserList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.users)) return data.users;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);

  const loadUsers = useCallback(async (signal) => {
    try {
      const response = await axiosInstance.get('/users', { signal });

      if (signal?.aborted) return;

      setUsers(getUserList(response.data));
      setError('');
    } catch (err) {
      if (!signal?.aborted && err.code !== 'ERR_CANCELED') {
        setError(
          err.response?.data?.message ||
            'Unable to load customers. Please check the backend API.'
        );
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const timeoutId = setTimeout(() => {
      loadUsers(controller.signal);
    }, 0);

    const intervalId = setInterval(() => {
      loadUsers(controller.signal);
    }, REFRESH_INTERVAL);

    return () => {
      clearTimeout(timeoutId);
      clearInterval(intervalId);
      controller.abort();
    };
  }, [loadUsers]);

  const filteredUsers = users.filter((user) => {
    const searchText = search.trim().toLowerCase();

    return (
      String(user.name || '').toLowerCase().includes(searchText) ||
      String(user.email || '').toLowerCase().includes(searchText) ||
      String(user.role || 'user').toLowerCase().includes(searchText)
    );
  });

  const visibleUsers = filteredUsers.slice(0, visibleCount);

  const customers = users.filter(
    (user) => String(user.role || 'user').toLowerCase() !== 'admin'
  );

  const adminCount = users.filter(
    (user) => String(user.role || 'user').toLowerCase() === 'admin'
  ).length;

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

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#a66f5b]">
            Customer Management
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#304536]">
            Customers
          </h1>
          <p className="mt-2 text-sm text-[#758075]">
            Manage and review your store customers.
          </p>
          <p className="mt-1 text-xs text-[#92988B]">
            Customer data refreshes automatically every 15 seconds.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              loadUsers();
            }}
            disabled={loading}
            className="rounded-xl bg-[#718b70] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5e775e] disabled:opacity-60"
          >
            {loading ? 'Loading...' : 'Refresh'}
          </button>
          <Link
            to="/admin"
            className="rounded-xl border border-[#dce3d8] bg-white px-4 py-2.5 text-sm font-medium text-[#526653] transition hover:bg-[#f1f4ed]"
          >
            ← Dashboard
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#e5e9df] bg-white p-5">
          <p className="text-sm text-[#758075]">Total Customers</p>
          <p className="mt-3 text-3xl font-semibold text-[#304536]">
            {loading ? '—' : customers.length}
          </p>
        </div>

        <div className="rounded-2xl border border-[#e5e9df] bg-white p-5">
          <p className="text-sm text-[#758075]">Admin Accounts</p>
          <p className="mt-3 text-3xl font-semibold text-[#a66f5b]">
            {loading ? '—' : adminCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#e5e9df] bg-white p-5">
          <p className="text-sm text-[#758075]">Matching Results</p>
          <p className="mt-3 text-3xl font-semibold text-[#718b70]">
            {loading ? '—' : filteredUsers.length}
          </p>
        </div>
      </div>

      <div className="rounded-3xl border border-[#e5e9df] bg-white p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold text-[#304536]">
            Customer Directory
          </h2>
          <p className="mt-1 text-sm text-[#758075]">
            Search by name, email, or account role.
          </p>
        </div>

        <div className="mt-5">
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setVisibleCount(ITEMS_PER_PAGE);
            }}
            placeholder="Search customers..."
            aria-label="Search customers"
            className="w-full rounded-xl border border-[#dce3d8] bg-[#fafbf8] px-4 py-3 text-sm text-[#344638] outline-none transition focus:border-[#7b9679] focus:ring-2 focus:ring-[#7b9679]/20 sm:max-w-md"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <p>{error}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                loadUsers();
              }}
              className="mt-2 font-semibold underline underline-offset-2"
            >
              Try again
            </button>
            <p className="mt-2 text-xs">
              Ensure the backend GET /api/users route permits admin access.
            </p>
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center text-sm text-[#758075]">
            Loading customers...
          </div>
        ) : !error && filteredUsers.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-base font-semibold text-[#425545]">
              No customers found
            </p>
            <p className="mt-2 text-sm text-[#758075]">
              Try another search term.
            </p>
          </div>
        ) : (
          !error && (
            <>
              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[650px] text-left">
                  <thead>
                    <tr className="border-b border-[#edf0e9] text-xs uppercase tracking-wider text-[#879083]">
                      <th className="px-4 py-4 font-semibold">Customer</th>
                      <th className="px-4 py-4 font-semibold">Email</th>
                      <th className="px-4 py-4 font-semibold">Role</th>
                      <th className="px-4 py-4 font-semibold">Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleUsers.map((user) => (
                      <tr
                        key={user._id}
                        className="border-b border-[#f0f2ec] transition hover:bg-[#fafbf8]"
                      >
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e8eee3] text-sm font-semibold text-[#526b52]">
                              {(user.name || user.email || '?')
                                .charAt(0)
                                .toUpperCase()}
                            </div>
                            <span className="font-medium text-[#344638]">
                              {user.name || 'Unnamed User'}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-sm text-[#657568]">
                          {user.email || '—'}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                              String(user.role || 'user').toLowerCase() === 'admin'
                                ? 'bg-[#f7e9df] text-[#9b654d]'
                                : 'bg-[#e8eee3] text-[#526b52]'
                            }`}
                          >
                            {user.role || 'user'}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-sm text-[#657568]">
                          {formatDate(user.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-6 flex flex-col items-center gap-3 border-t border-[#edf0e9] pt-5">
                <p className="text-sm text-[#758075]">
                  Showing {visibleUsers.length} of {filteredUsers.length} results
                </p>

                {visibleCount < filteredUsers.length && (
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleCount((current) =>
                        Math.min(
                          current + ITEMS_PER_PAGE,
                          filteredUsers.length
                        )
                      )
                    }
                    className="rounded-xl bg-[#718b70] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#5e775e]"
                  >
                    View More Customers
                  </button>
                )}
              </div>
            </>
          )
        )}
      </div>
    </div>
  );
}

export default AdminUsers;
