
const Product = require('../models/Product');

// Create Product
const createProduct = async (req, res, next) => {
  try {
    const product = await Product.create(req.body);

    res.status(201).json({
      message: 'Product created successfully',
      product
    });
  } catch (error) {
    next(error);
  }
};

// Get All Active Products with Filtering and Sorting
const getAllProducts = async (req, res, next) => {
  try {
    const filter = { isActive: true };

    // 1. Category filter
    if (req.query.category) {
      filter.category = {
        $regex: `^${req.query.category.trim()}$`,
        $options: 'i'
      };
    }

    // 2. Search by product name or description
    if (req.query.search) {
      const searchTerm = req.query.search.trim();

      // Escape special regex characters
      const escapedSearch = searchTerm.replace(
        /[.*+?^${}()|[\]\\]/g,
        '\\$&'
      );

      filter.$or = [
        { name: { $regex: escapedSearch, $options: 'i' } },
        { description: { $regex: escapedSearch, $options: 'i' } }
      ];
    }

    // 3. Minimum price filter
    if (req.query.minPrice !== undefined) {
      const minPrice = Number(req.query.minPrice);

      if (!Number.isFinite(minPrice) || minPrice < 0) {
        return res.status(400).json({
          message: 'minPrice must be a valid non-negative number'
        });
      }

      filter.price = {
        ...filter.price,
        $gte: minPrice
      };
    }

    // 4. Maximum price filter
    if (req.query.maxPrice !== undefined) {
      const maxPrice = Number(req.query.maxPrice);

      if (!Number.isFinite(maxPrice) || maxPrice < 0) {
        return res.status(400).json({
          message: 'maxPrice must be a valid non-negative number'
        });
      }

      filter.price = {
        ...filter.price,
        $lte: maxPrice
      };
    }

    // 5. Validate price range
    if (
      filter.price?.$gte !== undefined &&
      filter.price?.$lte !== undefined &&
      filter.price.$gte > filter.price.$lte
    ) {
      return res.status(400).json({
        message: 'minPrice cannot be greater than maxPrice'
      });
    }

    // 6. Sorting options
    const sortOptions = {
      'price-asc': { price: 1 },
      'price-desc': { price: -1 },
      'name-asc': { name: 1 },
      'name-desc': { name: -1 },
      newest: { _id: -1 }
    };

    const sortBy = req.query.sort || 'newest';

    if (!sortOptions[sortBy]) {
      return res.status(400).json({
        message: 'Invalid sort option',
        allowedSortOptions: Object.keys(sortOptions)
      });
    }

    // 7. Fetch filtered and sorted products from MongoDB
    const products = await Product.find(filter).sort(sortOptions[sortBy]);

    res.status(200).json({
      count: products.length,
      products
    });
  } catch (error) {
    next(error);
  }
};

// Get Single Active Product
const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      isActive: true
    });

    if (!product) {
      return res.status(404).json({
        message: 'Product not found'
      });
    }

    res.status(200).json({ product });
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
        isActive: true
      },
      req.body,
      {
        new: true,
        runValidators: true
      }
    );

    if (!product) {
      return res.status(404).json({
        message: 'Product not found'
      });
    }

    res.status(200).json({
      message: 'Product updated successfully',
      product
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
        isActive: true
      },
      {
        isActive: false
      },
      {
        new: true
      }
    );

    if (!product) {
      return res.status(404).json({
        message: 'Product not found'
      });
    }

    res.status(200).json({
      message: 'Product deleted successfully',
      product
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
  deleteProduct
};
