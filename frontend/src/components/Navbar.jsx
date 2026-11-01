
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import axiosInstance from '../api/axiosInstance';

function Navbar() {
  const navigate = useNavigate();
  const { token, user, isAuthenticated, logout } = useAuth();

  const [cartCount, setCartCount] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [failedImage, setFailedImage] = useState({
    url: '',
    failed: false,
  });

  // Remember the image visibility preference after refresh
  const [hideProfileImage, setHideProfileImage] = useState(
    () => localStorage.getItem('bellabyHideProfileImage') === 'true'
  );

  const dropdownRef = useRef(null);

  const isLoggedIn = Boolean(isAuthenticated && token && user);

  const userName =
    typeof user === 'string'
      ? user
      : user?.name || user?.username || user?.fullName || '';

  const firstLetter = userName.trim()
    ? userName.trim().charAt(0).toUpperCase()
    : '?';

  // Use thumbnail first, then original image
  const profileImage =
    typeof user === 'object' && user !== null
      ? user?.profileImageThumbnail ||
        user?.profileImage ||
        user?.profilePicture ||
        user?.avatar ||
        ''
      : '';

  const apiBaseURL =
    import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  const backendURL = apiBaseURL.replace(/\/api\/?$/, '');

  const profileImageURL = profileImage
    ? profileImage.startsWith('http')
      ? profileImage
      : `${backendURL}${profileImage.startsWith('/') ? '' : '/'}${profileImage}`
    : '';

  const userEmail = typeof user === 'object' ? user?.email || '' : '';

  // Show image only if it is not hidden and has not failed
  const showProfileImage =
    profileImageURL &&
    !hideProfileImage &&
    !(failedImage.url === profileImageURL && failedImage.failed);

  useEffect(() => {
    let cancelled = false;

    const loadCartCount = async () => {
      if (!isLoggedIn) {
        setCartCount(0);
        return;
      }

      try {
        const response = await axiosInstance.get('/cart');
        const data = response.data;
        const cart = data?.cart || data?.data?.cart || data?.data || data;

        const items =
          cart?.items ||
          cart?.cartItems ||
          cart?.products ||
          data?.items ||
          data?.cartItems ||
          [];

        const count = Array.isArray(items)
          ? items.reduce(
              (total, item) => total + Number(item.quantity || 1),
              0
            )
          : 0;

        if (!cancelled) {
          setCartCount(count);
        }
      } catch (error) {
        console.error('Failed to fetch cart count:', error);
      }
    };

    const handleCartUpdate = () => {
      loadCartCount();
    };

    window.addEventListener('cartUpdated', handleCartUpdate);
    loadCartCount();

    return () => {
      cancelled = true;
      window.removeEventListener('cartUpdated', handleCartUpdate);
    };
  }, [isLoggedIn, token]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleImageError = () => {
    setFailedImage({
      url: profileImageURL,
      failed: true,
    });
  };

  // Hide or show the profile image
  const handleToggleProfileImage = () => {
    const newValue = !hideProfileImage;

    setHideProfileImage(newValue);
    localStorage.setItem('bellabyHideProfileImage', String(newValue));
  };

  const handleLogout = () => {
    setDropdownOpen(false);
    setCartCount(0);
    logout();
    navigate('/login', { replace: true });
  };

  const menuItems = [
    { label: 'Cart', path: '/cart', icon: 'cart', badge: true },
    { label: 'Wishlist', path: '/wishlist', icon: 'heart' },
    { label: 'User Details', path: '/account', icon: 'user-round' },
    { label: 'My Orders', path: '/my-orders', icon: 'package' },
    { label: 'Home', path: '/', icon: 'house' },
  ];

  const renderMenuIcon = (icon) => {
    const icons = {
      'user-round': (
        <>
          <circle cx="12" cy="8" r="4" />
          <path d="M5 21a7 7 0 0 1 14 0" />
        </>
      ),
      package: (
        <>
          <path d="m12 3 9 5-9 5-9-5 9-5Z" />
          <path d="M3 8v9l9 5 9-5V8" />
          <path d="M12 13v9" />
        </>
      ),
      heart: (
        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
      ),
      house: (
        <>
          <path d="m3 10 9-7 9 7" />
          <path d="M5 9v12h14V9" />
          <path d="M9 21v-7h6v7" />
        </>
      ),
      cart: (
        <>
          <circle cx="9" cy="21" r="1" />
          <circle cx="20" cy="21" r="1" />
          <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
        </>
      ),
    };

    return (
      <svg
        width="19"
        height="19"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {icons[icon]}
      </svg>
    );
  };

  const renderProfileImage = (sizeClass) => {
    if (showProfileImage) {
      return (
        <img
          key={profileImageURL}
          src={profileImageURL}
          alt="Profile"
          loading="lazy"
          className={`${sizeClass} object-cover`}
          onError={handleImageError}
        />
      );
    }

    return (
      <span className="flex h-full w-full items-center justify-center">
        {firstLetter}
      </span>
    );
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-pink-100 bg-[#FFFDF9] px-4 py-4 shadow-sm sm:px-6">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        <Link
          to="/"
          className="shrink-0 text-2xl font-bold tracking-tight text-[#D97991] sm:text-3xl"
        >
          Bellaby<span className="text-[#91C9B7]">.</span>
        </Link>

        <div className="flex shrink-0 items-center gap-3 sm:gap-5">
          {isLoggedIn ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen((open) => !open)}
                aria-label="Open profile menu"
                aria-expanded={dropdownOpen}
                title={userName || 'My Account'}
                className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 border-pink-200 bg-[#FFF0F4] text-lg font-bold text-[#B85F7B] transition hover:border-[#D97991] hover:bg-pink-100 focus:outline-none focus:ring-4 focus:ring-pink-100"
              >
                {renderProfileImage('h-full w-full')}
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 top-[calc(100%+12px)] z-[60] w-64 overflow-hidden rounded-2xl border border-[#F2DDE5] bg-white shadow-[0_14px_40px_rgba(120,75,95,0.18)] sm:w-72">
                  <div className="bg-gradient-to-r from-[#FFF0F4] to-[#F0FAF5] p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-pink-200 bg-white text-lg font-bold text-[#B85F7B]">
                        {renderProfileImage('h-full w-full')}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#67475D]">
                          {userName || 'Welcome'}
                        </p>
                        <p className="truncate text-sm text-[#9B8794]">
                          {userEmail || 'Your Bellaby account'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-2">
                    {menuItems.map((item) => (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-[#65545D] transition hover:bg-[#FFF0F4] hover:text-[#C76580]"
                      >
                        {renderMenuIcon(item.icon)}
                        <span className="flex-1">{item.label}</span>

                        {item.badge && cartCount > 0 && (
                          <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#D97991] px-1.5 text-xs font-semibold text-white">
                            {cartCount}
                          </span>
                        )}
                      </Link>
                    ))}

                    {profileImageURL && (
                      <button
                        type="button"
                        onClick={handleToggleProfileImage}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-[#65545D] transition hover:bg-[#FFF0F4] hover:text-[#C76580]"
                      >
                        <svg
                          width="19"
                          height="19"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          {hideProfileImage ? (
                            <>
                              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                              <circle cx="12" cy="12" r="3" />
                            </>
                          ) : (
                            <>
                              <path d="m3 3 18 18" />
                              <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                              <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a15.7 15.7 0 0 1-3.1 3.8" />
                              <path d="M6.2 6.2C3.5 8 2 12 2 12s3.5 7 10 7c1.1 0 2.1-.2 3-.5" />
                            </>
                          )}
                        </svg>

                        <span>
                          {hideProfileImage
                            ? 'Show Profile Photo'
                            : 'Hide Profile Photo'}
                        </span>
                      </button>
                    )}

                    <div className="my-2 border-t border-[#F4E8ED]" />

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-[#C76580] transition hover:bg-[#FFF0F4]"
                    >
                      <svg
                        width="19"
                        height="19"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M10 17l5-5-5-5" />
                        <path d="M15 12H3" />
                        <path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" />
                      </svg>
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="rounded-full border border-pink-200 px-4 py-2 text-sm font-medium text-[#9C6478] transition hover:bg-pink-50"
            >
              Login
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
