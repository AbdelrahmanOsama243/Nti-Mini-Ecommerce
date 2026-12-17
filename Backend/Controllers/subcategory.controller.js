const { SubCategoryRepo, MainCategoryRepo } = require('../Repos');
const { validate, createSubCategorySchema, updateSubCategorySchema, objectId, paginationSchema } = require('../Utilities/validations');

const getSubCategories = async (req, res, next) => {
  try {
    const { mainCategoryId } = req.query;
    const { isValid, value } = validate(paginationSchema, req.query);
    const options = isValid ? value : { page: 1, limit: 10 };

    let filter = { isDeleted: false, isVisible: { $ne: false } };
    if (mainCategoryId) {
      const { isValid: idValid } = validate(objectId, mainCategoryId);
      if (!idValid) {
        return res.status(400).json({
          success: false,
          message: 'Invalid main category ID format.',
        });
      }
      filter.maincategory = mainCategoryId;
    }

    const result = await SubCategoryRepo.findActiveWithPagination(filter, options);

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

const getAdminSubCategories = async (req, res, next) => {
  try {
    const { mainCategoryId } = req.query;
    const { isValid, value } = validate(paginationSchema, req.query);
    const options = isValid ? value : { page: 1, limit: 10 };

    const { isVisible, isDeleted, search } = req.query;

    let filter = { isDeleted: isDeleted !== undefined ? isDeleted === 'true' : false };

    if (isVisible === 'true') filter.isVisible = { $ne: false };
    if (isVisible === 'false') filter.isVisible = false;

    if (mainCategoryId) {
      const { isValid: idValid } = validate(objectId, mainCategoryId);
      if (!idValid) {
        return res.status(400).json({
          success: false,
          message: 'Invalid main category ID format.',
        });
      }
      filter.maincategory = mainCategoryId;
    }

    if (search) {
      filter.name = { $regex: search, $options: 'i' };
    }

    const result = await SubCategoryRepo.findWithPagination(filter, options);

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

const getSubCategoryById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isValid: idValid } = validate(objectId, id);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid subcategory ID format.',
      });
    }

    const subcategory = await SubCategoryRepo.findOne({
      _id: id,
      isDeleted: false,
      isVisible: { $ne: false },
    });

    if (!subcategory) {
      return res.status(404).json({
        success: false,
        message: 'Subcategory not found.',
      });
    }

    res.status(200).json({
      success: true,
      subcategory,
    });
  } catch (error) {
    next(error);
  }
};

const getAdminSubCategoryById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isValid: idValid } = validate(objectId, id);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid subcategory ID format.',
      });
    }

    const subcategory = await SubCategoryRepo.getById(id);
    if (!subcategory || subcategory.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Subcategory not found.',
      });
    }

    res.status(200).json({
      success: true,
      subcategory,
    });
  } catch (error) {
    next(error);
  }
};

const createSubCategory = async (req, res, next) => {
  try {
    const { isValid, message, value } = validate(createSubCategorySchema, req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    const { name, mainCategoryIds } = value;

    const mainCategories = await MainCategoryRepo.model.find({
      _id: { $in: mainCategoryIds },
      isDeleted: false,
    });

    if (mainCategories.length !== mainCategoryIds.length) {
      return res.status(400).json({
        success: false,
        message: 'Some main categories do not exist or are deleted.',
      });
    }

    const newSubCategory = await SubCategoryRepo.create({
      name,
      maincategory: mainCategoryIds[0],
      isVisible: true,
    });

    for (const mainCat of mainCategories) {
      if (!mainCat.subcategories.includes(newSubCategory._id)) {
        mainCat.subcategories.push(newSubCategory._id);
        await mainCat.save();
      }
    }

    res.status(201).json({
      success: true,
      message: 'Subcategory created successfully.',
      subcategory: newSubCategory,
    });
  } catch (error) {
    next(error);
  }
};

const updateSubCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isValid: idValid } = validate(objectId, id);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid subcategory ID format.',
      });
    }

    const { isValid, message, value } = validate(updateSubCategorySchema, req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    const subcategory = await SubCategoryRepo.getById(id);
    if (!subcategory || subcategory.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Subcategory not found.',
      });
    }

    const { name } = value;
    if (name) subcategory.name = name;

    const updatedSubCategory = await subcategory.save();

    res.status(200).json({
      success: true,
      message: 'Subcategory updated successfully.',
      subcategory: updatedSubCategory,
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
        message: 'Invalid subcategory ID format.',
      });
    }

    const subcategory = await SubCategoryRepo.getById(id);
    if (!subcategory || subcategory.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Subcategory not found.',
      });
    }

    subcategory.isVisible = !subcategory.isVisible;
    const updatedSubCategory = await subcategory.save();

    res.status(200).json({
      success: true,
      message: 'Subcategory visibility updated successfully.',
      subcategory: updatedSubCategory,
    });
  } catch (error) {
    next(error);
  }
};

const deleteSubCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isValid: idValid } = validate(objectId, id);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid subcategory ID format.',
      });
    }

    const subcategory = await SubCategoryRepo.getById(id);
    if (!subcategory || subcategory.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Subcategory not found.',
      });
    }

    const deletedSubCategory = await SubCategoryRepo.softDelete(id);

    res.status(200).json({
      success: true,
      message: 'Subcategory deleted successfully.',
      subcategory: deletedSubCategory,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSubCategories,
  getAdminSubCategories,
  getSubCategoryById,
  getAdminSubCategoryById,
  createSubCategory,
  updateSubCategory,
  toggleVisibility,
  deleteSubCategory,
};
