import { useState } from 'react';
import { updateTicket, deleteTicket } from '../api';

const STATUS_ORDER = ['open', 'in_progress', 'resolved', 'closed'];
const STATUS_LABELS = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

const ALLOWED_TRANSITIONS = {
  open: ['in_progress'],
  in_progress: ['open', 'resolved'],
  resolved: ['in_progress', 'closed'],
  closed: ['resolved'],
};

function formatAge(minutes) {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours < 24) return `${hours}h ${mins}m`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return `${days}d ${remHours}h`;
}

export default function TicketCard({ ticket, onUpdate, onDelete, onToast }) {
  const [loading, setLoading] = useState(null); // 'forward' | 'backward' | 'delete'

  const currentIdx = STATUS_ORDER.indexOf(ticket.status);
  const allowed = ALLOWED_TRANSITIONS[ticket.status] || [];

  // Forward = next in order (if allowed)
  const forwardStatus = STATUS_ORDER[currentIdx + 1];
  const canForward = forwardStatus && allowed.includes(forwardStatus);

  // Backward = previous in order (if allowed)
  const backwardStatus = STATUS_ORDER[currentIdx - 1];
  const canBackward = backwardStatus && allowed.includes(backwardStatus);

  const handleMove = async (newStatus, direction) => {
    setLoading(direction);
    try {
      const updated = await updateTicket(ticket._id, { status: newStatus });
      onUpdate(updated);
      onToast({ type: 'success', message: `Moved to ${STATUS_LABELS[newStatus]}` });
    } catch (err) {
      onToast({ type: 'error', message: err.message });
    } finally {
      setLoading(null);
    }
  };

  const handleDelete = async () => {
    setLoading('delete');
    try {
      await deleteTicket(ticket._id);
      onDelete(ticket._id);
      onToast({ type: 'success', message: 'Ticket deleted' });
    } catch (err) {
      onToast({ type: 'error', message: err.message });
    } finally {
      setLoading(null);
    }
  };

  const handleDragStart = (e) => {
    e.dataTransfer.setData('ticketId', ticket._id);
    e.dataTransfer.setData('currentStatus', ticket.status);
    e.currentTarget.classList.add('dragging');
  };

  const handleDragEnd = (e) => {
    e.currentTarget.classList.remove('dragging');
  };

  return (
    <div
      className={`ticket-card${ticket.slaBreached ? ' sla-breached' : ''}`}
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      id={`ticket-${ticket._id}`}
    >
      <div className="card-top">
        <span className="card-subject">{ticket.subject}</span>
        <span className={`priority-badge ${ticket.priority}`}>
          {ticket.priority}
        </span>
      </div>

      <div className="card-meta">
        <span className="card-age">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12,6 12,12 16,14" />
          </svg>
          {formatAge(ticket.ageMinutes)}
        </span>
        {ticket.slaBreached && (
          <span className="sla-indicator">
            ⚠ SLA Breached
          </span>
        )}
      </div>

      <div className="card-email">{ticket.customerEmail}</div>

      <div className="card-actions">
        {canBackward && (
          <button
            className={`card-action-btn backward${loading === 'backward' ? ' loading' : ''}`}
            onClick={() => handleMove(backwardStatus, 'backward')}
            disabled={!!loading}
            title={`Move to ${STATUS_LABELS[backwardStatus]}`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15,18 9,12 15,6" />
            </svg>
            {STATUS_LABELS[backwardStatus]}
          </button>
        )}
        {canForward && (
          <button
            className={`card-action-btn forward${loading === 'forward' ? ' loading' : ''}`}
            onClick={() => handleMove(forwardStatus, 'forward')}
            disabled={!!loading}
            title={`Move to ${STATUS_LABELS[forwardStatus]}`}
          >
            {STATUS_LABELS[forwardStatus]}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="9,18 15,12 9,6" />
            </svg>
          </button>
        )}
        <button
          className={`card-action-btn delete-btn${loading === 'delete' ? ' loading' : ''}`}
          onClick={handleDelete}
          disabled={!!loading}
          title="Delete ticket"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="3,6 5,6 21,6" />
            <path d="M19,6v14a2,2,0,0,1-2,2H7a2,2,0,0,1-2-2V6M8,6V4a2,2,0,0,1,2-2h4a2,2,0,0,1,2,2V6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
