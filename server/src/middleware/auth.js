const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

function requireAuth(req, _res, next) {
  const authorization = req.get('Authorization');
  const match = authorization && authorization.match(/^Bearer\s+(.+)$/);

  if (!match) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
  }

  try {
    const payload = jwt.verify(match[1], process.env.JWT_SECRET);
    if (!payload || typeof payload !== 'object' || !payload.sub || !payload.email) {
      throw new Error('Invalid token payload');
    }

    req.user = { id: payload.sub, email: payload.email };
    return next();
  } catch (_err) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
  }
}

module.exports = { requireAuth };
