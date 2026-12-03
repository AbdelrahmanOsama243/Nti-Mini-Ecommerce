const { UserRepo } = require('../Repos');
const { generateToken } = require('../Utilities/generateToken');
const { validate, registerSchema, loginSchema } = require('../Utilities/validations');

const register = async (req, res, next) => {
  try {
    const { isValid, message, value } = validate(registerSchema, req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    const { name, email, password } = value;
    const cleanEmail = email.toLowerCase();

    const existingUser = await UserRepo.findByEmail(cleanEmail);
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email is already registered.',
      });
    }

    const newUser = await UserRepo.createUser({
      name,
      email: cleanEmail,
      password,
      role: 'customer',
    });

    const token = generateToken(newUser._id);

    res.status(201).json({
      success: true,
      message: 'Customer registered successfully.',
      token,
      user: {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    // 1. Validate inputs using centralized Joi schema from utils
    const { isValid, message, value } = validate(loginSchema, req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    const { email, password } = value;
    const cleanEmail = email.toLowerCase();

    const user = await UserRepo.getUserWithPassword(cleanEmail);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (user.isDeleted) {
      return res.status(401).json({
        success: false,
        message: 'User account has been deactivated.',
      });
    }

    // 5. Verify password using model method
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};


const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: {
      _id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      addresses: req.user.addresses,
      phoneNumbers: req.user.phoneNumbers,
      createdAt: req.user.createdAt,
    },
  });
};

/**
 * POST /api/auth/logout
 * Logs out the user. In stateless JWT authentication,
 * the client discards the stored token upon receiving this response.
 */
const logout = async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
};

module.exports = {
  register,
  login,
  getMe,
  logout,
};
