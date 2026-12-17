const { Address, User } = require('../Models/index');
const BaseRepo = require('./Base.repo.js');

class AddressRepo extends BaseRepo {
  constructor() {
    super(Address);
  }

  async setDefault(userId, addressId, addressIds = []) {
    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');

    await this.model.updateMany(
      {
        _id: { $in: addressIds.length ? addressIds : user.addresses },
        isDeleted: false,
        userId,
      },
      { $set: { isDefault: false, userId } }
    );

    return this.model.findOneAndUpdate(
      { _id: addressId, userId, isDeleted: false },
      { $set: { isDefault: true } },
      { new: true, runValidators: true }
    );
  }

  async getUserAddresses(addressIds = [], userId) {
    const filter = { _id: { $in: addressIds } };
    if (userId) {
      filter.$or = [{ userId }, { userId: { $exists: false } }];
    }
    return this.model
      .find({ ...filter, isDeleted: false })
      .sort({ isDefault: -1, createdAt: 1 });
  }

  async softDeleteOwned(addressId, userId) {
    return this.model.findOneAndUpdate(
      {
        _id: addressId,
        isDeleted: false,
        $or: [{ userId }, { userId: { $exists: false } }],
      },
      { $set: { isDeleted: true, deletedAt: new Date(), isDefault: false, userId } },
      { new: true }
    );
  }
}

module.exports = new AddressRepo();
