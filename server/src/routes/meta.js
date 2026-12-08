import { Router } from 'express';
import { getMeta, getPublicSummary } from '../controllers/metaController.js';

const router = Router();

router.get('/', getMeta);
router.get('/public', getPublicSummary);

export default router;
