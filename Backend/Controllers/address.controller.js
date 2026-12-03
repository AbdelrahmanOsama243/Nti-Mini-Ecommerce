const { AddressRepo, UserRepo } = require('../Repos');
const { validate, addressSchema, updateAddressSchema, objectId } = require('../Utilities/validations');

const getAddresses = async (req, res, next) => {
  try {
    const user = await UserRepo.getById(req.user._id);
    if (!user || user.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const addresses = await AddressRepo.getUserAddresses(user.addresses);
    res.status(200).json({
      success: true,
      count: addresses.length,
      addresses,
    });
  } catch (error) {
    next(error);
  }
};

const createAddress = async (req, res, next) => {
  try {
    const { isValid, message, value } = validate(addressSchema, req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    const user = await UserRepo.getById(req.user._id);
    if (!user || user.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const { address, isDefault } = value;
    const newAddress = await AddressRepo.create({
      address,
      isDefault,
    });

    user.addresses.push(newAddress._id);

    if (isDefault) {
      await AddressRepo.model.updateMany(
        { _id: { $in: user.addresses, $ne: newAddress._id } },
        { isDefault: false }
      );
    }

    await user.save();

    res.status(201).json({
      success: true,
      message: 'Address created successfully.',
      address: newAddress,
    });
  } catch (error) {
    next(error);
  }
};

const updateAddress = async (req, res, next) => {
  try {
    const { addressId } = req.params;
    const { isValid: idValid } = validate(objectId, addressId);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid address ID format.',
      });
    }

    const { isValid, message, value } = validate(updateAddressSchema, req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    const user = await UserRepo.getById(req.user._id);
    if (!user || user.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    if (!user.addresses.includes(addressId)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update this address.',
      });
    }

    const address = await AddressRepo.getById(addressId);
    if (!address || address.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Address not found.',
      });
    }

    const { address: addressText, isDefault } = value;
    if (addressText) address.address = addressText;
    if (isDefault !== undefined) address.isDefault = isDefault;

    const updatedAddress = await address.save();

    if (isDefault) {
      await AddressRepo.model.updateMany(
        { _id: { $in: user.addresses, $ne: addressId } },
        { isDefault: false }
      );
    }

    res.status(200).json({
      success: true,
      message: 'Address updated successfully.',
      address: updatedAddress,
    });
  } catch (error) {
    next(error);
  }
};

const setDefaultAddress = async (req, res, next) => {
  try {
    const { addressId } = req.params;
    const { isValid: idValid } = validate(objectId, addressId);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid address ID format.',
      });
    }

    const user = await UserRepo.getById(req.user._id);
    if (!user || user.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    if (!user.addresses.includes(addressId)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to modify this address.',
      });
    }

    const address = await AddressRepo.getById(addressId);
    if (!address || address.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Address not found.',
      });
    }

    const updatedAddress = await AddressRepo.setDefault(req.user._id, addressId);

    res.status(200).json({
      success: true,
      message: 'Default address updated successfully.',
      address: updatedAddress,
    });
  } catch (error) {
    next(error);
  }
};

const deleteAddress = async (req, res, next) => {
  try {
    const { addressId } = req.params;
    const { isValid: idValid } = validate(objectId, addressId);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid address ID format.',
      });
    }

    const user = await UserRepo.getById(req.user._id);
    if (!user || user.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    if (!user.addresses.includes(addressId)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to delete this address.',
      });
    }

    const address = await AddressRepo.getById(addressId);
    if (!address || address.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Address not found.',
      });
    }

    const deletedAddress = await AddressRepo.softDelete(addressId);

    res.status(200).json({
      success: true,
      message: 'Address deleted successfully.',
      address: deletedAddress,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAddresses,
  createAddress,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
};
