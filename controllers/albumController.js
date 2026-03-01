// controllers/albumController.js
const path = require('path');
const fs = require('fs');
const { Op } = require('sequelize');

const Album  = require('../models/Album');
const Imagen = require('../models/Imagen');
const Tag    = require('../models/Tag');   

const ImagenCompartida = require('../models/ImagenCompartida');
const SolicitudAmistad = require('../models/SolicitudAmistad');
const Usuario          = require('../models/Usuario');


module.exports = {

  // ======================================
  // 2.2.2  Listar álbumes del usuario
  // ======================================
  listar: async (req, res) => {
    try {
      const usuarioId = req.session.usuario.id;

      const albums = await Album.findAll({
        where: { usuarioId },
        order: [['fecha_creacion', 'DESC']]
      });

      res.render('albums/lista', {
        tituloPagina: 'Mis álbumes',
        usuario: req.session.usuario,
        albums
      });
    } catch (error) {
      console.error('Error al listar álbumes:', error);
      res.status(500).render('error', {
        message: 'Error al listar los álbumes.'
      });
    }
  },

  // ======================================
  // 2.2.1  Mostrar formulario crear álbum (GET)
  // ======================================
  mostrarFormularioCrear: (req, res) => {
    res.render('albums/nuevo', {
      tituloPagina: 'Crear nuevo álbum',
      usuario: req.session.usuario,
      errores: [],
      valores: {}
    });
  },

  // ======================================
  // 2.2.1  Crear álbum (POST)
  // ======================================
  crear: async (req, res) => {
    const { titulo, descripcion } = req.body;
    const usuarioId = req.session.usuario.id;
    const errores = [];

    if (!titulo || titulo.trim() === '') {
      errores.push('El título es obligatorio.');
    }

    if (errores.length > 0) {
      return res.render('albums/nuevo', {
        tituloPagina: 'Crear nuevo álbum',
        usuario: req.session.usuario,
        errores,
        valores: { titulo, descripcion }
      });
    }

    try {
      await Album.create({
        titulo: titulo.trim(),
        descripcion: descripcion?.trim() || null,
        usuarioId,
        fecha_creacion: new Date()    // porque usamos timestamps: false
      });

      res.redirect('/album');        // ruta singular
    } catch (error) {
      console.error('Error al crear álbum:', error);
      res.status(500).render('error', {
        message: 'Error al crear el álbum.'
      });
    }
  },


  ////////////////2.2.2
  // 2.2.3  Ver detalle de álbum + imágenes
verDetalle: async (req, res) => {
  const albumId   = req.params.id;
  const usuarioId = req.session.usuario.id;

  try {
    // 1) Traer el álbum (de este usuario)
    const albumDB = await Album.findOne({
      where: { id: albumId, usuarioId }
    });

    if (!albumDB) {
      return res.status(404).render('error', { message: 'Álbum no encontrado' });
    }

    // Convertimos a objeto plano para Pug (MUY importante para evitar “cosas raras”)
    const album = albumDB.get({ plain: true });

    const esAlbumCompartido = album.tipo === 'amistad';
    const puedeSubirImagen = !esAlbumCompartido;

    // =========================================================
    // CASO A: Álbum propio -> imágenes por albumId (normal)
    // =========================================================
      if (!esAlbumCompartido) {
        const imagenesDB = await Imagen.findAll({
          where: { albumId: album.id },
          order: [['fecha_subida', 'DESC']],
          include: [
            { model: Tag, as: 'tags', through: { attributes: [] } }
          ]
        });

        album.imagenes = imagenesDB.map(i => i.get({ plain: true }));

        return res.render('albums/detalle', {
          tituloPagina: album.titulo,
          usuario: req.session.usuario,
          album,
          esAlbumCompartido,
          puedeSubirImagen
        });
      }



    // =========================================================
    // CASO B: Álbum amistad -> imágenes compartidas (imagencompartida)
    // El álbum está en A y muestra lo que B compartió con A
    // =========================================================

    // 2) Resolver usuario B por el título del álbum (Nombre Apellido)
    const partes = (album.titulo || '').trim().split(/\s+/);
    const nombre = partes.shift();
    const apellido = partes.join(' ');

    const amigoDB = await Usuario.findOne({ where: { nombre, apellido } });

    if (!amigoDB) {
      album.imagenes = [];
      return res.render('albums/detalle', {
        tituloPagina: album.titulo,
        usuario: req.session.usuario,
        album,
        esAlbumCompartido,
        puedeSubirImagen
      });
    }

    const amigo = amigoDB.get({ plain: true });

    // 3) Verificar amistad aceptada entre A y B (en cualquier sentido)
    const amistadOK = await SolicitudAmistad.findOne({
      where: {
        estado: 'aceptada',
        [Op.or]: [
          { deId: usuarioId, paraId: amigo.id },
          { deId: amigo.id, paraId: usuarioId }
        ]
      }
    });

    if (!amistadOK) {
      album.imagenes = [];
      return res.render('albums/detalle', {
        tituloPagina: album.titulo,
        usuario: req.session.usuario,
        album,
        esAlbumCompartido,
        puedeSubirImagen
      
      });
    }

    // 4) Buscar imágenes que B (amigo) compartió con A (usuarioId)
    const compartidas = await ImagenCompartida.findAll({
      where: {
        usuarioOrigenId: amigo.id,   // B
        usuarioDestinoId: usuarioId  // A
      },
      order: [['fecha_comparticion', 'DESC']]
    });

    const ids = compartidas.map(x => x.imagenId);

    let imagenes = [];
    if (ids.length > 0) {
      const imgsDB = await Imagen.findAll({
        where: { id: { [Op.in]: ids } }
      });
      imagenes = imgsDB.map(i => i.get({ plain: true }));
    }

    album.imagenes = imagenes;

    return res.render('albums/detalle', {
      tituloPagina: album.titulo,
      usuario: req.session.usuario,
      album,
      esAlbumCompartido,
      puedeSubirImagen
    });

  } catch (error) {
    console.error('Error al ver álbum:', error);
    return res.status(500).render('error', { message: 'Error al ver el álbum.' });
  }
},


  // ======================================
  // 2.2.4  Mostrar formulario editar
  // ======================================
  mostrarFormularioEditar: async (req, res) => {
    const albumId   = req.params.id;
    const usuarioId = req.session.usuario.id;

    try {
      const album = await Album.findOne({
        where: { id: albumId, usuarioId }
      });

      if (!album) {
        return res.status(404).render('error', {
          message: 'Álbum no encontrado'
        });
      }

      res.render('albums/editar', {
        tituloPagina: 'Editar álbum',
        usuario: req.session.usuario,
        errores: [],
        valores: {
          id: album.id,
          titulo: album.titulo,
          descripcion: album.descripcion
        }
      });
    } catch (error) {
      console.error('Error al mostrar formulario de edición:', error);
      res.status(500).render('error', {
        message: 'Error al mostrar el formulario de edición.'
      });
    }
  },

  // ======================================
  // 2.2.4  Actualizar álbum
  // ======================================
  actualizar: async (req, res) => {
    const albumId   = req.body.id;
    const usuarioId = req.session.usuario.id;
    const { titulo, descripcion } = req.body;
    const errores = [];

    if (!titulo || titulo.trim() === '') {
      errores.push('El título es obligatorio.');
    }

    if (errores.length > 0) {
      return res.render('albums/editar', {
        tituloPagina: 'Editar álbum',
        usuario: req.session.usuario,
        errores,
        valores: { id: albumId, titulo, descripcion }
      });
    }

    try {
      const album = await Album.findOne({
        where: { id: albumId, usuarioId }
      });

      if (!album) {
        return res.status(404).render('error', {
          message: 'Álbum no encontrado'
        });
      }

      album.titulo      = titulo.trim();
      album.descripcion = descripcion?.trim() || null;

      await album.save();

      res.redirect('/album');
    } catch (error) {
      console.error('Error al actualizar álbum:', error);
      res.status(500).render('error', {
        message: 'Error al actualizar el álbum.'
      });
    }
  },

  // ======================================
  // 2.2.5  Eliminar álbum
  // ======================================
  eliminar: async (req, res) => {
    const albumId   = req.body.id;
    const usuarioId = req.session.usuario.id;

    try {
      const album = await Album.findOne({
        where: { id: albumId, usuarioId }
      });

      if (!album) {
        return res.status(404).render('error', {
          message: 'Álbum no encontrado'
        });
      }

      // 1) Buscar imágenes asociadas
      const imagenes = await Imagen.findAll({
        where: { albumId: album.id }
      });

      // 2) Eliminar archivos físicos (si existen)
      for (const img of imagenes) {
        // Ojo: carpeta 'imagen' (sin "s"), para coincidir con las vistas
        const filePath = path.join(
          __dirname,
          '..',
          'public',
          'uploads',
          'imagen',
          img.ruta
        );

        try {
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        } catch (err) {
          console.warn(
            'No se pudo eliminar archivo de imagen:',
            filePath,
            err.message
          );
        }

        // 3) Eliminar registro de la imagen
        await img.destroy();
      }

      // 4) Eliminar el álbum
      await album.destroy();

      res.redirect('/album');
    } catch (error) {
      console.error('Error al eliminar álbum:', error);
      res.status(500).render('error', {
        message: 'Error al eliminar el álbum.'
      });
    }
  }
};
