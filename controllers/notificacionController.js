// controllers/notificacionController.js
const { Notificacion } = require('../models');

// GET /notificaciones
// controllers/notificacionController.js
async function listar(req, res) {
  const usuarioId = req.session.usuario.id;

  try {
    const notificaciones = await Notificacion.findAll({
      where: { usuarioId, leida: 0 },   // 👈 SOLO no leídas
      order: [['fecha_creacion', 'DESC']]
    });

    res.render('notificaciones/lista', {
      tituloPagina: 'Mis notificaciones',
      usuario: req.session.usuario,
      notificaciones
    });
  } catch (error) {
    console.error('Error al listar notificaciones:', error);
    res.status(500).render('error', {
      message: 'Error al cargar las notificaciones.'
    });
  }
}


// POST /notificaciones/marcar-leidas
async function marcarTodasLeidas(req, res) {
  const usuarioId = req.session.usuario.id;

  try {
    await Notificacion.update(
      { leida: 1 },
      { where: { usuarioId, leida: 0 } }
    );

    res.json({ ok: true });
  } catch (error) {
    console.error('Error al marcar notificaciones como leídas:', error);
    res.status(500).json({ ok: false });
  }
}

module.exports = { listar, marcarTodasLeidas };

