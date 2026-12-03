const { Review } = require('../Models/index');
const BaseRepo = require('./Base.repo.js');

class ReviewRepo extends BaseRepo {
  constructor() {
    super(Review);
  }

  async findByUserId(userId) {
    return this.findActive({ userId });
  }

  async findUserReview(userId) {
    return this.findOne({ userId, isDeleted: false });
  }

  async getVisibleTestimonials(options = {}) {
    const limit = parseInt(options.limit) || 10;
    return this.model
      .find({ isVisible: true, isDeleted: false })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('userId', 'name');
  }

  async getAllReviews(filter = {}, options = {}) {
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
        .sort(options.sort || { createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('userId', 'name email'),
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

  async toggleVisibility(reviewId) {
    const review = await this.getById(reviewId);
    if (!review) throw new Error('Review not found');

    review.isVisible = !review.isVisible;
    return review.save();
  }
}

module.exports = new ReviewRepo();
