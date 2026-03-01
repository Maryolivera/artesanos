const express = require('express');
const router = express.Router();
const publicoController = require('../controllers/publicoController');

// Home pública (si la tenés)
router.get('/', publicoController.homePublica);

// 🔎 NUEVA RUTA DE BÚSQUEDA
router.get('/buscar', publicoController.buscarPublico);

// Portafolio público por usuario
router.get('/usuario/:id', publicoController.verPortafolio);

module.exports = router;
