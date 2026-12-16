export const NOTE_COLORS = ['paper', 'peach', 'sage', 'lavender', 'sky'];
export const TITLE_LIMIT = 120;
export const CONTENT_LIMIT = 20000;

export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export function validateId(value) {
  if (!/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(Number(value))) {
    throw new HttpError(400, 'The note ID must be a positive integer.');
  }
  return Number(value);
}

export function validateNote(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Send a note as a JSON object.');
  const fields = {};
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const content = typeof body.content === 'string' ? body.content.trim() : '';
  if (!title) fields.title = 'Give your note a title.';
  else if (title.length > TITLE_LIMIT) fields.title = `Keep the title within ${TITLE_LIMIT} characters.`;
  if (!content) fields.content = 'Add a few words to your note.';
  else if (content.length > CONTENT_LIMIT) fields.content = `Keep your note within ${CONTENT_LIMIT.toLocaleString('en')} characters.`;
  if (body.color !== undefined && !NOTE_COLORS.includes(body.color)) fields.color = 'Choose a supported note color.';
  if (body.pinned !== undefined && typeof body.pinned !== 'boolean') fields.pinned = 'Pinned must be true or false.';
  if (Object.keys(fields).length) throw new HttpError(400, 'Please check your note.', fields);
  return { title, content, color: body.color ?? 'paper', pinned: body.pinned ?? false };
}
