import express from 'express';
import cors from 'cors';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Ensure data directories exist
const dataDir = path.join(__dirname, 'data');
const sessionDir = path.join(dataDir, 'session');
const projectsDir = path.join(dataDir, 'projects');

async function ensureDirectories() {
  try {
    await fs.mkdir(dataDir, { recursive: true });
    await fs.mkdir(sessionDir, { recursive: true });
    await fs.mkdir(projectsDir, { recursive: true });
  } catch (error) {
    console.error('Error creating directories:', error);
  }
}

// Initialize data files
async function initializeDataFiles() {
  try {
    const jsonFile = path.join(dataDir, 'data.json');
    const logFile = path.join(dataDir, 'events.txt');
    const projectsFile = path.join(dataDir, 'projects.json');

    // Check and create data.json if it doesn't exist
    try {
      await fs.access(jsonFile);
    } catch {
      await fs.writeFile(jsonFile, JSON.stringify({ events: [] }));
    }

    // Check and create events.txt if it doesn't exist
    try {
      await fs.access(logFile);
    } catch {
      await fs.writeFile(logFile, '');
    }

    // Check and create projects.json if it doesn't exist
    try {
      await fs.access(projectsFile);
    } catch {
      await fs.writeFile(projectsFile, JSON.stringify({ projects: [] }));
    }
  } catch (error) {
    console.error('Error initializing data files:', error);
  }
}

// Initialize everything
await ensureDirectories();
await initializeDataFiles();

// Helper function to read JSON file
async function readJsonFile(filePath) {
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    if (!content || content.trim() === '') {
      return null;
    }
    return JSON.parse(content);
  } catch (error) {
    console.error(`Error reading file ${filePath}:`, error);
    return null;
  }
}

// Helper function to write JSON file
async function writeJsonFile(filePath, data) {
  try {
    await fs.writeFile(filePath, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error(`Error writing file ${filePath}:`, error);
    return false;
  }
}

app.post('/api/events/track', async (req, res) => {
  try {
    const event = req.body;
    const logFile = path.join(dataDir, 'events.txt');
    const jsonFile = path.join(dataDir, 'data.json');
    
    // Append to text log
    await fs.appendFile(logFile, JSON.stringify(event) + '\n');
    
    // Update JSON file
    const jsonData = await readJsonFile(jsonFile) || { events: [] };
    jsonData.events.push(event);
    await writeJsonFile(jsonFile, jsonData);
    
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error saving event:', error);
    res.status(500).json({ error: 'Failed to save event', details: error.message });
  }
});

app.post('/api/session', async (req, res) => {
  try {
    const sessionData = req.body;
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `session_${timestamp}.json`;
    const filePath = path.join(sessionDir, fileName);

    // Save session data to a new file
    await writeJsonFile(filePath, {
      ...sessionData,
      timestamp: new Date().toISOString(),
      recordedAt: timestamp
    });

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error saving session:', error);
    res.status(500).json({ error: 'Failed to save session', details: error.message });
  }
});

app.get('/api/events', async (req, res) => {
  try {
    const jsonFile = path.join(dataDir, 'data.json');
    const jsonData = await readJsonFile(jsonFile) || { events: [] };
    res.json(jsonData);
  } catch (error) {
    console.error('Error reading events:', error);
    res.status(500).json({ error: 'Failed to read events', details: error.message });
  }
});

app.get('/api/sessions', async (req, res) => {
  try {
    const files = await fs.readdir(sessionDir);
    const sessions = await Promise.all(
      files
        .filter(file => file.endsWith('.json'))
        .map(async (file) => {
          const filePath = path.join(sessionDir, file);
          const session = await readJsonFile(filePath);
          return session;
        })
    );

    // Filter out any null sessions (from failed reads)
    const validSessions = sessions.filter(session => session !== null);
    
    // Sort sessions by timestamp, newest first
    validSessions.sort((a, b) => {
      return new Date(b.timestamp) - new Date(a.timestamp);
    });

    res.json({ sessions: validSessions });
  } catch (error) {
    console.error('Error reading sessions:', error);
    res.status(500).json({ error: 'Failed to read sessions', details: error.message });
  }
});

// Generate unique tracking ID
function generateTrackingId() {
  return crypto.randomBytes(12).toString('hex');
}

// ============ PROJECT MANAGEMENT ============

// Get all projects
app.get('/api/projects', async (req, res) => {
  try {
    const projectsFile = path.join(dataDir, 'projects.json');
    let projects = [];

    const data = await readJsonFile(projectsFile);
    if (data && Array.isArray(data.projects)) {
      projects = data.projects;
    }

    res.json({ projects });
  } catch (error) {
    console.error('Error reading projects:', error);
    res.status(500).json({ error: 'Failed to read projects', details: error.message });
  }
});

// Create a new project
app.post('/api/projects', async (req, res) => {
  try {
    const { name, domain } = req.body;

    console.log('Creating project with:', { name, domain });

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Project name is required' });
    }

    const projectsFile = path.join(dataDir, 'projects.json');

    // Ensure the file exists
    try {
      await fs.access(projectsFile);
    } catch {
      await fs.writeFile(projectsFile, JSON.stringify({ projects: [] }));
    }

    let projectsData = await readJsonFile(projectsFile);
    if (!projectsData || !projectsData.projects) {
      projectsData = { projects: [] };
    }

    const newProject = {
      id: crypto.randomUUID(),
      name: name.trim(),
      domain: domain ? domain.trim() : '',
      trackingId: generateTrackingId(),
      createdAt: new Date().toISOString()
    };

    console.log('New project:', newProject);

    projectsData.projects.push(newProject);
    const writeResult = await writeJsonFile(projectsFile, projectsData);

    if (!writeResult) {
      console.error('Failed to write projects file');
      return res.status(500).json({ error: 'Failed to write projects file' });
    }

    console.log('Project created successfully');
    res.status(201).json(newProject);
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({ error: 'Failed to create project', details: error.message });
  }
});

// Update a project
app.put('/api/projects/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, domain } = req.body;
    const projectsFile = path.join(dataDir, 'projects.json');

    let projectsData = await readJsonFile(projectsFile) || { projects: [] };
    const projectIndex = projectsData.projects.findIndex(p => p.id === id);

    if (projectIndex === -1) {
      return res.status(404).json({ error: 'Project not found' });
    }

    projectsData.projects[projectIndex] = {
      ...projectsData.projects[projectIndex],
      name: name || projectsData.projects[projectIndex].name,
      domain: domain !== undefined ? domain : projectsData.projects[projectIndex].domain,
      updatedAt: new Date().toISOString()
    };

    await writeJsonFile(projectsFile, projectsData);
    res.json(projectsData.projects[projectIndex]);
  } catch (error) {
    console.error('Error updating project:', error);
    res.status(500).json({ error: 'Failed to update project', details: error.message });
  }
});

// Delete a project and its data
app.delete('/api/projects/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const projectsFile = path.join(dataDir, 'projects.json');

    let projectsData = await readJsonFile(projectsFile) || { projects: [] };
    const projectIndex = projectsData.projects.findIndex(p => p.id === id);

    if (projectIndex === -1) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Remove project
    projectsData.projects.splice(projectIndex, 1);
    await writeJsonFile(projectsFile, projectsData);

    // Remove project events and sessions
    const eventsFile = path.join(projectsDir, `${id}_events.json`);
    const sessionsFile = path.join(projectsDir, `${id}_sessions.json`);

    try { await fs.unlink(eventsFile); } catch {}
    try { await fs.unlink(sessionsFile); } catch {}

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({ error: 'Failed to delete project', details: error.message });
  }
});

// Get a single project by ID
app.get('/api/projects/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const projectsFile = path.join(dataDir, 'projects.json');

    const projectsData = await readJsonFile(projectsFile) || { projects: [] };
    const project = projectsData.projects.find(p => p.id === id);

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json(project);
  } catch (error) {
    console.error('Error reading project:', error);
    res.status(500).json({ error: 'Failed to read project', details: error.message });
  }
});

// Get project by tracking ID (for tracking script)
app.get('/api/projects/tracking/:trackingId', async (req, res) => {
  try {
    const { trackingId } = req.params;
    const projectsFile = path.join(dataDir, 'projects.json');

    const projectsData = await readJsonFile(projectsFile) || { projects: [] };
    const project = projectsData.projects.find(p => p.trackingId === trackingId);

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json(project);
  } catch (error) {
    console.error('Error reading project by tracking ID:', error);
    res.status(500).json({ error: 'Failed to read project', details: error.message });
  }
});

// ============ PROJECT-SCOPED EVENTS ============

// Track event with project context
app.post('/api/:projectId/events/track', async (req, res) => {
  try {
    const { projectId } = req.params;
    const event = { ...req.body, projectId };
    const eventsFile = path.join(projectsDir, `${projectId}_events.json`);

    let eventsData = { events: [] };
    try {
      eventsData = await readJsonFile(eventsFile) || { events: [] };
    } catch {}

    eventsData.events.push(event);
    await writeJsonFile(eventsFile, eventsData);

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error saving event:', error);
    res.status(500).json({ error: 'Failed to save event', details: error.message });
  }
});

// Get events for a project
app.get('/api/:projectId/events', async (req, res) => {
  try {
    const { projectId } = req.params;
    const eventsFile = path.join(projectsDir, `${projectId}_events.json`);

    const eventsData = await readJsonFile(eventsFile) || { events: [] };
    res.json(eventsData);
  } catch (error) {
    console.error('Error reading events:', error);
    res.status(500).json({ error: 'Failed to read events', details: error.message });
  }
});

// ============ PROJECT-SCOPED SESSIONS ============

// Track session with project context
app.post('/api/:projectId/session', async (req, res) => {
  try {
    const { projectId } = req.params;
    const sessionData = req.body;

    const projectSessionDir = path.join(projectsDir, projectId, 'sessions');
    await fs.mkdir(projectSessionDir, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `session_${timestamp}.json`;
    const filePath = path.join(projectSessionDir, fileName);

    await writeJsonFile(filePath, {
      ...sessionData,
      projectId,
      timestamp: new Date().toISOString(),
      recordedAt: timestamp
    });

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error saving session:', error);
    res.status(500).json({ error: 'Failed to save session', details: error.message });
  }
});

// Get sessions for a project
app.get('/api/:projectId/sessions', async (req, res) => {
  try {
    const { projectId } = req.params;
    const projectSessionDir = path.join(projectsDir, projectId, 'sessions');

    let files = [];
    try {
      files = await fs.readdir(projectSessionDir);
    } catch {
      // Directory doesn't exist yet
      return res.json({ sessions: [] });
    }

    const sessions = await Promise.all(
      files
        .filter(file => file.endsWith('.json'))
        .map(async (file) => {
          const filePath = path.join(projectSessionDir, file);
          const session = await readJsonFile(filePath);
          return session;
        })
    );

    const validSessions = sessions.filter(session => session !== null);
    validSessions.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.json({ sessions: validSessions });
  } catch (error) {
    console.error('Error reading sessions:', error);
    res.status(500).json({ error: 'Failed to read sessions', details: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Analytics API server running on port ${PORT}`);
});