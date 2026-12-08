import { Router } from 'express';
import * as itemController from '../controllers/itemController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireVerified } from '../middleware/requireRole.js';
import { uploadPhoto } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  createItemSchema,
  listItemsQuerySchema,
  previewMatchesSchema
} from '../validators/itemValidator.js';

const router = Router();

router.use(requireAuth);

router.post('/matches/preview', validate(previewMatchesSchema), itemController.previewMatches);
router.get('/matches/all', itemController.listAllMatches);
router.get('/mine', itemController.listMine);
router.get('/', validate(listItemsQuerySchema, 'query'), itemController.listItems);
router.post('/', requireVerified, uploadPhoto.single('photo'), validate(createItemSchema), itemController.createItem);
router.get('/:id/matches', itemController.getItemMatches);
router.post('/:id/claim', requireVerified, itemController.claimItem);
router.post('/:id/verify', itemController.verifyItem);
router.post('/:id/close', itemController.closeItem);
router.delete('/:id', itemController.deleteItem);

export default router;
