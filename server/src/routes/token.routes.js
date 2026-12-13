import { Router } from 'express';
import { allowRoles, requireAuth } from '../middleware/auth.middleware.js';
import { bookToken, cancelToken, getToken, myBookings } from '../controllers/token.controller.js';

const router = Router();
router.use(requireAuth, allowRoles('customer'));
router.post('/book', bookToken);
router.get('/my-bookings', myBookings);
router.get('/:id', getToken);
router.patch('/:id/cancel', cancelToken);
export default router;
