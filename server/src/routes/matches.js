import { Router } from 'express';
import * as matchController from '../controllers/matchController.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

router.use(requireAuth);

router.get('/', matchController.listMyMatches);
router.post('/:id/dismiss', matchController.dismissMatch);
router.post('/:id/save', matchController.saveMatch);
router.post('/:id/restore', matchController.restoreMatch);
router.post('/:id/seen', matchController.markMatchSeen);

export default router;
