// routes/notificaciones.js
const express = require('express');
const router = express.Router();
const notificacionController = require('../controllers/notificacionController');

function requireLogin(req, res, next) {
  if (!req.session || !req.session.usuario) {
    return res.redirect('/usuario/login');
  }
  next();
}

// Lista de notificaciones (GET /notificaciones)
router.get('/', requireLogin, notificacionController.listar);

// Marcar todas como leídas (POST /notificaciones/marcar-leidas)
router.post(
  '/marcar-leidas',
  requireLogin,
  notificacionController.marcarTodasLeidas   // OJO: sin paréntesis
);

module.exports = router;
