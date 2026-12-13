import { Router } from 'express';

const router = Router();

router.get('/health', (_request, response) => {
  response.json({ success: true, message: 'WaitLess API is healthy.' });
});

export default router;
