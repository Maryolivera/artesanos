// controllers/amistadController.js
const { Op } = require('sequelize');
const { Usuario, Album, SolicitudAmistad, Notificacion } = require('../models');

// 🔍 BUSCAR USUARIOS + ESTADO
async function buscarUsuarios(req, res) {
  const usuarioLogueado = req.session.usuario;
  const q = (req.query.q || '').trim();

  try {
    const whereUsuario = {
      id: { [Op.ne]: usuarioLogueado.id }
    };

    if (q !== '') {
      whereUsuario[Op.or] = [
        { nombre:   { [Op.like]: `%${q}%` } },
        { apellido: { [Op.like]: `%${q}%` } },
        { email:    { [Op.like]: `%${q}%` } },
      ];
    }

    const usuarios = await Usuario.findAll({
      where: whereUsuario,
      order: [['nombre', 'ASC']]
    });

    const solicitudes = await SolicitudAmistad.findAll({
      where: {
        [Op.or]: [
          { deId: usuarioLogueado.id },
          { paraId: usuarioLogueado.id }
        ]
      }
    });

    const estadoPorUsuario = {};
    for (const s of solicitudes) {
      const soyOrigen = (s.deId === usuarioLogueado.id);
      const otroId = soyOrigen ? s.paraId : s.deId;

      estadoPorUsuario[otroId] = {
        estado: s.estado,
        soyOrigen
      };
    }

    const lista = usuarios.map(u => {
      const info = estadoPorUsuario[u.id];
      let estado = 'ninguna';
      let texto = 'Enviar solicitud';
      let deshabilitar = false;

      if (info) {
        if (info.estado === 'aceptada') {
          estado = 'amigo';
          texto = 'Ya son amigos';
          deshabilitar = true;
        } 
        else if (info.estado === 'pendiente' && info.soyOrigen) {
          estado = 'pendiente_enviada';
          texto = 'Solicitud enviada';
          deshabilitar = true;
        } 
        else if (info.estado === 'pendiente' && !info.soyOrigen) {
          estado = 'pendiente_recibida';
          texto = 'Te envió solicitud';
          deshabilitar = true;
        } 
        else if (info.estado === 'rechazada') {
          estado = 'rechazada';
          texto = 'Solicitud rechazada';
        }
      }

      return { usuario: u, estado, texto, deshabilitar };
    });

    res.render('amistades/buscar', {
      tituloPagina: 'Buscar amigos',
      q,
      lista
    });

  } catch (error) {
    console.error("Error en buscarUsuarios:", error);
    res.status(500).render("error", {
      message: "Error al cargar el buscador de amigos."
    });
  }
}

// 📤 ENVIAR SOLICITUD + NOTIFICACIÓN SEGURA
async function enviar(req, res) {
  const deId = req.session.usuario.id;
  const paraId = parseInt(req.params.paraId, 10);

  try {
    if (deId === paraId) {
      return res.redirect('/amistades/buscar');
    }

    // 🔎 Verificar si ya existe solicitud en cualquier sentido
const existente = await SolicitudAmistad.findOne({
  where: {
    [Op.or]: [
      { deId, paraId },
      { deId: paraId, paraId: deId }
    ]
  }
});

if (existente) {
  // ✅ Si estaba rechazada, permitimos reenviar (reabrimos la solicitud)
  if (existente.estado === 'rechazada') {
    existente.deId = deId;
    existente.paraId = paraId;
    existente.estado = 'pendiente';
    existente.fecha_solicitud = new Date();
    await existente.save();

    // ✅ eliminar notificación previa ligada a esa misma solicitud (si existía)
    await Notificacion.destroy({
      where: {
        usuarioId: paraId,
        tipo: 'solicitud',
        referenciaId: existente.id
      }
    });

    // ✅ crear notificación nueva
    const notif = await Notificacion.create({
      usuarioId: paraId,
      tipo: 'solicitud',
      mensaje: 'Te enviaron una solicitud de amistad.',
      leida: 0,
      fecha_creacion: new Date(),
      referenciaId: existente.id
    });

    // ✅ realtime socket solo al destinatario
    const io = req.app.locals.io;
    const usuariosConectados = req.app.locals.usuariosConectados;
    const socketId = usuariosConectados[paraId];

    if (socketId) {
      io.to(socketId).emit('nuevaNotificacion', {
        usuarioId: paraId,
        id: notif.id,
        tipo: notif.tipo,
        mensaje: notif.mensaje
      });
    }

    return res.redirect('/amistades/buscar');
  }

  // ⛔ si está pendiente o aceptada, no reenviar
  return res.redirect('/amistades/buscar');
}

    // Crear solicitud
    const solicitud = await SolicitudAmistad.create({
      deId,
      paraId,
      estado: 'pendiente',
      fecha_solicitud: new Date()
    });

    // 🔔 Crear notificación solo si no existe
    const notifExistente = await Notificacion.findOne({
      where: {
        usuarioId: paraId,
        tipo: 'solicitud',
        referenciaId: solicitud.id
      }
    });

    if (!notifExistente) {
      const notif = await Notificacion.create({
        usuarioId: paraId,
        tipo: 'solicitud',
        mensaje: 'Te enviaron una solicitud de amistad.',
        leida: 0,
        fecha_creacion: new Date(),
        referenciaId: solicitud.id
      });

      // Enviar en tiempo real SOLO al destinatario
      const io = req.app.locals.io;
      const usuariosConectados = req.app.locals.usuariosConectados;

      const socketId = usuariosConectados[paraId];
      if (socketId) {
        io.to(socketId).emit('nuevaNotificacion', {
          usuarioId: paraId,
          id: notif.id,
          tipo: notif.tipo,
          mensaje: notif.mensaje
        });
      }
    }

   res.redirect('/amistades/buscar');
    //return res.redirect('/amistades/buscar');

  } catch (error) {
    console.error('Error al enviar solicitud de amistad:', error);
    res.status(500).render('error', {
      message: 'Error al enviar la solicitud de amistad.'
    });
  }
}



// 📥 SOLICITUDES RECIBIDAS
async function solicitudesRecibidas(req, res) {
  const usuarioId = req.session.usuario.id;

  try {
    const solicitudes = await SolicitudAmistad.findAll({
      where: { paraId: usuarioId, estado: 'pendiente' },
      include: [{ model: Usuario, as: 'origen' }]
    });

    

    return res.render('amistades/solicitudes', {
      tituloPagina: 'Solicitudes de amistad',
      solicitudes
    });

  } catch (error) {
    console.error('Error al cargar solicitudes recibidas:', error);
    return res.status(500).render('error', {
      message: 'Error al cargar las solicitudes de amistad.'
    });
  }
}





// ✅ ACEPTAR SOLICITUD + ÁLBUM + NOTIFICACIÓN SEGURA
async function aceptar(req, res) {
  const usuarioId = req.session.usuario.id;
  const id = parseInt(req.params.id, 10);

  try {
    const solicitud = await SolicitudAmistad.findOne({
      where: { id, paraId: usuarioId },
      include: [
        { model: Usuario, as: 'origen' },
        { model: Usuario, as: 'destino' }
      ]
    });

    if (!solicitud) {
      return res.redirect('/amistades/solicitudes');
    }

    if (solicitud.estado === 'aceptada') {
      return res.redirect('/amistades/solicitudes');
    }

    // 1️⃣ Marcar como aceptada
    solicitud.estado = 'aceptada';
    await solicitud.save();

    // 2️⃣ Crear álbum si no existe
    const tituloAlbum = `${solicitud.destino.nombre} ${solicitud.destino.apellido}`;

    const yaExiste = await Album.findOne({
      where: {
        usuarioId: solicitud.deId,
        titulo: tituloAlbum
      }
    });

    if (!yaExiste) {
      await Album.create({
        usuarioId: solicitud.deId,
        titulo: tituloAlbum,
        descripcion: `Imágenes compartidas por ${solicitud.destino.nombre} ${solicitud.destino.apellido}`,
        tipo: 'amistad',
        fecha_creacion: new Date()
      });
    }

    // 3️⃣ Notificación segura al que envió la solicitud
    const notifExistente = await Notificacion.findOne({
      where: {
        usuarioId: solicitud.deId,
        tipo: 'solicitud',
        referenciaId: solicitud.id
      }
    });

    if (!notifExistente) {
      const notif = await Notificacion.create({
        usuarioId: solicitud.deId,
        tipo: 'solicitud',
        mensaje: `Tu solicitud de amistad fue aceptada por ${solicitud.destino.nombre} ${solicitud.destino.apellido}.`,
        leida: 0,
        fecha_creacion: new Date(),
        referenciaId: solicitud.id
      });

      const io = req.app.locals.io;
      const usuariosConectados = req.app.locals.usuariosConectados;

      const socketId = usuariosConectados[solicitud.deId];
      if (socketId) {
        io.to(socketId).emit('nuevaNotificacion', {
          usuarioId: solicitud.deId,
          id: notif.id,
          tipo: notif.tipo,
          mensaje: notif.mensaje
        });
      }
    }

    res.redirect('/amistades/solicitudes');

  } catch (error) {
    console.error('Error al aceptar solicitud:', error);
    res.status(500).render('error', {
      message: 'Error al aceptar la solicitud de amistad.'
    });
  }
}




// ❌ RECHAZAR SOLICITUD
async function rechazar(req, res) {
  const usuarioId = req.session.usuario.id;
  const id = parseInt(req.params.id, 10);

  try {
    const solicitud = await SolicitudAmistad.findOne({
      where: { id, paraId: usuarioId }
    });

    if (solicitud) {
      solicitud.estado = 'rechazada';
      await solicitud.save();
    }

    res.redirect('/amistades/solicitudes');

  } catch (error) {
    console.error('Error al rechazar solicitud:', error);
    res.status(500).render('error', {
      message: 'Error al rechazar la solicitud de amistad.'
    });
  }
}

// 👥 LISTAR AMIGOS
async function listarAmigos(req, res) {
  const usuarioId = req.session.usuario.id;

  try {
    const solicitudes = await SolicitudAmistad.findAll({
      where: {
        estado: 'aceptada',
        [Op.or]: [
          { deId: usuarioId },
          { paraId: usuarioId }
        ]
      },
      include: [
        { model: Usuario, as: 'origen' },
        { model: Usuario, as: 'destino' }
      ]
    });

    const amigos = solicitudes.map(s => {
      const soyOrigen = (s.deId === usuarioId);
      const otro = soyOrigen ? s.destino : s.origen;
      return {
        id: otro.id,
        nombreCompleto: `${otro.nombre} ${otro.apellido}`
      };
    });

    res.render('amistades/lista', {
      tituloPagina: 'Mis amistades',
      amigos
    });

  } catch (error) {
    console.error('Error al listar amistades:', error);
    res.status(500).render('error', {
      message: 'Error al cargar la lista de amistades.'
    });
  }
}

module.exports = {
  buscarUsuarios,
  enviar,
  solicitudesRecibidas,
  aceptar,
  rechazar,
  listarAmigos
};
