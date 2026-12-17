const { seedDemo } = require('../utils/seedDemo');

async function loadDemoHandler(_req, res, next) {
  try {
    const summary = await seedDemo();
    return res.status(200).json(summary);
  } catch (err) {
    return next(err);
  }
}

module.exports = { loadDemoHandler };
