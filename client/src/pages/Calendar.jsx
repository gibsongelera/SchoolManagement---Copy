import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import { eventsAPI, categoriesAPI } from '../services/api';

const Calendar = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [selectedCategory]);

  const loadData = async () => {
    try {
      const [eventsRes, categoriesRes] = await Promise.all([
        eventsAPI.getAll({ limit: 100, category: selectedCategory || undefined }),
        categoriesAPI.getAll()
      ]);

      const calendarEvents = (eventsRes.data.data || []).map(event => ({
        id: event.id,
        title: event.title,
        start: event.start_date,
        end: event.end_date,
        backgroundColor: event.category_color || '#3498db',
        borderColor: event.category_color || '#3498db',
        extendedProps: {
          location: event.location,
          status: event.status,
          category: event.category_name
        }
      }));

      setEvents(calendarEvents);
      setCategories(categoriesRes.data.data || []);
    } catch (error) {
      console.error('Error loading calendar data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEventClick = (info) => {
    navigate(`/events/${info.event.id}`);
  };

  return (
    <div className="calendar-page">
      <div className="container py-4">
        <div className="page-header">
          <div>
            <h1 className="page-title">Event Calendar</h1>
            <p className="page-subtitle">View all campus events in calendar view</p>
          </div>
          <div className="filter-section">
            <select
              className="form-select"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
          </div>
        ) : (
          <div className="calendar-wrapper">
            <FullCalendar
              plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
              initialView="dayGridMonth"
              headerToolbar={{
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth,timeGridWeek,listMonth'
              }}
              events={events}
              eventClick={handleEventClick}
              eventTimeFormat={{
                hour: '2-digit',
                minute: '2-digit',
                meridiem: 'short'
              }}
              height="auto"
              dayMaxEvents={3}
              eventDisplay="block"
            />
          </div>
        )}
      </div>

      <style>{`
        .calendar-page {
          min-height: calc(100vh - 70px);
        }
        
        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
        }
        
        .filter-section {
          min-width: 200px;
        }
        
        .loading-state {
          display: flex;
          justify-content: center;
          padding: 100px 0;
        }
        
        .calendar-wrapper {
          background: var(--card-bg);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          padding: 24px;
        }
        
        /* FullCalendar Custom Styles */
        .fc {
          font-family: var(--font-primary);
        }
        
        .fc .fc-toolbar-title {
          font-size: 1.25rem;
          font-weight: 600;
          color: var(--text-primary);
        }
        
        .fc .fc-button {
          background: var(--bg-tertiary);
          border: 1px solid var(--border-color);
          color: var(--text-primary);
          padding: 8px 16px;
          font-weight: 500;
        }
        
        .fc .fc-button:hover {
          background: var(--card-hover);
        }
        
        .fc .fc-button-primary:not(:disabled).fc-button-active,
        .fc .fc-button-primary:not(:disabled):active {
          background: var(--accent-primary);
          border-color: var(--accent-primary);
        }
        
        .fc .fc-daygrid-day {
          background: var(--bg-primary);
          border-color: var(--border-color);
        }
        
        .fc .fc-daygrid-day:hover {
          background: var(--bg-tertiary);
        }
        
        .fc .fc-day-today {
          background: rgba(0, 217, 255, 0.1) !important;
        }
        
        .fc .fc-daygrid-day-number {
          color: var(--text-primary);
          padding: 8px;
        }
        
        .fc .fc-event {
          border-radius: 4px;
          padding: 2px 6px;
          font-size: 0.8rem;
          cursor: pointer;
        }
        
        .fc .fc-event:hover {
          opacity: 0.9;
        }
        
        .fc .fc-col-header-cell {
          background: var(--bg-tertiary);
          padding: 12px;
        }
        
        .fc .fc-col-header-cell-cushion {
          color: var(--text-secondary);
          font-weight: 600;
          text-transform: uppercase;
          font-size: 0.75rem;
        }
        
        .fc .fc-scrollgrid {
          border-color: var(--border-color);
        }
        
        .fc .fc-list-event:hover td {
          background: var(--card-hover);
        }
        
        .fc .fc-list-day-cushion {
          background: var(--bg-tertiary);
        }
        
        .fc .fc-list-event-time,
        .fc .fc-list-event-title {
          color: var(--text-primary);
        }
        
        @media (max-width: 768px) {
          .page-header {
            flex-direction: column;
            align-items: flex-start;
            gap: 16px;
          }
          
          .filter-section {
            width: 100%;
          }
          
          .fc .fc-toolbar {
            flex-direction: column;
            gap: 12px;
          }
          
          .fc .fc-toolbar-chunk {
            display: flex;
            justify-content: center;
          }
        }
      `}</style>
    </div>
  );
};

export default Calendar;

