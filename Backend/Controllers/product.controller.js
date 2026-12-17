const { ProductRepo, MainCategoryRepo, SubCategoryRepo, CartRepo } = require('../Repos');
const { Cart, Order } = require('../Models/index');
const { validate, productSchema, updateProductSchema, updateProductStockSchema, objectId, paginationSchema, replaceMediaSchema, deleteMediaSchema } = require('../Utilities/validations');
const fs = require('fs');
const path = require('path');

const cleanupUploadedFiles = (files = {}) => {
  for (const file of Object.values(files).flat()) {
    if (!file.path) continue;
    fs.unlink(file.path, (error) => {
      if (error && error.code !== 'ENOENT') {
        console.error('Error cleaning uploaded media:', error.message);
      }
    });
  }
};

const getLocalUploadPath = (mediaPath) => {
  if (typeof mediaPath !== 'string' || !mediaPath.startsWith('/uploads/')) {
    return null;
  }

  const uploadsRoot = path.resolve(__dirname, '..', 'uploads');
  const relativeMediaPath = mediaPath.slice('/uploads/'.length).split(/[?#]/, 1)[0];
  const localPath = path.resolve(uploadsRoot, relativeMediaPath);
  const relativePath = path.relative(uploadsRoot, localPath);
  if (
    !relativePath
    || relativePath === '..'
    || relativePath.startsWith(`..${path.sep}`)
    || path.isAbsolute(relativePath)
  ) {
    return null;
  }

  return localPath;
};

const deleteLocalUpload = (mediaPath) => {
  const filePath = getLocalUploadPath(mediaPath);
  if (!filePath) return;

  fs.unlink(filePath, (error) => {
    if (error && error.code !== 'ENOENT') {
      console.error('Error deleting uploaded media:', error.message);
    }
  });
};

const validateCategoryAssignments = async (categories) => {
  for (const cat of categories) {
    const mainCatId = cat.mainCategory && cat.mainCategory._id
      ? cat.mainCategory._id
      : cat.mainCategory;
    const subCatId = cat.subCategory && cat.subCategory._id
      ? cat.subCategory._id
      : cat.subCategory;

    const mainCat = await MainCategoryRepo.getById(mainCatId);
    if (!mainCat || mainCat.isDeleted || mainCat.isVisible === false) {
      return `Main category does not exist or is not active.`;
    }

    const subCat = await SubCategoryRepo.getById(subCatId);
    if (!subCat || subCat.isDeleted || subCat.isVisible === false) {
      return `Subcategory does not exist or is not active.`;
    }

    // Resolve subcategory IDs from the parent's list, handling both raw
    // ObjectIds and populated subcategory objects.
    const rawSubs = Array.isArray(mainCat.subcategories) ? mainCat.subcategories : [];
    const mainSubIds = rawSubs.map((id) => {
      if (id && typeof id === 'object' && id._id) return id._id.toString();
      return id.toString();
    });
    const linkedInMain = mainSubIds.includes(subCatId.toString());
    const legacyParentMatch =
      mainSubIds.length === 0 &&
      subCat.maincategory &&
      subCat.maincategory.toString() === mainCatId.toString();

    if (!linkedInMain && !legacyParentMatch) {
      const mainName = mainCat.name || 'Unknown';
      const subName = subCat.name || 'Unknown';
      return `The selected Subcategory "${subName}" is not associated with the selected Main Category "${mainName}". Please review your selections.`;
    }
  }
  return null;
};

const getProducts = async (req, res, next) => {
  try {
    const { isValid, value } = validate(paginationSchema, req.query);
    const options = isValid ? value : { page: 1, limit: 10 };

    let filter = { isDeleted: false, isVisible: true };
    const { search, mainCategory, subCategory, season, isNew, isBestSeller } = req.query;

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    if (mainCategory) {
      const { isValid: idValid } = validate(objectId, mainCategory);
      if (!idValid) {
        return res.status(400).json({
          success: false,
          message: 'Invalid main category ID format.',
        });
      }
      filter['categories.mainCategory'] = mainCategory;

      if (subCategory) {
        const { isValid: subIdValid } = validate(objectId, subCategory);
        if (!subIdValid) {
          return res.status(400).json({
            success: false,
            message: 'Invalid subcategory ID format.',
          });
        }
        filter['categories.subCategory'] = subCategory;
      }
    }

    if (season) {
      filter.seasons = { $in: [season, 'all_seasons'] };
    }

    if (isNew === 'true') filter.isNew = true;
    if (isBestSeller === 'true') filter.isBestSeller = true;

    const result = await ProductRepo.findProductsWithPagination(filter, options);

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

const getAdminProducts = async (req, res, next) => {
  try {
    const { isValid, value } = validate(paginationSchema, req.query);
    const options = isValid ? value : { page: 1, limit: 10 };

    const {
      search,
      mainCategory,
      subCategory,
      season,
      isNew,
      isBestSeller,
      isVisible,
      isDeleted,
    } = req.query;

    let filter = { isDeleted: isDeleted !== undefined ? isDeleted === 'true' : false };

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    if (mainCategory) {
      const { isValid: idValid } = validate(objectId, mainCategory);
      if (!idValid) {
        return res.status(400).json({
          success: false,
          message: 'Invalid main category ID format.',
        });
      }
      filter['categories.mainCategory'] = mainCategory;

      if (subCategory) {
        const { isValid: subIdValid } = validate(objectId, subCategory);
        if (!subIdValid) {
          return res.status(400).json({
            success: false,
            message: 'Invalid subcategory ID format.',
          });
        }
        filter['categories.subCategory'] = subCategory;
      }
    }

    if (season) {
      filter.seasons = { $in: [season, 'all_seasons'] };
    }

    if (isNew === 'true') filter.isNew = true;
    if (isBestSeller === 'true') filter.isBestSeller = true;
    if (isVisible === 'true') filter.isVisible = true;
    if (isVisible === 'false') filter.isVisible = false;

    const result = await ProductRepo.findProductsWithPagination(filter, options);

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

const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isValid: idValid } = validate(objectId, id);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format.',
      });
    }

    const product = await ProductRepo.getById(id);
    if (!product || product.isDeleted || !product.isVisible) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    next(error);
  }
};

const getAdminProductById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isValid: idValid } = validate(objectId, id);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format.',
      });
    }

    const product = await ProductRepo.getById(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    next(error);
  }
};

const createProduct = async (req, res, next) => {
  try {
    const { isValid, message, value } = validate(productSchema, req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    const { name, description, price, stock, images, categories, seasons, isNew, isBestSeller, isVisible } = value;

    if (categories && categories.length > 0) {
      const categoryError = await validateCategoryAssignments(categories);
      if (categoryError) {
        return res.status(400).json({
          success: false,
          message: categoryError,
        });
      }
    }

    const newProduct = await ProductRepo.create({
      name,
      description,
      price,
      stock,
      images: images || [],
      categories: categories || [],
      seasons,
      isNew: isNew || false,
      isBestSeller: isBestSeller || false,
      isVisible: isVisible !== false,
    });

    res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      product: newProduct,
    });
  } catch (error) {
    next(error);
  }
};

const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isValid: idValid } = validate(objectId, id);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format.',
      });
    }

    const { isValid, message, value } = validate(updateProductSchema, req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    const product = await ProductRepo.getById(id);
    if (!product || product.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    const { name, description, price, stock, images, categories, seasons, isNew, isBestSeller, isVisible } = value;

    if (categories && categories.length > 0) {
      const categoryError = await validateCategoryAssignments(categories);
      if (categoryError) {
        return res.status(400).json({
          success: false,
          message: categoryError,
        });
      }
    }

    if (name) product.name = name;
    if (description) product.description = description;
    if (price !== undefined) product.price = price;
    if (stock !== undefined) product.stock = stock;
    if (images) product.images = images;
    if (categories !== undefined) product.categories = categories;
    if (seasons) product.seasons = seasons;
    if (isNew !== undefined) product.isNew = isNew;
    if (isBestSeller !== undefined) product.isBestSeller = isBestSeller;
    if (isVisible !== undefined) product.isVisible = isVisible;

    const updatedProduct = await product.save();

    // Sync prices in active carts and pending orders containing this product
    const affectedCarts = await Cart.find({
      'products.product': product._id,
      isDeleted: false,
    });
    const latestMap = { [product._id.toString()]: product };
    for (const cart of affectedCarts) {
      await CartRepo.syncProductPrices(cart.userId, latestMap);
    }

    const affectedOrders = await Order.find({
      'products.product': product._id,
      status: 'pending',
      isDeleted: false,
    });
    for (const order of affectedOrders) {
      await OrderRepo.syncPendingOrderPrices(order._id, latestMap);
    }

    res.status(200).json({
      success: true,
      message: 'Product updated successfully.',
      product: updatedProduct,
    });
  } catch (error) {
    next(error);
  }
};

const toggleVisibility = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isValid: idValid } = validate(objectId, id);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format.',
      });
    }

    const product = await ProductRepo.getById(id);
    if (!product || product.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    product.isVisible = !product.isVisible;
    const updatedProduct = await product.save();

    res.status(200).json({
      success: true,
      message: 'Product visibility updated successfully.',
      product: updatedProduct,
    });
  } catch (error) {
    next(error);
  }
};

const updateStock = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isValid: idValid } = validate(objectId, id);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format.',
      });
    }

    const { isValid, message, value } = validate(updateProductStockSchema, req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    const product = await ProductRepo.getById(id);
    if (!product || product.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    const { stock } = value;
    product.stock = stock;
    const updatedProduct = await product.save();

    res.status(200).json({
      success: true,
      message: 'Product stock updated successfully.',
      product: updatedProduct,
    });
  } catch (error) {
    next(error);
  }
};

const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isValid: idValid } = validate(objectId, id);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format.',
      });
    }

    const product = await ProductRepo.getById(id);
    if (!product || product.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    const deletedProduct = await ProductRepo.softDelete(id);

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully.',
      product: deletedProduct,
    });
  } catch (error) {
    next(error);
  }
};

const addProductMedia = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { isValid: idValid } = validate(objectId, productId);
    if (!idValid) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format.',
      });
    }

    const product = await ProductRepo.getById(productId);
    if (!product || product.isDeleted) {
      cleanupUploadedFiles(req.files);
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    const newImages = (req.files?.images ?? [])
      .map((file) => `/uploads/products/images/${file.filename}`);
    const newVideos = (req.files?.videos ?? [])
      .map((file) => `/uploads/products/videos/${file.filename}`);

    if (newImages.length === 0 && newVideos.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No files provided.',
      });
    }

    const updatedProduct = await ProductRepo.addProductMedia(productId, newImages, newVideos);
    if (!updatedProduct) {
      cleanupUploadedFiles(req.files);
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Media added successfully.',
      product: updatedProduct,
      images: updatedProduct.images,
      videos: updatedProduct.videos,
    });
  } catch (error) {
    cleanupUploadedFiles(req.files);
    next(error);
  }
};

const replaceProductMedia = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { isValid: idValid } = validate(objectId, productId);
    if (!idValid) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format.',
      });
    }

    const product = await ProductRepo.getById(productId);
    if (!product || product.isDeleted) {
      cleanupUploadedFiles(req.files);
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    const { isValid: bodyValid, message: bodyMessage, value } = validate(replaceMediaSchema, req.body);
    if (!bodyValid) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({
        success: false,
        message: bodyMessage,
      });
    }

    const { oldPath } = value;

    let newFile = null;
    let mediaType = null;

    const totalFiles = (req.files?.images?.length || 0) + (req.files?.videos?.length || 0);
    if (totalFiles !== 1) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({
        success: false,
        message: 'Exactly one replacement file must be provided.',
      });
    }

    if (req.files?.images) {
      newFile = req.files.images[0];
      mediaType = 'images';
    } else if (req.files?.videos) {
      newFile = req.files.videos[0];
      mediaType = 'videos';
    }

    const mediaArray = mediaType === 'images' ? product.images : product.videos;
    if (!mediaArray.includes(oldPath)) {
      cleanupUploadedFiles(req.files);
      return res.status(400).json({
        success: false,
        message: `${mediaType === 'images' ? 'Image' : 'Video'} not found in product.`,
      });
    }

    const newPath = mediaType === 'images'
      ? `/uploads/products/images/${newFile.filename}`
      : `/uploads/products/videos/${newFile.filename}`;
    const updatedProduct = await ProductRepo.replaceProductMedia(productId, oldPath, newPath, mediaType);

    if (!updatedProduct) {
      cleanupUploadedFiles(req.files);
      return res.status(500).json({
        success: false,
        message: 'Failed to update product media.',
      });
    }

    deleteLocalUpload(oldPath);

    res.status(200).json({
      success: true,
      message: 'Media replaced successfully.',
      product: updatedProduct,
      images: updatedProduct.images,
      videos: updatedProduct.videos,
    });
  } catch (error) {
    cleanupUploadedFiles(req.files);
    next(error);
  }
};

const deleteProductMedia = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { isValid: idValid } = validate(objectId, productId);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format.',
      });
    }

    const product = await ProductRepo.getById(productId);
    if (!product || product.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    const { isValid: bodyValid, message: bodyMessage } = validate(deleteMediaSchema, req.body);
    if (!bodyValid) {
      return res.status(400).json({
        success: false,
        message: bodyMessage,
      });
    }

    const { type, filePath } = req.body;

    const mediaType = type === 'image' ? 'images' : 'videos';
    const mediaArray = product[mediaType];

    if (!mediaArray.includes(filePath)) {
      return res.status(400).json({
        success: false,
        message: `${type === 'image' ? 'Image' : 'Video'} not found in product.`,
      });
    }

    const updatedProduct = await ProductRepo.removeProductMedia(productId, filePath, mediaType);
    if (!updatedProduct) {
      return res.status(404).json({
        success: false,
        message: 'Product or media not found.',
      });
    }

    deleteLocalUpload(filePath);

    res.status(200).json({
      success: true,
      message: 'Media deleted successfully.',
      product: updatedProduct,
      images: updatedProduct.images,
      videos: updatedProduct.videos,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProducts,
  getAdminProducts,
  getProductById,
  getAdminProductById,
  createProduct,
  updateProduct,
  toggleVisibility,
  updateStock,
  deleteProduct,
  addProductMedia,
  replaceProductMedia,
  deleteProductMedia,
};
