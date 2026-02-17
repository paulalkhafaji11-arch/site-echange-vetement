const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

// Middleware global
const errorHandler = require('./middleware/errorHandler');
const responseFormatter = require('./middleware/responseFormatter');

// Route registry (enregistrement centralisé)
const registerRoutes = require('./routes/registry');

// Configuration CORS
const { getConfig: getCorsConfig } = require('./config/cors.config');

const app = express();

// ============================================================
// MIDDLEWARE GLOBAL - Sécurité, CORS, Parsing
// ============================================================

// Sécurité HTTP headers
app.use(helmet());

// CORS - Configuration par environnement (voir src/config/cors.config.js)
app.use(cors(getCorsConfig()));

// Parsing requête
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging requête
app.use(morgan('dev'));

// Formatter réponses (add res.success, res.paginated, etc.)
app.use(responseFormatter);

// Dossier uploads (static files)
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// ============================================================
// ENREGISTREMENT ROUTES - Pattern Registry
// ============================================================
// Toutes les routes API v1 sont enregistrées via un registre centralisé
// Permet ajout facile de nouveaux domaines sans modifer ce fichier

registerRoutes(app);

// ============================================================
// GESTION ERREURS CENTRALISÉE
// Must be last middleware - rattrape tous les erreurs non gérées
// ============================================================
app.use(errorHandler);

module.exports = app;

