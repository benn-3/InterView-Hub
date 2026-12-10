import { Router } from 'express';
import { getProfile, updatePreferences } from '../controllers/userController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validatePreferences } from '../validators/index.js';

const router = Router();

router.use(requireAuth);

router.get('/me', getProfile);
router.patch('/me/preferences', validatePreferences, updatePreferences);

export default router;
