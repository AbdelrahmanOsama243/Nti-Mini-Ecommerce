const cors = require('cors');

const corsOptions = {
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:4200',
  credentials: false,
  optionsSuccessStatus: 200,
};

module.exports = cors(corsOptions);
