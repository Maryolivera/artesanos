// middlewares/auth.js

// Asegura que el usuario esté logueado
exports.asegurarAutenticado = (req, res, next) => {
  // AHORA usamos req.session.usuario (no usuarioId)
  if (!req.session.usuario) {
    return res.redirect('/usuario/login');
  }
  next();
};
