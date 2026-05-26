export default function StatsStrip({ stats, loading }) {
  if (loading || !stats) {
    return (
      <div className="stats-strip">
        <div className="stat-item">
          <span className="stat-label">Loading stats...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="stats-strip">
      <div className="stat-item">
        <span className="stat-dot open" />
        <span className="stat-label">Open</span>
        <span className="stat-value">{stats.byStatus.open}</span>
      </div>
      <div className="stat-item">
        <span className="stat-dot in_progress" />
        <span className="stat-label">In Progress</span>
        <span className="stat-value">{stats.byStatus.in_progress}</span>
      </div>
      <div className="stat-item">
        <span className="stat-dot resolved" />
        <span className="stat-label">Resolved</span>
        <span className="stat-value">{stats.byStatus.resolved}</span>
      </div>
      <div className="stat-item">
        <span className="stat-dot closed" />
        <span className="stat-label">Closed</span>
        <span className="stat-value">{stats.byStatus.closed}</span>
      </div>
      <div className={`stat-item${stats.breachedOpen > 0 ? ' breached-stat' : ''}`}>
        <span className="stat-dot breached" />
        <span className="stat-label">SLA Breached</span>
        <span className="stat-value">{stats.breachedOpen}</span>
      </div>
      <div className="stat-item">
        <span className="stat-label">Total</span>
        <span className="stat-value">{stats.total}</span>
      </div>
    </div>
  );
}
