const { Op } = require('sequelize');
const Task = require('../models/Task');
const User = require('../models/User');
const { sendSuccess, sendError, sendPaginated } = require('../utils/response');
const logger = require('../utils/logger');

/**
 * @route   GET /api/v1/tasks
 * @desc    Get all tasks — users see their own, admins see all
 * @access  Private
 */
const getTasks = async (req, res, next) => {
  try {
    const { status, priority, page = 1, limit = 10 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const where = {};

    // Non-admins can only see their own tasks
    if (req.user.role !== 'admin') {
      where.userId = req.user.id;
    }

    if (status) where.status = status;
    if (priority) where.priority = priority;

    const { count, rows: tasks } = await Task.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset,
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: User,
          as: 'owner',
          attributes: ['id', 'name', 'email'],
        },
      ],
    });

    return sendPaginated(res, 'Tasks fetched successfully', tasks, {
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
 * @route   POST /api/v1/tasks
 * @desc    Create a new task
 * @access  Private
 */
const createTask = async (req, res, next) => {
  try {
    const { title, description, status, priority } = req.body;

    const task = await Task.create({
      title,
      description,
      status,
      priority,
      userId: req.user.id,
    });

    logger.info(`Task created: "${title}" by user ${req.user.id}`);

    return sendSuccess(res, 'Task created successfully', task, 201);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/v1/tasks/:id
 * @desc    Get a single task by ID
 * @access  Private
 */
const getTask = async (req, res, next) => {
  try {
    const task = await Task.findByPk(req.params.id, {
      include: [{ model: User, as: 'owner', attributes: ['id', 'name', 'email'] }],
    });

    if (!task) {
      return sendError(res, 'Task not found', 404);
    }

    // Non-admins can only view their own tasks
    if (req.user.role !== 'admin' && task.userId !== req.user.id) {
      return sendError(res, 'Access denied. This task does not belong to you.', 403);
    }

    return sendSuccess(res, 'Task fetched successfully', task);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/v1/tasks/:id
 * @desc    Update a task
 * @access  Private
 */
const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findByPk(req.params.id);

    if (!task) {
      return sendError(res, 'Task not found', 404);
    }

    // Non-admins can only update their own tasks
    if (req.user.role !== 'admin' && task.userId !== req.user.id) {
      return sendError(res, 'Access denied. This task does not belong to you.', 403);
    }

    const { title, description, status, priority } = req.body;
    await task.update({ title, description, status, priority });

    logger.info(`Task updated: ${task.id} by user ${req.user.id}`);

    return sendSuccess(res, 'Task updated successfully', task);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/v1/tasks/:id
 * @desc    Delete a task
 * @access  Private
 */
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findByPk(req.params.id);

    if (!task) {
      return sendError(res, 'Task not found', 404);
    }

    // Non-admins can only delete their own tasks
    if (req.user.role !== 'admin' && task.userId !== req.user.id) {
      return sendError(res, 'Access denied. This task does not belong to you.', 403);
    }

    await task.destroy();

    logger.info(`Task deleted: ${req.params.id} by user ${req.user.id}`);

    return sendSuccess(res, 'Task deleted successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = { getTasks, createTask, getTask, updateTask, deleteTask };
