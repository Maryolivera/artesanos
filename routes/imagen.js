// routes/imagen.js
const express = require('express');
const router = express.Router();

const imagenController = require('../controllers/imagenController');
const uploadImagen = require('../middlewares/uploadImagen');

// Middleware para requerir login
function requireLogin(req, res, next) {
  if (!req.session || !req.session.usuario) {
    return res.redirect('/login');
  }
  next();
}

/* ============================================
   SUBIR IMAGEN A UN ÁLBUM
   URL final: /album/:albumId/imagenes/nueva
============================================ */

router.get(
  '/:albumId/imagenes/nueva',
  requireLogin,
  imagenController.mostrarFormularioSubir
);

router.post(
  '/:albumId/imagenes/nueva',
  requireLogin,
  (req, res, next) => {
    uploadImagen.single('ruta')(req, res, function (err) {
      if (err) {
        return res.status(400).render('error', {
          message: err.message
        });
      }
      next();
    });
  },
  imagenController.subir
);





/* ============================================
   VER IMAGEN POR ÁLBUM (vista clásica)
   URL final: /album/imagenes/:id
============================================ */

router.get(
  '/imagenes/:id',
  requireLogin,
  imagenController.verDetalle
);

/* ============================================
   ⭐ NUEVA RUTA PARA MURO
   VER IMAGEN SOLO POR ID
   URL final: /album/imagen/:id
   (se usa desde el muro)
============================================ */

router.get(
  '/imagen/:id',
  requireLogin,
  imagenController.verPorId  // ← la función nueva del controlador
);

/* ============================================
   ELIMINAR IMAGEN
   URL final: /album/imagenes/:id/eliminar
============================================ */

router.post(
  '/imagenes/:id/eliminar',
  requireLogin,
  imagenController.eliminar
);

/* ============================================
   COMPARTIR IMAGEN — FORMULARIO (GET)
   URL final: /album/imagenes/:id/compartir
============================================ */

router.get(
  '/imagenes/:id/compartir',
  requireLogin,
  imagenController.mostrarFormularioCompartir
);

/* ============================================
   COMPARTIR IMAGEN — PROCESAR (POST)
   URL final: /album/imagenes/:id/compartir
============================================ */

router.post(
  '/imagenes/:id/compartir',
  requireLogin,
  imagenController.procesarCompartir
);

module.exports = router;
