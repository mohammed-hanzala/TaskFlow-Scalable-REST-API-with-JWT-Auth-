/**
 * Sequelize model associations
 * This file defines all relationships between models.
 * Import this ONCE in app.js before starting the server.
 */
const User = require('./User');
const Task = require('./Task');

// A User has many Tasks
User.hasMany(Task, {
  foreignKey: 'userId',
  as: 'tasks',
  onDelete: 'CASCADE',
});

// A Task belongs to one User
Task.belongsTo(User, {
  foreignKey: 'userId',
  as: 'owner',
});

module.exports = { User, Task };
