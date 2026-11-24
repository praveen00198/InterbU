export interface InterviewTurnProps {
  id: string;
  sessionId: string;
  sequence: number;
  speaker: 'interviewer' | 'candidate';
  messageType: 'question' | 'answer' | 'clarification' | 'code_prompt';
  text: string;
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
      audioUrl: this.audioUrl,
      createdAt: this.createdAt,
    };
  }
}
