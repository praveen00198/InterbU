export interface ResumeAnalysisData {
  extractedSkills: string[];
  experience: Array<{
    company: string;
    role: string;
    duration: string;
    highlights: string[];
  }>;
  education: Array<{
    institution: string;
    degree: string;
    year: string;
  }>;
  projects: Array<{
    name: string;
    techStack: string[];
    description: string;
  }>;
  summary: string;
}

export interface ResumeProps {
  id: string;
  userId: string;
  storageKey: string;
  originalFilename: string;
  mimeType: string;
  fileSizeBytes: number;
  checksumSha256: string;
  processingStatus: 'pending' | 'processing' | 'completed' | 'failed';
  analysis?: ResumeAnalysisData;
  uploadedAt: Date;
}

export class Resume {
  public readonly id: string;
  public readonly userId: string;
  public readonly storageKey: string;
  public readonly originalFilename: string;
  public readonly mimeType: string;
  public readonly fileSizeBytes: number;
  public readonly checksumSha256: string;
  public processingStatus: 'pending' | 'processing' | 'completed' | 'failed';
  public analysis?: ResumeAnalysisData;
  public readonly uploadedAt: Date;

  constructor(props: ResumeProps) {
    this.id = props.id;
    this.userId = props.userId;
    this.storageKey = props.storageKey;
    this.originalFilename = props.originalFilename;
    this.mimeType = props.mimeType;
    this.fileSizeBytes = props.fileSizeBytes;
    this.checksumSha256 = props.checksumSha256;
    this.processingStatus = props.processingStatus;
    this.analysis = props.analysis;
    this.uploadedAt = props.uploadedAt;
  }

  public toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      originalFilename: this.originalFilename,
      mimeType: this.mimeType,
      fileSizeBytes: this.fileSizeBytes,
      processingStatus: this.processingStatus,
      analysis: this.analysis,
      uploadedAt: this.uploadedAt,
    };
  }
}
