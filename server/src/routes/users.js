import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { changePasswordSchema, updateProfileSchema } from '../validators/authValidator.js';

const router = Router();

router.use(requireAuth);

router.patch('/me', validate(updateProfileSchema), userController.updateProfile);
router.post('/me/password', validate(changePasswordSchema), userController.changePassword);
router.delete('/me', userController.deleteAccount);

export default router;
