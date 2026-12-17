const { MainCategoryRepo, SubCategoryRepo } = require('../Repos');
const { validate, mainCategorySchema, updateMainCategorySchema, objectId, paginationSchema } = require('../Utilities/validations');

const getMainCategories = async (req, res, next) => {
  try {
    const { isValid, value } = validate(paginationSchema, req.query);
    const options = isValid ? value : { page: 1, limit: 10 };

    const result = await MainCategoryRepo.findActiveWithPagination(
      { isVisible: { $ne: false } },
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

const getAdminMainCategories = async (req, res, next) => {
  try {
    const { isValid, value } = validate(paginationSchema, req.query);
    const options = isValid ? value : { page: 1, limit: 10 };

    const { isVisible, isDeleted, search } = req.query;

    let filter = { isDeleted: isDeleted !== undefined ? isDeleted === 'true' : false };

    if (isVisible === 'true') filter.isVisible = { $ne: false };
    if (isVisible === 'false') filter.isVisible = false;

    if (search) {
      filter.name = { $regex: search, $options: 'i' };
    }

    const result = await MainCategoryRepo.findWithPagination(filter, options);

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

const getMainCategoryById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isValid: idValid } = validate(objectId, id);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID format.',
      });
    }

    const category = await MainCategoryRepo.findOne({
      _id: id,
      isDeleted: false,
      isVisible: { $ne: false },
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found.',
      });
    }

    res.status(200).json({
      success: true,
      category,
    });
  } catch (error) {
    next(error);
  }
};

const createMainCategory = async (req, res, next) => {
  try {
    const { isValid, message, value } = validate(mainCategorySchema, req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    const { name } = value;
    const newCategory = await MainCategoryRepo.create({
      name,
      subcategories: [],
      isVisible: true,
    });

    res.status(201).json({
      success: true,
      message: 'Main category created successfully.',
      category: newCategory,
    });
  } catch (error) {
    next(error);
  }
};

const updateMainCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isValid: idValid } = validate(objectId, id);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID format.',
      });
    }

    const { isValid, message, value } = validate(updateMainCategorySchema, req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    const category = await MainCategoryRepo.getById(id);
    if (!category || category.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Category not found.',
      });
    }

    const { name } = value;
    if (name) category.name = name;

    const updatedCategory = await category.save();

    res.status(200).json({
      success: true,
      message: 'Main category updated successfully.',
      category: updatedCategory,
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
        message: 'Invalid category ID format.',
      });
    }

    const category = await MainCategoryRepo.getById(id);
    if (!category || category.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Category not found.',
      });
    }

    category.isVisible = !category.isVisible;
    const updatedCategory = await category.save();

    res.status(200).json({
      success: true,
      message: 'Category visibility updated successfully.',
      category: updatedCategory,
    });
  } catch (error) {
    next(error);
  }
};

const deleteMainCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isValid: idValid } = validate(objectId, id);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID format.',
      });
    }

    const category = await MainCategoryRepo.getById(id);
    if (!category || category.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Category not found.',
      });
    }

    const deletedCategory = await MainCategoryRepo.softDelete(id);

    res.status(200).json({
      success: true,
      message: 'Main category deleted successfully.',
      category: deletedCategory,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMainCategories,
  getAdminMainCategories,
  getMainCategoryById,
  createMainCategory,
  updateMainCategory,
  toggleVisibility,
  deleteMainCategory,
};
