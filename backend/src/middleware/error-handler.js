export function notFound(req, res) {
  return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err?.type === 'entity.parse.failed' || err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json(
      { 
        error: { code: 'BAD_REQUEST', message: 'Malformed JSON' } 
      }
    );
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json(
      { 
        error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body too large' } 
      }
    );
  }
  console.error(err);
  return res.status(500).json(
    { 
      error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } 
    }
  );
}
