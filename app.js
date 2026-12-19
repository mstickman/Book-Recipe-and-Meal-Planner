const path = require('node:path');
const express = require('express');

const logger = require('./middlewares/logger');
const notFound = require('./middlewares/not-found');
const errorHandler = require('./middlewares/error-handler');
const pagesRoutes = require('./routes/pages.routes');

const app = express();

app.locals.student = {
  name: 'Damir Diusembekov',
  id: '250549',
};

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(logger);

app.use('/', pagesRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;