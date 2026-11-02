function ProductCard({
  product,
  onAddToCart,
  onAddToWishlist,
  onViewDetails,
}) {
  const handleAddToCart = (event) => {
    event.stopPropagation();
    console.log('ADD TO CART CLICKED:', product._id);

    if (typeof onAddToCart === 'function') {
      onAddToCart(product);
    } else {
      console.error('onAddToCart handler is missing');
    }
  };

  const handleAddToWishlist = (event) => {
    event.stopPropagation();
    console.log('ADD TO WISHLIST CLICKED:', product._id);

    if (typeof onAddToWishlist === 'function') {
      onAddToWishlist(product);
    } else {
      console.error('onAddToWishlist handler is missing');
    }
  };

  const handleViewDetails = () => {
    if (typeof onViewDetails === 'function') {
      onViewDetails(product);
    } else {
      console.error('onViewDetails handler is missing');
    }
  };

  return (
    <div className="group overflow-hidden rounded-2xl border border-pink-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div
        role="button"
        tabIndex={0}
        onClick={handleViewDetails}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            handleViewDetails();
          }
        }}
        className="cursor-pointer"
        aria-label={`View details for ${product.name}`}
      >
        <div className="h-80 overflow-hidden sm:h-96">
          <img
            src={product.image}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </div>

        <div className="px-4 pt-4">
          <h3 className="text-lg font-medium text-[#604653] sm:text-xl">
            {product.name}
          </h3>

          <div className="mt-2 flex items-center justify-between">
            <p className="text-xl font-semibold text-[#8F536B]">
              ${product.price}
            </p>

            <span className="text-sm text-[#356B58]">
              ★ {product.rating || '4.5'}
            </span>
          </div>
        </div>
      </div>

      <div className="p-4 pt-3">
        <div className="mt-1 flex gap-2">
          <button
            type="button"
            onClick={handleAddToWishlist}
            className="rounded-lg border border-pink-200 px-4 py-2 text-xl text-[#8F536B] transition hover:bg-pink-50"
            aria-label="Add to wishlist"
          >
            ♡
          </button>

          <button
            type="button"
            onClick={handleAddToCart}
            className="flex-1 rounded-lg bg-[#D97991] px-4 py-2.5 text-sm font-medium text-[#3D2630] transition hover:bg-[#C76580]"
          >
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  );
}

export default ProductCard;