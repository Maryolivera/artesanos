const sequelize = require('../config/database');

// Importar modelos
const Usuario          = require('./Usuario');
const Album            = require('./Album');
const Imagen           = require('./Imagen');
const Comentario       = require('./Comentario');
const SolicitudAmistad = require('./SolicitudAmistad');
const ImagenCompartida = require('./ImagenCompartida');
const Tag              = require('./Tag');
const ImagenTag        = require('./ImagenTag');
const Notificacion     = require('./Notificacion');


//  ASOCIACIONES CON ALIAS


// ── Usuario (1) ── (N) Album
Usuario.hasMany(Album, {
  foreignKey: 'usuarioId',
  as: 'albums'                 // usuario.albums
});
Album.belongsTo(Usuario, {
  foreignKey: 'usuarioId',
  as: 'usuario'                // album.usuario
});

// ── Album (1) ── (N) Imagen
Album.hasMany(Imagen, {
  foreignKey: 'albumId',
  as: 'imagenes'               // album.imagenes
});
Imagen.belongsTo(Album, {
  foreignKey: 'albumId',
  as: 'album'                  // imagen.album
});

// ── ImagenCompartida: quién comparte qué con quién

// Usuario ORIGEN (1) ── (N) ImagenCompartida
Usuario.hasMany(ImagenCompartida, {
  foreignKey: 'usuarioOrigenId',
  as: 'compartidasOri'         // usuario.compartidasOri
});
ImagenCompartida.belongsTo(Usuario, {
  foreignKey: 'usuarioOrigenId',
  as: 'origen'                 // imagenCompartida.origen
});

// Usuario DESTINO (1) ── (N) ImagenCompartida
Usuario.hasMany(ImagenCompartida, {
  foreignKey: 'usuarioDestinoId',
  as: 'compartidasDest'        // usuario.compartidasDest
});
ImagenCompartida.belongsTo(Usuario, {
  foreignKey: 'usuarioDestinoId',
  as: 'destino'                // imagenCompartida.destino
});

// Imagen (1) ── (N) ImagenCompartida
Imagen.hasMany(ImagenCompartida, {
  foreignKey: 'imagenId',
  as: 'comparticiones'         // imagen.comparticiones
});
ImagenCompartida.belongsTo(Imagen, {
  foreignKey: 'imagenId',
  as: 'imagen'                 // imagenCompartida.imagen
});

// ── Comentarios

// Usuario (1) ── (N) Comentario (como autor)
Usuario.hasMany(Comentario, {
  foreignKey: 'autorId',
  as: 'comentarios'            // usuario.comentarios
});
Comentario.belongsTo(Usuario, {
  foreignKey: 'autorId',
  as: 'autor'                  // comentario.autor
});

// Imagen (1) ── (N) Comentario
Imagen.hasMany(Comentario, {
  foreignKey: 'imagenId',
  as: 'comentarios'            // imagen.comentarios
});
Comentario.belongsTo(Imagen, {
  foreignKey: 'imagenId',
  as: 'imagen'                 // comentario.imagen
});

// ── SolicitudAmistad (quién envía / quién recibe)

// Usuario (1) ── (N) Solicitudes enviadas
Usuario.hasMany(SolicitudAmistad, {
  foreignKey: 'deId',
  as: 'solicitudesEnviadas'    // usuario.solicitudesEnviadas
});
SolicitudAmistad.belongsTo(Usuario, {
  foreignKey: 'deId',
  as: 'origen'                 // solicitud.origen
});

// Usuario (1) ── (N) Solicitudes recibidas
Usuario.hasMany(SolicitudAmistad, {
  foreignKey: 'paraId',
  as: 'solicitudesRecibidas'   // usuario.solicitudesRecibidas
});
SolicitudAmistad.belongsTo(Usuario, {
  foreignKey: 'paraId',
  as: 'destino'                // solicitud.destino
});

// ── Tags (muchos-a-muchos con Imagen)

// Una imagen tiene muchos tags
Imagen.belongsToMany(Tag, {
  through: ImagenTag,
  foreignKey: 'imagenId',
  otherKey: 'tagId',
  as: 'tags'                   // imagen.tags
});

// Un tag pertenece a muchas imágenes
Tag.belongsToMany(Imagen, {
  through: ImagenTag,
  foreignKey: 'tagId',
  otherKey: 'imagenId',
  as: 'imagenes'               // tag.imagenes
});

// ── Notificaciones

// Usuario (1) ── (N) Notificacion
Usuario.hasMany(Notificacion, {
  foreignKey: 'usuarioId',
  as: 'notificaciones'         // usuario.notificaciones
});
Notificacion.belongsTo(Usuario, {
  foreignKey: 'usuarioId',
  as: 'usuario'                // notificacion.usuario
});


// EXPORTAR TODO JUNTO

module.exports = {
  sequelize,
  Usuario,
  Album,
  Imagen,
  Comentario,
  SolicitudAmistad,
  ImagenCompartida,
  Tag,
  ImagenTag,
  Notificacion
};
