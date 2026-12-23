export function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, _req, res, _next) {
  console.error('[API Error]', err);
  const status = err.status || 500;
  const message = status < 500 ? err.message : 'Something went wrong on the server. Please try again.';
  res.status(status).json({ error: message });
}
