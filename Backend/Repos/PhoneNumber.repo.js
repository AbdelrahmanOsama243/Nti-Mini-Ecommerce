const { PhoneNumber, User } = require('../Models/index');
const BaseRepo = require('./Base.repo.js');

class PhoneNumberRepo extends BaseRepo {
  constructor() {
    super(PhoneNumber);
  }

  async findByNumber(number) {
    return this.findOne({ number, isDeleted: false });
  }

  async setDefault(userId, phoneId) {
    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');

    await this.model.updateMany(
      { _id: { $in: user.phoneNumbers } },
      { isDefault: false }
    );

    return this.update(phoneId, { isDefault: true });
  }

  async getUserPhoneNumbers(phoneIds = []) {
    return this.findActive({ _id: { $in: phoneIds } });
  }
}

module.exports = new PhoneNumberRepo();
