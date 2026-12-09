import { Router } from 'express';
import * as securityController from '../controllers/securityController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();

router.use(requireAuth, requireRole('security', 'admin'));

router.get('/queue', securityController.getQueue);
router.post('/walk-in', securityController.logWalkInItem);
router.post('/walk-in/batch', securityController.logWalkInBatch);
router.post('/items/:id/receive', securityController.receiveItem);
router.patch('/items/:id/custody', securityController.updateCustody);
router.post('/claims/:id/handover', securityController.securityHandover);
router.get('/log.csv', securityController.exportLogCsv);

export default router;
