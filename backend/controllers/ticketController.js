const { validationResult } = require('express-validator');
const Ticket = require('../models/Ticket');

/**
 * Create a new ticket
 * POST /tickets
 */
exports.createTicket = async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array().map((e) => ({ field: e.path, message: e.msg })),
      });
    }

    const { subject, description, customerEmail, priority } = req.body;

    const ticket = new Ticket({
      subject,
      description,
      customerEmail,
      priority,
    });

    await ticket.save();

    return res.status(201).json(ticket.toResponseJSON());
  } catch (err) {
    if (err.name === 'ValidationError') {
      const details = Object.values(err.errors).map((e) => ({
        field: e.path,
        message: e.message,
      }));
      return res.status(400).json({ error: 'Validation failed', details });
    }
    console.error('Create ticket error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * List tickets with optional filters
 * GET /tickets?status=&priority=&breached=true
 */
exports.listTickets = async (req, res) => {
  try {
    const { status, priority, breached } = req.query;
    const filter = {};

    if (status) {
      const validStatuses = ['open', 'in_progress', 'resolved', 'closed'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          error: `Invalid status filter. Must be one of: ${validStatuses.join(', ')}`,
        });
      }
      filter.status = status;
    }

    if (priority) {
      const validPriorities = ['low', 'medium', 'high', 'urgent'];
      if (!validPriorities.includes(priority)) {
        return res.status(400).json({
          error: `Invalid priority filter. Must be one of: ${validPriorities.join(', ')}`,
        });
      }
      filter.priority = priority;
    }

    const tickets = await Ticket.find(filter).sort({ createdAt: -1 });

    let results = tickets.map((t) => t.toResponseJSON());

    // Filter by breached status after computing derived fields
    if (breached === 'true') {
      results = results.filter((t) => t.slaBreached === true);
    }

    return res.json(results);
  } catch (err) {
    console.error('List tickets error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * Update a ticket (status transitions)
 * PATCH /tickets/:id
 */
exports.updateTicket = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array().map((e) => ({ field: e.path, message: e.msg })),
      });
    }

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    const { status, subject, description, customerEmail, priority } = req.body;

    // Handle status transition
    if (status && status !== ticket.status) {
      const allowed = Ticket.ALLOWED_TRANSITIONS[ticket.status];
      if (!allowed || !allowed.includes(status)) {
        return res.status(400).json({
          error: `Invalid status transition from '${ticket.status}' to '${status}'. Allowed transitions: ${(allowed || []).join(', ') || 'none'}`,
        });
      }

      ticket.status = status;

      // Set resolvedAt when moving to resolved
      if (status === 'resolved') {
        ticket.resolvedAt = new Date();
      }

      // Clear resolvedAt when moving back from resolved
      if (status === 'in_progress' || status === 'open') {
        ticket.resolvedAt = null;
      }
    }

    // Update other fields if provided
    if (subject !== undefined) ticket.subject = subject;
    if (description !== undefined) ticket.description = description;
    if (customerEmail !== undefined) ticket.customerEmail = customerEmail;
    if (priority !== undefined) ticket.priority = priority;

    await ticket.save();

    return res.json(ticket.toResponseJSON());
  } catch (err) {
    if (err.name === 'ValidationError') {
      const details = Object.values(err.errors).map((e) => ({
        field: e.path,
        message: e.message,
      }));
      return res.status(400).json({ error: 'Validation failed', details });
    }
    if (err.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid ticket ID format' });
    }
    console.error('Update ticket error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * Delete a ticket
 * DELETE /tickets/:id
 */
exports.deleteTicket = async (req, res) => {
  try {
    const ticket = await Ticket.findByIdAndDelete(req.params.id);
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    return res.json({ message: 'Ticket deleted successfully' });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid ticket ID format' });
    }
    console.error('Delete ticket error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * Get ticket stats
 * GET /tickets/stats
 */
exports.getStats = async (req, res) => {
  try {
    const tickets = await Ticket.find();

    const statusCounts = { open: 0, in_progress: 0, resolved: 0, closed: 0 };
    const priorityCounts = { low: 0, medium: 0, high: 0, urgent: 0 };
    let breachedCount = 0;

    tickets.forEach((ticket) => {
      statusCounts[ticket.status] = (statusCounts[ticket.status] || 0) + 1;
      priorityCounts[ticket.priority] = (priorityCounts[ticket.priority] || 0) + 1;

      const { slaBreached } = ticket.computeDerivedFields();
      // Count breached tickets that are currently open (not resolved/closed)
      if (slaBreached && (ticket.status === 'open' || ticket.status === 'in_progress')) {
        breachedCount++;
      }
    });

    return res.json({
      byStatus: statusCounts,
      byPriority: priorityCounts,
      breachedOpen: breachedCount,
      total: tickets.length,
    });
  } catch (err) {
    console.error('Stats error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
