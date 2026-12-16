import React, { useState, useMemo } from 'react';
import { 
  FolderTree, 
  Plus, 
  BookOpen, 
  X, 
  Check, 
  Edit3, 
  Sparkles,
  FileText,
  Search,
  Blocks
} from 'lucide-react';

const BUILTIN_EXTENSIONS = [
  { key: 'minimap', name: 'Code Minimap', desc: 'Displays high-level overview of source code in Monaco.' },
  { key: 'wordWrap', name: 'Smart Word Wrap', desc: 'Wraps long lines neatly to fit editor width.' },
  { key: 'bracketPairs', name: 'Bracket Pair Guides', desc: 'Colorizes matching brackets and indentation guides.' },
  { key: 'stickyScroll', name: 'Sticky Scope Scroll', desc: 'Pins current function/class header at top of editor.' },
  { key: 'autoSave', name: 'Cloud & Local Auto-Save', desc: 'Automatically persists workspace edits to browser storage.' }
];

export default function FileSidebar({
  files,
  activeFileId,
  onSelectFile,
  onCreateFile,
  onCloseFile,
  onRenameFile,
  onOpenTemplates,
  isOpen,
  onToggleSidebar,
  isMobile = false,
  activeSidebarTab = 'explorer',
  onJumpToMatch,
  extensionsConfig = {},
  onToggleExtension
}) {
  const [editingFileId, setEditingFileId] = useState(null);
  const [renameText, setRenameText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results = [];
    for (const f of files) {
      const lines = (f.code || '').split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].toLowerCase().includes(q)) {
          results.push({
            fileId: f.id,
            fileName: f.name,
            line: i + 1,
            preview: lines[i].trim().slice(0, 72)
          });
          if (results.length >= 60) return results;
        }
      }
    }
    return results;
  }, [files, searchQuery]);

  const startRename = (file, e) => {
    e.stopPropagation();
    setEditingFileId(file.id);
    setRenameText(file.name);
  };

  const submitRename = (fileId) => {
    if (renameText.trim()) {
      onRenameFile(fileId, renameText.trim());
    }
    setEditingFileId(null);
  };

  const handleKeyDown = (fileId, e) => {
    if (e.key === 'Enter') {
      submitRename(fileId);
    } else if (e.key === 'Escape') {
      setEditingFileId(null);
    }
  };

  const getLanguageColor = (lang) => {
    switch (lang) {
      case 'python': return '#3572A5';
      case 'cpp': return '#f34b7d';
      case 'c': return '#555555';
      case 'java': return '#b07219';
      case 'javascript': return '#f1e05a';
      case 'html': return '#e34c26';
      default: return '#8b949e';
    }
  };

  const getLanguageBadge = (lang) => {
    switch (lang) {
      case 'python': return 'PY';
      case 'cpp': return 'C++';
      case 'c': return 'C';
      case 'java': return 'JV';
      case 'javascript': return 'JS';
      case 'html': return 'HT';
      default: return 'TXT';
    }
  };

  if (!isOpen) return null;

  if (activeSidebarTab === 'search') {
    return (
      <aside className="workspace-sidebar">
        <div className="sidebar-header">
          <div className="sidebar-title">
            <Search size={16} className="sidebar-folder-icon" />
            <span>Search Workspace</span>
          </div>
          {isMobile && (
            <button className="sidebar-tool-btn close-drawer-btn" onClick={onToggleSidebar} title="Close Drawer">
              <X size={16} />
            </button>
          )}
        </div>
        <div className="sidebar-search-box">
          <input
            type="text"
            className="sidebar-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search across all files..."
            aria-label="Search across all workspace files"
          />
        </div>
        <div className="sidebar-file-list">
          {!searchQuery.trim() ? (
            <div className="sidebar-empty-hint">Type a keyword to search across {files.length} workspace file(s).</div>
          ) : searchMatches.length === 0 ? (
            <div className="sidebar-empty-hint">No matches found for &ldquo;{searchQuery}&rdquo;.</div>
          ) : (
            searchMatches.map((m, i) => (
              <button
                key={`${m.fileId}_${m.line}_${i}`}
                type="button"
                className="sidebar-search-result"
                onClick={() => onJumpToMatch ? onJumpToMatch(m.fileId, m.line) : onSelectFile(m.fileId)}
              >
                <div className="search-res-head">
                  <strong>{m.fileName}</strong>
                  <span>Ln {m.line}</span>
                </div>
                <div className="search-res-preview">{m.preview || '(empty line)'}</div>
              </button>
            ))
          )}
        </div>
      </aside>
    );
  }

  if (activeSidebarTab === 'extensions') {
    return (
      <aside className="workspace-sidebar">
        <div className="sidebar-header">
          <div className="sidebar-title">
            <Blocks size={16} className="sidebar-folder-icon" />
            <span>Extensions</span>
          </div>
          {isMobile && (
            <button className="sidebar-tool-btn close-drawer-btn" onClick={onToggleSidebar} title="Close Drawer">
              <X size={16} />
            </button>
          )}
        </div>
        <div className="sidebar-file-list">
          {BUILTIN_EXTENSIONS.map((ext) => {
            const enabled = extensionsConfig[ext.key] !== false;
            return (
              <div key={ext.key} className="sidebar-ext-item">
                <div className="sidebar-ext-info">
                  <strong>{ext.name}</strong>
                  <p>{ext.desc}</p>
                </div>
                <button
                  type="button"
                  className={`sidebar-ext-toggle ${enabled ? 'enabled' : ''}`}
                  onClick={() => onToggleExtension?.(ext.key)}
                >
                  {enabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            );
          })}
        </div>
      </aside>
    );
  }

  return (
    <aside className="workspace-sidebar">
      {/* Sidebar Header */}
      <div className="sidebar-header">
        <div className="sidebar-title">
          <FolderTree size={16} className="sidebar-folder-icon" />
          <span>Workspace Files</span>
          <span className="file-count-badge">{files.length}</span>
        </div>

        <div className="sidebar-actions">
          <button
            className="sidebar-tool-btn"
            onClick={() => onCreateFile('file')}
            title="New Code File"
            id="sidebar-new-file-btn"
          >
            <Plus size={15} />
          </button>
          <button
            className="sidebar-tool-btn"
            onClick={onOpenTemplates}
            title="Algorithm & Template Library"
            id="sidebar-templates-btn"
          >
            <BookOpen size={15} />
          </button>
          {isMobile && (
            <button
              className="sidebar-tool-btn close-drawer-btn"
              onClick={onToggleSidebar}
              title="Close Drawer"
              id="sidebar-close-drawer-btn"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* File List */}
      <div className="sidebar-file-list">
        {files.map((file) => {
          const isActive = file.id === activeFileId;
          const isEditing = editingFileId === file.id;

          return (
            <div
              key={file.id}
              className={`sidebar-file-item ${isActive ? 'active' : ''}`}
              onClick={() => onSelectFile(file.id)}
              onDoubleClick={(e) => startRename(file, e)}
              title={`${file.name} (Double-click to rename)`}
            >
              <div className="file-item-left">
                <span 
                  className="file-type-pill" 
                  style={{ backgroundColor: `${getLanguageColor(file.language)}22`, color: getLanguageColor(file.language), borderColor: `${getLanguageColor(file.language)}55` }}
                >
                  {getLanguageBadge(file.language)}
                </span>

                {isEditing ? (
                  <div className="inline-rename-wrapper" onClick={e => e.stopPropagation()}>
                    <input
                      type="text"
                      className="inline-rename-input"
                      value={renameText}
                      onChange={e => setRenameText(e.target.value)}
                      onKeyDown={e => handleKeyDown(file.id, e)}
                      onBlur={() => submitRename(file.id)}
                      autoFocus
                    />
                    <button className="rename-confirm-btn" onClick={() => submitRename(file.id)}>
                      <Check size={12} />
                    </button>
                  </div>
                ) : (
                  <span className="file-item-name">{file.name}</span>
                )}
              </div>

              <div className="file-item-right">
                {file.isModified && <span className="unsaved-dot" title="Unsaved changes" />}

                {!isEditing && (
                  <div className="file-hover-actions">
                    <button
                      className="file-action-icon"
                      onClick={(e) => startRename(file, e)}
                      title="Rename file"
                    >
                      <Edit3 size={12} />
                    </button>
                    {files.length > 1 && (
                      <button
                        className="file-action-icon danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCloseFile(file.id);
                        }}
                        title="Close file"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Scratchpad & Algorithm CTA footer */}
      <div className="sidebar-footer">
        <button 
          className="sidebar-quick-btn" 
          onClick={() => onCreateFile('scratchpad')}
          title="Create a quick scratchpad session"
        >
          <FileText size={13} />
          <span>New Scratchpad</span>
        </button>
        <button 
          className="sidebar-quick-btn algo" 
          onClick={onOpenTemplates}
          title="Browse Curated Data Structures & Algorithms"
        >
          <Sparkles size={13} />
          <span>Templates Library</span>
        </button>
      </div>
    </aside>
  );
}
