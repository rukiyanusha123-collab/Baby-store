import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const data = await register(name, email, password);
      setSuccess(data.message || 'Account created successfully!');
      setTimeout(() => navigate('/login'), 1200);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FFF9F3] px-4 py-8">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl shadow-[#E9C8D5]/30 md:grid-cols-2">
        {/* Welcome section */}
        <section className="relative flex min-h-[500px] flex-col justify-center overflow-hidden bg-gradient-to-br from-[#FFE8EF] via-[#FFF4E8] to-[#E0F3E8] p-8 md:p-12">
          <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-white/50" />
          <div className="absolute -bottom-16 -left-10 h-48 w-48 rounded-full bg-[#F9C9DC]/40" />
          <div className="absolute right-10 top-28 h-3 w-3 rounded-full bg-[#D986A6]/50" />
          <div className="absolute right-24 top-40 h-2 w-2 rounded-full bg-[#A8D8BD]" />

          <div className="relative z-10">
            <span className="inline-flex rounded-full bg-white/80 px-4 py-2 text-sm font-semibold text-[#A65D7A] shadow-sm">
              Thoughtfully chosen for little ones
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-[#624653] md:text-5xl">
              Little things,
              <br />
              big love.
            </h1>
            <p className="mt-4 max-w-sm leading-7 text-[#806B75]">
              Discover lovely essentials for your little one, chosen with comfort, care and love.
            </p>

            {/* Custom baby-themed illustrations using CSS */}
            <div className="mt-8 flex items-center gap-4">
              {/* Pastel baby romper */}
              <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-white/80 bg-white/80 shadow-md shadow-[#E9C8D5]/20 transition duration-300 hover:-translate-y-1">
                <div className="relative h-14 w-12">
                  <div className="absolute left-3 top-0 h-4 w-6 rounded-t-lg border-2 border-[#C97996] bg-[#F5C4D3]" />
                  <div className="absolute left-1 top-3 h-9 w-10 rounded-b-xl rounded-t-md bg-[#E8A0B4]" />
                  <div className="absolute -left-1 top-5 h-4 w-3 rounded-full bg-[#E8A0B4]" />
                  <div className="absolute -right-1 top-5 h-4 w-3 rounded-full bg-[#E8A0B4]" />
                  <div className="absolute left-3 top-10 h-3 w-3 rounded-full bg-[#FFF1F5]" />
                  <div className="absolute left-6 top-10 h-3 w-3 rounded-full bg-[#FFF1F5]" />
                </div>
              </div>

              {/* Stacked baby blocks */}
              <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-white/80 bg-white/80 shadow-md shadow-[#E9C8D5]/20 transition duration-300 hover:-translate-y-1">
                <div className="relative h-14 w-14">
                  <div className="absolute left-1 top-1 flex h-7 w-7 items-center justify-center rounded-lg bg-[#C9E9D5] shadow-sm">
                    <div className="h-2 w-2 rounded-full bg-white/90" />
                  </div>
                  <div className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-lg bg-[#F5C6D5] shadow-sm">
                    <div className="h-2 w-2 rounded-full bg-white/90" />
                  </div>
                </div>
              </div>

              {/* Pastel baby rattle */}
              <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-white/80 bg-white/80 shadow-md shadow-[#E9C8D5]/20 transition duration-300 hover:-translate-y-1">
                <div className="relative h-14 w-12">
                  <div className="absolute left-2 top-0 h-9 w-9 rounded-full border-[5px] border-[#B9DFC9] bg-[#E0F3E8]" />
                  <div className="absolute left-5 top-8 h-5 w-3 rounded-b-md bg-[#D986A6]" />
                  <div className="absolute left-4 top-11 h-3 w-5 rounded-full bg-[#D986A6]" />
                  <div className="absolute left-5 top-3 h-3 w-3 rounded-full bg-white/80" />
                </div>
              </div>
            </div>

            <p className="mt-7 text-sm font-medium tracking-wide text-[#806B75]">
              Comfort in every little detail.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <span className="rounded-full border border-white/80 bg-white/70 px-3 py-2 text-xs font-medium text-[#806B75]">
                Gentle comfort
              </span>
              <span className="rounded-full border border-white/80 bg-white/70 px-3 py-2 text-xs font-medium text-[#806B75]">
                Everyday essentials
              </span>
            </div>
          </div>
        </section>

        {/* Registration form */}
        <section className="p-7 sm:p-10 md:p-12">
          <div className="mb-7">
            <p className="text-sm font-bold uppercase tracking-widest text-[#C47C99]">
              Welcome to our little world
            </p>
            <h2 className="mt-3 text-3xl font-extrabold text-[#624653]">
              Create account
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#8D7A82]">
              Sign up to explore everything your baby needs.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="name" className="mb-2 block text-sm font-semibold text-[#624653]">
                Full name
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                autoComplete="name"
                required
                className="w-full rounded-xl border border-[#EADBE1] bg-[#FFFCFD] px-4 py-3.5 text-[#624653] outline-none transition placeholder:text-[#B6A5AC] focus:border-[#D99AB3] focus:ring-4 focus:ring-[#FBE8EF]"
              />
            </div>

            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-semibold text-[#624653]">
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
                className="w-full rounded-xl border border-[#EADBE1] bg-[#FFFCFD] px-4 py-3.5 text-[#624653] outline-none transition placeholder:text-[#B6A5AC] focus:border-[#D99AB3] focus:ring-4 focus:ring-[#FBE8EF]"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-semibold text-[#624653]">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a password"
                autoComplete="new-password"
                minLength={6}
                required
                className="w-full rounded-xl border border-[#EADBE1] bg-[#FFFCFD] px-4 py-3.5 text-[#624653] outline-none transition placeholder:text-[#B6A5AC] focus:border-[#D99AB3] focus:ring-4 focus:ring-[#FBE8EF]"
              />
            </div>

            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            )}
            {success && (
              <p role="status" className="rounded-xl bg-[#E5F7EC] px-4 py-3 text-sm text-[#28734B]">
                {success}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#D986A6] px-4 py-3.5 font-bold text-white shadow-md shadow-[#E9C8D5]/40 transition hover:bg-[#C87395] focus:outline-none focus:ring-4 focus:ring-[#F7DCE7] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Creating account...' : 'Create my account'}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-[#8D7A82]">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[#B65F83] transition hover:text-[#8F4162]">
              Login
            </Link>
          </p>
          <p className="mt-6 text-center text-xs text-[#B6A5AC]">
            Thoughtful essentials, made for little moments.
          </p>
        </section>
      </div>
    </main>
  );
} 