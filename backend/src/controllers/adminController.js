const User = require('../models/User');
const Task = require('../models/Task');
const { sendSuccess, sendError, sendPaginated } = require('../utils/response');
const logger = require('../utils/logger');

/**
 * @route   GET /api/v1/admin/users
 * @desc    Get all users with task counts
 * @access  Admin
 */
const getAllUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { count, rows: users } = await User.findAndCountAll({
      attributes: { exclude: ['password'] },
      limit: parseInt(limit),
      offset,
      order: [['createdAt', 'DESC']],
    });

    return sendPaginated(res, 'Users fetched successfully', users, {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / parseInt(limit)),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/v1/admin/users/:id
 * @desc    Get a single user's details
 * @access  Admin
 */
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: { exclude: ['password'] },
      include: [{ model: Task, as: 'tasks' }],
    });

    if (!user) {
      return sendError(res, 'User not found', 404);
    }

    return sendSuccess(res, 'User fetched successfully', user);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/v1/admin/users/:id/role
 * @desc    Change a user's role
 * @access  Admin
 */
const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;

    if (!['user', 'admin'].includes(role)) {
      return sendError(res, 'Invalid role. Must be "user" or "admin"', 400);
    }

    const user = await User.findByPk(req.params.id, {
      attributes: { exclude: ['password'] },
    });

    if (!user) {
      return sendError(res, 'User not found', 404);
    }

    // Prevent admin from demoting themselves
    if (user.id === req.user.id && role === 'user') {
      return sendError(res, 'You cannot demote yourself', 400);
    }

    await user.update({ role });

    logger.info(`User ${user.email} role changed to "${role}" by admin ${req.user.id}`);

    return sendSuccess(res, `User role updated to "${role}"`, user);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/v1/admin/users/:id
 * @desc    Delete a user and all their tasks
 * @access  Admin
 */
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);

    if (!user) {
      return sendError(res, 'User not found', 404);
    }

    if (user.id === req.user.id) {
      return sendError(res, 'You cannot delete your own account', 400);
    }

    // Delete tasks first, then user
    await Task.destroy({ where: { userId: user.id } });
    await user.destroy();

    logger.info(`User ${user.email} deleted by admin ${req.user.id}`);

    return sendSuccess(res, 'User and their tasks deleted successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/v1/admin/stats
 * @desc    Get dashboard stats
 * @access  Admin
 */
const getStats = async (req, res, next) => {
  try {
    const [totalUsers, totalTasks, tasksByStatus] = await Promise.all([
      User.count(),
      Task.count(),
      Task.findAll({
        attributes: ['status', [Task.sequelize.fn('COUNT', Task.sequelize.col('id')), 'count']],
        group: ['status'],
        raw: true,
      }),
    ]);

    const statusMap = tasksByStatus.reduce((acc, row) => {
      acc[row.status] = parseInt(row.count);
      return acc;
    }, {});

    return sendSuccess(res, 'Stats fetched successfully', {
      totalUsers,
      totalTasks,
      tasksByStatus: {
        todo: statusMap['todo'] || 0,
        inProgress: statusMap['in-progress'] || 0,
        done: statusMap['done'] || 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllUsers, getUserById, updateUserRole, deleteUser, getStats };
