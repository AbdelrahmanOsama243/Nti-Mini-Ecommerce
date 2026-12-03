const { PhoneNumberRepo, UserRepo } = require('../Repos');
const { validate, phoneNumberSchema, updatePhoneNumberSchema, objectId } = require('../Utilities/validations');

const getPhoneNumbers = async (req, res, next) => {
  try {
    const user = await UserRepo.getById(req.user._id);
    if (!user || user.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const phoneNumbers = await PhoneNumberRepo.getUserPhoneNumbers(user.phoneNumbers);
    res.status(200).json({
      success: true,
      count: phoneNumbers.length,
      phoneNumbers,
    });
  } catch (error) {
    next(error);
  }
};

const createPhoneNumber = async (req, res, next) => {
  try {
    const { isValid, message, value } = validate(phoneNumberSchema, req.body);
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

    const { number, isDefault } = value;
    const newPhoneNumber = await PhoneNumberRepo.create({
      number,
      isDefault,
    });

    user.phoneNumbers.push(newPhoneNumber._id);

    if (isDefault) {
      await PhoneNumberRepo.model.updateMany(
        { _id: { $in: user.phoneNumbers, $ne: newPhoneNumber._id } },
        { isDefault: false }
      );
    }

    await user.save();

    res.status(201).json({
      success: true,
      message: 'Phone number added successfully.',
      phoneNumber: newPhoneNumber,
    });
  } catch (error) {
    next(error);
  }
};

const updatePhoneNumber = async (req, res, next) => {
  try {
    const { phoneNumberId } = req.params;
    const { isValid: idValid } = validate(objectId, phoneNumberId);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid phone number ID format.',
      });
    }

    const { isValid, message, value } = validate(updatePhoneNumberSchema, req.body);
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

    if (!user.phoneNumbers.includes(phoneNumberId)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update this phone number.',
      });
    }

    const phoneNumber = await PhoneNumberRepo.getById(phoneNumberId);
    if (!phoneNumber || phoneNumber.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Phone number not found.',
      });
    }

    const { number, isDefault } = value;
    if (number) phoneNumber.number = number;
    if (isDefault !== undefined) phoneNumber.isDefault = isDefault;

    const updatedPhoneNumber = await phoneNumber.save();

    if (isDefault) {
      await PhoneNumberRepo.model.updateMany(
        { _id: { $in: user.phoneNumbers, $ne: phoneNumberId } },
        { isDefault: false }
      );
    }

    res.status(200).json({
      success: true,
      message: 'Phone number updated successfully.',
      phoneNumber: updatedPhoneNumber,
    });
  } catch (error) {
    next(error);
  }
};

const setDefaultPhoneNumber = async (req, res, next) => {
  try {
    const { phoneNumberId } = req.params;
    const { isValid: idValid } = validate(objectId, phoneNumberId);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid phone number ID format.',
      });
    }

    const user = await UserRepo.getById(req.user._id);
    if (!user || user.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    if (!user.phoneNumbers.includes(phoneNumberId)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to modify this phone number.',
      });
    }

    const phoneNumber = await PhoneNumberRepo.getById(phoneNumberId);
    if (!phoneNumber || phoneNumber.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Phone number not found.',
      });
    }

    const updatedPhoneNumber = await PhoneNumberRepo.setDefault(req.user._id, phoneNumberId);

    res.status(200).json({
      success: true,
      message: 'Default phone number updated successfully.',
      phoneNumber: updatedPhoneNumber,
    });
  } catch (error) {
    next(error);
  }
};

const deletePhoneNumber = async (req, res, next) => {
  try {
    const { phoneNumberId } = req.params;
    const { isValid: idValid } = validate(objectId, phoneNumberId);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid phone number ID format.',
      });
    }

    const user = await UserRepo.getById(req.user._id);
    if (!user || user.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    if (!user.phoneNumbers.includes(phoneNumberId)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to delete this phone number.',
      });
    }

    const phoneNumber = await PhoneNumberRepo.getById(phoneNumberId);
    if (!phoneNumber || phoneNumber.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Phone number not found.',
      });
    }

    const deletedPhoneNumber = await PhoneNumberRepo.softDelete(phoneNumberId);

    res.status(200).json({
      success: true,
      message: 'Phone number deleted successfully.',
      phoneNumber: deletedPhoneNumber,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPhoneNumbers,
  createPhoneNumber,
  updatePhoneNumber,
  setDefaultPhoneNumber,
  deletePhoneNumber,
};
