// controllers/imagenController.js
const path = require('path');
const fs = require('fs');
const { Op } = require('sequelize');

const {
  Album,
  Imagen,
  Tag,
  Usuario,
  Comentario,
  ImagenTag,
  SolicitudAmistad,
  Notificacion,
  ImagenCompartida
} = require('../models');

module.exports = {
  /* ============================================
      MOSTRAR FORMULARIO PARA SUBIR IMAGEN
      URL: GET /album/:albumId/imagenes/nueva
  ============================================ */
  mostrarFormularioSubir: async (req, res) => {
    const albumId = req.params.albumId;
    const usuarioId = req.session.usuario.id;

    try {
      const album = await Album.findOne({
        where: { id: albumId, usuarioId }
      });

      if (!album) {
        return res.status(404).render('error', { message: 'Álbum no encontrado.' });
      }

      const tags = await Tag.findAll({ order: [['nombre', 'ASC']] });

      return res.render('imagenes/nueva', {
        tituloPagina: 'Subir imagen',
        usuario: req.session.usuario,
        album,
        tags
      });

    } catch (error) {
      console.error('Error mostrarFormularioSubir:', error);
      return res.status(500).render('error', {
        message: 'Error al mostrar el formulario de imagen.'
      });
    }
  },

  // ============================================
  //  PROCESAR SUBIDA DE IMAGEN
  //  URL: POST /album/:albumId/imagenes/nueva
  // ============================================
  subir: async (req, res) => {
    const albumId = req.params.albumId;
    const usuarioId = req.session.usuario.id;
    const { descripcion } = req.body;

    try {
      const album = await Album.findOne({
        where: { id: albumId, usuarioId }
      });

      console.log('========== DEBUG SUBIR ==========');
      console.log('BODY COMPLETO:', req.body);
      console.log('TAG RECIBIDO:', req.body.tagId || req.body.tags);
      console.log('FILE:', req.file ? req.file.filename : 'NO FILE');
      console.log('=================================');

      if (!album) {
        if (req.file?.filename) {
          try {
            const fp = path.join(__dirname, '../public/uploads/imagen', req.file.filename);
            if (fs.existsSync(fp)) fs.unlinkSync(fp);
          } catch (e) {}
        }
        return res.status(404).render('error', { message: 'Álbum no encontrado.' });
      }

      if (!req.file) {
        return res.status(400).render('error', { message: 'No se subió ningún archivo.' });
      }

      const cantidad = await Imagen.count({ where: { albumId } });
      if (cantidad >= 20) {
        try {
          const fp = path.join(__dirname, '../public/uploads/imagen', req.file.filename);
          if (fs.existsSync(fp)) fs.unlinkSync(fp);
        } catch (e) {
          console.warn('No se pudo borrar el archivo excedente:', e.message);
        }

        return res.status(400).render('error', {
          message: 'Este álbum ya tiene el máximo permitido de 20 imágenes.'
        });
      }

      const nuevaImagen = await Imagen.create({
        albumId: parseInt(albumId, 10),
        ruta: req.file.filename,
        descripcion: descripcion ? descripcion.trim() : null,
        fecha_subida: new Date()
      });

      const tagId = req.body.tagId ? parseInt(req.body.tagId, 10) : null;

      if (tagId) {
        await ImagenTag.create({
          imagenId: nuevaImagen.id,
          tagId: tagId
        });
      }

      return res.redirect(`/album/${albumId}`);

    } catch (error) {
      console.error('Error al subir imagen:', error);

      if (req.file?.filename) {
        try {
          const fp = path.join(__dirname, '../public/uploads/imagen', req.file.filename);
          if (fs.existsSync(fp)) fs.unlinkSync(fp);
        } catch (e) {}
      }

      return res.status(500).render('error', { message: 'Error al subir la imagen.' });
    }
  },

  /* ============================================
     VER IMAGEN DESDE ÁLBUM (solo si es tuya)
     URL: GET /album/imagenes/:id
  ============================================ */
  verDetalle: async (req, res) => {
    const id = req.params.id;
    const usuarioId = req.session.usuario.id;

    try {
      const imagen = await Imagen.findOne({
        where: { id },
        include: [
          {
            model: Album,
            as: 'album',
            where: { usuarioId }
          },
          { model: Tag, as: 'tags', through: { attributes: [] } }
        ]
      });

      if (!imagen) {
        return res.status(404).render('error', { message: 'Imagen no encontrada.' });
      }

      const comentarios = await Comentario.findAll({
        where: { imagenId: imagen.id },
        include: [{ model: Usuario, as: 'autor' }],
        order: [['fecha_comentario', 'ASC']]
      });

      return res.render('imagenes/detalle', {
        tituloPagina: 'Imagen del álbum',
        usuario: req.session.usuario,
        imagen,
        comentarios,
        desdeMuro: false
      });

    } catch (error) {
      console.error('Error al ver imagen:', error);
      return res.status(500).render('error', { message: 'Error al ver la imagen.' });
    }
  },
 


     /* ============================================
   ⭐ VER IMAGEN COMPARTIDA (para MURO)
   URL: GET /album/imagen/:id?from=muro
   Permite ver si:
   - es tuya, o
   - fue compartida contigo
============================================ */
verPorId: async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const usuarioId = req.session.usuario.id;

  try {
    // 1️⃣ Intentar verla como imagen propia
    let imagen = await Imagen.findOne({
      where: { id },
      include: [
        {
          model: Album,
          as: 'album',
          where: { usuarioId }
        },
        { model: Tag, as: 'tags', through: { attributes: [] } }
      ]
    });

    // 2️⃣ Si no es propia, verificar si está compartida conmigo
    if (!imagen) {
      const compartida = await ImagenCompartida.findOne({
        where: {
          imagenId: id,
          usuarioDestinoId: usuarioId
        }
      });

      if (!compartida) {
        return res.status(404).render('error', {
          message: 'Imagen no encontrada.'
        });
      }

      // Traer imagen con tags (sin exigir que el álbum sea mío)
      imagen = await Imagen.findOne({
        where: { id },
        include: [
          { model: Tag, as: 'tags', through: { attributes: [] } }
        ]
      });

      if (!imagen) {
        return res.status(404).render('error', {
          message: 'Imagen no encontrada.'
        });
      }
    }

    // 3️⃣ Traer comentarios
    const comentarios = await Comentario.findAll({
      where: { imagenId: id },
      include: [{ model: Usuario, as: 'autor' }],
      order: [['fecha_comentario', 'ASC']]
    });

    return res.render('imagenes/detalle', {
      tituloPagina: 'Imagen',
      usuario: req.session.usuario,
      imagen,
      comentarios,
      desdeMuro: true
    });

  } catch (error) {
    console.error('Error al ver imagen compartida:', error);
    return res.status(500).render('error', {
      message: 'Error al ver la imagen.'
    });
  }
},
 

  /* ============================================
     ELIMINAR IMAGEN
     URL: POST /album/imagenes/:id/eliminar
  ============================================ */
  eliminar: async (req, res) => {
    const id = req.params.id;
    const usuarioId = req.session.usuario.id;

    try {
      const imagen = await Imagen.findOne({
        where: { id },
        include: [{
          model: Album,
          as: 'album',
          where: { usuarioId }
        }]
      });

      if (!imagen) {
        return res.status(404).render('error', {
          message: 'Imagen no encontrada o no pertenece a tu álbum.'
        });
      }

      const albumId = imagen.albumId;

      await ImagenTag.destroy({ where: { imagenId: id } });
      await ImagenCompartida.destroy({ where: { imagenId: id } });
      await Comentario.destroy({ where: { imagenId: id } });

      const filePath = path.join(__dirname, '../public/uploads/imagen', imagen.ruta);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (errorFile) {
          console.warn('Advertencia: No se pudo borrar archivo físico:', errorFile.message);
        }
      }

      await imagen.destroy();

      return res.redirect(`/album/${albumId}`);

    } catch (error) {
      console.error('Error al eliminar imagen:', error);
      return res.status(500).render('error', { message: 'Error al eliminar la imagen.' });
    }
  },

   /* ============================================
   MOSTRAR FORMULARIO PARA COMPARTIR IMAGEN
   URL: GET /album/imagenes/:id/compartir
============================================ */
mostrarFormularioCompartir: async (req, res) => {
  const id = req.params.id;
  const usuarioId = req.session.usuario.id;

  try {
    const imagen = await Imagen.findOne({
      where: { id },
      include: [{
        model: Album,
        as: 'album',
        where: { usuarioId }
      }]
    });

    if (!imagen) {
      return res.status(404).render('error', { message: 'Imagen no encontrada o no te pertenece.' });
    }

    // ✅ UNIDIRECCIONAL (según enunciado):
    // Solo puede compartir quien ACEPTÓ la solicitud.
    // Si yo acepté, soy "paraId", y el que me invitó es "deId".
    const amistades = await SolicitudAmistad.findAll({
      where: {
        estado: 'aceptada',
        paraId: usuarioId
      }
    });

    const idsAmigos = [...new Set(amistades.map(a => a.deId))];

    let usuarios = [];
    if (idsAmigos.length > 0) {
      usuarios = await Usuario.findAll({
        where: { id: idsAmigos },
        order: [['nombre', 'ASC']]
      });
    }

    return res.render('imagenes/compartir', {
      tituloPagina: 'Compartir imagen',
      usuario: req.session.usuario,
      imagen,
      usuarios
    });

  } catch (error) {
    console.error('Error mostrarFormularioCompartir:', error);
    return res.status(500).render('error', { message: 'Error al mostrar formulario de compartir.' });
  }
},


/* ============================================
     PROCESAR COMPARTIR IMAGEN
     URL: POST /album/imagenes/:id/compartir
  ============================================ */
procesarCompartir: async (req, res) => {
  const id = req.params.id;
  const usuarioOrigenId = req.session.usuario.id;
  const { usuarioDestinoId } = req.body;

  try {
    const imagen = await Imagen.findOne({
      where: { id },
      include: [{
        model: Album,
        as: 'album',
        where: { usuarioId: usuarioOrigenId }
      }]
    });

    if (!imagen) {
      return res.status(404).render('error', { message: 'Imagen no encontrada o no te pertenece.' });
    }

    if (!usuarioDestinoId) {
      return res.status(400).render('error', { message: 'Debes seleccionar un usuario.' });
    }

    const amistad = await SolicitudAmistad.findOne({
      where: {
        estado: 'aceptada',
        [Op.or]: [
          { deId: usuarioOrigenId, paraId: usuarioDestinoId },
          { deId: usuarioDestinoId, paraId: usuarioOrigenId }
        ]
      }
    });

    if (!amistad) {
      return res.status(403).render('error', {
        message: 'No podés compartir con este usuario (no es una amistad válida).'
      });
    }

    // ✅ Evitar duplicar compartidos (si ya la compartiste con ese usuario, no repetir)
    const yaCompartida = await ImagenCompartida.findOne({
      where: {
        imagenId: id,
        usuarioDestinoId
      }
    });

    if (yaCompartida) {
      // Volver al álbum de origen sin duplicar
      return res.redirect(`/album/${imagen.albumId}?yaCompartida=1`);
    }

    await ImagenCompartida.create({
      imagenId: id,
      usuarioOrigenId,
      usuarioDestinoId,
      fecha_comparticion: new Date()
    });


  

      // ============================================
      // ✅ CREAR NOTIFICACIÓN EN BD (primero)
      // ============================================
      const origen = await Usuario.findByPk(usuarioOrigenId, {
        attributes: ['nombre', 'apellido'],
        raw: true
      });

      const nombreOrigen = origen
        ? `${origen.nombre} ${origen.apellido}`
        : 'Un usuario';

      await Notificacion.create({
        usuarioId: usuarioDestinoId,
        tipo: 'comentario',
        referenciaId: id,
        mensaje: `${nombreOrigen} te compartió una imagen`,
        leida: 0,
        fecha_creacion: new Date()
      });

      // ============================================
      // ✅ SOCKET.IO: emitir notificación en vivo
      // (si falla, NO rompe compartir)
      // ============================================
      try {
        const io = req.app.locals.io;
        const usuariosConectados = req.app.locals.usuariosConectados || {};
        const socketIdDestino = usuariosConectados[String(usuarioDestinoId)];

        if (io && socketIdDestino) {
          io.to(socketIdDestino).emit('nuevaNotificacion', {
            usuarioId: Number(usuarioDestinoId),
            tipo: 'comentario',
            referenciaId: Number(id),
            mensaje: `${nombreOrigen} te compartió una imagen`
          });
        }
      } catch (e) {
        console.warn('⚠ Socket emit falló, pero compartir continúa:', e.message);
      }
      
      return res.redirect(`/album/${imagen.albumId}?compartida=1`);
      

    } catch (error) {
      console.error('Error al compartir imagen:', error);
      return res.status(500).render('error', { message: 'Error al compartir la imagen.' });
    }
  }
};