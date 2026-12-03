require('dotenv').config();
const { generateToken, verifyToken } = require('../Utilities/generateToken');
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const authController = require('../Controllers/auth.controller');
const {
  validate,
  registerSchema,
  loginSchema,
  productSchema,
  addressSchema,
  reviewSchema,
} = require('../Utilities/validations');

/**
 * Self-contained unit & logic verification for Authentication, Authorization, & Joi Validations.
 */
async function runTests() {
  console.log('====================================================');
  console.log('Starting Auth, Authorization & Validation Tests');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, testName) {
    if (condition) {
      console.log(`✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${testName}`);
      failed++;
    }
  }

  // --- 1. Test Centralized Joi Validation Schemas (Backend/Utilities/validations.js) ---
  console.log('--- 1. Testing Centralized Joi Validations ---');

  // Register validation tests
  const regValid = validate(registerSchema, {
    name: 'Ahmed Zaki',
    email: 'ahmed@store.com',
    password: 'Password123',
  });
  assert(regValid.isValid === true, 'registerSchema accepts valid customer data');

  const regShortName = validate(registerSchema, {
    name: 'Al',
    email: 'ahmed@store.com',
    password: 'Password123',
  });
  assert(regShortName.isValid === false && regShortName.message.includes('at least 3'), 'registerSchema rejects short name (<3 chars)');

  const regBadEmail = validate(registerSchema, {
    name: 'Ahmed Zaki',
    email: 'not-an-email',
    password: 'Password123',
  });
  assert(regBadEmail.isValid === false && regBadEmail.message.includes('valid email'), 'registerSchema rejects invalid email format');

  const regShortPass = validate(registerSchema, {
    name: 'Ahmed Zaki',
    email: 'ahmed@store.com',
    password: '123',
  });
  assert(regShortPass.isValid === false && regShortPass.message.includes('at least 8'), 'registerSchema rejects short password (<8 chars)');

  // Login validation tests
  const loginValid = validate(loginSchema, {
    email: 'user@store.com',
    password: 'Password123',
  });
  assert(loginValid.isValid === true, 'loginSchema accepts valid login data');

  const loginEmpty = validate(loginSchema, {
    email: '',
    password: '',
  });
  assert(loginEmpty.isValid === false, 'loginSchema rejects empty credentials');

  // Address validation test
  const addrValid = validate(addressSchema, {
    address: '123 Smart Village, Giza, Egypt',
    isDefault: true,
  });
  assert(addrValid.isValid === true, 'addressSchema accepts valid address');

  // Review validation test
  const revValid = validate(reviewSchema, {
    rating: 5,
    comment: 'Excellent delivery and premium clothing quality!',
  });
  assert(revValid.isValid === true, 'reviewSchema accepts rating between 1 and 5');

  const revBadRating = validate(reviewSchema, {
    rating: 6,
    comment: 'Too high rating',
  });
  assert(revBadRating.isValid === false, 'reviewSchema rejects rating > 5');

  // Product validation test
  const prodValid = validate(productSchema, {
    name: 'Casual Summer T-Shirt',
    description: '100% Egyptian Cotton breathable fabric.',
    price: 350,
    stock: 25,
    seasons: ['summer'],
  });
  assert(prodValid.isValid === true, 'productSchema accepts valid product data');

  // --- 2. Test JWT Utilities ---
  console.log('\n--- 2. Testing JWT Utilities ---');
  const dummyUserId = '60d0fe4f5311236168a109ca';
  const token = generateToken(dummyUserId);
  assert(typeof token === 'string' && token.length > 20, 'generateToken creates a valid token string');

  const decoded = verifyToken(token);
  assert(decoded.sub === dummyUserId, 'Decoded token contains user ID in sub claim');
  assert(decoded.exp !== undefined, 'Token contains expiration timestamp (exp)');

  let invalidCaught = false;
  try {
    verifyToken('invalid.token.payload');
  } catch (err) {
    invalidCaught = true;
  }
  assert(invalidCaught, 'verifyToken throws error on invalid token');

  // --- 3. Test Authorization Middleware ---
  console.log('\n--- 3. Testing Authorization Middleware ---');
  const adminAuthorizer = authorize('admin');
  const customerAuthorizer = authorize('customer', 'admin');

  // Case 3a: Unauthenticated user
  const unauthReq = { user: null };
  const res3a = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; },
  };
  adminAuthorizer(unauthReq, res3a, () => {});
  assert(res3a.statusCode === 401, 'authorize returns 401 when req.user is missing');

  // Case 3b: Customer accessing Admin route
  const customerReq = { user: { role: 'customer' } };
  const res3b = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; },
  };
  adminAuthorizer(customerReq, res3b, () => {});
  assert(res3b.statusCode === 403, 'authorize returns 403 when customer accesses admin route');

  // Case 3c: Admin accessing Admin route
  const adminReq = { user: { role: 'admin' } };
  let nextCalled3c = false;
  adminAuthorizer(adminReq, {}, () => { nextCalled3c = true; });
  assert(nextCalled3c, 'authorize allows admin to access admin route (calls next)');

  // Case 3d: Customer accessing Customer route
  let nextCalled3d = false;
  customerAuthorizer(customerReq, {}, () => { nextCalled3d = true; });
  assert(nextCalled3d, 'authorize allows customer to access customer/admin route (calls next)');

  // --- 4. Test Authentication Middleware Errors ---
  console.log('\n--- 4. Testing Authentication Middleware Input Checks ---');
  const req4a = { headers: {} };
  const res4a = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; },
  };
  await authenticate(req4a, res4a, () => {});
  assert(res4a.statusCode === 401 && res4a.body.success === false, 'authenticate returns 401 when no token is provided');

  const req4b = { headers: { authorization: 'Basic 12345' } };
  const res4b = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; },
  };
  await authenticate(req4b, res4b, () => {});
  assert(res4b.statusCode === 401, 'authenticate returns 401 when authorization header is not Bearer');

  const req4c = { headers: { authorization: 'Bearer invalid.jwt.string' } };
  const res4c = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; },
  };
  await authenticate(req4c, res4c, () => {});
  assert(res4c.statusCode === 401 && res4c.body.message === 'Invalid token.', 'authenticate returns 401 on invalid JWT');

  // --- 5. Test Controller Endpoint Integration with Centralized Validation ---
  console.log('\n--- 5. Testing Controller Integration with Centralized Validation ---');
  const res5a = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; },
  };
  await authController.register({ body: { name: 'Al', email: 'valid@store.com', password: 'password123' } }, res5a, () => {});
  assert(res5a.statusCode === 400 && res5a.body.message.includes('at least 3'), 'controller register correctly utilizes Joi error message for short name');

  const res5b = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; },
  };
  await authController.login({ body: { email: '', password: '' } }, res5b, () => {});
  assert(res5b.statusCode === 400 && res5b.body.message.includes('required'), 'controller login correctly utilizes Joi error message for missing fields');

  // --- 6. Test Get Current User (getMe) ---
  console.log('\n--- 6. Testing Get Current User (getMe) ---');
  const dummyUser = {
    _id: '60d0fe4f5311236168a109ca',
    name: 'Ahmed Mohamed',
    email: 'ahmed@example.com',
    role: 'customer',
    addresses: [],
    phoneNumbers: [],
    createdAt: new Date(),
  };
  const res6 = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; },
  };
  await authController.getMe({ user: dummyUser }, res6);
  assert(res6.statusCode === 200, 'getMe returns 200 status code');
  assert(res6.body.user.email === dummyUser.email, 'getMe returns authenticated user email');
  assert(res6.body.user.password === undefined, 'getMe never returns password');

  // --- 7. Test Logout ---
  console.log('\n--- 7. Testing Logout ---');
  const res7 = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; },
  };
  await authController.logout({}, res7);
  assert(res7.statusCode === 200 && res7.body.success === true, 'logout returns 200 with success status');

  console.log('\n====================================================');
  console.log(`Results: ${passed} Passed, ${failed} Failed`);
  console.log('====================================================\n');
}

runTests();
