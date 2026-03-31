const jwt = require('jsonwebtoken');
const config = require('../config');
const { unauthorizedResponse, forbiddenResponse } = require('../utils/response');

function getTokenFromRequest(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') {
    return null;
  }

  const [scheme, credentials] = authHeader.split(' ');
  if (scheme && /^Bearer$/i.test(scheme) && credentials) {
    return credentials;
  }

  return authHeader.trim();
}

function sendAuthError(res, responseBuilder) {
  const { response, statusCode } = responseBuilder;
  return res.status(statusCode).json(response);
}

function attachUserFromToken(req, res, next, options = {}) {
  const token = getTokenFromRequest(req);
  if (!token) {
    return sendAuthError(res, unauthorizedResponse('Authorization token is required'));
  }

  try {
    const decoded = jwt.verify(token, config.JWT_SECRET_KEY);

    req.user = decoded;
    req.user_id = decoded.id;
    req.email = decoded.email;
    req.address = decoded.address;

    if (options.adminOnly && decoded.role !== 'cpadmin' && !decoded.is_admin) {
      return sendAuthError(res, forbiddenResponse('Admin access is required'));
    }

    return next();
  } catch (_error) {
    return sendAuthError(res, unauthorizedResponse('Invalid or expired authorization token'));
  }
}

function ensureWebToken(req, res, next) {
  return attachUserFromToken(req, res, next);
}

function ensureWebTokenForAdmin(req, res, next) {
  return attachUserFromToken(req, res, next, { adminOnly: true });
}

module.exports = { ensureWebToken, ensureWebTokenForAdmin };


