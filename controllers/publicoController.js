// controllers/publicoController.js
const { Op } = require('sequelize');
const { Usuario, Album, Imagen, Tag } = require('../models');

// =====================================================
// GET /  -> home pública con feed
// =====================================================
async function homePublica(req, res) {
  try {
    const imagenes = await Imagen.findAll({
      include: [
        {
          model: Album,
          as: 'album',
          where: { tipo: 'propio' },
          include: [
            {
              model: Usuario,
              as: 'usuario',
              where: { portafolioPublico: 1 } // 👈 solo usuarios con portafolio público
            }
          ]
        }
      ],
      order: [['fecha_subida', 'DESC']],
      limit: 24
    });

    // ⚠️ Nota: vos renderizás 'inicio' y pasás 'imagenesPublicas'
    // Si tu vista pública real es views/publico/home.pug, después lo alineamos.
    return res.render('inicio', {
      title: 'Inicio',
      imagenesPublicas: imagenes,
      mostrarLoginLinks: !req.session?.usuario
    });
  } catch (error) {
    console.error('Error cargando feed público:', error);
    return res.render('inicio', {
      title: 'Inicio',
      imagenesPublicas: [],
      mostrarLoginLinks: !req.session?.usuario
    });
  }
}

// =====================================================
// GET /publico/usuario/:id  -> portafolio público de 1 usuario
// =====================================================
async function verPortafolio(req, res) {
  const userId = parseInt(req.params.id, 10);

  try {
    const usuario = await Usuario.findByPk(userId);

    if (!usuario || usuario.portafolioPublico !== 1) {
      return res.status(404).render('error', { message: 'Este portafolio no es público.' });
    }

    const imagenes = await Imagen.findAll({
      include: [
        // ✅ categoría
        { model: Tag, as: 'tags', through: { attributes: [] } },

        // ✅ álbum + autor
        {
          model: Album,
          as: 'album',
          where: { usuarioId: userId, tipo: 'propio' },
          include: [{ model: Usuario, as: 'usuario' }]
        }
      ],
      order: [['fecha_subida', 'DESC']]
    });

    return res.render('publico/portafolio', {
      tituloPagina: `Portafolio de ${usuario.nombre} ${usuario.apellido}`,
      usuarioPublico: usuario,
      imagenes
    });
  } catch (error) {
    console.error('Error verPortafolio:', error);
    return res.status(500).render('error', { message: 'Error al cargar el portafolio.' });
  }
}

// =====================================================
// GET /publico/buscar?q=...&tagId=...
// Búsqueda pública por autor/apellido, título de álbum, y/o categoría
// =====================================================
async function buscarPublico(req, res) {
  const q = (req.query.q || '').trim();
  const tagId = req.query.tagId ? parseInt(req.query.tagId, 10) : null;

  try {
    // Para el select de categorías
    const tags = await Tag.findAll({ order: [['nombre', 'ASC']] });

    const whereUsuarioBase = { portafolioPublico: 1 };
    const whereAlbumBase = { tipo: 'propio' };

    // Si hay texto, buscamos por título de álbum
    const whereAlbum = { ...whereAlbumBase };
    if (q) {
      whereAlbum[Op.or] = [{ titulo: { [Op.like]: `%${q}%` } }];
    }

    // Armamos include base
    const include = [
      // Tags/categoría
      { model: Tag, as: 'tags', through: { attributes: [] } },

      // Álbum + Usuario público
      {
        model: Album,
        as: 'album',
        where: whereAlbum,
        required: true,
        include: [
          {
            model: Usuario,
            as: 'usuario',
            required: true,
            where: q
              ? {
                  ...whereUsuarioBase,
                  [Op.or]: [
                    { nombre: { [Op.like]: `%${q}%` } },
                    { apellido: { [Op.like]: `%${q}%` } }
                  ]
                }
              : whereUsuarioBase
          }
        ]
      }
    ];

    // Si viene categoría, forzamos filtro por tag
    if (tagId) {
      include[0].where = { id: tagId };
      include[0].required = true;
    }

    const imagenes = await Imagen.findAll({
      include,
      order: [['fecha_subida', 'DESC']]
    });

    return res.render('publico/buscar', {
      tituloPagina: 'Búsqueda de obras',
      q,
      tagId,
      tags,
      imagenes
    });
  } catch (error) {
    console.error('Error buscarPublico:', error);
    return res.status(500).render('error', { message: 'Error al buscar obras.' });
  }
}

module.exports = {
  homePublica,
  verPortafolio,
  buscarPublico
};
