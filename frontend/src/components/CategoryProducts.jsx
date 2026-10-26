import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import ProductCard from './ProductCard';
import axiosInstance from '../api/axiosInstance';
import { useAuth } from '../context/useAuth.js';

function CategoryProducts({ category }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('success');

  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const isBoysClothing = category === 'Boys Clothing';

  useEffect(() => {
    let cancelled = false;

    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await axiosInstance.get('/products', {
          params: { category },
        });

        if (!cancelled) {
          setProducts(response.data.products || []);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Fetch products error:', err.response?.data || err);
          setError('Products load cheyyaan kazhinjilla. Please try again.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    return () => {
      cancelled = true;
    };
  }, [category]);

  const checkLogin = () => {
    const token = localStorage.getItem('token');

    if (!token || !isAuthenticated) {
      navigate('/register', { replace: true });
      return false;
    }

    return true;
  };

  const handleAddToCart = async (product) => {
    setMessage('');

    if (!checkLogin()) return;

    try {
      await axiosInstance.post('/cart', {
        productId: product._id,
        quantity: 1,
      });

      setMessageType('success');
      setMessage(`${product.name} added to cart!`);
    } catch (err) {
      console.error('Add to cart error:', err.response?.data || err);

      setMessageType('error');
      setMessage(
        err.response?.data?.message || 'Failed to add product to cart.'
      );
    }
  };

  const handleAddToWishlist = async (product) => {
    setMessage('');

    if (!checkLogin()) return;

    try {
      await axiosInstance.post('/wishlist', {
        productId: product._id,
      });

      setMessageType('success');
      setMessage(`${product.name} added to wishlist!`);
    } catch (err) {
      console.error('Add to wishlist error:', err.response?.data || err);

      setMessageType('error');
      setMessage(
        err.response?.data?.message || 'Failed to add product to wishlist.'
      );
    }
  };

  return (
    <>
      <Navbar />

      <main
        className={`min-h-screen px-4 py-8 sm:px-8 sm:py-10 ${
          isBoysClothing ? 'bg-[#F3F3ED]' : 'bg-[#FFF9F6]'
        }`}
      >
        <div className="mx-auto max-w-7xl">
          <Link
            to="/"
            className={`inline-flex items-center gap-2 text-sm font-medium transition ${
              isBoysClothing
                ? 'text-[#526A60] hover:text-[#172B3A]'
                : 'text-[#9B687B] hover:text-[#D97991]'
            }`}
          >
            ← Back to Home
          </Link>

          {isBoysClothing ? (
            <>
              {/* Boys Clothing Hero */}
              <section className="relative mt-7 overflow-hidden rounded-[2rem] bg-[#172B3A] text-white">
                <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full border border-white/10 sm:h-96 sm:w-96" />

                <div className="absolute -bottom-24 right-20 h-64 w-64 rounded-full bg-[#A8BDAF]/10 blur-3xl" />

                <div className="relative grid items-center gap-8 px-6 py-12 sm:px-10 sm:py-16 md:grid-cols-2 md:px-14">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#B6CDBF]">
                      Little Moments. Big Energy.
                    </p>

                    <h1 className="mt-5 text-4xl font-black leading-tight tracking-tight sm:text-6xl">
                      MADE TO
                      <span className="block text-[#B6CDBF]">MOVE.</span>
                    </h1>

                    <p className="mt-5 max-w-md text-sm leading-7 text-white/70 sm:text-base">
                      Cool everyday fits, sporty essentials and standout
                      layers made for little adventures.
                    </p>

                    <a
                      href="#category-products"
                      className="mt-7 inline-flex items-center gap-3 rounded-full bg-[#B6CDBF] px-6 py-3.5 text-sm font-bold text-[#172B3A] transition hover:bg-white"
                    >
                      Explore the collection
                      <span>↘</span>
                    </a>
                  </div>

                  <div className="relative flex min-h-[250px] items-center justify-center overflow-hidden rounded-3xl bg-[#D8D9CE] sm:min-h-[340px]">
                    {/* Add your boys hero image here */}
                    <img
                      src="/images/boys/boys-hero.jpg"
                      alt="Boys clothing collection"
                      className="absolute inset-0 h-full w-full object-cover"
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-[#172B3A]/70 via-transparent to-transparent" />

                    <div className="absolute bottom-5 left-5">
                      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-white/80">
                        The new generation
                      </p>
                      <p className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                        Little originals.
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Boys Collection Heading */}
              <section
                id="category-products"
                className="mt-12 border-b border-[#D5DAD3] pb-6 sm:mt-16"
              >
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#718B7D]">
                  Curated for little legends
                </p>

                <div className="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                  <div>
                    <h2 className="text-3xl font-black tracking-tight text-[#202A35] sm:text-4xl">
                      The Boys Collection
                    </h2>

                    <p className="mt-3 max-w-xl text-sm leading-7 text-[#747D83]">
                      Easy comfort. Confident style. Outfits for every little
                      adventure.
                    </p>
                  </div>

                  <p className="text-sm font-semibold text-[#718B7D]">
                    {products.length} styles to discover
                  </p>
                </div>
              </section>
            </>
          ) : (
            <>
              {/* Existing design for other categories */}
              <h1 className="mt-6 text-3xl font-bold text-[#604653] sm:text-4xl">
                {category}
              </h1>

              <p className="mt-2 text-[#9B858E]">
                Explore our {category.toLowerCase()} collection.
              </p>
            </>
          )}

          {message && (
            <div
              role="status"
              className={`mt-5 rounded-xl px-4 py-3 text-sm font-medium ${
                messageType === 'success'
                  ? 'border border-green-200 bg-green-50 text-green-700'
                  : 'border border-red-200 bg-red-50 text-red-600'
              }`}
            >
              {message}
            </div>
          )}

          {loading ? (
            <p
              className={`py-16 text-center ${
                isBoysClothing ? 'text-[#172B3A]' : 'text-[#604653]'
              }`}
            >
              Loading products...
            </p>
          ) : error ? (
            <p className="py-16 text-center text-red-500">{error}</p>
          ) : products.length === 0 ? (
            <div className="py-16 text-center">
              <h2
                className={`text-xl font-semibold ${
                  isBoysClothing ? 'text-[#202A35]' : 'text-[#604653]'
                }`}
              >
                No products found
              </h2>

              <p className="mt-2 text-[#9B858E]">
                This category currently has no products.
              </p>
            </div>
          ) : (
            <div
              className={`mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${
                isBoysClothing ? '[&_button]:transition-all' : ''
              }`}
            >
              {products.map((product) => (
                <ProductCard
                  key={product._id || product.id}
                  product={product}
                  onAddToCart={handleAddToCart}
                  onAddToWishlist={handleAddToWishlist}
                />
              ))}
            </div>
          )}

          {isBoysClothing && !loading && !error && products.length > 0 && (
            <section className="mt-16 rounded-3xl bg-[#DDE5DD] px-6 py-10 sm:px-12 sm:py-14">
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#627C6D]">
                Comfort comes first
              </p>

              <h2 className="mt-3 text-2xl font-black text-[#202A35] sm:text-4xl">
                Ready for every little adventure.
              </h2>

              <p className="mt-3 max-w-xl text-sm leading-7 text-[#66736B]">
                Discover easy-to-wear styles for playtime, family outings and
                all the little moments in between.
              </p>

              <Link
                to="/"
                className="mt-6 inline-flex items-center gap-3 rounded-full bg-[#172B3A] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[#304B5E]"
              >
                Discover more
                <span>→</span>
              </Link>
            </section>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}

export default CategoryProducts;