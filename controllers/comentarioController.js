// controllers/comentarioController.js
const { Imagen, Album, Comentario, Notificacion } = require('../models');

module.exports = {

  // POST /comentarios/imagenes/:id/comentarios
  crear: async (req, res) => {
    const imagenId = req.params.id;
    const autorId = req.session.usuario.id;
    const { texto } = req.body;

    try {
      // 1) Validar texto
      if (!texto || !texto.trim()) {
        return res.status(400).render('error', {
          message: 'El comentario no puede estar vacío.'
        });
      }

      // 2) Buscar la imagen con su álbum (para saber quién es el dueño)
      const imagen = await Imagen.findOne({
        where: { id: imagenId },
        include: [
          {
            model: Album,
            as: 'album'
          }
        ]
      });

      if (!imagen) {
        return res.status(404).render('error', {
          message: 'Imagen no encontrada.'
        });
      }

      // 3) Crear el comentario
      await Comentario.create({
        imagenId: imagenId,
        autorId: autorId,
        texto: texto.trim(),
        fecha_comentario: new Date()
      });

      // 4) Crear notificación para el autor de la imagen (dueño del álbum)
      const autorImagenId = imagen.album.usuarioId;

      if (autorImagenId && autorImagenId !== autorId) {
        const mensaje = 'Nuevo comentario en tu imagen.';
        const url = `/album/imagen/${imagenId}?from=muro`;

        await Notificacion.create({
          usuarioId: autorImagenId,
          tipo: 'comentario',
          mensaje,
          url,
          referenciaId: imagenId,   // campo NOT NULL en tu modelo
          leida: 0
        });

        // 5) Emitir notificación en tiempo real vía Socket.IO
        const io = req.app.locals.io;
        const usuariosConectados = req.app.locals.usuariosConectados || {};

        if (io) {
          const socketId = usuariosConectados[autorImagenId];
          if (socketId) {
            io.to(socketId).emit('nuevaNotificacion', {
              usuarioId: autorImagenId,
              mensaje,
              url
            });
          }
        }
      }

      // 6) Redirigir al detalle de la imagen (la vista genérica)
      res.redirect(`/album/imagen/${imagenId}?from=muro`);

    } catch (error) {
      console.error('Error al crear comentario:', error);
      res.status(500).render('error', {
        message: 'Error al crear comentario.'
      });
    }
  }

};
