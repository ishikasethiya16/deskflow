import { useState, useEffect, useCallback } from 'react';
import './index.css';
import Board from './components/Board';
import StatsStrip from './components/StatsStrip';
import Filters from './components/Filters';
import CreateTicketModal from './components/CreateTicketModal';
import Toast from './components/Toast';
import { listTickets, getStats } from './api';

export default function App() {
  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [toasts, setToasts] = useState([]);

  // Filters
  const [priorityFilter, setPriorityFilter] = useState('');
  const [breachedFilter, setBreachedFilter] = useState(false);

  const addToast = useCallback((toast) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { ...toast, id }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const fetchTickets = useCallback(async () => {
    try {
      const filters = {};
      if (priorityFilter) filters.priority = priorityFilter;
      if (breachedFilter) filters.breached = true;
      const data = await listTickets(filters);
      setTickets(data);
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to load tickets');
    }
  }, [priorityFilter, breachedFilter]);

  const fetchStats = useCallback(async () => {
    try {
      const data = await getStats();
      setStats(data);
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    await Promise.all([fetchTickets(), fetchStats()]);
    setLoading(false);
  }, [fetchTickets, fetchStats]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Refresh tickets when filters change (after initial load)
  useEffect(() => {
    if (!loading) {
      fetchTickets();
    }
  }, [priorityFilter, breachedFilter]);

  const handleTicketCreated = (newTicket) => {
    setTickets((prev) => [newTicket, ...prev]);
    fetchStats();
    addToast({ type: 'success', message: 'Ticket created successfully!' });
  };

  const handleTicketUpdate = (updatedTicket) => {
    setTickets((prev) =>
      prev.map((t) => (t._id === updatedTicket._id ? updatedTicket : t))
    );
    fetchStats();
  };

  const handleTicketDelete = (deletedId) => {
    setTickets((prev) => prev.filter((t) => t._id !== deletedId));
    fetchStats();
  };

  if (loading) {
    return (
      <div className="app">
        <header className="app-header">
          <div className="app-logo">
            <div className="app-logo-icon">🎫</div>
            <div>
              <h1>DeskFlow</h1>
              <span>Support Ticket Triage Board</span>
            </div>
          </div>
        </header>
        <div className="loading-container">
          <div className="loading-spinner" />
          <span className="loading-text">Loading tickets...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app">
        <header className="app-header">
          <div className="app-logo">
            <div className="app-logo-icon">🎫</div>
            <div>
              <h1>DeskFlow</h1>
              <span>Support Ticket Triage Board</span>
            </div>
          </div>
        </header>
        <div className="error-container">
          <div className="error-icon">⚠️</div>
          <div className="error-message">{error}</div>
          <button className="error-retry" onClick={loadAll}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-logo">
          <div className="app-logo-icon">🎫</div>
          <div>
            <h1>DeskFlow</h1>
            <span>Support Ticket Triage Board</span>
          </div>
        </div>
        <button className="btn-create-ticket" onClick={() => setShowModal(true)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New Ticket
        </button>
      </header>

      <StatsStrip stats={stats} loading={!stats} />

      <Filters
        priority={priorityFilter}
        onPriorityChange={setPriorityFilter}
        breached={breachedFilter}
        onBreachedChange={setBreachedFilter}
      />

      <Board
        tickets={tickets}
        onUpdate={handleTicketUpdate}
        onDelete={handleTicketDelete}
        onToast={addToast}
      />

      {showModal && (
        <CreateTicketModal
          onClose={() => setShowModal(false)}
          onCreated={handleTicketCreated}
        />
      )}

      <Toast toasts={toasts} removeToast={removeToast} />
    </div>
  );
}
