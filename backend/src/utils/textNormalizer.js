/**
 * Cleans and normalizes raw text extracted from PDF or TXT resumes.
 * Removes binary artifacts, control characters, bullet noise, and extra whitespace.
 */
export function normalizeResumeText(rawText = '') {
  if (!rawText || typeof rawText !== 'string') return '';

  return (
    rawText
      // Remove null bytes and non-printable control characters (keep newlines and tabs)
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, ' ')
      // Normalize Windows/Mac line endings to \n
      .replace(/\r\n?/g, '\n')
      // Replace common fancy bullet symbols with standard hyphens
      .replace(/[•●▪▫◦‣⁃]/g, '- ')
      // Remove repeated special decorative dividers (e.g., =====, -----, _____)
      .replace(/[=\-_~*]{4,}/g, ' ')
      // Collapse multiple spaces/tabs on the same line
      .replace(/[ \t]+/g, ' ')
      // Collapse 3+ consecutive newlines down to 2
      .replace(/\n{3,}/g, '\n\n')
      // Trim whitespace around each line
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .join('\n')
      .trim()
  );
}
