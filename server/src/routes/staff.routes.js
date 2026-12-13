import { Router } from 'express';
import { allowRoles, requireAuth } from '../middleware/auth.middleware.js';
import { callNext, completeToken, getStaffQueue, listStaffServices, skipToken } from '../controllers/staff.controller.js';

const router = Router();
router.use(requireAuth, allowRoles('staff'));
router.get('/services', listStaffServices);
router.get('/queue/:serviceId', getStaffQueue);
router.patch('/queue/:serviceId/next', callNext);
router.patch('/tokens/:tokenId/complete', completeToken);
router.patch('/tokens/:tokenId/skip', skipToken);
export default router;
