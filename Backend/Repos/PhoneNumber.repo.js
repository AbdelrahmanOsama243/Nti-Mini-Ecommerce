const { PhoneNumber, User } = require('../Models/index');
const BaseRepo = require('./Base.repo.js');

class PhoneNumberRepo extends BaseRepo {
  constructor() {
    super(PhoneNumber);
  }

  async findByNumber(number) {
    return this.findOne({ number, isDeleted: false });
  }

  async setDefault(userId, phoneId, phoneIds = []) {
    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');

    await this.model.updateMany(
      {
        _id: { $in: phoneIds.length ? phoneIds : user.phoneNumbers },
        isDeleted: false,
        userId,
      },
      { $set: { isDefault: false, userId } }
    );

    return this.model.findOneAndUpdate(
      { _id: phoneId, userId, isDeleted: false },
      { $set: { isDefault: true } },
      { new: true, runValidators: true }
    );
  }

  async getUserPhoneNumbers(phoneIds = [], userId) {
    const filter = { _id: { $in: phoneIds } };
    if (userId) {
      filter.$or = [{ userId }, { userId: { $exists: false } }];
    }
    return this.model
      .find({ ...filter, isDeleted: false })
      .sort({ isDefault: -1, createdAt: 1 });
  }

  async softDeleteOwned(phoneId, userId) {
    return this.model.findOneAndUpdate(
      {
        _id: phoneId,
        isDeleted: false,
        $or: [{ userId }, { userId: { $exists: false } }],
      },
      { $set: { isDeleted: true, deletedAt: new Date(), isDefault: false, userId } },
      { new: true }
    );
  }
}

module.exports = new PhoneNumberRepo();
