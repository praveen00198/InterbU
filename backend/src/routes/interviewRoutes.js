import { Router } from 'express';
import * as interviewController from '../controllers/interviewController.js';

const router = Router();

router.post('/start', interviewController.startInterview);
router.post('/answer', interviewController.submitAnswer);
router.post('/end', interviewController.endInterview);
router.get('/report/:sessionId', interviewController.getReport);

export default router;
