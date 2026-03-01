// controllers/buscarController.js
const { Op } = require('sequelize');
const { Usuario, Album, Imagen, Tag, ImagenCompartida } = require('../models');

async function buscar(req, res) {
  const usuarioId = req.session?.usuario?.id;
  const q = (req.query.q || '').trim();
  const qLower = q.toLowerCase();

  // Si no hay login, redirigimos (si tu /buscar es privado)
  if (!usuarioId) return res.redirect('/login');

  try {
    // Si entran sin q, render vacío (para no romper la vista)
    if (!q) {
      return res.render('buscar/index', {
        tituloPagina: 'Buscar',
        usuario: req.session.usuario,
        q: '',
        imagenes: [],
        albumes: [],
        usuarios: [],
        etiquetas: []
      });
    }

    // ==========================
    // 1) Etiquetas que matchean el texto
    // ==========================
    const etiquetas = await Tag.findAll({
      where: { nombre: { [Op.like]: `%${q}%` } },
      order: [['nombre', 'ASC']]
    });
    const tagIdsMatch = etiquetas.map(t => t.id);

    // ==========================
    // 2) MIS IMÁGENES (por descripción o por tag)
    // ==========================
    const misImagenesDB = await Imagen.findAll({
      include: [
        {
          model: Album,
          as: 'album',
          where: { usuarioId, tipo: 'propio' },
          required: true
        },
        {
          model: Tag,
          as: 'tags',
          through: { attributes: [] },
          required: false
        }
      ],
      order: [['fecha_subida', 'DESC']]
    });

    const misImagenesFiltradas = misImagenesDB.filter(img => {
      const descOK = (img.descripcion || '').toLowerCase().includes(qLower);
      const tagOK = (img.tags || []).some(t => {
        const nom = (t.nombre || '').toLowerCase();
        return nom.includes(qLower) || tagIdsMatch.includes(t.id);
      });
      return descOK || tagOK;
    });

    const misImagenes = misImagenesFiltradas.map(img => ({
      tipoResultado: 'mia',
      fecha: img.fecha_subida,
      origen: null,
      imagen: img
    }));

    // ==========================
    // 3) IMÁGENES COMPARTIDAS CONMIGO (por descripción o por tag)
    // ==========================
    const compartidasDB = await ImagenCompartida.findAll({
      where: { usuarioDestinoId: usuarioId },
      include: [
        {
          model: Imagen,
          as: 'imagen',
          required: true,
          include: [
            { model: Tag, as: 'tags', through: { attributes: [] }, required: false }
          ]
        },
        { model: Usuario, as: 'origen', required: false }
      ],
      order: [['fecha_comparticion', 'DESC']]
    });

    const compartidasFiltradas = compartidasDB.filter(item => {
      const img = item.imagen;
      const descOK = ((img?.descripcion || '').toLowerCase().includes(qLower));
      const tagOK = ((img?.tags || []).some(t => {
        const nom = (t.nombre || '').toLowerCase();
        return nom.includes(qLower) || tagIdsMatch.includes(t.id);
      }));
      return descOK || tagOK;
    });

    const compartidas = compartidasFiltradas.map(item => ({
      tipoResultado: 'compartida',
      fecha: item.fecha_comparticion,
      origen: item.origen,
      imagen: item.imagen
    }));

    // Unificamos y ordenamos por fecha (más nuevo primero)
    const imagenes = [...misImagenes, ...compartidas].sort((a, b) => {
      const da = a.fecha ? new Date(a.fecha).getTime() : 0;
      const db = b.fecha ? new Date(b.fecha).getTime() : 0;
      return db - da;
    });

    // ==========================
    // 4) ÁLBUMES (míos) por título o descripción
    // ==========================
    const albumes = await Album.findAll({
      where: {
        usuarioId,
        [Op.or]: [
          { titulo: { [Op.like]: `%${q}%` } },
          { descripcion: { [Op.like]: `%${q}%` } }
        ]
      },
      order: [['fecha_creacion', 'DESC']]
    });

    // ==========================
    // 5) USUARIOS (portafolio público) por nombre/apellido
    // ==========================
    const usuarios = await Usuario.findAll({
      where: {
        portafolioPublico: 1,
        [Op.or]: [
          { nombre: { [Op.like]: `%${q}%` } },
          { apellido: { [Op.like]: `%${q}%` } }
        ]
      },
      order: [['apellido', 'ASC'], ['nombre', 'ASC']],
      limit: 20
    });

    // Render
    return res.render('buscar/index', {
      tituloPagina: 'Buscar',
      usuario: req.session.usuario,
      q,
      imagenes,
      albumes,
      usuarios,
      etiquetas
    });

  } catch (error) {
    console.error('Error buscar:', error);
    return res.status(500).render('error', { message: 'Error en la búsqueda.' });
  }
}

module.exports = { buscar };

