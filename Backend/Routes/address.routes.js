const express = require('express');
const router = express.Router();
const { authenticate } = require('../middlewares/authMiddleware');
const addressController = require('../Controllers/address.controller');

router.use(authenticate)
router.get('/', addressController.getAddresses);
router.post('/', addressController.createAddress);
router.patch('/:addressId', addressController.updateAddress);
router.patch('/:addressId/default', addressController.setDefaultAddress);
router.delete('/:addressId', addressController.deleteAddress);

module.exports = router;
