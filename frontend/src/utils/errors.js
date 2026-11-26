// Turns an Axios error into a short, user-friendly message.
// Raw stack traces or error objects are never shown to the user.
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  if (!error.response) {
    if (error.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
    return 'Cannot reach the server. Check your connection or try again in a moment.';
  }

  const { status, data } = error.response;
  const message = typeof data?.message === 'string' ? data.message : null;

  switch (status) {
    case 400:
      return message && message !== 'Validation failed' ? message : 'Please correct the highlighted fields.';
    case 401:
      return message || 'Your session has expired. Please log in again.';
    case 403:
      return 'You do not have permission to access this employee.';
    case 404:
      return message || 'The requested item was not found.';
    case 409:
      return message || 'This record already exists.';
    case 413:
      return message || 'The file is too large.';
    case 429: {
      const minutes = data?.retry_after_seconds ? Math.ceil(data.retry_after_seconds / 60) : null;
      return `Too many requests. Please wait${minutes ? ` about ${minutes} minute${minutes > 1 ? 's' : ''}` : ' a moment'} and try again.`;
    }
    case 503:
      return 'The service is temporarily unavailable. Please try again shortly.';
    default:
      return status >= 500 ? 'The server had a problem. Please try again later.' : message || fallback;
  }
}

// Field-level validation errors from the backend: { field: message }
export function getFieldErrors(error) {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  return list.reduce((acc, e) => {
    if (e.field && !acc[e.field]) acc[e.field] = e.message;
    return acc;
  }, {});
}
