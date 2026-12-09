import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { uploadPhotos } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { changePasswordSchema, updateProfileSchema } from '../validators/authValidator.js';

const router = Router();

router.use(requireAuth);

router.patch('/me', validate(updateProfileSchema), userController.updateProfile);
router.post('/me/avatar', uploadPhotos.single('avatar'), userController.uploadAvatar);
router.post('/me/password', validate(changePasswordSchema), userController.changePassword);
router.get('/me/saved', userController.listSavedItems);
router.post('/me/saved/:itemId', userController.toggleSavedItem);
router.get('/me/alerts', userController.listSavedAlerts);
router.post('/me/alerts', userController.createSavedAlert);
router.delete('/me/alerts/:alertId', userController.deleteSavedAlert);
router.delete('/me', userController.deleteAccount);

export default router;
