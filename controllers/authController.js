// controllers/authController.js

const { Usuario } = require('../models');
const bcrypt = require('bcryptjs');

// GET /usuario/registro
exports.mostrarRegistro = (req, res) => {
  res.render('usuario/registro', {
    title: 'Registro',
    error: null
  });
};

// POST /usuario/registro
exports.procesarRegistro = async (req, res) => {
  try {
    const { nombre, apellido, email, password } = req.body;

    if (!nombre || !apellido || !email || !password) {
      return res.render('usuario/registro', {
        title: 'Registro',
        error: 'Todos los campos son obligatorios.'
      });
    }

    const existente = await Usuario.findOne({ where: { email: email.toLowerCase() } });
    if (existente) {
      return res.render('usuario/registro', {
        title: 'Registro',
        error: 'Ya existe un usuario con ese email.'
      });
    }

    const hash = await bcrypt.hash(password, 10);

    const usuario = await Usuario.create({
      nombre,
      apellido,
      email: email.toLowerCase(),
      password: hash
    });

    // 🔹 Guardar usuario completo en sesión
    req.session.usuario = {
      id: usuario.id,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      email: usuario.email
    };

    res.redirect('/usuario/perfil');

  } catch (err) {
    console.error(err);
    res.render('usuario/registro', {
      title: 'Registro',
      error: 'Error al registrar el usuario.'
    });
  }
};


// GET /usuario/login
exports.mostrarLogin = (req, res) => {
  // Si ya está logueado, mandarlo al perfil
  if (req.session.usuario) {
    return res.redirect('/usuario/perfil');
  }

  res.render('usuario/login', {
    title: 'Iniciar sesión',
    error: null
  });
};


// POST /usuario/login
exports.procesarLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.render('usuario/login', {
        title: 'Iniciar sesión',
        error: 'Email y contraseña son obligatorios.'
      });
    }

    const usuario = await Usuario.findOne({
      where: { email: email.toLowerCase() }
    });

    if (!usuario) {
      return res.render('usuario/login', {
        title: 'Iniciar sesión',
        error: 'Credenciales inválidas.'
      });
    }

    const coincide = await bcrypt.compare(password, usuario.password);
    if (!coincide) {
      return res.render('usuario/login', {
        title: 'Iniciar sesión',
        error: 'Credenciales inválidas.'
      });
    }

    // 🔹 Guardar usuario completo en sesión
    req.session.usuario = {
      id: usuario.id,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      email: usuario.email
    };

    res.redirect('/usuario/perfil');

  } catch (err) {
    console.error(err);
    res.render('usuario/login', {
      title: 'Iniciar sesión',
      error: 'Error al iniciar sesión.'
    });
  }
};

// POST /usuario/logout
exports.cerrarSesion = (req, res) => {
  req.session.destroy(err => {
    if (err) {
      console.error(err);
      return res.redirect('/');
    }
    res.redirect('/');
  });
};
