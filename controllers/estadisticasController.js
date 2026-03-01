// controllers/estadisticasController.js
const { Op } = require('sequelize');
const { Album, Imagen, Comentario } = require('../models');

module.exports = {
  verEstadisticas: async (req, res) => {
    const usuarioId = req.session.usuario.id;

    try {
      // 1) Contar álbumes propios y compartidos
      const albumesPropiosCount = await Album.count({
        where: { usuarioId, tipo: 'propio' }
      });

      const albumesCompartidosCount = await Album.count({
        where: { usuarioId, tipo: 'amistad' }
      });

      // 2) IDs de álbumes propios (para contar imágenes/comentarios)
      const albumsPropios = await Album.findAll({
        where: { usuarioId, tipo: 'propio' },
        attributes: ['id'],
        raw: true
      });

      const albumIdsPropios = albumsPropios.map(a => a.id);

      // 3) Contar imágenes subidas (en álbumes propios)
      let imagenesCount = 0;
      let misImagenIds = [];

      if (albumIdsPropios.length) {
        const misImagenes = await Imagen.findAll({
          where: { albumId: { [Op.in]: albumIdsPropios } },
          attributes: ['id'],
          raw: true
        });

        misImagenIds = misImagenes.map(i => i.id);
        imagenesCount = misImagenIds.length;
      }

      // 4) Comentarios hechos por mí
      const comentariosHechosCount = await Comentario.count({
        where: { autorId: usuarioId }
      });

      // 5) Comentarios recibidos en mis imágenes
      const comentariosRecibidosCount = misImagenIds.length
        ? await Comentario.count({ where: { imagenId: { [Op.in]: misImagenIds } } })
        : 0;

      // ✅ IMPORTANTE: mandar TODO dentro de stats (para tu Pug)
      return res.render('usuario/estadisticas', {
        tituloPagina: 'Estadísticas',
        usuario: req.session.usuario,
        stats: {
          albumesPropiosCount,
          albumesCompartidosCount,
          imagenesCount,
          comentariosHechosCount,
          comentariosRecibidosCount
        }
      });

    } catch (error) {
      console.error('Error estadísticas:', error);
      return res.status(500).render('error', {
        message: 'Error al cargar estadísticas.'
      });
    }
  }
};