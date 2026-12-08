import { Router } from 'express';
import * as securityController from '../controllers/securityController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();

router.use(requireAuth, requireRole('security', 'admin'));

router.get('/queue', securityController.getQueue);
router.post('/items/:id/receive', securityController.receiveItem);
router.post('/claims/:id/handover', securityController.securityHandover);
router.get('/log.csv', securityController.exportLogCsv);

export default router;
