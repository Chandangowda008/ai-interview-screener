// Entry point for the Express app
// Choice: Express is used because it's minimal and very common for small Node backends.

require('dotenv').config();
const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const evaluateRoute = require('./routes/evaluate');
const rankRoute = require('./routes/rank');
const { handleErrors } = require('./utils/errorHandler');

const app = express();

app.use(morgan('dev'));
app.use(cors());
app.use(express.json());

// Routes
app.use('/evaluate-answer', evaluateRoute);
app.use('/rank-candidates', rankRoute);

// Centralized error handling (keeps responses consistent)
app.use(handleErrors);

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
