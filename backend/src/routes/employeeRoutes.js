const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/auth');
const uploadProfilePicture = require('../middleware/upload');
const validate = require('../middleware/validate');
const v = require('../validators/employeeValidators');
const controller = require('../controllers/employeeController');

// Every employee route requires a valid JWT (checked before any file is accepted)
router.use(authenticate);

// Must be defined before /employees/:eid so "search" is not treated as an id
router.get('/employees/search', v.searchRules, validate, asyncHandler(controller.search));

router
  .route('/employees')
  .get(asyncHandler(controller.list))
  .post(uploadProfilePicture, v.createEmployeeRules, validate, asyncHandler(controller.create))
  .delete(v.eidQueryRule, validate, asyncHandler(controller.remove));

router
  .route('/employees/:eid')
  .get(v.eidParamRule, validate, asyncHandler(controller.getOne))
  .put(v.eidParamRule, uploadProfilePicture, v.updateEmployeeRules, validate, asyncHandler(controller.update));

module.exports = router;
