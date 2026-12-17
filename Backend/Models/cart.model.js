const mongoose = require('mongoose');
const { Schema } = mongoose;

const cartProductsSchema = new mongoose.Schema(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be an integer.",
      },
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    previousPrice: {
      type: Number,
      default: null,
      min: 0,
    },
    isPriceChanged: {
      type: Boolean,
      default: false,
    },
  },
  {
    _id: false,
  }
);

const cartSchema = new mongoose.Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    products: {
      type: [cartProductsSchema],
      default: [],
    },
    revision: {
      type: Number,
      default: 0,
      min: 0,
    },
    checkoutKey: {
      type: String,
      default: null,
    },
    checkoutLockExpiresAt: {
      type: Date,
      default: null,
    },
    priceReviewKey: {
      type: String,
      default: null,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// One active (non-deleted) cart per user. Soft-deleted carts are excluded so
// they do not block a new active cart for the same user.
cartSchema.index(
  { userId: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false },
    name: 'unique_active_cart_per_user',
  }
);

module.exports = mongoose.model('Cart', cartSchema);
