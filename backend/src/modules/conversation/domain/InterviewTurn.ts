export interface InterviewTurnProps {
  id: string;
  sessionId: string;
  sequence: number;
  speaker: 'interviewer' | 'candidate';
  messageType: 'question' | 'answer' | 'clarification' | 'code_prompt';
  text: string;
  topic?: string;
  isFollowUp?: boolean;
  expectedConcepts?: string[];
  audioUrl?: string;
  latencyMs?: number;
  createdAt: Date;
}

export class InterviewTurn {
  public readonly id: string;
  public readonly sessionId: string;
  public readonly sequence: number;
  public readonly speaker: 'interviewer' | 'candidate';
  public readonly messageType: 'question' | 'answer' | 'clarification' | 'code_prompt';
  public readonly text: string;
  public readonly topic?: string;
  public readonly isFollowUp: boolean;
  public readonly expectedConcepts?: string[];
  public audioUrl?: string;
  public latencyMs?: number;
  public readonly createdAt: Date;

  constructor(props: InterviewTurnProps) {
    this.id = props.id;
    this.sessionId = props.sessionId;
    this.sequence = props.sequence;
    this.speaker = props.speaker;
    this.messageType = props.messageType;
    this.text = props.text;
    this.topic = props.topic;
    this.isFollowUp = props.isFollowUp ?? false;
    this.expectedConcepts = props.expectedConcepts ?? [];
    this.audioUrl = props.audioUrl;
    this.latencyMs = props.latencyMs;
    this.createdAt = props.createdAt;
  }

  public toJSON() {
    return {
      id: this.id,
      sessionId: this.sessionId,
      sequence: this.sequence,
      speaker: this.speaker,
      messageType: this.messageType,
      text: this.text,
      topic: this.topic,
      isFollowUp: this.isFollowUp,
      expectedConcepts: this.expectedConcepts,
      audioUrl: this.audioUrl,
      createdAt: this.createdAt,
    };
  }
}
