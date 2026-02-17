require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');
const config = require('./config');
const escrowService = require('./services/escrowService');

mongoose
  .connect(config.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => {
    console.log('✅ MongoDB connecté avec succès');
    console.log(`   URI: ${config.MONGO_URI}`);
    console.log(`   État: ${mongoose.connection.readyState === 1 ? 'Connecté' : 'En attente'}`);
  })
  .catch((err) => {
    console.error('❌ ERREUR: Impossible de connecter MongoDB');
    console.error(`   URI tentée: ${config.MONGO_URI}`);
    console.error(`   Code erreur: ${err.code}`);
    console.error(`   Message: ${err.message}`);
    console.error(`   Stack: ${err.stack}`);
    console.error('');
    console.error('💡 Solutions:');
    if (err.code === 'ECONNREFUSED') {
      console.error('   - MongoDB n\'est pas lancé. Démarrez-le avec: mongod');
      console.error('   - Vérifiez que MongoDB écoute sur localhost:27017');
    } else if (err.message.includes('ENOTFOUND')) {
      console.error('   - Vérifiez l\'URL MongoDB dans le .env');
      console.error('   - Exemple: MONGO_URI=mongodb://localhost:27017/swap-clothes');
    } else if (err.message.includes('authentication')) {
      console.error('   - Les identifiants MongoDB sont incorrects');
      console.error('   - Vérifiez MONGO_URI dans le .env');
    } else {
      console.error('   - Vous pouvez relancer le serveur une fois MongoDB démarré');
    }
  });

const PORT = config.PORT || 3000;
app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));

const AUTO_RELEASE_INTERVAL_MS = parseInt(process.env.ESCROW_AUTO_RELEASE_INTERVAL_MS || '3600000', 10);
setInterval(async () => {
  try {
    const releasedCount = await escrowService.autoReleaseDueExchanges();
    if (releasedCount > 0) {
      console.log(`Escrow auto-release: ${releasedCount} exchange(s) released`);
    }
  } catch (err) {
    console.error('Escrow auto-release failed', err);
  }
}, AUTO_RELEASE_INTERVAL_MS);
