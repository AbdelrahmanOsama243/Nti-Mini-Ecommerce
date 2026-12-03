const { SubCategory } = require('../Models/index');
const BaseRepo = require('./Base.repo.js');

class SubCategoryRepo extends BaseRepo {
  constructor() {
    super(SubCategory);
  }

  async findByName(name) {
    return this.findOne({ name, isDeleted: false });
  }

  async findBySlug(slug) {
    return this.findOne({ slug, isDeleted: false });
  }
}

module.exports = new SubCategoryRepo();
