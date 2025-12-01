import { useState, useEffect } from 'react';
import { leaderboardAPI, badgesAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Trophy, Medal, Star, Award, Users, TrendingUp } from 'lucide-react';

const Leaderboard = () => {
  const { user, isAuthenticated } = useAuth();
  const [leaderboard, setLeaderboard] = useState([]);
  const [userRank, setUserRank] = useState(null);
  const [badges, setBadges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('all');
  const [type, setType] = useState('all');

  useEffect(() => {
    loadData();
  }, [period, type]);

  const loadData = async () => {
    setLoading(true);
    try {
      // Load leaderboard
      const leaderboardRes = await leaderboardAPI.get(type, { period, limit: 50 });
      setLeaderboard(leaderboardRes.data.data?.leaderboard || []);
      setUserRank(leaderboardRes.data.data?.user_rank);
      
      // Load badges separately (may fail)
      try {
        const badgesRes = await badgesAPI.getAll();
        setBadges(Array.isArray(badgesRes.data.data) ? badgesRes.data.data : []);
      } catch (badgeError) {
        console.log('Badges not available:', badgeError);
        setBadges([]);
      }
    } catch (error) {
      console.error('Error loading leaderboard:', error);
      setLeaderboard([]);
    } finally {
      setLoading(false);
    }
  };

  const getRankIcon = (rank) => {
    if (rank === 1) return <Trophy size={24} className="gold" />;
    if (rank === 2) return <Medal size={24} className="silver" />;
    if (rank === 3) return <Medal size={24} className="bronze" />;
    return <span className="rank-number">{rank}</span>;
  };

  return (
    <div className="leaderboard-page">
      <div className="container py-4">
        <div className="page-header">
          <div>
            <h1 className="page-title">🏆 Leaderboard</h1>
            <p className="page-subtitle">Top participants ranked by points</p>
          </div>
        </div>

        {/* Filters */}
        <div className="filters-section">
          <div className="filter-tabs">
            {['all', 'month', 'week'].map(p => (
              <button
                key={p}
                className={`filter-tab ${period === p ? 'active' : ''}`}
                onClick={() => setPeriod(p)}
              >
                {p === 'all' ? 'All Time' : p === 'month' ? 'This Month' : 'This Week'}
              </button>
            ))}
          </div>
          <div className="filter-tabs">
            {['all', 'students', 'faculty'].map(t => (
              <button
                key={t}
                className={`filter-tab ${type === t ? 'active' : ''}`}
                onClick={() => setType(t)}
              >
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="leaderboard-layout">
          {/* Main Leaderboard */}
          <div className="leaderboard-main">
            {/* User's Rank Card */}
            {isAuthenticated && userRank && (
              <div className="user-rank-card">
                <div className="rank-info">
                  <span className="your-rank">Your Rank</span>
                  <span className="rank-value">#{userRank}</span>
                </div>
                <div className="user-stats">
                  <div className="stat">
                    <Trophy size={18} />
                    <span>{user?.points || 0} pts</span>
                  </div>
                </div>
              </div>
            )}

            {/* Top 3 Podium */}
            {!loading && leaderboard.length >= 3 && (
              <div className="podium">
                {[leaderboard[1], leaderboard[0], leaderboard[2]].map((entry, index) => (
                  <div key={entry?.id || index} className={`podium-place place-${index === 1 ? 1 : index === 0 ? 2 : 3}`}>
                    <div className="podium-avatar">
                      {entry?.avatar ? (
                        <img src={entry.avatar} alt={entry.name} />
                      ) : (
                        <span>{entry?.name?.charAt(0)}</span>
                      )}
                      <div className="podium-rank">
                        {getRankIcon(index === 1 ? 1 : index === 0 ? 2 : 3)}
                      </div>
                    </div>
                    <span className="podium-name">{entry?.name}</span>
                    <span className="podium-points">{entry?.points} pts</span>
                    <span className="podium-events">{entry?.events_attended} events</span>
                  </div>
                ))}
              </div>
            )}

            {/* Full List */}
            {loading ? (
              <div className="loading-state">
                <div className="spinner"></div>
              </div>
            ) : (
              <div className="leaderboard-list">
                {leaderboard.map((entry, index) => (
                  <div 
                    key={entry.id} 
                    className={`leaderboard-item ${user?.id === entry.id ? 'current-user' : ''}`}
                  >
                    <div className="rank-cell">
                      {getRankIcon(index + 1)}
                    </div>
                    <div className="user-cell">
                      <div className="user-avatar">
                        {entry.avatar ? (
                          <img src={entry.avatar} alt={entry.name} />
                        ) : (
                          <span>{entry.name?.charAt(0)}</span>
                        )}
                      </div>
                      <div className="user-info">
                        <span className="user-name">{entry.name}</span>
                        {entry.department && (
                          <span className="user-dept">{entry.department}</span>
                        )}
                      </div>
                    </div>
                    <div className="stats-cell">
                      <span className="stat-item">
                        <Users size={14} /> {entry.events_attended}
                      </span>
                      <span className="stat-item">
                        <Award size={14} /> {entry.badges_count}
                      </span>
                    </div>
                    <div className="points-cell">
                      <span className="points-value">{entry.points}</span>
                      <span className="points-label">points</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sidebar - Badges */}
          <div className="leaderboard-sidebar">
            <div className="sidebar-card">
              <h3>🎖️ Available Badges</h3>
              <div className="badges-list">
                {badges.slice(0, 8).map(badge => (
                  <div key={badge.id} className={`badge-item ${badge.earned ? 'earned' : ''}`}>
                    <div className="badge-icon" style={{ background: badge.color }}>
                      {badge.icon === 'star' ? <Star size={20} /> :
                       badge.icon === 'trophy' ? <Trophy size={20} /> :
                       <Award size={20} />}
                    </div>
                    <div className="badge-info">
                      <span className="badge-name">{badge.name}</span>
                      <span className="badge-desc">{badge.description}</span>
                    </div>
                    {badge.earned && <span className="earned-tag">Earned!</span>}
                  </div>
                ))}
              </div>
            </div>

            <div className="sidebar-card">
              <h3>📊 How Points Work</h3>
              <div className="points-info">
                <div className="points-row">
                  <span>Event Registration</span>
                  <span>+5 pts</span>
                </div>
                <div className="points-row">
                  <span>Event Attendance</span>
                  <span>+10 pts</span>
                </div>
                <div className="points-row">
                  <span>Give Feedback</span>
                  <span>+5 pts</span>
                </div>
                <div className="points-row">
                  <span>Earn Badge</span>
                  <span>+10-50 pts</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .leaderboard-page {
          min-height: calc(100vh - 70px);
        }
        
        .filters-section {
          display: flex;
          gap: 24px;
          margin-bottom: 32px;
          flex-wrap: wrap;
        }
        
        .filter-tabs {
          display: flex;
          background: var(--bg-tertiary);
          border-radius: var(--radius-md);
          padding: 4px;
        }
        
        .filter-tab {
          padding: 10px 20px;
          border: none;
          background: transparent;
          color: var(--text-secondary);
          font-weight: 500;
          border-radius: var(--radius-sm);
          cursor: pointer;
          transition: all var(--transition-fast);
        }
        
        .filter-tab:hover {
          color: var(--text-primary);
        }
        
        .filter-tab.active {
          background: var(--card-bg);
          color: var(--accent-primary);
        }
        
        .leaderboard-layout {
          display: grid;
          grid-template-columns: 1fr 360px;
          gap: 32px;
        }
        
        .user-rank-card {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 24px;
          background: var(--accent-gradient);
          border-radius: var(--radius-lg);
          margin-bottom: 32px;
          color: white;
        }
        
        .your-rank {
          font-size: 0.9rem;
          opacity: 0.8;
        }
        
        .rank-value {
          font-size: 2rem;
          font-weight: 800;
        }
        
        .user-stats .stat {
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 600;
        }
        
        .podium {
          display: flex;
          justify-content: center;
          align-items: flex-end;
          gap: 16px;
          margin-bottom: 40px;
          padding: 32px;
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-xl);
        }
        
        .podium-place {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          padding: 24px;
          border-radius: var(--radius-lg);
          background: var(--bg-tertiary);
        }
        
        .place-1 {
          order: 2;
          padding-bottom: 40px;
          background: linear-gradient(180deg, rgba(255, 215, 0, 0.1), transparent);
        }
        
        .place-2 { order: 1; }
        .place-3 { order: 3; }
        
        .podium-avatar {
          position: relative;
          width: 80px;
          height: 80px;
          border-radius: 50%;
          background: var(--accent-gradient);
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 12px;
          font-size: 2rem;
          font-weight: 700;
          color: white;
          overflow: hidden;
        }
        
        .place-1 .podium-avatar {
          width: 100px;
          height: 100px;
        }
        
        .podium-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        
        .podium-rank {
          position: absolute;
          bottom: -8px;
          background: var(--card-bg);
          border-radius: 50%;
          padding: 4px;
          border: 2px solid var(--border-color);
        }
        
        .podium-rank .gold { color: #ffd700; }
        .podium-rank .silver { color: #c0c0c0; }
        .podium-rank .bronze { color: #cd7f32; }
        
        .podium-name {
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: 4px;
        }
        
        .podium-points {
          color: var(--accent-primary);
          font-weight: 700;
        }
        
        .podium-events {
          color: var(--text-muted);
          font-size: 0.85rem;
        }
        
        .leaderboard-list {
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          overflow: hidden;
        }
        
        .leaderboard-item {
          display: grid;
          grid-template-columns: 60px 1fr 120px 100px;
          align-items: center;
          padding: 16px 24px;
          border-bottom: 1px solid var(--border-color);
          transition: background var(--transition-fast);
        }
        
        .leaderboard-item:last-child {
          border-bottom: none;
        }
        
        .leaderboard-item:hover {
          background: var(--card-hover);
        }
        
        .leaderboard-item.current-user {
          background: rgba(0, 217, 255, 0.1);
        }
        
        .rank-cell {
          font-weight: 700;
          color: var(--text-muted);
        }
        
        .rank-cell .gold { color: #ffd700; }
        .rank-cell .silver { color: #c0c0c0; }
        .rank-cell .bronze { color: #cd7f32; }
        
        .rank-number {
          font-size: 1.1rem;
        }
        
        .user-cell {
          display: flex;
          align-items: center;
          gap: 16px;
        }
        
        .user-avatar {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: var(--accent-gradient);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 600;
          overflow: hidden;
        }
        
        .user-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        
        .user-name {
          font-weight: 600;
          color: var(--text-primary);
        }
        
        .user-dept {
          display: block;
          color: var(--text-muted);
          font-size: 0.85rem;
        }
        
        .stats-cell {
          display: flex;
          gap: 16px;
        }
        
        .stat-item {
          display: flex;
          align-items: center;
          gap: 4px;
          color: var(--text-muted);
          font-size: 0.85rem;
        }
        
        .points-cell {
          text-align: right;
        }
        
        .points-value {
          display: block;
          font-size: 1.25rem;
          font-weight: 700;
          color: var(--accent-primary);
        }
        
        .points-label {
          color: var(--text-muted);
          font-size: 0.8rem;
        }
        
        .sidebar-card {
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          padding: 24px;
          margin-bottom: 24px;
        }
        
        .sidebar-card h3 {
          font-size: 1.1rem;
          margin-bottom: 20px;
        }
        
        .badges-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        
        .badge-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-md);
          opacity: 0.6;
        }
        
        .badge-item.earned {
          opacity: 1;
        }
        
        .badge-icon {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
        }
        
        .badge-info {
          flex: 1;
        }
        
        .badge-name {
          display: block;
          font-weight: 500;
          font-size: 0.9rem;
          color: var(--text-primary);
        }
        
        .badge-desc {
          color: var(--text-muted);
          font-size: 0.8rem;
        }
        
        .earned-tag {
          color: var(--success);
          font-size: 0.75rem;
          font-weight: 600;
        }
        
        .points-info {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        
        .points-row {
          display: flex;
          justify-content: space-between;
          padding: 8px 0;
          border-bottom: 1px solid var(--border-color);
        }
        
        .points-row:last-child {
          border-bottom: none;
        }
        
        .points-row span:first-child {
          color: var(--text-secondary);
        }
        
        .points-row span:last-child {
          color: var(--accent-primary);
          font-weight: 600;
        }
        
        .loading-state {
          display: flex;
          justify-content: center;
          padding: 60px;
        }
        
        @media (max-width: 992px) {
          .leaderboard-layout {
            grid-template-columns: 1fr;
          }
          
          .leaderboard-sidebar {
            order: -1;
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 24px;
          }
          
          .sidebar-card {
            margin-bottom: 0;
          }
        }
        
        @media (max-width: 768px) {
          .filters-section {
            flex-direction: column;
          }
          
          .leaderboard-item {
            grid-template-columns: 40px 1fr 80px;
            gap: 8px;
          }
          
          .stats-cell {
            display: none;
          }
          
          .leaderboard-sidebar {
            grid-template-columns: 1fr;
          }
          
          .podium {
            flex-direction: column;
            align-items: center;
          }
          
          .podium-place {
            order: unset !important;
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
};

export default Leaderboard;

