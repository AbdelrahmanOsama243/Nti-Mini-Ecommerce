const { AddressRepo, OrderRepo, UserRepo } = require('../Repos');
const { validate, addressSchema, updateAddressSchema, objectId } = require('../Utilities/validations');

const hasReference = (references = [], id) =>
  references.some((reference) => reference.toString() === id.toString());

const sendConflictIfUnique = (error, res) => {
  if (error.code !== 11000) return false;
  res.status(409).json({
    success: false,
    message: 'A default address already exists. Reload your addresses and try again.',
  });
  return true;
};

const getOwnedAddress = async (user, addressId) => {
  if (!hasReference(user.addresses, addressId)) return { forbidden: true };
  let address = await AddressRepo.getById(addressId);
  if (!address || address.isDeleted) return { notFound: true };
  if (address.userId) {
    if (address.userId.toString() !== user._id.toString()) return { forbidden: true };
  } else {
    if (await UserRepo.hasOtherAddressReference(user._id, addressId)) return { forbidden: true };
    address = await AddressRepo.model.findOneAndUpdate(
      { _id: addressId, isDeleted: false, userId: { $exists: false } },
      { $set: { userId: user._id } },
      { new: true }
    );
    if (!address || address.userId.toString() !== user._id.toString()) return { forbidden: true };
  }
  if (address.userId.toString() !== user._id.toString()) {
    return { forbidden: true };
  }
  return { address };
};

const getOwnedAddresses = async (user) => {
  const addresses = await AddressRepo.getUserAddresses(user.addresses, user._id);
  const owned = await Promise.all(
    addresses.map((address) => getOwnedAddress(user, address._id))
  );
  return owned.flatMap((result) => result.address ? [result.address] : []);
};

const getAddresses = async (req, res, next) => {
  try {
    const user = await UserRepo.getById(req.user._id);
    if (!user || user.isDeleted) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    let addresses = await getOwnedAddresses(user);
    const defaults = addresses.filter((address) => address.isDefault);
    if (defaults.length > 1) {
      await AddressRepo.setDefault(user._id, defaults[0]._id, addresses.map((address) => address._id));
      addresses = await getOwnedAddresses(user);
    }
    res.status(200).json({ success: true, count: addresses.length, addresses });
  } catch (error) {
    next(error);
  }
};

const createAddress = async (req, res, next) => {
  try {
    const { isValid, message, value } = validate(addressSchema, req.body);
    if (!isValid) return res.status(400).json({ success: false, message });

    const user = await UserRepo.getById(req.user._id);
    if (!user || user.isDeleted) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const currentAddresses = await getOwnedAddresses(user);
    const makeDefault = value.isDefault || currentAddresses.length === 0;
    const address = await AddressRepo.create({
      userId: user._id,
      address: value.address,
      isDefault: false,
    });
    user.addresses.push(address._id);
    await user.save();

    const savedAddress = makeDefault
      ? await AddressRepo.setDefault(
        user._id,
        address._id,
        [...currentAddresses.map((item) => item._id), address._id]
      )
      : address;
    res.status(201).json({
      success: true,
      message: 'Address created successfully.',
      address: savedAddress,
    });
  } catch (error) {
    if (sendConflictIfUnique(error, res)) return;
    next(error);
  }
};

const updateAddress = async (req, res, next) => {
  try {
    const { addressId } = req.params;
    const { isValid: idValid } = validate(objectId, addressId);
    if (!idValid) return res.status(400).json({ success: false, message: 'Invalid address ID format.' });

    const { isValid, message, value } = validate(updateAddressSchema, req.body);
    if (!isValid) return res.status(400).json({ success: false, message });

    const user = await UserRepo.getById(req.user._id);
    if (!user || user.isDeleted) return res.status(404).json({ success: false, message: 'User not found.' });

    const owned = await getOwnedAddress(user, addressId);
    if (owned.forbidden) return res.status(403).json({ success: false, message: 'You do not have permission to update this address.' });
    if (owned.notFound) return res.status(404).json({ success: false, message: 'Address not found.' });

    const address = owned.address;
    const shouldBeDefault = value.isDefault ?? address.isDefault;
    if (value.address !== undefined && value.address !== address.address) {
      await OrderRepo.snapshotAddressBeforeChange(address._id, address.address);
      address.address = value.address;
    }
    address.userId = user._id;
    address.isDefault = false;
    await address.save();

    const updatedAddress = shouldBeDefault
      ? await AddressRepo.setDefault(
        user._id,
        addressId,
        (await getOwnedAddresses(user)).map((item) => item._id)
      )
      : address;
    res.status(200).json({
      success: true,
      message: 'Address updated successfully.',
      address: updatedAddress,
    });
  } catch (error) {
    if (sendConflictIfUnique(error, res)) return;
    next(error);
  }
};

const setDefaultAddress = async (req, res, next) => {
  try {
    const { addressId } = req.params;
    const { isValid: idValid } = validate(objectId, addressId);
    if (!idValid) return res.status(400).json({ success: false, message: 'Invalid address ID format.' });

    const user = await UserRepo.getById(req.user._id);
    if (!user || user.isDeleted) return res.status(404).json({ success: false, message: 'User not found.' });
    const owned = await getOwnedAddress(user, addressId);
    if (owned.forbidden) return res.status(403).json({ success: false, message: 'You do not have permission to modify this address.' });
    if (owned.notFound) return res.status(404).json({ success: false, message: 'Address not found.' });

    const address = await AddressRepo.setDefault(
      user._id,
      addressId,
      (await getOwnedAddresses(user)).map((item) => item._id)
    );
    if (!address) return res.status(404).json({ success: false, message: 'Address not found.' });
    res.status(200).json({ success: true, message: 'Default address updated successfully.', address });
  } catch (error) {
    if (sendConflictIfUnique(error, res)) return;
    next(error);
  }
};

const deleteAddress = async (req, res, next) => {
  try {
    const { addressId } = req.params;
    const { isValid: idValid } = validate(objectId, addressId);
    if (!idValid) return res.status(400).json({ success: false, message: 'Invalid address ID format.' });

    const user = await UserRepo.getById(req.user._id);
    if (!user || user.isDeleted) return res.status(404).json({ success: false, message: 'User not found.' });
    const owned = await getOwnedAddress(user, addressId);
    if (owned.forbidden) return res.status(403).json({ success: false, message: 'You do not have permission to delete this address.' });
    if (owned.notFound) return res.status(404).json({ success: false, message: 'Address not found.' });

    const wasDefault = owned.address.isDefault;
    const deletedAddress = await AddressRepo.softDeleteOwned(addressId, user._id);
    if (!deletedAddress) return res.status(404).json({ success: false, message: 'Address not found.' });

    if (wasDefault) {
      const remaining = await getOwnedAddresses(user);
      if (!remaining.some((item) => item.isDefault) && remaining.length) {
        await AddressRepo.setDefault(
          user._id,
          remaining[0]._id,
          remaining.map((item) => item._id)
        );
      }
    }

    res.status(200).json({ success: true, message: 'Address deleted successfully.', address: deletedAddress });
  } catch (error) {
    if (sendConflictIfUnique(error, res)) return;
    next(error);
  }
};

module.exports = { getAddresses, createAddress, updateAddress, setDefaultAddress, deleteAddress };
