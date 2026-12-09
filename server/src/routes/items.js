import { Router } from 'express';
import * as itemController from '../controllers/itemController.js';
import * as claimController from '../controllers/claimController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireVerified } from '../middleware/requireRole.js';
import { uploadPhotos } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { createClaimSchema } from '../validators/claimValidator.js';
import {
  createItemSchema,
  flagItemSchema,
  listItemsQuerySchema,
  previewMatchesSchema,
  updateItemSchema
} from '../validators/itemValidator.js';

const router = Router();

router.use(requireAuth);

router.post('/matches/preview', validate(previewMatchesSchema), itemController.previewMatches);
router.get('/matches/all', itemController.listAllMatches);
router.get('/mine', itemController.listMine);
router.post('/bulk', itemController.bulkAction);
router.get('/', validate(listItemsQuerySchema, 'query'), itemController.listItems);
router.post(
  '/',
  requireVerified,
  uploadPhotos.fields([
    { name: 'photos', maxCount: 4 },
    { name: 'photo', maxCount: 1 }
  ]),
  validate(createItemSchema),
  itemController.createItem
);
router.get('/:id', itemController.getItemById);
router.patch('/:id', validate(updateItemSchema), itemController.updateItem);
router.get('/:id/similar', itemController.getSimilarItems);
router.get('/:id/matches', itemController.getItemMatches);
router.post('/:id/claim', requireVerified, itemController.claimItem);
router.post(
  '/:id/claims',
  requireVerified,
  uploadPhotos.fields([{ name: 'proofPhotos', maxCount: 2 }]),
  validate(createClaimSchema),
  claimController.createClaim
);
router.post('/:id/verify', itemController.verifyItem);
router.post('/:id/close', itemController.closeItem);
router.post('/:id/renew', itemController.renewItem);
router.post('/:id/flag', validate(flagItemSchema), itemController.flagItem);
router.delete('/:id', itemController.deleteItem);

export default router;
