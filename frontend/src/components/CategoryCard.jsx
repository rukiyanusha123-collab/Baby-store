import { Link } from 'react-router-dom';

const categoryPaths = {
  'Girls Clothing': '/category/girls-clothing',
  'Boys Clothing': '/category/boys-clothing',
  Shoes: '/category/shoes',
  Toys: '/category/toys',
  'Diapers & Wipes': '/category/diapers-wipes',
  'Baby Skincare': '/category/baby-skincare',
  Feeding: '/category/feeding',
  'Baby Bedding': '/category/baby-bedding',
  'Baby Strollers': '/category/baby-strollers',
  'Baby Accessories': '/category/baby-accessories',
  'Baby Gifts': '/category/baby-gifts',
  'Daily Wear': '/category/daily-wear',
};

function CategoryCard({ name, image, category, description }) {
  const categoryName = category || name;
  const categoryPath = categoryPaths[categoryName] || '/';

  return (
    <Link
      to={categoryPath}
      aria-label={name}
      className="group block overflow-hidden rounded-2xl border border-pink-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="h-72 overflow-hidden sm:h-80">
        <img
          src={image}
          alt={name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>

      <div className="border-t border-pink-50 px-4 py-5 text-center">
        <h3 className="font-['Inter'] text-xl font-bold leading-snug tracking-tight text-[#604653] sm:text-2xl">
          {name}
        </h3>

        <p className="mt-2 text-sm leading-6 text-[#9B858E]">
          {description}
        </p>

        <p className="mt-3 text-sm font-semibold text-[#D97991] transition group-hover:text-[#C86682]">
          Explore Collection →
        </p>
      </div>
    </Link>
  );
}

export default CategoryCard;