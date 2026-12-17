const express = require('express');
const path = require('path');
const helmet = require('helmet');
const cors = require('./middlewares/corsMiddleware');
const rateLimiter = require('./middlewares/rateLimiter');
const authRoutes = require('./Routes/auth.routes');
const userRoutes = require('./Routes/user.routes');
const addressRoutes = require('./Routes/address.routes');
const phoneNumberRoutes = require('./Routes/phonenumber.routes');
const mainCategoryRoutes = require('./Routes/maincategory.routes');
const subCategoryRoutes = require('./Routes/subcategory.routes');
const productRoutes = require('./Routes/product.routes');
const cartRoutes = require('./Routes/cart.routes');
const orderRoutes = require('./Routes/order.routes');
const reviewRoutes = require('./Routes/review.routes');
const adminStatsRoutes = require('./Routes/admin.stats.routes');
const notFound = require('./middlewares/notFound');
const errorHandler = require('./middlewares/errorHandler');
const loggerMiddleware = require('./middlewares/loggerMiddleware');

const app = express();

app.use(helmet());
app.use(cors);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(loggerMiddleware);

app.use('/uploads', express.static(path.join(__dirname, 'uploads'), {
  setHeaders: (res) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  },
}));

app.use('/api', rateLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/phone-numbers', phoneNumberRoutes);
app.use('/api/main-categories', mainCategoryRoutes);
app.use('/api/sub-categories', subCategoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/admin', adminStatsRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
