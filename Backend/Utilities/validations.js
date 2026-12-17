const Joi = require('joi');

const objectId = Joi.string()
  .trim()
  .pattern(/^[0-9a-fA-F]{24}$/)
  .messages({
    'string.pattern.base': 'Invalid identifier format.',
    'string.empty': 'Identifier is required.',
    'any.required': 'Identifier is required.',
  });

const registerSchema = Joi.object({
  name: Joi.string().trim().min(3).max(80).required().messages({
    'string.empty': 'Name is required.',
    'string.min': 'Name must be at least 3 characters long.',
    'string.max': 'Name cannot exceed 80 characters.',
    'any.required': 'Name is required.',
  }),
  email: Joi.string().trim().lowercase().email().required().messages({
    'string.empty': 'Email is required.',
    'string.email': 'Please provide a valid email address.',
    'any.required': 'Email is required.',
  }),
  password: Joi.string().min(8).max(128).required().messages({
    'string.empty': 'Password is required.',
    'string.min': 'Password must be at least 8 characters long.',
    'string.max': 'Password cannot exceed 128 characters.',
    'any.required': 'Password is required.',
  }),
});

const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required().messages({
    'string.empty': 'Email is required.',
    'string.email': 'Please provide a valid email address.',
    'any.required': 'Email is required.',
  }),
  password: Joi.string().required().messages({
    'string.empty': 'Password is required.',
    'any.required': 'Password is required.',
  }),
});

const addressSchema = Joi.object({
  address: Joi.string().trim().min(5).max(500).required().messages({
    'string.empty': 'Address is required.',
    'string.min': 'Address must be at least 5 characters long.',
    'string.max': 'Address cannot exceed 500 characters.',
    'any.required': 'Address is required.',
  }),
  isDefault: Joi.boolean().default(false).messages({
    'boolean.base': 'isDefault must be true or false.',
  }),
});

const phoneNumberSchema = Joi.object({
  number: Joi.string()
    .trim()
    .pattern(/^\+?[0-9]{7,15}$/)
    .required()
    .messages({
      'string.empty': 'Phone number is required.',
      'string.pattern.base': 'Please provide a valid phone number.',
      'any.required': 'Phone number is required.',
    }),
  isDefault: Joi.boolean().default(false).messages({
    'boolean.base': 'isDefault must be true or false.',
  }),
});

const mainCategorySchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).required().messages({
    'string.empty': 'Category name is required.',
    'string.min': 'Category name must be at least 2 characters long.',
    'string.max': 'Category name cannot exceed 80 characters.',
    'any.required': 'Category name is required.',
  }),
});

const subCategorySchema = Joi.object({
  maincategory: objectId.required().messages({
    'any.required': 'Main category is required.',
  }),
  name: Joi.string().trim().min(2).max(80).required().messages({
    'string.empty': 'Subcategory name is required.',
    'string.min': 'Subcategory name must be at least 2 characters long.',
    'string.max': 'Subcategory name cannot exceed 80 characters.',
    'any.required': 'Subcategory name is required.',
  }),
});

const productSchema = Joi.object({
  name: Joi.string().trim().min(3).max(120).required().messages({
    'string.empty': 'Product name is required.',
    'string.min': 'Product name must be at least 3 characters long.',
    'string.max': 'Product name cannot exceed 120 characters.',
    'any.required': 'Product name is required.',
  }),
  description: Joi.string().trim().min(10).max(3000).required().messages({
    'string.empty': 'Description is required.',
    'string.min': 'Description must be at least 10 characters long.',
    'string.max': 'Description cannot exceed 3000 characters.',
    'any.required': 'Description is required.',
  }),
  price: Joi.number().min(0).required().messages({
    'number.base': 'Price must be a number.',
    'number.min': 'Price cannot be negative.',
    'any.required': 'Price is required.',
  }),
  stock: Joi.number().integer().min(0).required().messages({
    'number.base': 'Stock must be a number.',
    'number.integer': 'Stock must be a whole number.',
    'number.min': 'Stock cannot be negative.',
    'any.required': 'Stock is required.',
  }),
  images: Joi.array().items(Joi.string().trim().uri()).default([]).messages({
    'string.uri': 'Each image must be a valid URL.',
    'array.base': 'Images must be a list.',
  }),
  categories: Joi.array()
    .items(
      Joi.object({
        mainCategory: objectId.required().messages({
          'any.required': 'Main category is required.',
        }),
        subCategory: objectId.required().messages({
          'any.required': 'Subcategory is required.',
        }),
      })
    )
    .unique((a, b) =>
      a.mainCategory === b.mainCategory && a.subCategory === b.subCategory
    )
    .default([])
    .messages({
      'array.base': 'Categories must be a list.',
      'array.unique':
        'The same main category and subcategory combination cannot be repeated.',
    }),
  seasons: Joi.array()
    .items(
      Joi.string().valid(
        'spring',
        'summer',
        'autumn',
        'winter',
        'all_seasons'
      )
    )
    .min(1)
    .unique()
    .required()
    .messages({
      'array.base': 'Seasons must be a list.',
      'array.min': 'Select at least one season.',
      'array.unique': 'Seasons cannot be repeated.',
      'any.only': 'Season must be spring, summer, autumn, winter or all_seasons.',
      'any.required': 'At least one season is required.',
    })
    .custom((value, helpers) => {
      if (value.includes('all_seasons') && value.length > 1) {
        return helpers.error('any.invalid');
      }
      return value;
    }, 'all_seasons cannot be combined with other seasons'),
  isNew: Joi.boolean().default(false).messages({
    'boolean.base': 'isNew must be true or false.',
  }),
  isBestSeller: Joi.boolean().default(false).messages({
    'boolean.base': 'isBestSeller must be true or false.',
  }),
  isVisible: Joi.boolean().default(true).messages({
    'boolean.base': 'isVisible must be true or false.',
  }),
});

const addToCartSchema = Joi.object({
  product: objectId.required().messages({
    'any.required': 'Product is required.',
  }),
  quantity: Joi.number().integer().min(1).default(1).messages({
    'number.base': 'Quantity must be a number.',
    'number.integer': 'Quantity must be a whole number.',
    'number.min': 'Quantity must be at least 1.',
  }),
});

const updateCartQuantitySchema = Joi.object({
  quantity: Joi.number().integer().min(1).required().messages({
    'number.base': 'Quantity must be a number.',
    'number.integer': 'Quantity must be a whole number.',
    'number.min': 'Quantity must be at least 1.',
    'any.required': 'Quantity is required.',
  }),
});

const mergeCartSchema = Joi.object({
  items: Joi.array()
    .items(
      Joi.object({
        productId: objectId.required().messages({
          'any.required': 'Product ID is required.',
        }),
        quantity: Joi.number().integer().min(1).default(1).messages({
          'number.base': 'Quantity must be a number.',
          'number.integer': 'Quantity must be a whole number.',
          'number.min': 'Quantity must be at least 1.',
        }),
      })
    )
    .min(1)
    .required()
    .messages({
      'array.base': 'Items must be an array.',
      'array.min': 'At least one item is required to merge.',
      'any.required': 'Items are required.',
    }),
});

const createOrderSchema = Joi.object({
  shippingAddress: objectId.required().messages({
    'any.required': 'Shipping address is required.',
  }),
  phoneNumber: objectId.required().messages({
    'any.required': 'Phone number is required.',
  }),
  paymentMethod: Joi.string().valid('cod').default('cod').messages({
    'any.only': 'Only Cash on Delivery is supported.',
  }),
});

const idempotencyKeySchema = Joi.string()
  .trim()
  .min(16)
  .max(128)
  .pattern(/^[A-Za-z0-9._:-]+$/)
  .required()
  .messages({
    'string.empty': 'Checkout attempt key is required.',
    'string.min': 'Checkout attempt key is invalid.',
    'string.max': 'Checkout attempt key is invalid.',
    'string.pattern.base': 'Checkout attempt key is invalid.',
    'any.required': 'Checkout attempt key is required.',
  });

const updateOrderStatusSchema = Joi.object({
  status: Joi.string()
    .valid(
      'pending',
      'prepared',
      'shipped',
      'delivered',
      'canceled',
      'rejected',
      'refunded'
    )
    .required()
    .messages({
      'string.empty': 'Order status is required.',
      'any.only': 'Invalid order status.',
      'any.required': 'Order status is required.',
    }),
});

const reviewSchema = Joi.object({
  rating: Joi.number().integer().min(1).max(5).required().messages({
    'number.base': 'Rating must be a number.',
    'number.integer': 'Rating must be a whole number.',
    'number.min': 'Rating must be at least 1.',
    'number.max': 'Rating cannot exceed 5.',
    'any.required': 'Rating is required.',
  }),
  comment: Joi.string().trim().min(3).max(1000).required().messages({
    'string.empty': 'Comment is required.',
    'string.min': 'Comment must be at least 3 characters long.',
    'string.max': 'Comment cannot exceed 1000 characters.',
    'any.required': 'Comment is required.',
  }),
});

const updateUserSchema = Joi.object({
  name: Joi.string().trim().min(3).max(80).messages({
    'string.min': 'Name must be at least 3 characters long.',
    'string.max': 'Name cannot exceed 80 characters.',
  }),
}).min(1).messages({
  'object.min': 'At least one field must be provided.',
});

const updateOrderItemsSchema = Joi.object({
  products: Joi.array()
    .items(Joi.object({
      product: objectId.required(),
      quantity: Joi.number().integer().min(1).required(),
    }))
    .min(1)
    .required()
    .messages({
      'array.base': 'Products must be a list.',
      'array.min': 'At least one product is required.',
      'any.required': 'Products are required.',
    }),
});

const updateAddressSchema = Joi.object({
  address: Joi.string().trim().min(5).max(500).messages({
    'string.min': 'Address must be at least 5 characters long.',
    'string.max': 'Address cannot exceed 500 characters.',
  }),
  isDefault: Joi.boolean().messages({
    'boolean.base': 'isDefault must be true or false.',
  }),
}).min(1).messages({
  'object.min': 'At least one field must be provided.',
});

const updatePhoneNumberSchema = Joi.object({
  number: Joi.string()
    .trim()
    .pattern(/^\+?[0-9]{7,15}$/)
    .messages({
      'string.pattern.base': 'Please provide a valid phone number.',
    }),
  isDefault: Joi.boolean().messages({
    'boolean.base': 'isDefault must be true or false.',
  }),
}).min(1).messages({
  'object.min': 'At least one field must be provided.',
});

const updateMainCategorySchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).messages({
    'string.min': 'Category name must be at least 2 characters long.',
    'string.max': 'Category name cannot exceed 80 characters.',
  }),
}).min(1).messages({
  'object.min': 'At least one field must be provided.',
});

const createSubCategorySchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).required().messages({
    'string.empty': 'Subcategory name is required.',
    'string.min': 'Subcategory name must be at least 2 characters long.',
    'string.max': 'Subcategory name cannot exceed 80 characters.',
    'any.required': 'Subcategory name is required.',
  }),
  mainCategoryIds: Joi.array()
    .items(objectId.required())
    .min(1)
    .required()
    .messages({
      'array.base': 'Main categories must be an array.',
      'array.min': 'Select at least one main category.',
      'any.required': 'Main category IDs are required.',
    }),
});

const updateSubCategorySchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).messages({
    'string.min': 'Subcategory name must be at least 2 characters long.',
    'string.max': 'Subcategory name cannot exceed 80 characters.',
  }),
}).min(1).messages({
  'object.min': 'At least one field must be provided.',
});

const updateProductSchema = Joi.object({
  name: Joi.string().trim().min(3).max(120).messages({
    'string.min': 'Product name must be at least 3 characters long.',
    'string.max': 'Product name cannot exceed 120 characters.',
  }),
  description: Joi.string().trim().min(10).max(3000).messages({
    'string.min': 'Description must be at least 10 characters long.',
    'string.max': 'Description cannot exceed 3000 characters.',
  }),
  price: Joi.number().min(0).messages({
    'number.base': 'Price must be a number.',
    'number.min': 'Price cannot be negative.',
  }),
  stock: Joi.number().integer().min(0).messages({
    'number.base': 'Stock must be a number.',
    'number.integer': 'Stock must be a whole number.',
    'number.min': 'Stock cannot be negative.',
  }),
  images: Joi.array().items(Joi.string().trim().uri()).messages({
    'string.uri': 'Each image must be a valid URL.',
    'array.base': 'Images must be a list.',
  }),
  categories: Joi.array()
    .items(
      Joi.object({
        mainCategory: objectId.required(),
        subCategory: objectId.required(),
      })
    )
    .unique((a, b) =>
      a.mainCategory === b.mainCategory && a.subCategory === b.subCategory
    )
    .messages({
      'array.unique':
        'The same main category and subcategory combination cannot be repeated.',
    }),
  seasons: Joi.array()
    .items(
      Joi.string().valid(
        'spring',
        'summer',
        'autumn',
        'winter',
        'all_seasons'
      )
    )
    .unique()
    .messages({
      'array.base': 'Seasons must be a list.',
      'array.unique': 'Seasons cannot be repeated.',
      'any.only': 'Season must be spring, summer, autumn, winter or all_seasons.',
    }),
  isNew: Joi.boolean().messages({
    'boolean.base': 'isNew must be true or false.',
  }),
  isBestSeller: Joi.boolean().messages({
    'boolean.base': 'isBestSeller must be true or false.',
  }),
  isVisible: Joi.boolean().messages({
    'boolean.base': 'isVisible must be true or false.',
  }),
}).min(1).messages({
  'object.min': 'At least one field must be provided.',
});

const updateProductStockSchema = Joi.object({
  stock: Joi.number().integer().min(0).required().messages({
    'number.base': 'Stock must be a number.',
    'number.integer': 'Stock must be a whole number.',
    'number.min': 'Stock cannot be negative.',
    'any.required': 'Stock is required.',
  }),
});

const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1).messages({
    'number.base': 'Page must be a number.',
    'number.integer': 'Page must be a whole number.',
    'number.min': 'Page must be at least 1.',
  }),
  limit: Joi.number().integer().min(1).max(100).default(10).messages({
    'number.base': 'Limit must be a number.',
    'number.integer': 'Limit must be a whole number.',
    'number.min': 'Limit must be at least 1.',
    'number.max': 'Limit cannot exceed 100.',
  }),
});

const replaceMediaSchema = Joi.object({
  oldPath: Joi.string().required().messages({
    'string.empty': 'oldPath is required.',
    'any.required': 'oldPath is required.',
  }),
});

const deleteMediaSchema = Joi.object({
  type: Joi.string().valid('image', 'video').required().messages({
    'any.only': 'type must be "image" or "video".',
    'string.empty': 'type is required.',
    'any.required': 'type is required.',
  }),
  filePath: Joi.string().required().messages({
    'string.empty': 'filePath is required.',
    'any.required': 'filePath is required.',
  }),
});

const validate = (schema, data) => {
  const { error, value } = schema.validate(data, {
    abortEarly: true,
    stripUnknown: true,
  });

  if (error) {
    return {
      isValid: false,
      message: error.details[0].message,
    };
  }

  return {
    isValid: true,
    value,
  };
};

module.exports = {
  validate,
  objectId,
  registerSchema,
  loginSchema,
  addressSchema,
  phoneNumberSchema,
  mainCategorySchema,
  subCategorySchema,
  productSchema,
  addToCartSchema,
  updateCartQuantitySchema,
  mergeCartSchema,
  createOrderSchema,
  idempotencyKeySchema,
  updateOrderStatusSchema,
  reviewSchema,
  updateUserSchema,
  updateOrderItemsSchema,
  updateAddressSchema,
  updatePhoneNumberSchema,
  updateMainCategorySchema,
  createSubCategorySchema,
  updateSubCategorySchema,
  updateProductSchema,
  updateProductStockSchema,
  paginationSchema,
  replaceMediaSchema,
  deleteMediaSchema,
};
