import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LineChart, Line, ResponsiveContainer } from 'recharts';
import { Clock, Users, MousePointer, Globe } from 'lucide-react';
import { useProject } from '../App';

interface Event {
  timestamp: string;
  eventName: string;
  visitorId: string;
  url: string;
}

interface Analytics {
  events: Event[];
}

function Analytics() {
  const { selectedProject } = useProject();
  const [analytics, setAnalytics] = useState<Analytics>({ events: [] });
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'hour' | 'day'>('hour');

  useEffect(() => {
    if (!selectedProject) {
      setLoading(false);
      return;
    }

    fetch(`http://localhost:3001/api/${selectedProject.id}/events`)
      .then(res => res.json())
      .then(data => {
        setAnalytics(data);
        setLoading(false);
      })
      .catch(error => {
        console.error('Error fetching analytics:', error);
        setLoading(false);
      });
  }, [selectedProject]);

  const pageviews = analytics.events.filter(e => e.eventName === 'pageview').length;
  const uniqueVisitors = new Set(analytics.events.map(e => e.visitorId)).size;
  const clicks = analytics.events.filter(e => e.eventName === 'click').length;

  // Prepare data for charts
  const getTimeKey = (date: Date) => {
    if (timeRange === 'hour') {
      return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
    }
    return `${date.getHours().toString().padStart(2, '0')}:00`;
  };

  const eventsByTime = analytics.events.reduce((acc, event) => {
    const date = new Date(event.timestamp);
    const timeKey = getTimeKey(date);
    acc[timeKey] = (acc[timeKey] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const timeData = Object.entries(eventsByTime)
    .map(([time, count]) => ({
      time,
      events: count
    }))
    .sort((a, b) => a.time.localeCompare(b.time));

  const eventTypes = analytics.events.reduce((acc, event) => {
    acc[event.eventName] = (acc[event.eventName] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const eventTypeData = Object.entries(eventTypes).map(([type, count]) => ({
    type,
    count
  }));

  if (!selectedProject) {
    return (
      <div className="min-h-screen bg-gray-50 p-8 flex items-center justify-center">
        <div className="text-center">
          <Globe className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-medium text-gray-900 mb-2">No Project Selected</h2>
          <p className="text-gray-500">Select a project from the sidebar to view analytics.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mb-4">
        <span className="text-sm text-gray-500">Project:</span>
        <span className="ml-2 font-medium text-gray-800">{selectedProject.name}</span>
      </div>
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Analytics Dashboard</h1>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        </div>
      ) : (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white p-6 rounded-xl shadow-sm">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-indigo-100 rounded-lg">
                  <Globe className="h-6 w-6 text-indigo-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Pageviews</p>
                  <p className="text-2xl font-semibold">{pageviews}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-100 rounded-lg">
                  <Users className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Unique Visitors</p>
                  <p className="text-2xl font-semibold">{uniqueVisitors}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-purple-100 rounded-lg">
                  <MousePointer className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total Clicks</p>
                  <p className="text-2xl font-semibold">{clicks}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-xl shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold">Events Timeline</h2>
                <div className="flex gap-2">
                  <button
                    onClick={() => setTimeRange('hour')}
                    className={`px-3 py-1 rounded-lg text-sm ${
                      timeRange === 'hour'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    By Minute
                  </button>
                  <button
                    onClick={() => setTimeRange('day')}
                    className={`px-3 py-1 rounded-lg text-sm ${
                      timeRange === 'day'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    By Hour
                  </button>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={timeData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="time" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="events" stroke="#4f46e5" />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm">
              <h2 className="text-lg font-semibold mb-4">Event Types Distribution</h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={eventTypeData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="type" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="count" fill="#4f46e5" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm col-span-full">
              <h2 className="text-lg font-semibold mb-4">Recent Events</h2>
              <div className="space-y-4">
                {analytics.events.slice(-5).reverse().map((event, index) => (
                  <div key={index} className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                    <Clock className="h-5 w-5 text-gray-500" />
                    <div>
                      <p className="text-sm font-medium">{event.eventName}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(event.timestamp).toLocaleString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default Analytics;