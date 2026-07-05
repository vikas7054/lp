import React from 'react';
import { Code, Copy, CheckCircle2, AlertCircle, FolderOpen } from 'lucide-react';
import { useProject } from '../App';

function Documentation() {
  const [copied, setCopied] = React.useState<string | null>(null);
  const { selectedProject } = useProject();

  const projectId = selectedProject?.id || 'YOUR_PROJECT_ID';

  const baseTrackingCode = `<!-- Analytics Tracking Script -->
<script>
  window.ANALYTICS_PROJECT_ID = '${projectId}';
</script>
<script src="https://unpkg.com/rrweb@2.0.0-alpha.4/dist/rrweb.min.js"></script>
<script src="/tracking.js" defer></script>`;

  const fullTrackingCode = `<!-- Analytics Tracking Script (Self-Contained) -->
<script src="https://unpkg.com/rrweb@2.0.0-alpha.4/dist/rrweb.min.js"></script>
<script>
(function() {
  const API_URL = 'http://localhost:3001/api';
  const PROJECT_ID = '${projectId}';
  let events = [];
  let recording = false;

  function generateId() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  function getVisitorId() {
    let visitorId = localStorage.getItem('visitorId');
    if (!visitorId) {
      visitorId = generateId();
      localStorage.setItem('visitorId', visitorId);
    }
    return visitorId;
  }

  function getSessionId() {
    let sessionId = sessionStorage.getItem('sessionId');
    if (!sessionId) {
      sessionId = generateId();
      sessionStorage.setItem('sessionId', sessionId);
    }
    return sessionId;
  }

  function startRecording() {
    if (recording || typeof rrweb === 'undefined') return;
    recording = true;
    rrweb.record({
      emit(event) { events.push(event); if (events.length >= 10) sendEvents(); },
      sampling: { mousemove: 50, scroll: 150, input: 'last' }
    });
    setInterval(sendEvents, 5000);
    window.addEventListener('beforeunload', sendEvents);
  }

  async function sendEvents() {
    if (events.length === 0) return;
    const eventsToSend = events.splice(0, events.length);
    await fetch(API_URL + '/' + PROJECT_ID + '/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: getSessionId(),
        visitorId: getVisitorId(),
        timestamp: new Date().toISOString(),
        url: window.location.href,
        userAgent: navigator.userAgent,
        screenResolution: window.screen.width + 'x' + window.screen.height,
        events: eventsToSend
      })
    });
  }

  function trackEvent(eventName, data) {
    fetch(API_URL + '/' + PROJECT_ID + '/events/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        timestamp: new Date().toISOString(),
        visitorId: getVisitorId(),
        sessionId: getSessionId(),
        eventName,
        url: window.location.href,
        referrer: document.referrer,
        userAgent: navigator.userAgent,
        screenResolution: window.screen.width + 'x' + window.screen.height,
        ...data
      })
    });
  }

  if (document.readyState === 'complete') startRecording();
  else window.addEventListener('load', startRecording);
  trackEvent('pageview');
  document.addEventListener('click', function(e) {
    var t = e.target.closest('a, button');
    if (t) trackEvent('click', {
      elementType: t.tagName.toLowerCase(),
      elementText: t.textContent?.trim(),
      elementId: t.id,
      elementClass: t.className
    });
  });
  window.trackEvent = trackEvent;
})();
</script>`;

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-8">Analytics Implementation Guide</h1>

        {/* Project Setup Section */}
        <section className="bg-white rounded-xl shadow-sm p-8 mb-8">
          <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
            <FolderOpen className="h-6 w-6" />
            Project Setup
          </h2>
          <p className="text-gray-600 mb-6">
            Before adding tracking to your website, you need to create a project. Go to the <strong>Projects</strong> page to create a new project.
            Once created, you'll get a unique Project ID that identifies your website in the analytics system.
          </p>

          {selectedProject ? (
            <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
              <p className="text-sm text-indigo-800">
                <strong>Current Project:</strong> {selectedProject.name}<br />
                <strong>Project ID:</strong> <code className="bg-indigo-100 px-2 py-0.5 rounded">{selectedProject.id}</code>
              </p>
            </div>
          ) : (
            <div className="flex items-start gap-3 bg-amber-50 text-amber-800 p-4 rounded-lg">
              <AlertCircle className="h-5 w-5 mt-0.5" />
              <div>
                <p className="font-medium">No Project Selected</p>
                <p className="text-sm mt-1">
                  Select a project from the sidebar, or create one in the Projects page to get your tracking code.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Quick Start Section */}
        <section className="bg-white rounded-xl shadow-sm p-8 mb-8">
          <h2 className="text-2xl font-semibold mb-4">Quick Start</h2>
          <p className="text-gray-600 mb-6">
            Add the following script tags to your HTML file's <code className="bg-gray-100 px-2 py-1 rounded">&lt;head&gt;</code> section:
          </p>

          <div className="relative mb-6">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-gray-700">Option 1: Using External Script</span>
              <button
                onClick={() => copyToClipboard(baseTrackingCode, 'base')}
                className="flex items-center gap-1 px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded transition-colors"
              >
                {copied === 'base' ? <CheckCircle2 className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                {copied === 'base' ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
              <pre className="whitespace-pre-wrap">{baseTrackingCode}</pre>
            </div>
          </div>

          <div className="relative">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-gray-700">Option 2: Self-Contained (No External File)</span>
              <button
                onClick={() => copyToClipboard(fullTrackingCode, 'full')}
                className="flex items-center gap-1 px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded transition-colors"
              >
                {copied === 'full' ? <CheckCircle2 className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                {copied === 'full' ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-xs overflow-x-auto max-h-80">
              <pre className="whitespace-pre-wrap">{fullTrackingCode}</pre>
            </div>
          </div>

          <div className="flex items-start gap-3 bg-blue-50 text-blue-800 p-4 rounded-lg mt-6">
            <AlertCircle className="h-5 w-5 mt-0.5" />
            <div>
              <p className="font-medium">Important Notes</p>
              <ul className="text-sm mt-1 list-disc list-inside space-y-1">
                <li>Replace <code className="bg-blue-100 px-1 rounded">YOUR_PROJECT_ID</code> with your actual project ID</li>
                <li>The rrweb library is required for session recording functionality</li>
                <li>Update <code className="bg-blue-100 px-1 rounded">localhost:3001</code> to your production API URL</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="bg-white rounded-xl shadow-sm p-8 mb-8">
          <h2 className="text-2xl font-semibold mb-6">Features</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Automatic Tracking</h3>
              <ul className="space-y-2 text-gray-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Page views
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Click events
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Session recording
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  User interactions
                </li>
              </ul>
            </div>
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Data Collection</h3>
              <ul className="space-y-2 text-gray-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Visitor information
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Screen resolution
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Referrer data
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Browser information
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Custom Events Section */}
        <section className="bg-white rounded-xl shadow-sm p-8 mb-8">
          <h2 className="text-2xl font-semibold mb-4">Custom Events</h2>
          <p className="text-gray-600 mb-4">
            Track custom events using the global <code className="bg-gray-100 px-2 py-1 rounded">trackEvent</code> function:
          </p>
          <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm mb-4">
            <pre>{`// Track a custom event
trackEvent('event_name', {
  // Optional custom data
  category: 'category',
  label: 'label',
  value: 123
});`}</pre>
          </div>

          <div className="mt-6 space-y-4">
            <h3 className="text-lg font-medium">Example Use Cases</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Form Submissions</h4>
                <pre className="text-sm text-gray-600">{`trackEvent('form_submit', {
  formId: 'contact',
  success: true
});`}</pre>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Feature Usage</h4>
                <pre className="text-sm text-gray-600">{`trackEvent('feature_used', {
  feature: 'search',
  query: 'example'
});`}</pre>
              </div>
            </div>
          </div>
        </section>

        {/* Privacy Section */}
        <section className="bg-white rounded-xl shadow-sm p-8">
          <h2 className="text-2xl font-semibold mb-4">Privacy & Performance</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-medium mb-4">Privacy Considerations</h3>
              <ul className="space-y-3 text-gray-600">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-1" />
                  <span>No personal information collected by default</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-1" />
                  <span>Anonymous visitor IDs</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-1" />
                  <span>Data stored on your own server</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-1" />
                  <span>No third-party data sharing</span>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-medium mb-4">Performance Optimizations</h3>
              <ul className="space-y-3 text-gray-600">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-1" />
                  <span>Efficient event batching</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-1" />
                  <span>Throttled mouse movement tracking</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-1" />
                  <span>Optimized scroll event handling</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-1" />
                  <span>Minimal network requests</span>
                </li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Documentation;