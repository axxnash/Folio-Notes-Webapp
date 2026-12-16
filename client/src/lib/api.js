export async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    });
  } catch {
    throw new Error('We could not reach the server. Check your connection and try again.');
  }
  if (response.status === 204) return null;
  let body;
  try { body = await response.json(); }
  catch { throw new Error('The server returned an unexpected response. Please try again.'); }
  if (!response.ok) {
    const error = new Error(body.error?.message || 'Something went wrong. Please try again.');
    error.fields = body.error?.fields;
    error.status = response.status;
    throw error;
  }
  return body.data;
}

export const notesApi = {
  list: () => request('/notes'),
  create: (note) => request('/notes', { method: 'POST', body: JSON.stringify(note) }),
  update: (id, note) => request(`/notes/${id}`, { method: 'PUT', body: JSON.stringify(note) }),
  remove: (id) => request(`/notes/${id}`, { method: 'DELETE' }),
};