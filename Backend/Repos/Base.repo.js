class BaseRepo {
  constructor(model) {
    this.model = model;
  }

  async getById(id) {
    return this.model.findById(id);
  }

  async getAll(filter = {}, options = {}) {
    return this.model.find(filter, null, options);
  }

  async create(data) {
    return this.model.create(data);
  }

  async update(id, data) {
    return this.model.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  }

  async delete(id) {
    return this.model.findByIdAndDelete(id);
  }

  async softDelete(id) {
    return this.model.findByIdAndUpdate(
      id,
      { isDeleted: true, deletedAt: new Date() },
      { new: true }
    );
  }

  async restore(id) {
    return this.model.findByIdAndUpdate(
      id,
      { isDeleted: false, deletedAt: null },
      { new: true }
    );
  }

  async findActive(filter = {}, options = {}) {
    return this.model.find({ ...filter, isDeleted: false }, null, options);
  }

  async findActiveById(id) {
    return this.model.findOne({ _id: id, isDeleted: false });
  }

  async findOne(filter) {
    return this.model.findOne(filter);
  }

  async countDocuments(filter = {}) {
    return this.model.countDocuments(filter);
  }

  async findWithPagination(filter = {}, options = {}) {
    const page = parseInt(options.page) || 1;
    const limit = parseInt(options.limit) || 10;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.model.find(filter).skip(skip).limit(limit),
      this.model.countDocuments(filter),
    ]);

    return {
      data,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      total,
    };
  }

  async findActiveWithPagination(filter = {}, options = {}) {
    return this.findWithPagination({ ...filter, isDeleted: false }, options);
  }
}

module.exports = BaseRepo;
