import React, { useEffect, useState, useRef } from 'react';
import { Play, Calendar, Monitor, User, Clock, Globe } from 'lucide-react';
import { useProject } from '../App';

interface Session {
  sessionId: string;
  visitorId: string;
  timestamp: string;
  url: string;
  userAgent: string;
  screenResolution: string;
  events: any[];
}

interface RawSession {
  sessionId: string;
  visitorId: string;
  timestamp: string;
  url: string;
  userAgent: string;
  screenResolution: string;
  events: any[];
  recordedAt: string;
}

function Sessions() {
  const { selectedProject } = useProject();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);
  const playerRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!selectedProject) {
      setLoading(false);
      return;
    }

    fetch(`http://localhost:3001/api/${selectedProject.id}/sessions`)
      .then(res => res.json())
      .then(data => {
        const rawSessions = data.sessions || [];

        // Group sessions by sessionId and merge events
        const sessionMap = new Map<string, Session>();

        rawSessions.forEach((raw: RawSession) => {
          // Parse events if they are strings
          const parsedEvents = raw.events.map((e: any) => {
            if (typeof e === 'string') {
              try {
                return JSON.parse(e);
              } catch {
                return null;
              }
            }
            return e;
          }).filter((e: any) => e !== null && e.type !== undefined && e.timestamp !== undefined);

          // Sort events by timestamp
          parsedEvents.sort((a: any, b: any) => a.timestamp - b.timestamp);

          const existing = sessionMap.get(raw.sessionId);
          if (existing) {
            // Merge events, avoiding duplicates by timestamp
            const existingTimestamps = new Set(existing.events.map((e: any) => e.timestamp));
            const newEvents = parsedEvents.filter((e: any) => !existingTimestamps.has(e.timestamp));
            existing.events = [...existing.events, ...newEvents].sort((a, b) => a.timestamp - b.timestamp);
            // Update timestamp to earliest
            if (new Date(raw.timestamp) < new Date(existing.timestamp)) {
              existing.timestamp = raw.timestamp;
            }
          } else {
            sessionMap.set(raw.sessionId, {
              sessionId: raw.sessionId,
              visitorId: raw.visitorId,
              timestamp: raw.timestamp,
              url: raw.url,
              userAgent: raw.userAgent,
              screenResolution: raw.screenResolution,
              events: parsedEvents,
            });
          }
        });

        // Convert to array and sort by timestamp
        const mergedSessions = Array.from(sessionMap.values())
          .filter(s => s.events.length >= 2) // Need at least 2 events for a valid recording
          .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

        setSessions(mergedSessions);
        setLoading(false);
      })
      .catch(error => {
        console.error('Error fetching sessions:', error);
        setError('Failed to load sessions');
        setLoading(false);
      });
  }, [selectedProject]);

  // Cleanup function for player
  const cleanupPlayer = () => {
    if (playerRef.current) {
      try {
        playerRef.current.destroy();
      } catch (e) {
        console.warn('Error destroying player:', e);
      }
      playerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      cleanupPlayer();
    };
  }, []);

  useEffect(() => {
    if (!selectedSession || !containerRef.current) return;

    // Cleanup previous player
    cleanupPlayer();

    // Clear the container
    containerRef.current.innerHTML = '';

    const initPlayer = async () => {
      try {
        const { default: rrwebPlayer } = await import('rrweb-player');

        // Add FullSnapshot event at the beginning if needed
        const events = selectedSession.events;

        // Find first Meta event and first FullSnapshot
        let metaEvent = events.find((e: any) => e.type === 4); // Meta event
        let fullSnapshot = events.find((e: any) => e.type === 2); // FullSnapshot

        // If we don't have a FullSnapshot, we can't replay properly
        if (!fullSnapshot) {
          containerRef.current!.innerHTML = `
            <div class="flex items-center justify-center h-64 text-gray-500">
              <p>Session recording is incomplete (missing initial snapshot)</p>
            </div>
          `;
          return;
        }

        // Build proper event sequence: Meta -> FullSnapshot -> IncrementalSnapshots
        let orderedEvents: any[] = [];

        if (metaEvent) {
          orderedEvents.push(metaEvent);
        }
        orderedEvents.push(fullSnapshot);

        // Add incremental snapshots (type 3)
        const incrementalSnapshots = events.filter((e: any) =>
          e.type === 3 && e.timestamp > fullSnapshot.timestamp
        );
        orderedEvents.push(...incrementalSnapshots);

        // Sort all events by timestamp
        orderedEvents.sort((a, b) => a.timestamp - b.timestamp);

        const newPlayer = new rrwebPlayer({
          target: containerRef.current,
          props: {
            events: orderedEvents,
            width: Math.min(1024, containerRef.current.clientWidth - 20),
            height: 576,
            skipInactive: true,
            showController: true,
            autoPlay: true,
            mouseTail: {
              duration: 0.5,
              lineCap: 'round',
              lineWidth: 2,
              strokeStyle: 'red',
            },
          },
        });

        playerRef.current = newPlayer;
      } catch (error) {
        console.error('Error initializing player:', error);
        if (containerRef.current) {
          containerRef.current.innerHTML = `
            <div class="flex items-center justify-center h-64 text-red-500">
              <p>Failed to initialize player: ${error}</p>
            </div>
          `;
        }
      }
    };

    initPlayer();
  }, [selectedSession]);

  const formatDuration = (events: any[]) => {
    if (!events || events.length < 2) return '0s';
    const timestamps = events.map((e: any) => e.timestamp).filter((t: any) => typeof t === 'number');
    if (timestamps.length < 2) return '0s';
    const start = Math.min(...timestamps);
    const end = Math.max(...timestamps);
    const seconds = Math.floor((end - start) / 1000);
    if (seconds < 0) return '0s';
    if (seconds < 60) return `${seconds}s`;
    return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  };

  const formatEventCount = (events: any[]) => {
    if (!events) return 0;
    return events.length;
  };

  if (!selectedProject) {
    return (
      <div className="min-h-screen bg-gray-50 p-8 flex items-center justify-center">
        <div className="text-center">
          <Globe className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-medium text-gray-900 mb-2">No Project Selected</h2>
          <p className="text-gray-500">Select a project from the sidebar to view sessions.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-4">
          <span className="text-sm text-gray-500">Project:</span>
          <span className="ml-2 font-medium text-gray-800">{selectedProject.name}</span>
        </div>
        <h1 className="text-3xl font-bold text-gray-800 mb-8">Session Recordings</h1>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
        ) : sessions.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <Play className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No sessions recorded</h3>
            <p className="text-gray-500">Sessions will appear here when visitors interact with your site.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Sessions List */}
            <div className="lg:col-span-1 bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold">Recent Sessions ({sessions.length})</h2>
              </div>
              <div className="divide-y divide-gray-200 max-h-[calc(100vh-250px)] overflow-y-auto">
                {sessions.map((session) => (
                  <button
                    key={session.sessionId}
                    onClick={() => setSelectedSession(session)}
                    className={`w-full text-left p-4 hover:bg-gray-50 transition-colors ${
                      selectedSession?.sessionId === session.sessionId ? 'bg-indigo-50' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <Calendar className="h-4 w-4 text-gray-400" />
                          <span className="text-sm font-medium">
                            {new Date(session.timestamp).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Clock className="h-4 w-4 text-gray-400" />
                          <span className="text-sm text-gray-500">
                            {formatDuration(session.events)}
                          </span>
                          <span className="text-xs text-gray-400">
                            ({formatEventCount(session.events)} events)
                          </span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <User className="h-4 w-4 text-gray-400" />
                          <span className="text-xs text-gray-500">
                            {session.visitorId.slice(0, 8)}...
                          </span>
                        </div>
                      </div>
                      <Play className="h-5 w-5 text-gray-400 flex-shrink-0" />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Session Player */}
            <div className="lg:col-span-2">
              {selectedSession ? (
                <div className="bg-white rounded-xl shadow-sm p-6">
                  <div className="mb-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-semibold">Session Replay</h2>
                      <span className="text-sm text-gray-500">
                        {new Date(selectedSession.timestamp).toLocaleString()}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-center space-x-2">
                        <Monitor className="h-5 w-5 text-gray-400" />
                        <span className="text-sm text-gray-600">
                          {selectedSession.screenResolution}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <User className="h-5 w-5 text-gray-400" />
                        <span className="text-sm text-gray-600 truncate" title={selectedSession.visitorId}>
                          {selectedSession.visitorId.slice(0, 20)}...
                        </span>
                      </div>
                    </div>

                    <div className="text-sm text-gray-500">
                      Duration: {formatDuration(selectedSession.events)} •
                      Events: {formatEventCount(selectedSession.events)}
                    </div>
                  </div>

                  <div
                    ref={containerRef}
                    className="bg-gray-100 rounded-lg overflow-hidden min-h-[400px]"
                  >
                    {/* Player will be mounted here */}
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-xl shadow-sm p-6 flex flex-col items-center justify-center h-[calc(100vh-250px)]">
                  <Play className="h-12 w-12 text-gray-300 mb-4" />
                  <p className="text-gray-500">Select a session to watch the replay</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Sessions;
