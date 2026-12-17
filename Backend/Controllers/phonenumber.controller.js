const { OrderRepo, PhoneNumberRepo, UserRepo } = require('../Repos');
const { validate, phoneNumberSchema, updatePhoneNumberSchema, objectId } = require('../Utilities/validations');

const hasReference = (references = [], id) =>
  references.some((reference) => reference.toString() === id.toString());

const sendConflictIfUnique = (error, res) => {
  if (error.code !== 11000) return false;
  res.status(409).json({
    success: false,
    message: 'This phone number is already saved or a default number already exists. Reload and try again.',
  });
  return true;
};

const getOwnedPhoneNumber = async (user, phoneNumberId) => {
  if (!hasReference(user.phoneNumbers, phoneNumberId)) return { forbidden: true };
  let phoneNumber = await PhoneNumberRepo.getById(phoneNumberId);
  if (!phoneNumber || phoneNumber.isDeleted) return { notFound: true };
  if (phoneNumber.userId) {
    if (phoneNumber.userId.toString() !== user._id.toString()) return { forbidden: true };
  } else {
    if (await UserRepo.hasOtherPhoneNumberReference(user._id, phoneNumberId)) return { forbidden: true };
    phoneNumber = await PhoneNumberRepo.model.findOneAndUpdate(
      { _id: phoneNumberId, isDeleted: false, userId: { $exists: false } },
      { $set: { userId: user._id } },
      { new: true }
    );
    if (!phoneNumber || phoneNumber.userId.toString() !== user._id.toString()) return { forbidden: true };
  }
  return { phoneNumber };
};

const getOwnedPhoneNumbers = async (user) => {
  const phoneNumbers = await PhoneNumberRepo.getUserPhoneNumbers(user.phoneNumbers, user._id);
  const owned = await Promise.all(
    phoneNumbers.map((phoneNumber) => getOwnedPhoneNumber(user, phoneNumber._id))
  );
  return owned.flatMap((result) => result.phoneNumber ? [result.phoneNumber] : []);
};

const getPhoneNumbers = async (req, res, next) => {
  try {
    const user = await UserRepo.getById(req.user._id);
    if (!user || user.isDeleted) return res.status(404).json({ success: false, message: 'User not found.' });

    let phoneNumbers = await getOwnedPhoneNumbers(user);
    const defaults = phoneNumbers.filter((phoneNumber) => phoneNumber.isDefault);
    if (defaults.length > 1) {
      await PhoneNumberRepo.setDefault(
        user._id,
        defaults[0]._id,
        phoneNumbers.map((phoneNumber) => phoneNumber._id)
      );
      phoneNumbers = await getOwnedPhoneNumbers(user);
    }
    res.status(200).json({ success: true, count: phoneNumbers.length, phoneNumbers });
  } catch (error) {
    next(error);
  }
};

const createPhoneNumber = async (req, res, next) => {
  try {
    const { isValid, message, value } = validate(phoneNumberSchema, req.body);
    if (!isValid) return res.status(400).json({ success: false, message });

    const user = await UserRepo.getById(req.user._id);
    if (!user || user.isDeleted) return res.status(404).json({ success: false, message: 'User not found.' });

    const currentNumbers = await getOwnedPhoneNumbers(user);
    if (currentNumbers.some((item) => item.number === value.number)) {
      return res.status(409).json({ success: false, message: 'This phone number is already saved.' });
    }

    const makeDefault = value.isDefault || currentNumbers.length === 0;
    const phoneNumber = await PhoneNumberRepo.create({
      userId: user._id,
      number: value.number,
      isDefault: false,
    });
    user.phoneNumbers.push(phoneNumber._id);
    await user.save();

    const savedPhoneNumber = makeDefault
      ? await PhoneNumberRepo.setDefault(
        user._id,
        phoneNumber._id,
        [...currentNumbers.map((item) => item._id), phoneNumber._id]
      )
      : phoneNumber;
    res.status(201).json({
      success: true,
      message: 'Phone number added successfully.',
      phoneNumber: savedPhoneNumber,
    });
  } catch (error) {
    if (sendConflictIfUnique(error, res)) return;
    next(error);
  }
};

const updatePhoneNumber = async (req, res, next) => {
  try {
    const { phoneNumberId } = req.params;
    const { isValid: idValid } = validate(objectId, phoneNumberId);
    if (!idValid) return res.status(400).json({ success: false, message: 'Invalid phone number ID format.' });

    const { isValid, message, value } = validate(updatePhoneNumberSchema, req.body);
    if (!isValid) return res.status(400).json({ success: false, message });

    const user = await UserRepo.getById(req.user._id);
    if (!user || user.isDeleted) return res.status(404).json({ success: false, message: 'User not found.' });
    const owned = await getOwnedPhoneNumber(user, phoneNumberId);
    if (owned.forbidden) return res.status(403).json({ success: false, message: 'You do not have permission to update this phone number.' });
    if (owned.notFound) return res.status(404).json({ success: false, message: 'Phone number not found.' });

    const current = owned.phoneNumber;
    if (value.number !== undefined) {
      const currentNumbers = await getOwnedPhoneNumbers(user);
      if (currentNumbers.some((item) => item._id.toString() !== phoneNumberId && item.number === value.number)) {
        return res.status(409).json({ success: false, message: 'This phone number is already saved.' });
      }
    }
    const shouldBeDefault = value.isDefault ?? current.isDefault;
    if (value.number !== undefined && value.number !== current.number) {
      await OrderRepo.snapshotPhoneBeforeChange(current._id, current.number);
      current.number = value.number;
    }
    current.userId = user._id;
    current.isDefault = false;
    await current.save();

    const updatedPhoneNumber = shouldBeDefault
      ? await PhoneNumberRepo.setDefault(
        user._id,
        phoneNumberId,
        (await getOwnedPhoneNumbers(user)).map((item) => item._id)
      )
      : current;
    res.status(200).json({
      success: true,
      message: 'Phone number updated successfully.',
      phoneNumber: updatedPhoneNumber,
    });
  } catch (error) {
    if (sendConflictIfUnique(error, res)) return;
    next(error);
  }
};

const setDefaultPhoneNumber = async (req, res, next) => {
  try {
    const { phoneNumberId } = req.params;
    const { isValid: idValid } = validate(objectId, phoneNumberId);
    if (!idValid) return res.status(400).json({ success: false, message: 'Invalid phone number ID format.' });

    const user = await UserRepo.getById(req.user._id);
    if (!user || user.isDeleted) return res.status(404).json({ success: false, message: 'User not found.' });
    const owned = await getOwnedPhoneNumber(user, phoneNumberId);
    if (owned.forbidden) return res.status(403).json({ success: false, message: 'You do not have permission to modify this phone number.' });
    if (owned.notFound) return res.status(404).json({ success: false, message: 'Phone number not found.' });

    const phoneNumber = await PhoneNumberRepo.setDefault(
      user._id,
      phoneNumberId,
      (await getOwnedPhoneNumbers(user)).map((item) => item._id)
    );
    if (!phoneNumber) return res.status(404).json({ success: false, message: 'Phone number not found.' });
    res.status(200).json({ success: true, message: 'Default phone number updated successfully.', phoneNumber });
  } catch (error) {
    if (sendConflictIfUnique(error, res)) return;
    next(error);
  }
};

const deletePhoneNumber = async (req, res, next) => {
  try {
    const { phoneNumberId } = req.params;
    const { isValid: idValid } = validate(objectId, phoneNumberId);
    if (!idValid) return res.status(400).json({ success: false, message: 'Invalid phone number ID format.' });

    const user = await UserRepo.getById(req.user._id);
    if (!user || user.isDeleted) return res.status(404).json({ success: false, message: 'User not found.' });
    const owned = await getOwnedPhoneNumber(user, phoneNumberId);
    if (owned.forbidden) return res.status(403).json({ success: false, message: 'You do not have permission to delete this phone number.' });
    if (owned.notFound) return res.status(404).json({ success: false, message: 'Phone number not found.' });

    const wasDefault = owned.phoneNumber.isDefault;
    const deletedPhoneNumber = await PhoneNumberRepo.softDeleteOwned(phoneNumberId, user._id);
    if (!deletedPhoneNumber) return res.status(404).json({ success: false, message: 'Phone number not found.' });

    if (wasDefault) {
      const remaining = await getOwnedPhoneNumbers(user);
      if (!remaining.some((item) => item.isDefault) && remaining.length) {
        await PhoneNumberRepo.setDefault(
          user._id,
          remaining[0]._id,
          remaining.map((item) => item._id)
        );
      }
    }

    res.status(200).json({
      success: true,
      message: 'Phone number deleted successfully.',
      phoneNumber: deletedPhoneNumber,
    });
  } catch (error) {
    if (sendConflictIfUnique(error, res)) return;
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
