const User = require('../Models/user.model');
const BaseRepo = require('./Base.repo.js');

class UserRepo extends BaseRepo {
  constructor() {
    super(User);
  }

  async findByEmail(email) {
    return this.findOne({ email });
  }

  async hasOtherAddressReference(userId, addressId) {
    return !!(await this.model.exists({
      _id: { $ne: userId },
      addresses: addressId,
      isDeleted: false,
    }));
  }

  async hasOtherPhoneNumberReference(userId, phoneNumberId) {
    return !!(await this.model.exists({
      _id: { $ne: userId },
      phoneNumbers: phoneNumberId,
      isDeleted: false,
    }));
  }

  async createUser(userData) {
    return this.create(userData);
  }

  async updateUser(userId, userData) {
    return this.update(userId, userData);
  }

  async getUserWithPassword(email) {
    return this.model.findOne({ email }).select('+password');
  }

  async verifyPassword(email, password) {
    const user = await this.getUserWithPassword(email);
    if (!user) return false;
    
    return await user.comparePassword(password);
  }

  async updatePassword(userId, newPassword) {
    return this.update(userId, { password: newPassword });
  }

  async toggleUserStatus(userId) {
    const user = await this.getById(userId);
    if (!user) throw new Error('User not found');
    
    user.isDeleted = !user.isDeleted;
    user.deletedAt = user.isDeleted ? new Date() : null;
    
    return user.save();
  }

  async getUsersByRole(role) {
    return this.getAll({ role });
  }

  async findActiveUsers(filter = {}) {
    return this.getAll({ ...filter, isDeleted: false });
  }

  async searchUsers(searchTerm) {
    return this.getAll({
      $or: [
        { name: { $regex: searchTerm, $options: 'i' } },
        { email: { $regex: searchTerm, $options: 'i' } }
      ]
    });
  }
}

module.exports = new UserRepo();
