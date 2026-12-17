const { register, login } = require('../services/auth.service');

async function registerUser(req, res, next) {
  try {
    const result = await register(req.body.email, req.body.password);
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

async function loginUser(req, res, next) {
  try {
    const result = await login(req.body.email, req.body.password);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

function getCurrentUser(req, res) {
  return res.status(200).json({ user: req.user });
}

module.exports = { registerUser, loginUser, getCurrentUser };
