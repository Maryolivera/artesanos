// routes/usuario.js
const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const usuarioController = require('../controllers/usuarioController');
const { asegurarAutenticado } = require('../middlewares/auth');
const uploadAvatar = require('../middlewares/uploadAvatar');

// Registro
router.get('/registro', authController.mostrarRegistro);
router.post('/registro', authController.procesarRegistro);

// Login
router.get('/login', authController.mostrarLogin);
router.post('/login', authController.procesarLogin);

// Logout
router.post('/logout', authController.cerrarSesion);

// Perfil
router.get('/perfil', asegurarAutenticado, usuarioController.mostrarPerfil);


// ✅ Estadísticas (NUEVA)
router.get('/perfil/estadisticas', asegurarAutenticado, usuarioController.verEstadisticas);




// Editar perfil
router.get('/perfil/editar', asegurarAutenticado, usuarioController.formEditarPerfil);
router.post('/perfil/editar', asegurarAutenticado, usuarioController.procesarEditarPerfil);

// Cambiar contraseña
router.get('/perfil/password', asegurarAutenticado, usuarioController.formCambiarPassword);
router.post('/perfil/password', asegurarAutenticado, usuarioController.procesarCambiarPassword);

// Avatar
router.post(
  '/avatar',
  asegurarAutenticado,
  uploadAvatar.single('avatar'),
  usuarioController.actualizarAvatar
);

// Logout GET alternativo
router.get('/logout', (req, res) => {
  req.session.usuario = null;

  req.session.destroy(err => {
    if (err) {
      console.error('Error al cerrar sesión:', err);
      return res.status(500).render('error', {
        message: 'Error al cerrar sesión.'
      });
    }

    res.redirect('/');
  });
});

module.exports = router;
