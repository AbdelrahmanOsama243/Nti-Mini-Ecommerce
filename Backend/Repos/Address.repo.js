const { Address, User } = require('../Models/index');
const BaseRepo = require('./Base.repo.js');

class AddressRepo extends BaseRepo {
  constructor() {
    super(Address);
  }

  async setDefault(userId, addressId) {
    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');

    await this.model.updateMany(
      { _id: { $in: user.addresses } },
      { isDefault: false }
    );

    return this.update(addressId, { isDefault: true });
  }

  async getUserAddresses(addressIds = []) {
    return this.findActive({ _id: { $in: addressIds } });
  }
}

module.exports = new AddressRepo();
