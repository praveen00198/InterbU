import { Router } from 'express';
import * as sessionController from '../controllers/sessionController.js';

const router = Router();

router.get('/', sessionController.listSessions);
router.get('/:sessionId', sessionController.getSession);

export default router;
