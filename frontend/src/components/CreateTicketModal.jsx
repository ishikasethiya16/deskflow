import { useState } from 'react';
import { createTicket } from '../api';

const initialForm = {
  subject: '',
  description: '',
  customerEmail: '',
  priority: 'medium',
};

export default function CreateTicketModal({ onClose, onCreated }) {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const errs = {};
    if (!form.subject.trim()) errs.subject = 'Subject is required';
    if (!form.description.trim()) errs.description = 'Description is required';
    if (!form.customerEmail.trim()) {
      errs.customerEmail = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customerEmail)) {
      errs.customerEmail = 'Enter a valid email';
    }
    return errs;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    if (serverError) setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    setLoading(true);
    setServerError('');

    try {
      const ticket = await createTicket(form);
      onCreated(ticket);
      onClose();
    } catch (err) {
      if (err.details && err.details.length) {
        const fieldErrors = {};
        err.details.forEach((d) => {
          fieldErrors[d.field] = d.message;
        });
        setErrors(fieldErrors);
      } else {
        setServerError(err.message || 'Failed to create ticket');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">Create New Ticket</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        {serverError && <div className="form-server-error">{serverError}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="subject">Subject</label>
            <input
              id="subject"
              className={`form-input${errors.subject ? ' error' : ''}`}
              name="subject"
              value={form.subject}
              onChange={handleChange}
              placeholder="Brief summary of the issue"
            />
            {errors.subject && <div className="form-error">⚠ {errors.subject}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="description">Description</label>
            <textarea
              id="description"
              className={`form-textarea${errors.description ? ' error' : ''}`}
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Detailed description of the issue..."
              rows="3"
            />
            {errors.description && <div className="form-error">⚠ {errors.description}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="customerEmail">Customer Email</label>
            <input
              id="customerEmail"
              className={`form-input${errors.customerEmail ? ' error' : ''}`}
              name="customerEmail"
              type="email"
              value={form.customerEmail}
              onChange={handleChange}
              placeholder="customer@example.com"
            />
            {errors.customerEmail && <div className="form-error">⚠ {errors.customerEmail}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="priority">Priority</label>
            <select
              id="priority"
              className={`form-select${errors.priority ? ' error' : ''}`}
              name="priority"
              value={form.priority}
              onChange={handleChange}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
            {errors.priority && <div className="form-error">⚠ {errors.priority}</div>}
          </div>

          <button type="submit" className="form-submit" disabled={loading}>
            {loading ? 'Creating...' : 'Create Ticket'}
          </button>
        </form>
      </div>
    </div>
  );
}
