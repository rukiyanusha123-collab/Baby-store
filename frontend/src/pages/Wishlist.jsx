import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import axiosInstance from '../api/axiosInstance';

function Wishlist() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const fetchWishlist = async () => {
      try {
        const response = await axiosInstance.get('/wishlist');

        if (active) {
          setProducts(response.data.wishlist.products || []);
        }
      } catch (err) {
        console.error('Fetch wishlist error:', err);

        if (active) {
          setError('Unable to load your wishlist.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchWishlist();

    return () => {
      active = false;
    };
  }, []);

  const handleRemove = async (productId) => {
    try {
      await axiosInstance.delete(`/wishlist/${productId}`);

      setProducts((previous) =>
        previous.filter((product) => product._id !== productId)
      );
    } catch (err) {
      console.error('Remove wishlist error:', err);

      alert(
        err.response?.data?.message ||
          'Failed to remove product.'
      );
    }
  };

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#FFF9F6] px-5 py-12 md:px-12">
        <div className="mx-auto max-w-6xl">
          <h1 className="mb-2 text-3xl font-bold text-[#49343A]">
            My Wishlist ♡
          </h1>

          <p className="mb-8 text-[#8B747B]">
            Your little collection of favourites.
          </p>

          {loading ? (
            <p className="py-10 text-center text-[#8B747B]">
              Loading wishlist...
            </p>
          ) : error ? (
            <p className="py-10 text-center text-red-500">
              {error}
            </p>
          ) : products.length === 0 ? (
            <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
              <p className="mb-4 text-lg text-[#8B747B]">
                Your wishlist is empty.
              </p>

              <Link
                to="/"
                className="inline-block rounded-full bg-[#C66F89] px-6 py-3 text-white transition hover:bg-[#AE5873]"
              >
                Explore Products
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => (
                <div
                  key={product._id}
                  className="overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-md"
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    className="h-56 w-full object-cover"
                  />

                  <div className="p-4">
                    <h2 className="mb-2 font-semibold text-[#49343A]">
                      {product.name}
                    </h2>

                    <p className="mb-4 font-bold text-[#C66F89]">
                      ${product.price}
                    </p>

                    <button
                      onClick={() => handleRemove(product._id)}
                      className="w-full rounded-full border border-pink-200 px-4 py-2 text-sm text-[#C66F89] transition hover:bg-pink-50"
                    >
                      Remove ♡
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}

export default Wishlist;