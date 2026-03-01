// middlewares/uploadImagen.js
const multer = require('multer');
const path = require('path');

// 🔹 Extensiones permitidas
const extensionesPermitidas = ['.jpg', '.jpeg', '.png', '.webp'];

// 🔹 Configuración de almacenamiento
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../public/uploads/imagen'));
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname).toLowerCase());
  }
});

// 🔹 Filtro de archivos (validación tipo)
function fileFilter(req, file, cb) {
  const extension = path.extname(file.originalname).toLowerCase();

  if (!extensionesPermitidas.includes(extension)) {
    return cb(new Error('Solo se permiten archivos de imagen (.jpg, .jpeg, .png, .webp)'));
  }

  if (!file.mimetype.startsWith('image/')) {
    return cb(new Error('El archivo debe ser una imagen válida'));
  }

  cb(null, true);
}

// 🔹 Configuración final de multer
const uploadImagen = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB máximo
  }
});

module.exports = uploadImagen;

