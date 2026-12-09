import { Router } from 'express';
import * as claimController from '../controllers/claimController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { uploadPhotos } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  createMessageSchema,
  handoverSchema,
  rejectClaimSchema
} from '../validators/claimValidator.js';

const router = Router();

router.use(requireAuth);

router.get('/', claimController.listClaims);
router.get('/:id', claimController.getClaimById);
router.post('/:id/approve', claimController.approveClaim);
router.post('/:id/reject', validate(rejectClaimSchema), claimController.rejectClaim);
router.post('/:id/cancel', claimController.cancelClaim);
router.post('/:id/escalate', claimController.escalateClaim);
router.post('/:id/handover', validate(handoverSchema), claimController.confirmHandover);
router.get('/:id/messages', claimController.listMessages);
router.post(
  '/:id/messages',
  uploadPhotos.fields([{ name: 'photos', maxCount: 2 }]),
  validate(createMessageSchema),
  claimController.sendMessage
);

export default router;
