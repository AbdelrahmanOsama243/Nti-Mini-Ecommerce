const { Product } = require('../Models/index');
const BaseRepo = require('./Base.repo.js');

class ProductRepo extends BaseRepo {
  constructor() {
    super(Product);
  }

  async findBySlug(slug) {
    return this.findOne({ slug, isDeleted: false });
  }

  async toggleVisibility(id) {
    const product = await this.getById(id);
    if (!product) throw new Error('Product not found');

    product.isVisible = !product.isVisible;
    return product.save();
  }

  async findVisibleProducts(filter = {}, options = {}) {
    return this.findActive({ ...filter, isVisible: true }, options);
  }

  async findByCategory(mainCategoryId, subCategoryId = null, options = {}) {
    const categoryFilter = {
      'categories.mainCategory': mainCategoryId,
    };

    if (subCategoryId) {
      categoryFilter['categories.subCategory'] = subCategoryId;
    }

    return this.findVisibleProducts(categoryFilter, options);
  }

  async findBySeason(season, options = {}) {
    return this.findVisibleProducts({
      seasons: { $in: [season, 'all_seasons'] },
    }, options);
  }

  async getNewArrivals(options = {}) {
    return this.findVisibleProducts({ isNew: true }, options);
  }

  async getBestSellers(options = {}) {
    return this.findVisibleProducts({ isBestSeller: true }, options);
  }

  async getLowStockProducts(threshold = 3) {
    return this.findActive({ stock: { $lte: threshold } });
  }

  async updateStock(productId, quantityDelta) {
    if (!Number.isInteger(quantityDelta)) {
      throw new TypeError('Stock adjustment must be an integer.');
    }

    return this.model.findOneAndUpdate(
      { _id: productId, stock: { $gte: Math.max(0, -quantityDelta) } },
      { $inc: { stock: quantityDelta } },
      { new: true }
    );
  }

  /**
   * Atomically deducts stock only when the current stock is sufficient.
   * Returns the updated product document, or null when stock is insufficient.
   * Single-document MongoDB operations are atomic, so this prevents overselling
   * even when concurrent shipping requests compete for the same stock.
   */
  async deductStock(productId, quantity, session = null) {
    const opts = session ? { new: true, session } : { new: true };
    return this.model.findOneAndUpdate(
      { _id: productId, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } },
      opts
    );
  }

  async checkStockAvailability(productId, requestedQuantity) {
    const product = await this.getById(productId);
    if (!product || product.isDeleted || !product.isVisible) {
      return { available: false, currentStock: 0, reason: 'Product unavailable' };
    }

    const available = product.stock >= requestedQuantity && product.stock > 0;
    return { available, currentStock: product.stock, product };
  }

  async searchProducts(searchTerm, options = {}) {
    return this.findVisibleProducts({
      $or: [
        { name: { $regex: searchTerm, $options: 'i' } },
        { description: { $regex: searchTerm, $options: 'i' } },
      ],
    }, options);
  }

  async findProductsWithPagination(filter = {}, options = {}) {
    const page = parseInt(options.page) || 1;
    const limit = parseInt(options.limit) || 10;
    const skip = (page - 1) * limit;

    const baseFilter = {
      ...filter,
      isDeleted: filter.isDeleted !== undefined ? filter.isDeleted : false,
    };

    const [data, total] = await Promise.all([
      this.model
        .find(baseFilter)
        .skip(skip)
        .limit(limit)
        .sort(options.sort || { createdAt: -1 })
        .populate('categories.mainCategory', 'name slug')
        .populate('categories.subCategory', 'name slug'),
      this.model.countDocuments(baseFilter),
    ]);

    return {
      data,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      total,
    };
  }

  async addProductMedia(productId, newImages = [], newVideos = []) {
    return this.model.findByIdAndUpdate(
      productId,
      {
        $push: {
          images: { $each: newImages },
          videos: { $each: newVideos },
        },
      },
      { new: true }
    );
  }

  async replaceProductMedia(productId, oldPath, newPath, mediaType) {
    return this.model.findOneAndUpdate(
      { _id: productId, [mediaType]: oldPath },
      {
        $set: { [`${mediaType}.$`]: newPath },
      },
      { new: true }
    );
  }

  async removeProductMedia(productId, filePath, mediaType) {
    return this.model.findByIdAndUpdate(
      productId,
      {
        $pull: { [mediaType]: filePath },
      },
      { new: true }
    );
  }
}

module.exports = new ProductRepo();
