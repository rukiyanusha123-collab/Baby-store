import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';

const navigation = [
  {
    name: 'Overview',
    path: '/admin',
    icon: '◫',
    end: true,
  },
  {
    name: 'Products',
    path: '/admin/products',
    icon: '◇',
  },
  {
    name: 'Orders',
    path: '/admin/orders',
    icon: '▤',
  },
  {
    name: 'Customers',
    path: '/admin/users',
    icon: '♧',
  },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F7F6F0] text-[#293B32] lg:flex">
      <aside className="flex w-full flex-col border-b border-[#E5E7DD] bg-[#FFFEFA] lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between border-b border-[#ECEDE5] px-6 py-6">
          <div>
            <p className="text-xl font-bold tracking-tight text-[#344B3D]">
              Bellaby<span className="text-[#B9785D]">.</span>
            </p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#92998C]">
              Store administration
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8EEE4] text-lg text-[#506B53]">
            ♧
          </span>
        </div>

        <div className="px-5 py-6">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#A0A396]">
            Workspace
          </p>

          <nav className="flex gap-2 overflow-x-auto lg:flex-col">
            {navigation.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                    isActive
                      ? 'bg-[#E7EDE2] text-[#344F3A] shadow-sm'
                      : 'text-[#777F73] hover:bg-[#F3F4ED] hover:text-[#344F3A]'
                  }`
                }
              >
                <span className="flex h-6 w-6 items-center justify-center text-lg">
                  {item.icon}
                </span>
                {item.name}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="mt-auto hidden p-5 lg:block">
          <div className="rounded-2xl border border-[#E6E9DE] bg-[#F5F6EF] p-4">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#E3EBDD] text-lg">
              ✳
            </div>
            <p className="text-sm font-semibold text-[#425541]">
              Made with care
            </p>
            <p className="mt-1 text-xs leading-5 text-[#899181]">
              Little essentials, thoughtful service, happier families.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-4 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#9B6653] transition hover:bg-[#F9EDE7]"
          >
            <span className="text-lg">↪</span>
            Sign out
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1 lg:ml-64">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#E5E7DD] bg-[#FFFEFA]/95 px-5 py-4 backdrop-blur-md sm:px-8">
          <div>
            <p className="text-xs font-medium text-[#92998C]">
              BellaBaby / Admin
            </p>
            <h1 className="mt-1 text-lg font-bold text-[#344B3D] sm:text-xl">
              Store workspace
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-[#344B3D]">
                {user?.name || 'Administrator'}
              </p>
              <p className="mt-0.5 text-xs text-[#92998C]">Store Admin</p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#DCE4D6] bg-[#EAF0E5] font-semibold text-[#4C654B]">
              {(user?.name || 'A').charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="min-h-[calc(100vh-73px)] p-5 sm:p-8">
          <Outlet />
        </main>

        <div className="border-t border-[#E5E7DD] px-5 py-4 text-center text-xs text-[#969B8E] sm:px-8 lg:hidden">
          <button
            type="button"
            onClick={handleLogout}
            className="font-semibold text-[#9B6653] hover:underline"
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}