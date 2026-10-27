const Product = require('../models/Product');

// Escape special characters before using a value in a regular expression.
const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Create Product
const createProduct = async (req, res, next) => {
  try {
    const product = await Product.create(req.body);

    res.status(201).json({
      message: 'Product created successfully',
      product,
    });
  } catch (error) {
    next(error);
  }
};

// Get All Products with Backend Filtering and Sorting
const getAllProducts = async (req, res, next) => {
  try {
    // Include active products and products without an isActive field.
    const filter = {
      isActive: { $ne: false },
    };

    // 1. Category filter
    if (req.query.category) {
      const requestedCategory = String(req.query.category).trim();

      if (requestedCategory.toLowerCase() === 'feeding') {
        // Products that belong to the feeding category.
        const feedingKeywords = [
          'feeding',
          'bottle',
          'spoon',
          'bowl',
          'bib',
          'plate',
          'cup',
          'suction',
          'snack pot',
          'food jar',
          'mealtime',
          'sippy',
          'sterilizer',
          'bottle warmer',
          'breast pump',
          'milk storage',
          'food feeder',
          'weaning',
          'high chair',
        ];

        const feedingRegex = new RegExp(
          feedingKeywords.map(escapeRegex).join('|'),
          'i'
        );

        // Categories that must not appear in Feeding.
        const excludedCategories = [
          'accessories',
          'baby accessories',
          'clothing',
          'baby clothing',
          'boys clothing',
          'girls clothing',
          'toys',
          'baby toys',
          'bedding',
          'baby bedding',
          'skincare',
          'baby skincare',
          'baby care',
          'diapers',
          'diapers & wipes',
          'wipes',
          'shoes',
          'baby shoes',
          'strollers',
          'baby strollers',
          'gifts',
          'baby gifts',
          'healthcare',
          'baby healthcare',
        ];

        const excludedRegex = new RegExp(
          `^(?:${excludedCategories.map(escapeRegex).join('|')})$`,
          'i'
        );

        filter.$and = [
          {
            $or: [
              { category: feedingRegex },
              { type: feedingRegex },
              { subcategory: feedingRegex },
              { subCategory: feedingRegex },
            ],
          },
          {
            category: { $not: excludedRegex },
          },
          {
            $or: [
              { category: { $exists: false } },
              { category: { $not: excludedRegex } },
            ],
          },
        ];
      } else {
        // Bedding category and its subcategories.
        const beddingCategories = [
          'Bedding',
          'Bedding Sets',
          'Sleeping Bags',
          'Pillowcases',
          'Baby Blankets',
          'Mattress Covers',
          'Cot Quilts',
          'Swaddle Blankets',
          'Crib Sheets',
          'Pillow Sets',
          'Bedsheets',
        ];

        const categories =
          requestedCategory.toLowerCase() === 'bedding'
            ? beddingCategories
            : requestedCategory
                .split(',')
                .map((category) => category.trim())
                .filter(Boolean);

        if (categories.length > 0) {
          const categoryRegexes = categories.map(
            (category) =>
              new RegExp(`^${escapeRegex(category)}$`, 'i')
          );

          filter.category =
            categoryRegexes.length === 1
              ? categoryRegexes[0]
              : { $in: categoryRegexes };
        }
      }
    }

    // 2. Search by name, description, category, or product type.
    if (req.query.search !== undefined) {
      const searchTerm = String(req.query.search).trim();

      if (searchTerm) {
        const searchRegex = new RegExp(
          escapeRegex(searchTerm),
          'i'
        );

        const searchConditions = {
          $or: [
            { name: searchRegex },
            { description: searchRegex },
            { category: searchRegex },
            { type: searchRegex },
            { subcategory: searchRegex },
            { subCategory: searchRegex },
          ],
        };

        filter.$and = [
          ...(filter.$and || []),
          searchConditions,
        ];
      }
    }

    // 3. Minimum price filter
    if (
      req.query.minPrice !== undefined &&
      String(req.query.minPrice).trim() !== ''
    ) {
      const minPrice = Number(req.query.minPrice);

      if (!Number.isFinite(minPrice) || minPrice < 0) {
        return res.status(400).json({
          message: 'minPrice must be a valid non-negative number',
        });
      }

      filter.price = {
        ...filter.price,
        $gte: minPrice,
      };
    }

    // 4. Maximum price filter
    if (
      req.query.maxPrice !== undefined &&
      String(req.query.maxPrice).trim() !== ''
    ) {
      const maxPrice = Number(req.query.maxPrice);

      if (!Number.isFinite(maxPrice) || maxPrice < 0) {
        return res.status(400).json({
          message: 'maxPrice must be a valid non-negative number',
        });
      }

      filter.price = {
        ...filter.price,
        $lte: maxPrice,
      };
    }

    // 5. Validate price range
    if (
      filter.price?.$gte !== undefined &&
      filter.price?.$lte !== undefined &&
      filter.price.$gte > filter.price.$lte
    ) {
      return res.status(400).json({
        message: 'minPrice cannot be greater than maxPrice',
      });
    }

    // 6. Age filter
    if (
      req.query.age !== undefined &&
      String(req.query.age).trim() !== '' &&
      String(req.query.age).trim().toLowerCase() !== 'all ages' &&
      String(req.query.age).trim().toLowerCase() !== 'all'
    ) {
      const age = String(req.query.age).trim();

      filter.age = {
        $regex: `^${escapeRegex(age)}$`,
        $options: 'i',
      };
    }

    // 7. Stock availability filter
    const availability = String(
      req.query.availability || 'all'
    ).toLowerCase();

    if (availability === 'in-stock') {
      filter.stock = { $gt: 0 };
    } else if (availability === 'out-of-stock') {
      filter.stock = { $lte: 0 };
    } else if (availability !== 'all') {
      return res.status(400).json({
        message: 'Invalid availability option',
        allowedAvailabilityOptions: [
          'all',
          'in-stock',
          'out-of-stock',
        ],
      });
    }

    // 8. Sorting options
    const sortOptions = {
      featured: { _id: -1 },
      newest: { _id: -1 },
      'price-low': { price: 1, _id: 1 },
      'price-high': { price: -1, _id: -1 },
      name: { name: 1, _id: 1 },
      'name-asc': { name: 1, _id: 1 },
      'name-desc': { name: -1, _id: -1 },
      'price-asc': { price: 1, _id: 1 },
      'price-desc': { price: -1, _id: -1 },
    };

    const sortBy = String(
      req.query.sort || 'featured'
    ).toLowerCase();

    if (!sortOptions[sortBy]) {
      return res.status(400).json({
        message: 'Invalid sort option',
        allowedSortOptions: Object.keys(sortOptions),
      });
    }

    // 9. Fetch filtered and sorted products from MongoDB.
    const products = await Product.find(filter)
      .sort(sortOptions[sortBy])
      .exec();

    res.status(200).json({
      count: products.length,
      products,
    });
  } catch (error) {
    next(error);
  }
};

// Get Single Product
const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      isActive: { $ne: false },
    });

    if (!product) {
      return res.status(404).json({
        message: 'Product not found',
      });
    }

    res.status(200).json({
      product,
    });
  } catch (error) {
    next(error);
  }
};

// Update Product
const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findOneAndUpdate(
      {
        _id: req.params.id,
        isActive: { $ne: false },
      },
      req.body,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!product) {
      return res.status(404).json({
        message: 'Product not found',
      });
    }

    res.status(200).json({
      message: 'Product updated successfully',
      product,
    });
  } catch (error) {
    next(error);
  }
};

// Soft Delete Product
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findOneAndUpdate(
      {
        _id: req.params.id,
        isActive: { $ne: false },
      },
      {
        isActive: false,
      },
      {
        new: true,
      }
    );

    if (!product) {
      return res.status(404).json({
        message: 'Product not found',
      });
    }

    res.status(200).json({
      message: 'Product deleted successfully',
      product,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
};