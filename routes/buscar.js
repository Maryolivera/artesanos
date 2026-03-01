const express = require('express');
const router = express.Router();

const buscarController = require('../controllers/buscarController');

function requireLogin(req, res, next) {
  if (!req.session || !req.session.usuario) return res.redirect('/login');
  next();
}

// GET /buscar
router.get('/', requireLogin, buscarController.buscar);

module.exports = router;
