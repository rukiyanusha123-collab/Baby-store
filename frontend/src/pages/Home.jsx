import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import CategoryCard from '../components/CategoryCard';
import ProductCard from '../components/ProductCard';
import Footer from '../components/Footer';
import { useAuth } from '../context/useAuth.js';
import axiosInstance from '../api/axiosInstance';

const categories = [
  { name: 'Girls Clothing', image: 'https://i.pinimg.com/1200x/65/7a/f0/657af0f74260c9121a6fa31860aa03d2.jpg', color: 'bg-[#FFF0F5]' },
  { name: 'Boys Clothing', image: 'https://i.pinimg.com/736x/1e/44/b1/1e44b1abd6226a2839c53bbaacfe68ed.jpg', color: 'bg-[#EAF5F0]' },
  { name: 'Shoes', image: 'https://i.pinimg.com/736x/2d/e9/aa/2de9aa23cf08d9c86493e2887dcc3e4b.jpg', color: 'bg-[#FFF3E8]' },
  { name: 'Toys', image: 'https://i.pinimg.com/736x/f6/47/d6/f647d691ea6f041e824d3f365fedeb1f.jpg', color: 'bg-[#F3EDFF]' },
  { name: 'Diapers & Wipes', image: 'https://i.pinimg.com/1200x/01/47/f2/0147f21058199a901596ac3200926b12.jpg', color: 'bg-[#EAF4FF]' },
  { name: 'Baby Skincare', image: 'https://i.pinimg.com/736x/d3/c4/2d/d3c42d93840a624ec4863d3fdf746569.jpg', color: 'bg-[#FFF0F5]' },
  { name: 'Feeding', image: 'https://i.pinimg.com/736x/f6/08/ae/f608aeac01a1bfb5883c57892552fead.jpg', color: 'bg-[#FFF3E8]' },
  { name: 'Baby Bedding', image: 'https://i.pinimg.com/1200x/cf/3e/94/cf3e94c15a85d215c490fec125e19591.jpg', color: 'bg-[#EAF5F0]' },
  { name: 'Baby Strollers', image: 'https://i.pinimg.com/736x/47/2a/78/472a78c6ed2bfd664b7921365b538ece.jpg', color: 'bg-[#F3EDFF]' },
  { name: 'Baby Accessories', image: 'https://i.pinimg.com/736x/c0/ce/14/c0ce14053ecd553798a78b0a2391a67e.jpg', color: 'bg-[#FFF0F5]' },
  { name: 'Daily Wear', image: 'https://i.pinimg.com/736x/61/79/cc/6179ccc856c1265406d2ef1483cf18a0.jpg', color: 'bg-[#FFF0F5]' },
  { name: 'Baby Gifts', image: 'https://i.pinimg.com/736x/fb/04/25/fb0425719a65cf64f9ebe8892e198d2b.jpg', color: 'bg-[#FFF3E8]' },
];

const productColors = {
  'Girls Clothing': 'bg-[#FFF0F5]',
  'Boys Clothing': 'bg-[#EAF5F0]',
  Shoes: 'bg-[#FFF3E8]',
  Toys: 'bg-[#F3EDFF]',
  'Diapers & Wipes': 'bg-[#EAF4FF]',
  'Baby Skincare': 'bg-[#FFF0F5]',
  Feeding: 'bg-[#FFF3E8]',
  'Baby Bedding': 'bg-[#EAF5F0]',
  'Baby Strollers': 'bg-[#F3EDFF]',
  'Baby Accessories': 'bg-[#FFF0F5]',
  'Baby Gifts': 'bg-[#FFF3E8]',
};

function SectionHeading({ eyebrow, title, highlight, description }) {
  return (
    <div className="relative z-10 mb-9 text-center sm:mb-11">
      <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#8F536B] sm:text-sm">
        {eyebrow}
      </p>
      <h2 className="text-3xl font-bold leading-tight tracking-tight text-[#604653] sm:text-4xl lg:text-5xl">
        {title}{' '}
        <span className="text-[#96516F]">{highlight}</span>
      </h2>
      <div className="mx-auto mt-4 h-1 w-14 rounded-full bg-gradient-to-r from-[#F2A8C2] via-[#D9B8EA] to-[#A9DCCB]" />
      <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-[#705B64] sm:text-base sm:leading-7">
        {description}
      </p>
    </div>
  );
}

function DecorativeBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -left-16 top-10 h-48 w-48 rounded-full bg-[#FFE1EC]/50 blur-3xl" />
      <div className="absolute -right-16 top-1/4 h-56 w-56 rounded-full bg-[#DDF3E9]/50 blur-3xl" />
      <div className="absolute bottom-0 left-1/3 h-44 w-44 rounded-full bg-[#E8DDFB]/40 blur-3xl" />
      <span className="absolute left-[8%] top-[12%] rotate-[-12deg] text-xl text-[#D99BB5]/80">♡</span>
      <span className="absolute left-[24%] top-[35%] text-sm text-[#C6A6DE]/80">✧</span>
      <span className="absolute right-[12%] top-[15%] rotate-12 text-2xl text-[#D99BB5]/70">♡</span>
      <span className="absolute right-[28%] top-[42%] text-lg text-[#A6D6C1]/90">✦</span>
      <span className="absolute left-[13%] bottom-[20%] text-lg text-[#C6A6DE]/80">✧</span>
      <span className="absolute right-[10%] bottom-[15%] rotate-12 text-xl text-[#D99BB5]/80">♡</span>
      <span className="absolute left-[48%] top-[18%] text-sm text-[#E3B3C8]/80">✦</span>
      <span className="absolute right-[45%] bottom-[12%] text-sm text-[#A6D6C1]/90">♡</span>
      <span className="absolute left-[38%] top-[10%] text-xs text-[#E7B7CA]">●</span>
      <span className="absolute right-[20%] bottom-[35%] text-xs text-[#C6A6DE]">●</span>
      <span className="absolute left-[6%] bottom-[42%] text-xs text-[#A6D6C1]">●</span>
    </div>
  );
}

function Home() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const productSectionRef = useRef(null);

  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const fetchProducts = async () => {
      try {
        setProductsLoading(true);
        setProductsError(false);

        const response = await axiosInstance.get('/products', {
          signal: controller.signal,
        });

        const responseData = response.data;

        const productList = Array.isArray(responseData)
          ? responseData
          : Array.isArray(responseData?.products)
            ? responseData.products
            : Array.isArray(responseData?.data)
              ? responseData.data
              : [];

        const activeProducts = productList
          .filter((product) => product && product.isActive !== false)
          .map((product) => ({
            ...product,
            _id: product._id || product.id,
            name: product.name || product.title || 'Baby Product',
            image:
              product.image ||
              (Array.isArray(product.images) ? product.images[0] : '') ||
              product.imageUrl ||
              '',
            category: product.category || 'Baby Essentials',
            price: product.price ?? 0,
            rating: product.rating ?? 4.8,
            badge: product.badge || 'Picked with Love',
            color:
              productColors[product.category] || 'bg-[#FFF0F5]',
          }))
          .filter((product) => product._id);

        setProducts(activeProducts.slice(0, 4));
      } catch (error) {
        if (error.name !== 'CanceledError' && error.name !== 'AbortError') {
          console.error(
            'Failed to fetch Home products:',
            error.response?.data || error
          );
          setProductsError(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setProductsLoading(false);
        }
      }
    };

    fetchProducts();

    return () => controller.abort();
  }, []);

  const scrollToProducts = () => {
    productSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const checkLogin = () => {
    const token = localStorage.getItem('token');

    if (!token || !isAuthenticated) {
      navigate('/register', { replace: true });
      return false;
    }

    return true;
  };

  const handleAddToCart = async (product) => {
    if (!checkLogin()) return;

    try {
      await axiosInstance.post('/cart', {
        productId: product._id,
        quantity: 1,
      });

      window.dispatchEvent(new Event('cartUpdated'));
      alert(`${product.name} added to cart!`);
    } catch (error) {
      console.error('Add to cart error:', error.response?.data || error);

      if (error.response?.status === 401) {
        navigate('/register', { replace: true });
        return;
      }

      alert(
        error.response?.data?.message ||
          'Failed to add product to cart. Please try again.'
      );
    }
  };

  const handleAddToWishlist = async (product) => {
    if (!checkLogin()) return;

    try {
      await axiosInstance.post('/wishlist', {
        productId: product._id,
      });

      alert(`${product.name} added to wishlist!`);
    } catch (error) {
      console.error('Add to wishlist error:', error.response?.data || error);

      if (error.response?.status === 401) {
        navigate('/register', { replace: true });
        return;
      }

      alert(
        error.response?.data?.message ||
          'Failed to add product to wishlist.'
      );
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#FFFAF8] text-[#604653]">
      <DecorativeBackground />

      <div className="relative z-10">
        <Navbar />

        <main className="mx-auto max-w-[1500px] space-y-12 px-4 py-7 sm:space-y-16 sm:px-7 sm:py-9 lg:px-10">
          <Hero />

          <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-2xl border border-[#F3E1E9] bg-white/80 p-4 shadow-sm">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FFF0F5] text-xl">♡</div>
              <div>
                <h3 className="text-sm font-bold text-[#604653]">Made with Love</h3>
                <p className="mt-1 text-xs text-[#75616A]">Thoughtful picks for little ones</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-[#E2EBE5] bg-white/80 p-4 shadow-sm">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EAF5F0] text-xl">✿</div>
              <div>
                <h3 className="text-sm font-bold text-[#604653]">Gentle Essentials</h3>
                <p className="mt-1 text-xs text-[#75616A]">Comfort for every little moment</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-[#E9E0F5] bg-white/80 p-4 shadow-sm">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F3EDFF] text-xl">✧</div>
              <div>
                <h3 className="text-sm font-bold text-[#604653]">Little Happy Moments</h3>
                <p className="mt-1 text-xs text-[#75616A]">Special finds for growing families</p>
              </div>
            </div>
          </section>

          <section className="relative isolate overflow-hidden rounded-[28px] border border-[#F3E1E9] bg-gradient-to-br from-[#FFF0F5] via-[#FFF9F4] to-[#EDF8F1] px-4 py-9 shadow-sm sm:px-7 sm:py-12 lg:px-9">
            <DecorativeBackground />

            <SectionHeading
              eyebrow="Little Things, Lots of Love"
              title="Shop by"
              highlight="Category"
              description="From everyday essentials to adorable little treasures, find everything your baby needs in one place."
            />

            <div className="relative z-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {categories.map((category) => (
                <CategoryCard
                  key={category.name}
                  name={category.name}
                  image={category.image}
                  color={category.color}
                />
              ))}
            </div>
          </section>

          <section
            ref={productSectionRef}
            id="trending-products"
            className="relative isolate scroll-mt-24 overflow-hidden rounded-[28px] border border-[#E2EBE5] bg-gradient-to-br from-[#EDF8F1] via-[#F8F3FF] to-[#FFF0F5] px-4 py-9 shadow-sm sm:px-7 sm:py-12 lg:px-9"
          >
            <DecorativeBackground />

            <SectionHeading
              eyebrow="Picked with Love"
              title="Trending"
              highlight="Products"
              description="Discover adorable picks and everyday essentials made with love for your little one's comfort and happiness."
            />

            {productsLoading ? (
              <div className="relative z-10 py-12 text-center">
                <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#F2C8D8] border-t-[#C982A2]" />
                <p className="mt-4 text-sm text-[#705B64]">
                  Loading little treasures...
                </p>
              </div>
            ) : productsError ? (
              <div className="relative z-10 rounded-2xl border border-[#F3D5DF] bg-white/80 px-5 py-8 text-center">
                <p className="font-semibold text-[#604653]">
                  Products couldn't be loaded.
                </p>
                <p className="mt-2 text-sm text-[#705B64]">
                  Please check your connection and try refreshing the page.
                </p>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="mt-4 rounded-full bg-[#C982A2] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#B86F91]"
                >
                  Try Again
                </button>
              </div>
            ) : products.length === 0 ? (
              <div className="relative z-10 rounded-2xl border border-[#E2EBE5] bg-white/80 px-5 py-8 text-center">
                <p className="font-semibold text-[#604653]">
                  No products available right now.
                </p>
                <p className="mt-2 text-sm text-[#705B64]">
                  Products added by the admin will appear here.
                </p>
              </div>
            ) : (
              <div className="relative z-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {products.map((product) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                    onAddToCart={() => handleAddToCart(product)}
                    onAddToWishlist={() => handleAddToWishlist(product)}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="relative isolate overflow-hidden rounded-[32px] border border-[#F0DFE8] bg-[#FFF7F3] shadow-sm">
            <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#F8DDE8]/70 blur-3xl" />
            <div className="absolute -bottom-24 left-[35%] h-64 w-64 rounded-full bg-[#DDF2E7]/70 blur-3xl" />

            <div className="relative grid items-center gap-8 px-6 py-9 sm:px-9 sm:py-12 lg:grid-cols-2 lg:gap-12 lg:px-14 lg:py-14">
              <div className="relative z-10">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#F0D7E2] bg-white/80 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-[#8F536B]">
                  <span>♡</span>
                  A little extra love
                </span>

                <h2 className="mt-5 max-w-xl text-3xl font-bold leading-tight tracking-tight text-[#604653] sm:text-4xl lg:text-5xl">
                  Tiny treasures,
                  <span className="block text-[#96516F]">
                    endless memories.
                  </span>
                </h2>

                <p className="mt-5 max-w-lg text-sm leading-7 text-[#705B64] sm:text-base">
                  Every little moment deserves something special. Explore
                  thoughtful baby essentials, adorable outfits and sweet
                  surprises made for life's most precious beginnings.
                </p>

                <button
                  type="button"
                  onClick={scrollToProducts}
                  className="mt-7 inline-flex items-center gap-3 rounded-full bg-[#C982A2] px-6 py-3.5 text-sm font-bold text-[#3D2630] shadow-md shadow-[#C982A2]/20 transition duration-300 hover:-translate-y-1 hover:bg-[#B86F91] hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#C982A2] focus:ring-offset-2"
                >
                  Discover the collection
                  <span className="text-lg">→</span>
                </button>

                <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 text-xs font-medium text-[#75616A] sm:text-sm">
                  <span className="flex items-center gap-2">
                    <span className="text-[#96516F]">♡</span>
                    Picked with care
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="text-[#93C9B2]">✿</span>
                    Made for little moments
                  </span>
                </div>
              </div>

              <div className="relative mx-auto w-full max-w-md lg:max-w-none">
                <div className="absolute -inset-4 rounded-[35px] bg-gradient-to-br from-[#F5C9D9]/60 via-[#F9E9DF]/60 to-[#CDEBDD]/60 blur-xl" />

                <div className="relative overflow-hidden rounded-[28px] border border-white/80 bg-white/70 p-3 shadow-xl shadow-[#B98B9D]/10">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="relative overflow-hidden rounded-[22px] bg-[#FCEAF0]">
                      <img
                        src="https://i.pinimg.com/736x/f8/aa/db/f8aadbae0aed50eb6864210043373653.jpg"
                        alt="Adorable baby outfit"
                        className="h-48 w-full object-cover transition duration-500 hover:scale-105 sm:h-60"
                      />
                      <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#765064]">
                        Little outfits
                      </span>
                    </div>

                    <div className="mt-7 flex flex-col gap-3">
                      <div className="relative overflow-hidden rounded-[22px] bg-[#EAF5F0]">
                        <img
                          src="https://i.pinimg.com/736x/25/a7/fa/25a7fa3a376940b8d2c8f01e6b493cb7.jpg"
                          alt="Soft baby toy"
                          className="h-32 w-full object-cover transition duration-500 hover:scale-105 sm:h-40"
                        />
                      </div>

                      <div className="flex flex-1 flex-col justify-center rounded-[22px] bg-gradient-to-br from-[#F2EAFB] to-[#FFF0F5] p-4 sm:p-5">
                        <span className="text-2xl text-[#96516F]">♡</span>
                        <p className="mt-2 text-sm font-bold leading-5 text-[#604653] sm:text-base">
                          Small things.
                          <br />
                          Big love.
                        </p>
                        <p className="mt-2 text-xs leading-5 text-[#75616A]">
                          For every precious first.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between rounded-2xl bg-white/80 px-4 py-3">
                    <div>
                      <p className="text-sm font-bold text-[#604653]">
                        Made for your little one
                      </p>
                      <p className="mt-1 text-xs text-[#75616A]">
                        Everyday comfort, endless cuddles
                      </p>
                    </div>
                    <span className="text-2xl text-[#96516F]">✿</span>
                  </div>
                </div>

                <span className="absolute -right-2 -top-4 rotate-12 text-3xl text-[#96516F]">♡</span>
                <span className="absolute -bottom-4 -left-3 -rotate-12 text-2xl text-[#A6D6C1]">✧</span>
              </div>
            </div>
          </section>
        </main>

        <Footer />
      </div>
    </div>
  );
}

export default Home;