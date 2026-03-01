// routes/album.js
const express = require('express');
const router = express.Router();
const albumController = require('../controllers/albumController');

// Middleware de autenticación
function requireLogin(req, res, next) {
  if (!req.session || !req.session.usuario) {
    return res.redirect('/usuario/login');  // ✔ ruta correcta
  }
  next();
}

// Listar mis álbumes
router.get('/', requireLogin, albumController.listar);

// Crear álbum
router.get('/nuevo', requireLogin, albumController.mostrarFormularioCrear);
router.post('/nuevo', requireLogin, albumController.crear);

// Ver detalle de álbum
router.get('/:id', requireLogin, albumController.verDetalle);

// Editar álbum (GET formulario)
router.get('/:id/editar', requireLogin, albumController.mostrarFormularioEditar);

// Editar álbum (POST)
router.post('/editar', requireLogin, albumController.actualizar);
//  ✔ sin :id porque el controller recibe req.body.id

// Eliminar álbum
router.post('/eliminar', requireLogin, albumController.eliminar);
//  ✔ sin :id porque el controller recibe req.body.id

module.exports = router;
