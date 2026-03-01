// routes/amistades.js
const express = require('express');
const router = express.Router();
const amistadController = require('../controllers/amistadController');

// Middleware de autenticación
function requireLogin(req, res, next) {
  if (!req.session || !req.session.usuario) {
    return res.redirect('/usuario/login');
  }
  next();
}

// 🔍 Buscar usuarios
// GET /amistades/buscar?q=
router.get('/buscar', requireLogin, amistadController.buscarUsuarios);

// 📤 Enviar solicitud de amistad
// POST /amistades/solicitar/:paraId
router.post('/solicitar/:paraId', requireLogin, amistadController.enviar);

// 📥 Ver solicitudes pendientes recibidas
// GET /amistades/solicitudes
router.get('/solicitudes', requireLogin, amistadController.solicitudesRecibidas);

// ✅ Aceptar solicitud
// POST /amistades/aceptar/:id
router.post('/aceptar/:id', requireLogin, amistadController.aceptar);

// ❌ Rechazar solicitud
// POST /amistades/rechazar/:id
router.post('/rechazar/:id', requireLogin, amistadController.rechazar);

// 👥 Listar amistades aceptadas
// GET /amistades
router.get('/', requireLogin, amistadController.listarAmigos);

module.exports = router;
