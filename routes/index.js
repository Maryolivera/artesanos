// routes/index.js
const express = require('express');
const router = express.Router();
const publicoController = require('../controllers/publicoController');

// Home = landing + feed público
router.get('/', publicoController.homePublica);

module.exports = router;
