const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    customerEmail: {
      type: String,
      required: [true, 'Customer email is required'],
      trim: true,
      lowercase: true,
      validate: {
        validator: function (v) {
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
        },
        message: 'Please provide a valid email address',
      },
    },
    priority: {
      type: String,
      required: [true, 'Priority is required'],
      enum: {
        values: ['low', 'medium', 'high', 'urgent'],
        message: 'Priority must be one of: low, medium, high, urgent',
      },
    },
    status: {
      type: String,
      enum: {
        values: ['open', 'in_progress', 'resolved', 'closed'],
        message: 'Status must be one of: open, in_progress, resolved, closed',
      },
      default: 'open',
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// SLA response time targets in minutes
const SLA_TARGETS = {
  urgent: 60,       // 1 hour
  high: 240,        // 4 hours
  medium: 1440,     // 24 hours
  low: 4320,        // 72 hours
};

/**
 * Compute derived fields: ageMinutes and slaBreached
 */
ticketSchema.methods.computeDerivedFields = function () {
  const now = new Date();

  // ageMinutes: time between createdAt and now (or resolvedAt if resolved/closed)
  let endTime;
  if ((this.status === 'resolved' || this.status === 'closed') && this.resolvedAt) {
    endTime = this.resolvedAt;
  } else {
    endTime = now;
  }
  const ageMs = endTime.getTime() - this.createdAt.getTime();
  const ageMinutes = Math.floor(ageMs / 60000);

  // slaBreached: true if ticket exceeded its SLA target
  const targetMinutes = SLA_TARGETS[this.priority];
  let slaBreached = false;

  if (this.status === 'resolved' || this.status === 'closed') {
    // For resolved/closed tickets, check if it was resolved after its target
    if (this.resolvedAt) {
      const resolveMs = this.resolvedAt.getTime() - this.createdAt.getTime();
      const resolveMinutes = resolveMs / 60000;
      slaBreached = resolveMinutes > targetMinutes;
    }
  } else {
    // For open/in_progress tickets, check if still unresolved past target
    slaBreached = ageMinutes > targetMinutes;
  }

  return { ageMinutes, slaBreached };
};

/**
 * Transform ticket to JSON with derived fields
 */
ticketSchema.methods.toResponseJSON = function () {
  const obj = this.toObject();
  const { ageMinutes, slaBreached } = this.computeDerivedFields();
  obj.ageMinutes = ageMinutes;
  obj.slaBreached = slaBreached;
  // Clean up mongoose internals
  delete obj.__v;
  return obj;
};

// Allowed status transitions
const ALLOWED_TRANSITIONS = {
  open: ['in_progress'],
  in_progress: ['open', 'resolved'],
  resolved: ['in_progress', 'closed'],
  closed: ['resolved'],
};

ticketSchema.statics.ALLOWED_TRANSITIONS = ALLOWED_TRANSITIONS;
ticketSchema.statics.SLA_TARGETS = SLA_TARGETS;

module.exports = mongoose.model('Ticket', ticketSchema);
