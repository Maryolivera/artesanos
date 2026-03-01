// controllers/usuarioController.js

const { Op } = require('sequelize');
const {
  Usuario,
  Album,
  Imagen,
  Comentario,
  ImagenCompartida,
  SolicitudAmistad
} = require('../models');

const bcrypt = require('bcryptjs');

// Controlador de usuario
const usuarioController = {

  // GET /usuario/perfil
  mostrarPerfil: async (req, res) => {
    try {
      const usuarioSesion = req.session.usuario;

      if (!usuarioSesion) {
        return res.redirect('/usuario/login');
      }

      const usuario = await Usuario.findByPk(usuarioSesion.id);

      if (!usuario) {
        return res.redirect('/usuario/login');
      }

      res.render('usuario/perfil', {
        title: 'Mi perfil',
        usuario
      });
    } catch (err) {
      console.error(err);
      res.status(500).render('error', { message: 'Error al cargar el perfil.' });
    }
  },

  // GET /usuario/perfil/editar
  formEditarPerfil: async (req, res) => {
    try {
      const usuarioSesion = req.session.usuario;

      if (!usuarioSesion) {
        return res.redirect('/usuario/login');
      }

      const usuario = await Usuario.findByPk(usuarioSesion.id);

      if (!usuario) {
        return res.redirect('/usuario/login');
      }

      res.render('usuario/perfil-editar', {
        title: 'Editar perfil',
        usuario,
        error: null
      });

    } catch (err) {
      console.error(err);
      res.status(500).render('error', { message: 'Error al cargar el formulario de edición.' });
    }
  },

  // POST /usuario/perfil/editar
  procesarEditarPerfil: async (req, res) => {
    let usuario;
    try {
      const usuarioSesion = req.session.usuario;

      if (!usuarioSesion) {
        return res.redirect('/usuario/login');
      }

      usuario = await Usuario.findByPk(usuarioSesion.id);

      if (!usuario) {
        return res.redirect('/usuario/login');
      }

      const {
        nombre,
        apellido,
        email,
        intereses,
        antecedentes,
        portafolioPublico
      } = req.body;

      if (!nombre || nombre.trim().length < 2) {
        return res.render('usuario/perfil-editar', {
          title: 'Editar perfil',
          usuario,
          error: 'El nombre debe tener al menos 2 caracteres.'
        });
      }

      if (!apellido || apellido.trim().length < 2) {
        return res.render('usuario/perfil-editar', {
          title: 'Editar perfil',
          usuario,
          error: 'El apellido debe tener al menos 2 caracteres.'
        });
      }

      usuario.nombre = nombre.trim();
      usuario.apellido = apellido.trim();
      usuario.email = email.trim().toLowerCase();
      usuario.intereses = intereses;
      usuario.antecedentes = antecedentes;
      usuario.portafolioPublico = portafolioPublico ? 1 : 0;

      await usuario.save();

      req.session.usuario = {
        ...req.session.usuario,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        email: usuario.email
      };

      res.redirect('/usuario/perfil');

    } catch (err) {
      console.error(err);
      res.status(500).render('usuario/perfil-editar', {
        title: 'Editar perfil',
        usuario,
        error: 'Error al guardar los cambios.'
      });
    }
  },

  // GET /usuario/perfil/password
  formCambiarPassword: (req, res) => {
    res.render('usuario/perfil-password', {
      title: 'Cambiar contraseña',
      error: null,
      success: null
    });
  },

  // POST /usuario/perfil/password
  procesarCambiarPassword: async (req, res) => {
    try {
      const usuarioSesion = req.session.usuario;

      if (!usuarioSesion) {
        return res.redirect('/usuario/login');
      }

      const usuario = await Usuario.findByPk(usuarioSesion.id);

      if (!usuario) {
        return res.redirect('/usuario/login');
      }

      const { actual, nueva, confirmar } = req.body;

      if (!actual || !nueva || !confirmar) {
        return res.render('usuario/perfil-password', {
          title: 'Cambiar contraseña',
          error: 'Todos los campos son obligatorios.',
          success: null
        });
      }

      const coincide = await bcrypt.compare(actual, usuario.password);
      if (!coincide) {
        return res.render('usuario/perfil-password', {
          title: 'Cambiar contraseña',
          error: 'La contraseña actual es incorrecta.',
          success: null
        });
      }

      if (nueva.length < 8) {
        return res.render('usuario/perfil-password', {
          title: 'Cambiar contraseña',
          error: 'La nueva contraseña debe tener al menos 8 caracteres.',
          success: null
        });
      }

      if (nueva !== confirmar) {
        return res.render('usuario/perfil-password', {
          title: 'Cambiar contraseña',
          error: 'La confirmación no coincide.',
          success: null
        });
      }

      if (await bcrypt.compare(nueva, usuario.password)) {
        return res.render('usuario/perfil-password', {
          title: 'Cambiar contraseña',
          error: 'La nueva contraseña no puede ser igual a la anterior.',
          success: null
        });
      }

      const hash = await bcrypt.hash(nueva, 10);
      usuario.password = hash;
      await usuario.save();

      res.render('usuario/perfil-password', {
        title: 'Cambiar contraseña',
        error: null,
        success: '¡Contraseña actualizada correctamente!'
      });

    } catch (err) {
      console.error(err);
      res.status(500).render('usuario/perfil-password', {
        title: 'Cambiar contraseña',
        error: 'Error interno del servidor.',
        success: null
      });
    }
  },

  // POST /usuario/avatar
  actualizarAvatar: async (req, res) => {
    try {
      const usuarioSesion = req.session.usuario;

      if (!usuarioSesion) {
        return res.redirect('/usuario/login');
      }

      const usuario = await Usuario.findByPk(usuarioSesion.id);

      if (!usuario) {
        return res.redirect('/usuario/login');
      }

      if (!req.file) {
        return res.redirect('/usuario/perfil');
      }

      usuario.foto_perfil = req.file.filename;
      await usuario.save();

      res.redirect('/usuario/perfil');

    } catch (err) {
      console.error(err);
      res.status(500).render('error', { message: 'Error al actualizar el avatar.' });
    }
  },

  // GET /usuario/perfil/estadisticas
  verEstadisticas: async (req, res) => {
    const usuarioId = req.session.usuario.id;

    try {
      const albums = await Album.findAll({
        where: { usuarioId },
        attributes: ['id'],
        raw: true
      });

      const albumIds = albums.map(a => a.id);

      let misImagenIds = [];
      if (albumIds.length) {
        const imagenes = await Imagen.findAll({
          where: { albumId: { [Op.in]: albumIds } },
          attributes: ['id'],
          raw: true
        });
        misImagenIds = imagenes.map(i => i.id);
      }

      const imagenesCount = misImagenIds.length;
      const albumesCount = albumIds.length;

      const comentariosHechosCount = await Comentario.count({
        where: { autorId: usuarioId }
      });

      const comentariosRecibidosCount = misImagenIds.length
        ? await Comentario.count({ where: { imagenId: { [Op.in]: misImagenIds } } })
        : 0;

      const compartidasEnviadasCount = await ImagenCompartida.count({
        where: { usuarioOrigenId: usuarioId }
      });

      const compartidasRecibidasCount = await ImagenCompartida.count({
        where: { usuarioDestinoId: usuarioId }
      });

      const amistadesCount = await SolicitudAmistad.count({
        where: {
          estado: 'aceptada',
          [Op.or]: [{ deId: usuarioId }, { paraId: usuarioId }]
        }
      });

      return res.render('usuario/estadisticas', {
        tituloPagina: 'Estadísticas',
        usuario: req.session.usuario,
        stats: {
          albumesCount,
          imagenesCount,
          comentariosRecibidosCount,
          comentariosHechosCount,
          compartidasEnviadasCount,
          compartidasRecibidasCount,
          amistadesCount
        }
      });

    } catch (error) {
      console.error('==== ERROR /usuario/perfil/estadisticas ====');
      console.error('usuarioId:', usuarioId);
      console.error('name:', error.name);
      console.error('message:', error.message);
      if (error.original) console.error('original:', error.original);
      console.error('===========================================');

      return res.status(500).render('error', { message: 'Error al cargar estadísticas.' });
    }
  }
};

module.exports = usuarioController;
