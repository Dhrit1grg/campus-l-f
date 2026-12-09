import { Router } from 'express';
import * as adminController from '../controllers/adminController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/stats', adminController.getStats);
router.get('/export.csv', adminController.exportCsv);
router.get('/items', adminController.listAllItems);
router.post('/items/bulk', adminController.bulkAdminItemStatus);
router.post('/items/:id/status', adminController.updateItemStatus);
router.post('/broadcast', adminController.broadcastAnnouncement);
router.get('/users', adminController.listUsers);
router.get('/users/:id/activity', adminController.inspectUser);
router.patch('/users/:id', adminController.updateUser);
router.get('/flags', adminController.listFlags);
router.post('/items/:id/hide', adminController.toggleItemVisibility);
router.get('/zones', adminController.listZones);
router.post('/zones', adminController.createZone);
router.patch('/zones/:id', adminController.updateZone);
router.get('/categories', adminController.listCategories);
router.post('/categories', adminController.createCategory);
router.patch('/categories/:id', adminController.updateCategory);
router.get('/audit', adminController.listAuditLogs);

export default router;
