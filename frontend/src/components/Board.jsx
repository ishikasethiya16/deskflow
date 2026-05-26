import { useState } from 'react';
import TicketCard from './TicketCard';
import { updateTicket } from '../api';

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

export default function Board({ tickets, onUpdate, onDelete, onToast }) {
  const [dragOverCol, setDragOverCol] = useState(null);

  const columns = STATUS_ORDER.map((status) => ({
    status,
    label: STATUS_LABELS[status],
    tickets: tickets.filter((t) => t.status === status),
  }));

  const handleDragOver = (e, status) => {
    e.preventDefault();
    setDragOverCol(status);
  };

  const handleDragLeave = () => {
    setDragOverCol(null);
  };

  const handleDrop = async (e, targetStatus) => {
    e.preventDefault();
    setDragOverCol(null);

    const ticketId = e.dataTransfer.getData('ticketId');
    const currentStatus = e.dataTransfer.getData('currentStatus');

    if (currentStatus === targetStatus) return;

    // Check if transition is allowed
    const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];
    if (!allowed.includes(targetStatus)) {
      onToast({
        type: 'error',
        message: `Cannot move from ${STATUS_LABELS[currentStatus]} to ${STATUS_LABELS[targetStatus]}`,
      });
      // Trigger snap-back animation
      const cardEl = document.getElementById(`ticket-${ticketId}`);
      if (cardEl) {
        cardEl.classList.add('snap-back');
        setTimeout(() => cardEl.classList.remove('snap-back'), 400);
      }
      return;
    }

    try {
      const updated = await updateTicket(ticketId, { status: targetStatus });
      onUpdate(updated);
      onToast({ type: 'success', message: `Moved to ${STATUS_LABELS[targetStatus]}` });
    } catch (err) {
      onToast({ type: 'error', message: err.message });
      const cardEl = document.getElementById(`ticket-${ticketId}`);
      if (cardEl) {
        cardEl.classList.add('snap-back');
        setTimeout(() => cardEl.classList.remove('snap-back'), 400);
      }
    }
  };

  return (
    <div className="board-container">
      <div className="board">
        {columns.map((col) => (
          <div key={col.status} className="board-column">
            <div className={`column-header ${col.status}`}>
              <div className="column-title">
                <span className={`column-dot ${col.status}`} />
                {col.label}
              </div>
              <span className="column-count">{col.tickets.length}</span>
            </div>
            <div
              className={`column-cards${dragOverCol === col.status ? ' drag-over' : ''}`}
              onDragOver={(e) => handleDragOver(e, col.status)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, col.status)}
            >
              {col.tickets.length === 0 ? (
                <div className="empty-column">No tickets</div>
              ) : (
                col.tickets.map((ticket) => (
                  <TicketCard
                    key={ticket._id}
                    ticket={ticket}
                    onUpdate={onUpdate}
                    onDelete={onDelete}
                    onToast={onToast}
                  />
                ))
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
