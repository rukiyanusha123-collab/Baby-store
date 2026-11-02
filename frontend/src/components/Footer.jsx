import { Link } from 'react-router-dom';

function Footer() {
  return (
    <footer className="mt-16 bg-[#FFF0F3] px-6 py-10">
      <div className="mx-auto grid max-w-7xl gap-8 sm:grid-cols-2 md:grid-cols-3">
        <div>
          <Link to="/" className="text-3xl font-bold text-[#96516F]">
            Bellaby<span className="text-[#91C9B7]">.</span>
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-6 text-[#705B64]">
            Thoughtful essentials, tiny treasures and lots of love for your little one.
          </p>
        </div>

        <div>
          <h3 className="mb-3 font-semibold text-[#604653]">Quick Links</h3>
          <div className="flex flex-col gap-2 text-sm text-[#705B64]">
            <Link to="/" className="hover:text-[#96516F]">Home</Link>
            <Link to="/wishlist" className="hover:text-[#96516F]">Wishlist</Link>
            <Link to="/cart" className="hover:text-[#96516F]">Cart</Link>
          </div>
        </div>

        <div>
          <h3 className="mb-3 font-semibold text-[#604653]">Made with love ♡</h3>
          <p className="text-sm leading-6 text-[#705B64]">
            Little things for little smiles. Thank you for choosing Bellaby!
          </p>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-7xl border-t border-pink-200 pt-5 text-center text-xs text-[#705B64]">
        © {new Date().getFullYear()} Bellaby. All rights reserved.
      </div>
    </footer>
  );
}

export default Footer;