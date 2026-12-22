const http = require('http');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const app = require('./app');
const connectDB = require('./config/db');
const { initSocket } = require('./config/socket');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  const httpServer = http.createServer(app);
  initSocket(httpServer, app);

  httpServer.listen(PORT, () => {
    console.log(`PhoneStore Backend running on http://localhost:${PORT}`);
  });
};

startServer();
