import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await login(email, password);
      const loggedInUser = response.user;

      if (!loggedInUser) {
        setError('Login successful, but user details were not received.');
        return;
      }

      if (loggedInUser.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Login failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#FFF7F5] px-4 py-8 sm:px-6">
      <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-[#FFDDE7] opacity-70 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-[#D9F4E8] opacity-70 blur-3xl" />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-white bg-white/90 shadow-[0_24px_80px_rgba(190,125,150,0.16)] md:min-h-[620px] md:grid-cols-2">
        <section className="flex items-center justify-center bg-white px-6 py-10 sm:px-12 md:px-14">
          <div className="w-full max-w-sm">
            <div className="mb-8">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#C47792]">
                Welcome back
              </p>
              <h2 className="mt-3 font-serif text-4xl text-[#67475D] sm:text-5xl">
                Sign in
              </h2>
              <p className="mt-4 text-sm leading-6 text-[#9B8794]">
                Your little one's favourites are waiting for you.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-[#76536B]"
                >
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  className="w-full rounded-xl border border-[#F0DCE4] bg-[#FFFAFB] px-4 py-3.5 text-sm text-[#67475D] outline-none transition placeholder:text-[#C0AAB6] focus:border-[#D88BA7] focus:bg-white focus:ring-4 focus:ring-[#FCE8EF]"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-[#76536B]"
                >
                  Password
                </label>

                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    className="w-full rounded-xl border border-[#F0DCE4] bg-[#FFFAFB] px-4 py-3.5 pr-16 text-sm text-[#67475D] outline-none transition placeholder:text-[#C0AAB6] focus:border-[#D88BA7] focus:bg-white focus:ring-4 focus:ring-[#FCE8EF]"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-4 text-xs font-semibold text-[#C47792] hover:text-[#9F5876]"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-[#D88BA7] to-[#C47792] py-3.5 text-sm font-semibold text-white shadow-md shadow-[#D88BA7]/20 transition hover:-translate-y-0.5 hover:from-[#CA7896] hover:to-[#B76786] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <p className="mt-7 text-center text-sm text-[#9B8794]">
              New to Bellaby?{' '}
              <Link
                to="/register"
                className="font-semibold text-[#C47792] hover:underline"
              >
                Create an account
              </Link>
            </p>

            <div className="mt-8 border-t border-[#F4E8ED] pt-5 text-center">
              <p className="text-xs leading-5 text-[#B09CA8]">
                A softer little world for your family.
              </p>
            </div>
          </div>
        </section>

        <section className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#FFE4EC] via-[#FFF0E8] to-[#DDF7EC] p-8 sm:p-12 md:p-14">
          <div className="pointer-events-none absolute -right-16 top-16 h-48 w-48 rounded-full border-[24px] border-white/30" />
          <div className="pointer-events-none absolute -bottom-16 -left-10 h-56 w-56 rounded-full bg-[#F8C9DA]/40" />
          <div className="pointer-events-none absolute right-12 top-1/2 h-20 w-20 rounded-full bg-[#FFF9D8]/80 blur-sm" />

          <div className="relative z-10">
            <Link
              to="/"
              className="text-xl font-bold tracking-tight text-[#76536B]"
            >
              Bellaby<span className="text-[#D67F9B">.</span>
            </Link>

            <div className="mt-16 max-w-sm sm:mt-20">
              <span className="inline-flex rounded-full border border-white/80 bg-white/60 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#B56E8A]">
                Made for little moments
              </span>

              <h1 className="mt-6 font-serif text-4xl leading-tight text-[#67475D] sm:text-5xl">
                Little things,
                <br />
                <span className="italic text-[#C47792]">big love.</span>
              </h1>

              <p className="mt-5 max-w-xs text-sm leading-7 text-[#8F7283] sm:text-base">
                Everyday essentials, chosen with care for your little one's
                growing world.
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-14">
            <div className="mb-5 flex items-center gap-2">
              <span className="h-2 w-8 rounded-full bg-[#D88BA7]" />
              <span className="h-2 w-2 rounded-full bg-white" />
              <span className="h-2 w-2 rounded-full bg-[#B9E7D4]" />
            </div>

            <p className="font-serif text-lg text-[#76536B]">
              A little care in every choice.
            </p>
            <p className="mt-2 text-xs text-[#9C8191]">
              Thoughtfully picked for growing families.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}