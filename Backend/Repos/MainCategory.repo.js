const { MainCategory } = require('../Models/index');
const BaseRepo = require('./Base.repo.js');

class MainCategoryRepo extends BaseRepo {
  constructor() {
    super(MainCategory);
  }

  async findByName(name) {
    return this.findOne({ name, isDeleted: false });
  }

  async findBySlug(slug) {
    return this.findOne({ slug, isDeleted: false });
  }

  async findActiveWithSubcategories(options = {}) {
    return this.model
      .find({ isDeleted: false }, null, options)
      .populate({
        path: 'subcategories',
        match: { isDeleted: false },
        select: 'name slug',
      });
  }

  async getWithSubcategories(id) {
    return this.model
      .findOne({ _id: id, isDeleted: false })
      .populate({
        path: 'subcategories',
        match: { isDeleted: false },
        select: 'name slug',
      });
  }

  async addSubCategory(mainCategoryId, subCategoryId) {
    return this.model.findByIdAndUpdate(
      mainCategoryId,
      { $addToSet: { subcategories: subCategoryId } },
      { new: true }
    );
  }

  async removeSubCategory(mainCategoryId, subCategoryId) {
    return this.model.findByIdAndUpdate(
      mainCategoryId,
      { $pull: { subcategories: subCategoryId } },
      { new: true }
    );
  }
}

module.exports = new MainCategoryRepo();
