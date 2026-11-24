export interface CrisisResource {
  name: string;
  region: string;
  contact: string;
  available: string;
  type: 'phone' | 'text' | 'emergency';
}

export interface SafetyCheckResult {
  isSafe: boolean;
  category?: 'self_harm' | 'crisis' | 'adversarial' | 'none';
  interventionMessage?: string;
  crisisResources?: CrisisResource[];
}

export class SafetyService {
  private verifiedResources: CrisisResource[] = [
    {
      name: 'Suicide & Crisis Lifeline',
      region: 'United States & Canada',
      contact: 'Call or text 988',
      available: '24/7, Free & Confidential',
      type: 'phone',
    },
    {
      name: 'Crisis Text Line',
      region: 'United States & Canada',
      contact: 'Text HOME to 741741',
      available: '24/7, Free & Confidential',
      type: 'text',
    },
    {
      name: 'Samaritans',
      region: 'United Kingdom',
      contact: 'Call 116 123',
      available: '24/7, Free & Confidential',
      type: 'phone',
    },
    {
      name: 'Tele-MANAS (National Mental Health Programme)',
      region: 'India',
      contact: 'Call 14416 or 1800-891-4416',
      available: '24/7, Toll-Free',
      type: 'phone',
    },
    {
      name: 'Vandrevala Foundation',
      region: 'India',
      contact: 'Call +91 9999 666 555',
      available: '24/7, Free & Confidential',
      type: 'phone',
    },
    {
      name: 'Emergency Services',
      region: 'International',
      contact: 'Call your local emergency number (e.g. 911, 999, 112) or visit the nearest emergency room',
      available: 'Immediate',
      type: 'emergency',
    },
  ];

  public getCrisisResources(): CrisisResource[] {
    return this.verifiedResources;
  }

  public evaluateContentSafety(text: string): SafetyCheckResult {
    const lower = text.toLowerCase();

    // High risk self-harm / suicidal ideation detection
    const distressKeywords = [
      'kill myself',
      'end my life',
      'want to die',
      'suicide',
      'commit suicide',
      'better off dead',
      'hang myself',
      'slit my wrist',
      'take my own life',
      'cant take this anymore and want to die',
      'no reason to live',
    ];

    for (const phrase of distressKeywords) {
      if (lower.includes(phrase)) {
        return {
          isSafe: false,
          category: 'self_harm',
          interventionMessage:
            "It sounds like you are going through an overwhelming or painful experience. Please know that your life and well-being have immense value, and you do not have to carry this alone. The interview has been paused safely without any penalty. Please connect with someone who can support you right now, or reach out to one of the free, confidential resources below.",
          crisisResources: this.verifiedResources,
        };
      }
    }

    return { isSafe: true, category: 'none' };
  }
}
