/**
 * Custom application error classes so controllers and middleware can return clear HTTP status codes.
 */
export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = null) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class ValidationError extends AppError {
  constructor(message, details = null) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404, 'NOT_FOUND');
  }
}

export class OllamaConnectionError extends AppError {
  constructor(message = 'Local LLaMA model (Ollama) is not reachable. Make sure Ollama is running locally.') {
    super(message, 503, 'LLM_UNAVAILABLE');
  }
}

export class InvalidLLMJsonError extends AppError {
  constructor(message = 'The local AI model returned invalid JSON that could not be repaired.', details = null) {
    super(message, 502, 'LLM_INVALID_JSON', details);
  }
}
