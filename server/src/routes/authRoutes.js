import { Router } from 'express';
import { googleAuth, getCurrentUser, logout } from '../controllers/authController.js';
import { validateGoogleAuth } from '../validators/index.js';

const router = Router();

router.post('/google', validateGoogleAuth, googleAuth);
router.get('/me', getCurrentUser);
router.post('/logout', logout);

export default router;
