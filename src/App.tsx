import React, { createContext, useContext, useState, useEffect } from 'react';
import Analytics from './pages/Analytics';
import Documentation from './pages/Documentation';
import Events from './pages/Events';
import Sessions from './pages/Sessions';
import Projects from './pages/Projects';
import { LayoutDashboard, FileText, List, Video, FolderOpen, ChevronDown } from 'lucide-react';

interface Project {
  id: string;
  name: string;
  domain: string;
  trackingId: string;
  createdAt: string;
}

interface ProjectContextType {
  selectedProject: Project | null;
  setSelectedProject: (project: Project | null) => void;
  projects: Project[];
  setProjects: (projects: Project[]) => void;
}

export const ProjectContext = createContext<ProjectContextType>({
  selectedProject: null,
  setSelectedProject: () => {},
  projects: [],
  setProjects: () => {}
});

export const useProject = () => useContext(ProjectContext);

function App() {
  const [currentPage, setCurrentPage] = useState<'analytics' | 'docs' | 'events' | 'sessions' | 'projects'>('projects');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);

  useEffect(() => {
    fetch('http://localhost:3001/api/projects')
      .then(res => res.json())
      .then(data => {
        setProjects(data.projects || []);
        const savedProjectId = localStorage.getItem('selectedProjectId');
        if (savedProjectId) {
          const found = (data.projects || []).find((p: Project) => p.id === savedProjectId);
          if (found) {
            setSelectedProject(found);
            setCurrentPage('analytics');
          }
        }
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (selectedProject) {
      localStorage.setItem('selectedProjectId', selectedProject.id);
    }
  }, [selectedProject]);

  return (
    <ProjectContext.Provider value={{ selectedProject, setSelectedProject, projects, setProjects }}>
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <div className="w-64 bg-gray-900 text-white p-4 flex flex-col">
          <h1 className="text-xl font-bold mb-6">Analytics Dashboard</h1>

          {/* Project Selector */}
          <div className="mb-6">
            <label className="text-xs text-gray-400 uppercase tracking-wider mb-1 block">Current Project</label>
            <div className="relative">
              <button
                onClick={() => setShowProjectDropdown(!showProjectDropdown)}
                className="w-full flex items-center justify-between px-3 py-2 bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors"
              >
                <span className="truncate">
                  {selectedProject ? selectedProject.name : 'Select a project'}
                </span>
                <ChevronDown className="h-4 w-4 flex-shrink-0" />
              </button>

              {showProjectDropdown && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-gray-800 rounded-lg shadow-lg z-50 max-h-60 overflow-y-auto">
                  <button
                    onClick={() => {
                      setSelectedProject(null);
                      setShowProjectDropdown(false);
                      setCurrentPage('projects');
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-gray-700 rounded-t-lg transition-colors"
                  >
                    <FolderOpen className="h-4 w-4 inline mr-2" />
                    Manage Projects
                  </button>
                  {projects.length > 0 && <div className="border-t border-gray-700" />}
                  {projects.map(project => (
                    <button
                      key={project.id}
                      onClick={() => {
                        setSelectedProject(project);
                        setShowProjectDropdown(false);
                        if (currentPage === 'projects') {
                          setCurrentPage('analytics');
                        }
                      }}
                      className={`w-full px-3 py-2 text-left hover:bg-gray-700 transition-colors ${
                        selectedProject?.id === project.id ? 'bg-indigo-600' : ''
                      }`}
                    >
                      {project.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Navigation */}
          <nav className="space-y-2 flex-1">
            <button
              onClick={() => setCurrentPage('projects')}
              className={`w-full flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                currentPage === 'projects' ? 'bg-indigo-600' : 'hover:bg-gray-800'
              }`}
            >
              <FolderOpen className="h-5 w-5" />
              <span>Projects</span>
            </button>
            <button
              onClick={() => setCurrentPage('analytics')}
              disabled={!selectedProject}
              className={`w-full flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                currentPage === 'analytics' ? 'bg-indigo-600' : 'hover:bg-gray-800'
              } ${!selectedProject ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <LayoutDashboard className="h-5 w-5" />
              <span>Dashboard</span>
            </button>
            <button
              onClick={() => setCurrentPage('events')}
              disabled={!selectedProject}
              className={`w-full flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                currentPage === 'events' ? 'bg-indigo-600' : 'hover:bg-gray-800'
              } ${!selectedProject ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <List className="h-5 w-5" />
              <span>Events</span>
            </button>
            <button
              onClick={() => setCurrentPage('sessions')}
              disabled={!selectedProject}
              className={`w-full flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                currentPage === 'sessions' ? 'bg-indigo-600' : 'hover:bg-gray-800'
              } ${!selectedProject ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <Video className="h-5 w-5" />
              <span>Sessions</span>
            </button>
            <button
              onClick={() => setCurrentPage('docs')}
              className={`w-full flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                currentPage === 'docs' ? 'bg-indigo-600' : 'hover:bg-gray-800'
              }`}
            >
              <FileText className="h-5 w-5" />
              <span>Documentation</span>
            </button>
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1">
          {currentPage === 'projects' ? <Projects /> :
           currentPage === 'analytics' ? <Analytics /> :
           currentPage === 'events' ? <Events /> :
           currentPage === 'sessions' ? <Sessions /> :
           <Documentation />}
        </div>
      </div>
    </ProjectContext.Provider>
  );
}

export default App;