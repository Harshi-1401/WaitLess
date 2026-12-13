import { Router } from 'express';
import { getCentre, listCentreServices, listCentres } from '../controllers/centre.controller.js';

const router = Router();
router.get('/', listCentres);
router.get('/:id/services', listCentreServices);
router.get('/:id', getCentre);

export default router;
