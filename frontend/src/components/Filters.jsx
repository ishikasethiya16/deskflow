export default function Filters({ priority, onPriorityChange, breached, onBreachedChange }) {
  const priorities = ['all', 'low', 'medium', 'high', 'urgent'];

  return (
    <div className="filters-bar">
      <span className="filter-label">Priority</span>
      <div className="filter-group">
        {priorities.map((p) => (
          <button
            key={p}
            className={`filter-btn${priority === (p === 'all' ? '' : p) ? ' active' : ''}`}
            onClick={() => onPriorityChange(p === 'all' ? '' : p)}
          >
            {p === 'all' ? 'All' : p.charAt(0).toUpperCase() + p.slice(1)}
          </button>
        ))}
      </div>

      <div className="filter-divider" />

      <button
        className={`filter-toggle${breached ? ' active' : ''}`}
        onClick={() => onBreachedChange(!breached)}
      >
        <span className="breach-icon">⚠</span>
        SLA Breached Only
      </button>
    </div>
  );
}
