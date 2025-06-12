const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');
const setupSwaggerDocs = require('./config/swagger');

// Load environment variables
dotenv.config();

// Initialize Express app
const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// Swagger Docs
setupSwaggerDocs(app);

// Base route
app.get('/', (req, res) => res.send('API is running...'));

// API Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes')); 
app.use('/api/products', require('./routes/adminProductRoutes')); 
app.use('/api/cart', require('./routes/cartRoutes')); 
app.use('/api/admin/orders', require('./routes/adminOrderRoutes'));
app.use('/api/orders', require('./routes/userOrderRoutes'));



// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
