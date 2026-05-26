const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const ticketController = require('../controllers/ticketController');

// Validation middleware for creating a ticket
const createValidation = [
  body('subject')
    .trim()
    .notEmpty()
    .withMessage('Subject is required'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required'),
  body('customerEmail')
    .trim()
    .notEmpty()
    .withMessage('Customer email is required')
    .isEmail()
    .withMessage('Please provide a valid email address'),
  body('priority')
    .trim()
    .notEmpty()
    .withMessage('Priority is required')
    .isIn(['low', 'medium', 'high', 'urgent'])
    .withMessage('Priority must be one of: low, medium, high, urgent'),
];

// Validation middleware for updating a ticket
const updateValidation = [
  body('status')
    .optional()
    .isIn(['open', 'in_progress', 'resolved', 'closed'])
    .withMessage('Status must be one of: open, in_progress, resolved, closed'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high', 'urgent'])
    .withMessage('Priority must be one of: low, medium, high, urgent'),
  body('customerEmail')
    .optional()
    .isEmail()
    .withMessage('Please provide a valid email address'),
];

// Routes - stats must come before :id to avoid conflict
router.get('/stats', ticketController.getStats);
router.post('/', createValidation, ticketController.createTicket);
router.get('/', ticketController.listTickets);
router.patch('/:id', updateValidation, ticketController.updateTicket);
router.delete('/:id', ticketController.deleteTicket);

module.exports = router;
