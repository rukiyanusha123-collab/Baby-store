import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

function PageNotFound() {
  return (
    <>
      <Navbar />

      <main className="relative flex min-h-[75vh] items-center justify-center overflow-hidden bg-[#FFFAF8] px-5 py-16">
        <div className="absolute -left-16 top-10 h-56 w-56 rounded-full bg-[#FFE1EC]/60 blur-3xl" />
        <div className="absolute -right-16 bottom-10 h-56 w-56 rounded-full bg-[#DDF3E9]/60 blur-3xl" />

        <div className="relative z-10 mx-auto max-w-xl text-center">
          <div className="mx-auto mb-6 flex h-36 w-36 items-center justify-center rounded-full border-8 border-white bg-gradient-to-br from-[#FFE6EF] via-[#F5E8FA] to-[#DDF3E9] shadow-lg">
            <span className="text-6xl">🧸</span>
          </div>

          <p className="mb-3 text-sm font-bold uppercase tracking-[0.25em] text-[#C982A2]">
            Oops! A Little Detour
          </p>

          <h1 className="text-7xl font-extrabold tracking-tight text-[#C982A2] sm:text-8xl">
            404
          </h1>

          <h2 className="mt-4 text-2xl font-bold text-[#604653] sm:text-3xl">
            Looks Like You're Lost!
          </h2>

          <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-[#85717A] sm:text-base">
            Oh no! This little page seems to have wandered away.
            Let's find our way back to all the lovely things for your little one.
          </p>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/"
              className="rounded-full bg-[#C982A2] px-7 py-3 font-semibold text-white shadow-md transition duration-300 hover:-translate-y-0.5 hover:bg-[#B76D8D] hover:shadow-lg"
            >
              ♡ Back to Home
            </Link>

            <button
              onClick={() => window.history.back()}
              className="rounded-full border border-[#E8C8D6] bg-white px-7 py-3 font-semibold text-[#8B6477] transition duration-300 hover:bg-[#FFF0F5]"
            >
              Go Back
            </button>
          </div>

          <p className="mt-8 text-sm text-[#B49AA7]">
            Little adventures are better when we're together. ♡
          </p>
        </div>
      </main>

      <Footer />
    </>
  );
}

export default PageNotFound;