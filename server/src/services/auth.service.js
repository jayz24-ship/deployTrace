const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');

async function register(email, password) {
  const normalizedEmail = email.toLowerCase();
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ email: normalizedEmail, passwordHash });

  return createAuthResponse(user);
}

async function login(email, password) {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  return createAuthResponse(user);
}

function createAuthResponse(user) {
  const id = user._id.toString();
  const token = jwt.sign({ email: user.email }, process.env.JWT_SECRET, { subject: id });
  return {
    token,
    user: { id, email: user.email },
  };
}

module.exports = { register, login };
