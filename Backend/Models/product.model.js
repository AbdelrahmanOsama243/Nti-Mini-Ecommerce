const mongoose = require('mongoose');
const productCategorySchema = new mongoose.Schema(
  {
    mainCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Maincategory",
      required: true,
    },
    subCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubCategory",
      required: true,
    },
  },
  {
    _id: false,
  }
);
const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Stock must be a non-negative integer.",
      },
    },
    images: {
      type: [
        {
          type: String,
          trim: true,
        },
      ],
      default: [],
    },
    videos: {
      type: [String],
      default: [],
    },
    categories: {
      type: [productCategorySchema],
      default: [],
    },
    seasons: {
      type: [
        {
          type: String,
          enum: ["spring", "summer", "autumn", "winter", "all_seasons"],
        },
      ],
      required: true,
      validate: {
        validator(values) {
          if (!values || values.length === 0) return false;
          if (values.includes("all_seasons") && values.length > 1) return false;
          return new Set(values).size === values.length;
        },
        message:
          "Select at least one season. all_seasons cannot be combined with other seasons.",
      },
    },
    isNew: {
      type: Boolean,
      default: false,
    },
    isBestSeller: {
      type: Boolean,
      default: false,
    },
    isVisible: {
      type: Boolean,
      default: true,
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

productSchema.path("categories").validate({
  validator(categories) {
    const keys = categories.map(
      (item) => `${item.mainCategory.toString()}:${item.subCategory.toString()}`
    );
    return new Set(keys).size === keys.length;
  },
  message: "The same main category and subcategory combination cannot be repeated.",
});

module.exports = mongoose.model('Product', productSchema);