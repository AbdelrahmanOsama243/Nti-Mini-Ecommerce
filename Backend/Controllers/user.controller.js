const { UserRepo } = require('../Repos');
const { validate, updateUserSchema } = require('../Utilities/validations');

const getMe = async (req, res, next) => {
  try {
    const user = await UserRepo.getById(req.user._id);
    if (!user || user.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        addresses: user.addresses,
        phoneNumbers: user.phoneNumbers,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

const updateMe = async (req, res, next) => {
  try {
    const { isValid, message, value } = validate(updateUserSchema, req.body);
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

    const { name, email } = value;
    if (name) user.name = name;
    if (email) {
      const existingUser = await UserRepo.findByEmail(email.toLowerCase());
      if (existingUser && existingUser._id.toString() !== user._id.toString()) {
        return res.status(409).json({
          success: false,
          message: 'Email is already in use.',
        });
      }
      user.email = email.toLowerCase();
    }

    const updatedUser = await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getAllUsers = async (req, res, next) => {
  try {
    const users = await UserRepo.findActive({}, {});
    const usersList = users.map(user => ({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    }));

    res.status(200).json({
      success: true,
      count: usersList.length,
      users: usersList,
    });
  } catch (error) {
    next(error);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const user = await UserRepo.getById(userId);
    
    if (!user || user.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        addresses: user.addresses,
        phoneNumbers: user.phoneNumbers,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMe,
  updateMe,
  getAllUsers,
  getUserById,
};
