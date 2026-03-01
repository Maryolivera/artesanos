// routes/muro.js
const express = require('express');
const router = express.Router();
const muroController = require('../controllers/muroController');

function requireLogin(req, res, next) {
  if (!req.session || !req.session.usuario) {
    return res.redirect('/usuario/login');
  }
  next();
}

// Ruta principal del muro
router.get('/', requireLogin, muroController.verMuro);

// (Opcional) Si tenías antes /muro/imagenes-recibidas o similar,
// lo podés dejar redirigiendo al muro principal:
router.get('/imagenes', requireLogin, (req, res) => {
  res.redirect('/muro');
});

module.exports = router;
