import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../../../config/index.js';
import { UnauthorizedError, ConflictError } from '../../../shared/errors/index.js';
import { logger } from '../../../shared/utilities/logger.js';
import { PersistentFileStore } from '../../../infrastructure/database/fileStore.js';

export interface CompactLearningContext {
  courseId: string;
  courseTitle: string;
  moduleId: string;
  moduleTitle: string;
  completionStatus: string;
  difficulty: 'junior' | 'mid' | 'senior' | 'staff';
  topics: Array<{ id: string; name: string }>;
  learningObjectives: string[];
}

export interface LaunchTokenPayload {
  integrationVersion: string;
  sourcePlatform: string;
  externalUserId: string;
  externalUserEmail: string;
  learningContext: CompactLearningContext;
  assessment?: {
    mode: 'module_based';
    targetDurationMinutes?: number;
    persona?: 'professional' | 'friendly' | 'challenging' | 'strict';
  };
  iat: number;
  exp: number;
  nonce: string;
}

export class LearningIntegrationService {
  private consumedNonces: Set<string>;

  constructor() {
    this.consumedNonces = new Set<string>();
    const loaded = PersistentFileStore.loadCollection<{ id: string }>('platform_a_nonces');
    for (const id of loaded.keys()) {
      this.consumedNonces.add(id);
    }
  }

  public createSignedLaunchToken(payload: LaunchTokenPayload): string {
    const jsonStr = JSON.stringify(payload);
    const base64Payload = Buffer.from(jsonStr).toString('base64url');
    const signature = crypto
      .createHmac('sha256', config.PLATFORM_A_SECRET)
      .update(base64Payload)
      .digest('base64url');

    return `${base64Payload}.${signature}`;
  }

  public verifyLaunchToken(tokenString: string): LaunchTokenPayload {
    const parts = tokenString.split('.');
    if (parts.length !== 2) {
      throw new UnauthorizedError('Malformed launch token format');
    }

    const [base64Payload, signature] = parts;
    const expectedSignature = crypto
      .createHmac('sha256', config.PLATFORM_A_SECRET)
      .update(base64Payload)
      .digest('base64url');

    let isMatch = false;
    try {
      isMatch = crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));
    } catch {
      isMatch = false;
    }

    if (!isMatch) {
      throw new UnauthorizedError('Invalid cryptographic token signature');
    }

    const decodedJson = Buffer.from(base64Payload, 'base64url').toString('utf8');
    const payload: LaunchTokenPayload = JSON.parse(decodedJson);

    // Check expiration
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) {
      throw new UnauthorizedError('Launch token has expired (TTL exceeded)');
    }

    // Replay attack prevention via persistent nonce
    if (this.consumedNonces.has(payload.nonce)) {
      throw new ConflictError('Launch token has already been consumed (Replay attack blocked)');
    }
    this.consumedNonces.add(payload.nonce);

    // Persist consumed nonces
    const nonceMap = new Map<string, { id: string; consumedAt: string }>();
    for (const n of this.consumedNonces) {
      nonceMap.set(n, { id: n, consumedAt: new Date().toISOString() });
    }
    PersistentFileStore.saveCollection('platform_a_nonces', nonceMap);

    logger.info(`Platform A launch token verified successfully for external user: ${payload.externalUserId}`, {
      operation: 'PlatformALaunch',
      data: { externalUserId: payload.externalUserId, moduleId: payload.learningContext.moduleId },
    });

    return payload;
  }

  public generateWebhookSignature(rawBody: string, timestamp: number): string {
    return crypto
      .createHmac('sha256', config.PLATFORM_A_WEBHOOK_SECRET)
      .update(`${timestamp}.${rawBody}`)
      .digest('hex');
  }

  public async dispatchAssessmentWebhook(report: any, session: any): Promise<boolean> {
    const timestamp = Math.floor(Date.now() / 1000);
    const payload = {
      event: 'assessment.completed',
      timestamp,
      sessionId: session.id,
      externalUserId: session.userId,
      learningContextId: session.learningContextId,
      result: {
        overallScore: report.overallScore,
        grade: report.grade,
        competencyBreakdown: report.competencyBreakdown,
        strengths: report.strengths,
        weaknesses: report.weaknesses,
        completedAt: report.generatedAt,
      },
    };

    const rawBody = JSON.stringify(payload);
    const signature = this.generateWebhookSignature(rawBody, timestamp);

    try {
      logger.info(`Dispatching Platform A webhook to ${config.PLATFORM_A_WEBHOOK_URL}`, {
        operation: 'WebhookDispatch',
        sessionId: session.id,
      });

      const response = await fetch(config.PLATFORM_A_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Signature': signature,
          'X-Timestamp': String(timestamp),
        },
        body: rawBody,
      });

      logger.info(`Platform A webhook delivery response: ${response.status}`, {
        operation: 'WebhookDispatch',
        data: { status: response.status },
      });
      return response.ok;
    } catch (err: any) {
      logger.warn(`Platform A webhook delivery attempted (${err.message}). Payload logged for retry.`, {
        operation: 'WebhookDispatch',
      });
      return false;
    }
  }
}
