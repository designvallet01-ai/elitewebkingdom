import React from 'react';
import { 
  FolderTree, 
  FolderGit2, 
  Sparkles, 
  Search, 
  Keyboard, 
  Terminal,
  Blocks
} from 'lucide-react';

export default function ActivityBar({
  isSidebarOpen,
  activeSidebarTab = 'explorer',
  onSelectSidebarTab,
  onToggleSidebar,
  onOpenGit,
  onOpenAiHealer,
  onToggleAiSidebar,
  isAiSidebarOpen = false,
  onOpenCommandPalette,
  onOpenShortcuts,
  onOpenTerminal,
  hasError = false
}) {
  const handleTabClick = (tab) => {
    if (onSelectSidebarTab) {
      onSelectSidebarTab(tab);
    } else if (onToggleSidebar) {
      onToggleSidebar();
    }
  };

  return (
    <aside className="ide-activity-bar" aria-label="Activity Bar">
      <div className="activity-bar-top">
        {/* Explorer / File Tree */}
        <button
          type="button"
          className={`activity-icon-btn ${isSidebarOpen && activeSidebarTab === 'explorer' ? 'active' : ''}`}
          onClick={() => handleTabClick('explorer')}
          title="Explorer (Ctrl + B)"
          id="activity-btn-explorer"
          aria-label="Toggle File Explorer"
        >
          <FolderTree size={20} />
          {isSidebarOpen && activeSidebarTab === 'explorer' && <span className="active-indicator" />}
        </button>

        {/* Workspace Search */}
        <button
          type="button"
          className={`activity-icon-btn ${isSidebarOpen && activeSidebarTab === 'search' ? 'active' : ''}`}
          onClick={() => handleTabClick('search')}
          title="Search Across Files"
          id="activity-btn-search"
          aria-label="Search Workspace Files"
        >
          <Search size={20} />
          {isSidebarOpen && activeSidebarTab === 'search' && <span className="active-indicator" />}
        </button>

        {/* Source Control / Git */}
        <button
          type="button"
          className="activity-icon-btn"
          onClick={onOpenGit}
          title="Source Control (Ctrl + Shift + G)"
          id="activity-btn-git"
          aria-label="Source Control"
        >
          <FolderGit2 size={20} />
        </button>

        {/* Extensions Manager */}
        <button
          type="button"
          className={`activity-icon-btn ${isSidebarOpen && activeSidebarTab === 'extensions' ? 'active' : ''}`}
          onClick={() => handleTabClick('extensions')}
          title="Extensions & Editor Features"
          id="activity-btn-extensions"
          aria-label="Extensions Manager"
        >
          <Blocks size={20} />
          {isSidebarOpen && activeSidebarTab === 'extensions' && <span className="active-indicator" />}
        </button>

        {/* Terminal Console */}
        <button
          type="button"
          className="activity-icon-btn"
          onClick={onOpenTerminal}
          title="Terminal Console (Ctrl + `)"
          id="activity-btn-terminal"
          aria-label="Terminal Console"
        >
          <Terminal size={20} />
        </button>

        {/* Elite AI Developer Right Sidebar */}
        <button
          type="button"
          className={`activity-icon-btn ${isAiSidebarOpen ? 'active' : ''} ${hasError ? 'has-error' : ''}`}
          onClick={onToggleAiSidebar || onOpenAiHealer}
          title="Elite AI Developer Sidebar"
          id="activity-btn-ai"
          aria-label="Toggle Elite AI Developer"
        >
          <Sparkles size={20} />
          {hasError && <span className="activity-badge-dot" />}
        </button>
      </div>

      <div className="activity-bar-bottom">
        {/* Engine Status Indicator */}
        <div 
          className="activity-engine-indicator" 
          title="Cloud Runtime Matrix: Active"
        >
          <span className="engine-pulse-core" />
        </div>

        {/* Keyboard Shortcuts & Settings */}
        <button
          type="button"
          className="activity-icon-btn"
          onClick={onOpenShortcuts}
          title="Settings & Keyboard Shortcuts (Ctrl + /)"
          id="activity-btn-shortcuts"
          aria-label="Keyboard Shortcuts"
        >
          <Keyboard size={18} />
        </button>
      </div>
    </aside>
  );
}
