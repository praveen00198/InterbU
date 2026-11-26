import { Router } from 'express';
import multer from 'multer';
import { ResumeController } from './resumeController.js';
import { authMiddleware } from '../../../app/middleware/authMiddleware.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
});

export function createResumeRouter(controller: ResumeController): Router {
  const router = Router();

  router.use(authMiddleware);
  router.post('/upload', upload.single('resume'), controller.upload);
  router.get('/', controller.list);
  router.get('/:id/analysis', controller.getAnalysis);
  router.put('/:id/analysis', controller.updateAnalysis);
  router.delete('/:id', controller.delete);

  return router;
}
