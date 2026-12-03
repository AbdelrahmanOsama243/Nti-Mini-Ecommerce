const { ReviewRepo, OrderRepo, UserRepo } = require('../Repos');
const { validate, reviewSchema, objectId, paginationSchema } = require('../Utilities/validations');

const getReviews = async (req, res, next) => {
  try {
    const { isValid, value } = validate(paginationSchema, req.query);
    const options = isValid ? value : { page: 1, limit: 10 };

    const result = await ReviewRepo.findActiveWithPagination(
      { isVisible: true },
      options
    );

    res.status(200).json({
      success: true,
      data: result.data,
      pagination: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      },
    });
  } catch (error) {
    next(error);
  }
};

const createReview = async (req, res, next) => {
  try {
    const { isValid, message, value } = validate(reviewSchema, req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    const hasDeliveredOrder = await OrderRepo.hasDeliveredOrder(req.user._id);
    if (!hasDeliveredOrder) {
      return res.status(403).json({
        success: false,
        message: 'You must have at least one delivered order to create a review.',
      });
    }

    const { rating, comment } = value;
    const newReview = await ReviewRepo.create({
      userId: req.user._id,
      rating,
      comment,
      isVisible: false,
    });

    res.status(201).json({
      success: true,
      message: 'Review created successfully.',
      review: newReview,
    });
  } catch (error) {
    next(error);
  }
};

const updateReview = async (req, res, next) => {
  try {
    const { reviewId } = req.params;
    const { isValid: idValid } = validate(objectId, reviewId);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid review ID format.',
      });
    }

    const { isValid, message, value } = validate(reviewSchema, req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    const review = await ReviewRepo.getById(reviewId);
    if (!review || review.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Review not found.',
      });
    }

    if (review.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only edit your own reviews.',
      });
    }

    const { rating, comment } = value;
    review.rating = rating;
    review.comment = comment;
    const updatedReview = await review.save();

    res.status(200).json({
      success: true,
      message: 'Review updated successfully.',
      review: updatedReview,
    });
  } catch (error) {
    next(error);
  }
};

const deleteReview = async (req, res, next) => {
  try {
    const { reviewId } = req.params;
    const { isValid: idValid } = validate(objectId, reviewId);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid review ID format.',
      });
    }

    const review = await ReviewRepo.getById(reviewId);
    if (!review || review.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Review not found.',
      });
    }

    if (review.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own reviews.',
      });
    }

    const deletedReview = await ReviewRepo.softDelete(reviewId);

    res.status(200).json({
      success: true,
      message: 'Review deleted successfully.',
      review: deletedReview,
    });
  } catch (error) {
    next(error);
  }
};

// Admin endpoints

const getAllReviews = async (req, res, next) => {
  try {
    const { isValid, value } = validate(paginationSchema, req.query);
    const options = isValid ? value : { page: 1, limit: 10 };

    const result = await ReviewRepo.findWithPagination({}, options);

    res.status(200).json({
      success: true,
      data: result.data,
      pagination: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      },
    });
  } catch (error) {
    next(error);
  }
};

const toggleReviewVisibility = async (req, res, next) => {
  try {
    const { reviewId } = req.params;
    const { isValid: idValid } = validate(objectId, reviewId);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid review ID format.',
      });
    }

    const review = await ReviewRepo.getById(reviewId);
    if (!review || review.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Review not found.',
      });
    }

    review.isVisible = !review.isVisible;
    const updatedReview = await review.save();

    res.status(200).json({
      success: true,
      message: 'Review visibility updated successfully.',
      review: updatedReview,
    });
  } catch (error) {
    next(error);
  }
};

const deleteReviewAdmin = async (req, res, next) => {
  try {
    const { reviewId } = req.params;
    const { isValid: idValid } = validate(objectId, reviewId);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid review ID format.',
      });
    }

    const review = await ReviewRepo.getById(reviewId);
    if (!review || review.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Review not found.',
      });
    }

    const deletedReview = await ReviewRepo.softDelete(reviewId);

    res.status(200).json({
      success: true,
      message: 'Review deleted successfully.',
      review: deletedReview,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getReviews,
  createReview,
  updateReview,
  deleteReview,
  getAllReviews,
  toggleReviewVisibility,
  deleteReviewAdmin,
};
