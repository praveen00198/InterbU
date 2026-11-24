export interface CandidateProfileProps {
  id: string;
  userId: string;
  headline: string;
  experienceYears: number;
  experienceTier: 'entry' | 'mid' | 'senior' | 'lead';
  targetRoles: string[];
  primarySkills: string[];
  summary: string;
  createdAt: Date;
  updatedAt: Date;
  version: number;
}

export class CandidateProfile {
  public readonly id: string;
  public readonly userId: string;
  public headline: string;
  public experienceYears: number;
  public experienceTier: 'entry' | 'mid' | 'senior' | 'lead';
  public targetRoles: string[];
  public primarySkills: string[];
  public summary: string;
  public readonly createdAt: Date;
  public updatedAt: Date;
  public version: number;

  constructor(props: CandidateProfileProps) {
    this.id = props.id;
    this.userId = props.userId;
    this.headline = props.headline;
    this.experienceYears = props.experienceYears;
    this.experienceTier = props.experienceTier;
    this.targetRoles = props.targetRoles;
    this.primarySkills = props.primarySkills;
    this.summary = props.summary;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
    this.version = props.version;
  }

  public toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      headline: this.headline,
      experienceYears: this.experienceYears,
      experienceTier: this.experienceTier,
      targetRoles: this.targetRoles,
      primarySkills: this.primarySkills,
      summary: this.summary,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
