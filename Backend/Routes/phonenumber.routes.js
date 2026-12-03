const express = require('express');
const router = express.Router();
const { authenticate } = require('../middlewares/authMiddleware');
const phoneNumberController = require('../Controllers/phonenumber.controller');

router.get('/', authenticate, phoneNumberController.getPhoneNumbers);
router.post('/', authenticate, phoneNumberController.createPhoneNumber);
router.patch('/:phoneNumberId', authenticate, phoneNumberController.updatePhoneNumber);
router.patch('/:phoneNumberId/default', authenticate, phoneNumberController.setDefaultPhoneNumber);
router.delete('/:phoneNumberId', authenticate, phoneNumberController.deletePhoneNumber);

module.exports = router;
