const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.type)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this page',
      });
    }

    next();
  };
};

module.exports = authorizeRoles;