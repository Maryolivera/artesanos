const { ImagenCompartida, Imagen, Usuario, Tag, Album } = require('../models');

module.exports = {
  verMuro: async (req, res) => {
    const usuarioId = req.session.usuario.id;
    const tipo = (req.query.tipo || 'compartidas'); // default

    try {
      // Compartidas
      const compartidasDB = await ImagenCompartida.findAll({
        where: { usuarioDestinoId: usuarioId },
        include: [
          {
            model: Imagen,
            as: 'imagen',
            include: [{ model: Tag, as: 'tags', through: { attributes: [] } }]
          },
          { model: Usuario, as: 'origen' }
        ],
        order: [['fecha_comparticion', 'DESC']]
      });

      const compartidas = compartidasDB.map(item => ({
        tipo: 'compartida',
        fecha: item.fecha_comparticion,
        origen: item.origen,
        imagen: item.imagen
      }));

      // Mías
      const miasDB = await Imagen.findAll({
        include: [
          { model: Tag, as: 'tags', through: { attributes: [] } },
          {
            model: Album,
            as: 'album',
            where: { usuarioId, tipo: 'propio' },
            required: true
          }
        ],
        order: [['fecha_subida', 'DESC']]
      });

      const mias = miasDB.map(img => ({
        tipo: 'mia',
        fecha: img.fecha_subida,
        origen: null,
        imagen: img
      }));

      // Elegir qué lista mostrar
      let lista;
      if (tipo === 'mias') lista = mias;
      else if (tipo === 'todas') {
        lista = [...compartidas, ...mias].sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
      } else {
        lista = compartidas; // compartidas (default)
      }

      return res.render('muro/index', {
        tituloPagina: 'Mi muro',
        usuario: req.session.usuario,
        lista,
        tipo
      });
    } catch (error) {
      console.error('Error al cargar muro:', error);
      return res.status(500).render('error', { message: 'Error al cargar el muro.' });
    }
  }
};
