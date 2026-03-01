// ======================================
//  app.js — Artesanos.com
// ======================================

const express = require('express');
const path = require('path');
const session = require('express-session');
const http = require('http');              // Para Socket.IO
const { Server } = require('socket.io');   // Socket.IO
const sequelize = require('./config/database');
const { Notificacion } = require('./models'); // Modelo de notificaciones

require('dotenv').config();

const app = express();

// ======================================
//  MIDDLEWARES BÁSICOS
// ======================================

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Archivos estáticos
app.use(express.static(path.join(__dirname, 'public')));

// Sesiones
app.use(session({
  secret: 'super_secreto',   // cámbialo en producción
  resave: false,
  saveUninitialized: false
}));

// Usuario disponible en todas las vistas
app.use((req, res, next) => {
  res.locals.usuario = req.session.usuario || null;
  res.locals.mostrarLoginLinks = !req.session.usuario;
  next();
});

// 🔔 Middleware para contar notificaciones NO leídas
app.use(async (req, res, next) => {
  try {
    if (req.session.usuario) {
      const count = await Notificacion.count({
        where: {
          usuarioId: req.session.usuario.id,
          leida: 0
        }
      });
      res.locals.notifNoLeidas = count;
    } else {
      res.locals.notifNoLeidas = 0;
    }
    next();
  } catch (error) {
    console.error('Error contando notificaciones:', error);
    res.locals.notifNoLeidas = 0;
    next();
  }
});

// ======================================
//  MOTOR DE VISTAS
// ======================================

app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'views'));

// ======================================
//  RUTAS
// ======================================

// Landing principal (home)
app.use('/', require('./routes/index'));

// ✅ Público (feed + portafolios sin login) — lo montamos en /publico
app.use('/publico', require('./routes/publico'));

// Usuario (registro, login, perfil, logout)
const usuarioRoutes = require('./routes/usuario');
app.use('/usuario', usuarioRoutes);

// Álbumes
const albumRoutes = require('./routes/album');
app.use('/album', albumRoutes);

// Imágenes (colgando de /album)
const imagenRoutes = require('./routes/imagen');
app.use('/album', imagenRoutes);

// Muro
const muroRoutes = require('./routes/muro');
app.use('/muro', muroRoutes);

// Amistades
const amistadesRoutes = require('./routes/amistades');
app.use('/amistades', amistadesRoutes);

// Notificaciones
const notificacionesRoutes = require('./routes/notificaciones');
app.use('/notificaciones', notificacionesRoutes);

// Comentarios
const comentariosRoutes = require('./routes/comentarios');
app.use('/comentarios', comentariosRoutes);
///buscar
const buscarRoutes = require('./routes/buscar');
app.use('/buscar', buscarRoutes);




// ======================================
//  404 (después de todas las rutas)
// ======================================

app.use((req, res) => {
  res.status(404).render('error', { message: 'Página no encontrada' });
});

// ======================================
//  SOCKET.IO — NOTIFICACIONES EN TIEMPO REAL
// ======================================

// Creamos el servidor HTTP a partir de Express
const server = http.createServer(app);

// Creamos instancia de Socket.IO
const io = new Server(server);

// Mapa simple: userId -> socketId
const usuariosConectados = {};

// Hacemos io y el mapa accesibles desde los controllers
app.locals.io = io;
app.locals.usuariosConectados = usuariosConectados;

// Manejo de conexiones de Socket.IO
io.on('connection', (socket) => {
  console.log('🟢 Nuevo cliente conectado:', socket.id);

  socket.on('registrarse', (userId) => {
    console.log(`👤 Usuario ${userId} registrado en socket ${socket.id}`);
    usuariosConectados[userId] = socket.id;
  });

  socket.on('disconnect', () => {
    console.log('🔴 Cliente desconectado:', socket.id);
    for (const [userId, sockId] of Object.entries(usuariosConectados)) {
      if (sockId === socket.id) {
        delete usuariosConectados[userId];
        break;
      }
    }
  });
});

// ======================================
//  BD + SERVIDOR
// ======================================

sequelize.authenticate()
  .then(() => {
    console.log('✅ Base de datos conectada correctamente');

    server.listen(3000, () => {
      console.log('Servidor funcionando en http://localhost:3000');
      console.log('http://localhost:3000');
    });
  })
  .catch(err => {
    console.error('❌ Error al conectar la BD:', err);
  });

module.exports = app;
