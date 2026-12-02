import { Router } from 'express';
import multer from 'multer';
import * as resumeController from '../controllers/resumeController.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});

const router = Router();

router.post('/upload', upload.single('resume'), resumeController.uploadResume);
router.get('/', resumeController.listCandidates);
router.get('/:candidateId', resumeController.getCandidate);
router.put('/:candidateId', resumeController.updateCandidateProfile);
router.delete('/:candidateId', resumeController.deleteCandidate);

export default router;
