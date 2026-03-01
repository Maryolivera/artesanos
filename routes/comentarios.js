// routes/comentarios.js
const express = require('express');
const router = express.Router();
const comentarioController = require('../controllers/comentarioController');

function requireLogin(req, res, next) {
  if (!req.session || !req.session.usuario) {
    return res.redirect('/usuario/login');
  }
  next();
}

// Crear comentario sobre una imagen
// URL completa: POST /comentarios/imagenes/:id/comentarios
router.post(
  '/imagenes/:id/comentarios',
  requireLogin,
  comentarioController.crear
);

module.exports = router;
