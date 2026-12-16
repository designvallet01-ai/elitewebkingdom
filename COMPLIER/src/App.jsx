import React, { useState, useEffect, useCallback, useRef, useMemo, lazy, Suspense } from 'react';
import Navbar from './components/Navbar';
import EditorPanel from './components/EditorPanel';
import ConsolePanel from './components/ConsolePanel';
import ProblemsPanel, { parseDiagnostics } from './components/ProblemsPanel';
import GraphicalView from './components/GraphicalView';
import WebPreview from './components/WebPreview';
import FileSidebar from './components/FileSidebar';
import MobileAccessoryBar from './components/MobileAccessoryBar';
import CollegeExamBanner from './components/CollegeExamBanner';
import SystemLockedOverlay from './components/SystemLockedOverlay';
import ActivityBar from './components/ActivityBar';
import StatusBar from './components/StatusBar';
import UserProfileModal from './components/UserProfileModal';
import { diagnoseAndHealError } from './services/aiErrorHealer';
import { executeInBrowserNode } from './services/clientNodeRunner';
import { evaluateSqlLocally } from './services/clientSqlRunner';
import { recordExecutionTelemetry } from './services/liveLeaderboardService';

// Lazy-load heavy modals and simulation panes to slash initial 4G mobile load
const AlgorithmModal = lazy(() => import('./components/AlgorithmModal'));
const AiExplainerModal = lazy(() => import('./components/AiExplainerModal'));
const CpTestCaseWorkbench = lazy(() => import('./components/CpTestCaseWorkbench'));
const MemoryArrayVisualizer = lazy(() => import('./components/MemoryArrayVisualizer'));
const RecursionVisualizer = lazy(() => import('./components/RecursionVisualizer'));
const CodeTranspilerModal = lazy(() => import('./components/CodeTranspilerModal'));
const LabReportModal = lazy(() => import('./components/LabReportModal'));
const CollegeModeModal = lazy(() => import('./components/CollegeModeModal'));
const CollegeAdminPortal = lazy(() => import('./components/CollegeAdminPortal'));
const ShareCodeModal = lazy(() => import('./components/ShareCodeModal'));
const CommandPaletteModal = lazy(() => import('./components/CommandPaletteModal'));
const AiErrorFixModal = lazy(() => import('./components/AiErrorFixModal'));
const GitControlModal = lazy(() => import('./components/GitControlModal'));
const LanguageMatrixModal = lazy(() => import('./components/LanguageMatrixModal'));
const UniversalJudgeModal = lazy(() => import('./components/UniversalJudgeModal'));
const SpeedCodingArenaModal = lazy(() => import('./components/SpeedCodingArenaModal'));
const LeaderboardBadgesModal = lazy(() => import('./components/LeaderboardBadgesModal'));
const FullStackWorkspaceModal = lazy(() => import('./components/FullStackWorkspaceModal'));
const EmbeddedMiniBrowser = lazy(() => import('./components/EmbeddedMiniBrowser'));
const EphemeralTerminalModal = lazy(() => import('./components/EphemeralTerminalModal'));
const AiOneClickDebuggerModal = lazy(() => import('./components/AiOneClickDebuggerModal'));
const ComplexityVisualizerModal = lazy(() => import('./components/ComplexityVisualizerModal'));
const ServerlessDeploymentModal = lazy(() => import('./components/ServerlessDeploymentModal'));
const AiSmartProctoringModal = lazy(() => import('./components/AiSmartProctoringModal'));
const BatchGradingModal = lazy(() => import('./components/BatchGradingModal'));
const AiDeveloperSidebar = lazy(() => import('./components/AiDeveloperSidebar'));
const VisualGuiPlotViewer = lazy(() => import('./components/VisualGuiPlotViewer'));
const XRayDryRunPanel = lazy(() => import('./components/XRayDryRunPanel'));
import { 
  initCompilerTelemetry, 
  updateTelemetryLanguage, 
  logCompilerRun, 
  getOrCreateUserName, 
  updateCompilerUserName,
  getUserProfile,
  isProfileRegistered
} from './services/compilerTelemetryService';
import { 
  subscribeToCollegeEvents, 
  broadcastMessage, 
  updateSystemStatus, 
  getCurrentMachineSystem,
  autoBindCurrentMachine
} from './services/collegeService';
import { detectLanguage } from './services/languageDetector';
import { transpileCode } from './services/transpilerEngine';
import { ALL_LANGUAGES, STARTER_TEMPLATES, EXTENSION_MAP, getLanguageById } from './services/languagesRegistry';
import { evaluateMatlabLocally } from './services/clientMatlabRunner';
import { evaluateJdbcLocally } from './services/clientJdbcRunner';
import { createLiveRoomId, joinLiveWorkspace } from './services/liveCollabService';
import { Terminal, GitFork, Globe, Code2, FolderTree, ShieldAlert, Lock, FlaskConical, Database, FileCheck2, GitCommit, Languages, Monitor, Cpu, ExternalLink, AlertCircle } from 'lucide-react';

const STORAGE_FILES_KEY = 'elite_ide_workspace_files_v2';
const STORAGE_ACTIVE_KEY = 'elite_ide_active_file_id_v2';
const STORAGE_SIDEBAR_KEY = 'elite_ide_sidebar_open_v2';

const DEFAULT_INITIAL_FILES = [
  {
    id: 'file-1',
    name: 'main.py',
    code: 'print("Hello from Python 3.12!")',
    language: 'python',
    isModified: false
  }
];

const unescapeStr = (str) => {
  if (!str) return '';
  return str
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\r/g, '\r')
    .replace(/\\"/g, '"')
    .replace(/\\'/g, "'");
};

const removeComments = (code, lang) => {
  if (!code) return '';
  let clean = code.replace(/\/\*[\s\S]*?\*\//g, ' ');
  clean = clean.replace(/\/\/.*$/gm, ' ');
  if (lang === 'python' || lang === 'py') {
    clean = clean.replace(/#.*$/gm, ' ');
  }
  return clean;
};

// Extract interactive input prompts (e.g. printf -> scanf, cin >>, input()) from code
export const extractPromptsFromCode = (code, lang) => {
  if (!code) return [];
  const cleanCode = removeComments(code, lang);
  const prompts = [];

  // 1. PYTHON
  if (lang === 'python' || lang === 'py') {
    const inputRegex = /input\s*\(\s*(?:(['"])([\s\S]*?)\1)?\s*\)/g;
    let match;
    let lastIndex = 0;
    while ((match = inputRegex.exec(cleanCode)) !== null) {
      if (match[2] !== undefined) {
        prompts.push(unescapeStr(match[2]));
      } else {
        const chunk = cleanCode.slice(lastIndex, match.index);
        const printRegex = /print\s*\(\s*(['"])([\s\S]*?)\1/g;
        let pMatch;
        let lastPrintStr = null;
        while ((pMatch = printRegex.exec(chunk)) !== null) {
          lastPrintStr = pMatch[2];
        }
        prompts.push(lastPrintStr ? unescapeStr(lastPrintStr) : '');
      }
      lastIndex = match.index + match[0].length;
    }
    return prompts;
  }

  // 2. C & C++
  if (lang === 'c' || lang === 'cpp') {
    const tokenRegex = /(?:\bscanf\s*\(\s*(['"])([\s\S]*?)\1)|(?:(?:std::)?cin\s*>>\s*([a-zA-Z0-9_]+(?:\s*>>\s*[a-zA-Z0-9_]+)*))|(?:(?:std::)?getline\s*\(\s*(?:std::)?cin\s*,\s*[a-zA-Z0-9_]+\s*\))|(?:\b(?:gets|fgets|getchar)\s*\()/g;
    let match;
    let lastIndex = 0;

    while ((match = tokenRegex.exec(cleanCode)) !== null) {
      const chunk = cleanCode.slice(lastIndex, match.index);
      const printRegex = /(?:(?:printf|puts)\s*\(\s*(['"])([\s\S]*?)\1)|(?:(?:std::)?cout\s*<<(?:\s*(?:std::)?(?:endl|\"[^\"]*\"|'[^']*')\s*<<)*\s*(['"])([\s\S]*?)\3)/g;
      let pMatch;
      let lastPrompt = null;
      while ((pMatch = printRegex.exec(chunk)) !== null) {
        lastPrompt = pMatch[2] !== undefined ? pMatch[2] : pMatch[4];
      }

      const promptStr = lastPrompt ? unescapeStr(lastPrompt).replace(/^[\r\n]+/, '') : '';

      let inputCount = 1;
      if (match[2] !== undefined) {
        const fmt = match[2].replace(/%%/g, '');
        const specifiers = (fmt.match(/%(\*?[0-9]*[a-zA-Z\[\]^]+)/g) || []).length;
        inputCount = specifiers > 0 ? specifiers : 1;
      } else if (match[3] !== undefined) {
        const chained = (match[3].match(/>>/g) || []).length;
        inputCount = chained + 1;
      }

      for (let i = 0; i < inputCount; i++) {
        prompts.push(i === 0 ? promptStr : '');
      }

      lastIndex = match.index + match[0].length;
    }
    return prompts;
  }

  // 3. JAVA
  if (lang === 'java') {
    const javaInputRegex = /(?:[a-zA-Z0-9_]+\s*\.\s*(?:nextLine|nextInt|nextDouble|nextFloat|nextLong|nextShort|nextByte|nextBoolean|next)\s*\()|(?:\breadLine\s*\()/g;
    let match;
    let lastIndex = 0;

    while ((match = javaInputRegex.exec(cleanCode)) !== null) {
      const chunk = cleanCode.slice(lastIndex, match.index);
      const printRegex = /System\s*\.\s*out\s*\.\s*print(?:ln)?\s*\(\s*(['"])([\s\S]*?)\1/g;
      let pMatch;
      let lastPrompt = null;
      while ((pMatch = printRegex.exec(chunk)) !== null) {
        lastPrompt = pMatch[2];
      }

      const promptStr = lastPrompt ? unescapeStr(lastPrompt).replace(/^[\r\n]+/, '') : '';
      prompts.push(promptStr);
      lastIndex = match.index + match[0].length;
    }
    return prompts;
  }

  return prompts;
};

export default function App() {
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 768);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [mobileActiveTab, setMobileActiveTab] = useState('editor'); // 'editor' | 'terminal' | 'graphical' | 'preview'

  // Multi-file workspace state with local storage fallback
  const [files, setFiles] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_FILES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Failed to load workspace files from storage:', e);
    }
    return DEFAULT_INITIAL_FILES;
  });

  const [activeFileId, setActiveFileId] = useState(() => {
    try {
      const savedId = localStorage.getItem(STORAGE_ACTIVE_KEY);
      if (savedId) return savedId;
    } catch (e) {}
    return 'file-1';
  });

  const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
    try {
      if (typeof window !== 'undefined' && window.innerWidth <= 768) return false;
      const saved = localStorage.getItem(STORAGE_SIDEBAR_KEY);
      if (saved !== null) return saved === 'true';
    } catch (e) {}
    return true;
  });

  const [isEmbedMode] = useState(() => {
    try { return new URLSearchParams(window.location.search).get('embed') === '1'; } catch { return false; }
  });
  const [isAlgorithmModalOpen, setIsAlgorithmModalOpen] = useState(false);
  const [userProfile, setUserProfile] = useState(() => getUserProfile());
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('embed') === '1') return false;
    const existing = getUserProfile();
    return !isProfileRegistered(existing);
  });
  const [isRunning, setIsRunning] = useState(false);
  const [terminalEntries, setTerminalEntries] = useState([]);
  const [lastStats, setLastStats] = useState(null);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('elite_ide_theme') === 'light' ? 'light' : 'vs-dark';
    } catch {
      return 'vs-dark';
    }
  });
  const [activeSidebarTab, setActiveSidebarTab] = useState('explorer');
  const [isAiSidebarOpen, setIsAiSidebarOpen] = useState(false);
  const [selectedEditorCode, setSelectedEditorCode] = useState('');
  const [executionHistory, setExecutionHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('elite_ide_exec_history_v2') || '[]');
    } catch {
      return [];
    }
  });
  const [extensionsConfig, setExtensionsConfig] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('elite_ide_extensions_v2') || '{}');
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('elite_ide_theme', theme);
    } catch (e) {}
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem('elite_ide_extensions_v2', JSON.stringify(extensionsConfig));
    } catch (e) {}
  }, [extensionsConfig]);

  useEffect(() => {
    if (!lastStats) return;
    const entry = {
      id: Date.now(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      fileName: activeFile?.name || 'main',
      language: activeLanguage,
      status: lastStats.status || (lastStats.code === 0 ? 'SUCCESS' : 'ERROR'),
      code: lastStats.code ?? 0,
      executionTime: lastStats.executionTime ?? null,
      runner: lastStats.runner || 'Elite Runtime',
      snapshot: activeFile?.code || ''
    };
    setExecutionHistory((prev) => {
      const next = [entry, ...prev].slice(0, 30);
      try { localStorage.setItem('elite_ide_exec_history_v2', JSON.stringify(next)); } catch {}
      return next;
    });
  }, [lastStats]);

  // Enforce profile registration gate on launch: keep open until validly registered (skipped only in ?embed=1 widget)
  useEffect(() => {
    if (!isEmbedMode && !isProfileRegistered(userProfile)) {
      setIsProfileModalOpen(true);
    }
  }, [userProfile, isEmbedMode]);
  const [fontSize, setFontSize] = useState(14);
  const [rightPaneView, setRightPaneView] = useState('console'); // 'console' | 'graphical' | 'preview'
  const [selectedLine, setSelectedLine] = useState(null);
  const [manualLanguage, setManualLanguage] = useState('auto'); // 'auto' | 'python' | 'cpp' | 'c' | 'java' | 'javascript' | 'html'
  
  // College Exam Lockdown Mode State (Desktop Only)
  const [isCollegeMode, setIsCollegeMode] = useState(() => {
    try {
      if (typeof window !== 'undefined' && window.innerWidth <= 768) return false;
      return localStorage.getItem('elite_college_exam_active') === 'true';
    } catch (e) {
      return false;
    }
  });
  const [collegePin, setCollegePin] = useState(() => {
    try {
      return localStorage.getItem('elite_college_exam_pin') || '1234';
    } catch (e) {
      return '1234';
    }
  });
  const [collegeStudentInfo, setCollegeStudentInfo] = useState(() => {
    try {
      const saved = localStorage.getItem('elite_college_exam_info');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return { examName: 'College Lab Exam', studentRoll: '', studentName: '' };
  });
  const [collegeViolations, setCollegeViolations] = useState(0);
  const [collegeStartTime, setCollegeStartTime] = useState(() => {
    try {
      const saved = localStorage.getItem('elite_college_exam_info');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.startTime) return parsed.startTime;
      }
    } catch (e) {}
    return null;
  });
  const [collegeModalState, setCollegeModalState] = useState({ isOpen: false, mode: 'setup' });
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [isLabReportModalOpen, setIsLabReportModalOpen] = useState(false);
  const [isTranspilerModalOpen, setIsTranspilerModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isGitModalOpen, setIsGitModalOpen] = useState(false);
  const [isAiHealerModalOpen, setIsAiHealerModalOpen] = useState(false);
  const [isLanguageModalOpen, setIsLanguageModalOpen] = useState(false);
  const [isUniversalJudgeOpen, setIsUniversalJudgeOpen] = useState(false);
  const [isSpeedArenaOpen, setIsSpeedArenaOpen] = useState(false);
  const [isLeaderboardBadgesOpen, setIsLeaderboardBadgesOpen] = useState(false);
  const [isFullStackWorkspaceOpen, setIsFullStackWorkspaceOpen] = useState(false);
  const [isEphemeralTerminalOpen, setIsEphemeralTerminalOpen] = useState(false);
  const [isComplexityVisualizerOpen, setIsComplexityVisualizerOpen] = useState(false);
  const [isServerlessDeployOpen, setIsServerlessDeployOpen] = useState(false);
  const [isSmartProctoringOpen, setIsSmartProctoringOpen] = useState(false);
  const [isBatchGradingOpen, setIsBatchGradingOpen] = useState(false);
  const [aiHealingData, setAiHealingData] = useState(null);
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });
  
  // URL routing helper for /compilercollegeadmin
  const checkIsCollegeAdminUrl = () => {
    if (typeof window === 'undefined') return false;
    const path = window.location.pathname.toLowerCase().replace(/\/+$/, '');
    const search = window.location.search.toLowerCase();
    return (
      path.endsWith('compilercollegeadmin') ||
      path.includes('compilercollegeadmin') ||
      search.includes('portal=college-admin')
    );
  };

  const [isCollegeAdminPortalOpen, setIsCollegeAdminPortalOpen] = useState(checkIsCollegeAdminUrl);

  // Dedicated Kiosk Lock State (Activated when locked by admin, shows PIN input + Accept button ONLY)
  const [isSystemLocked, setIsSystemLocked] = useState(() => {
    try {
      return localStorage.getItem('elite_system_locked_active') === 'true';
    } catch (e) {
      return false;
    }
  });

  const [isFullscreenActive, setIsFullscreenActive] = useState(() => {
    return typeof document !== 'undefined' ? !!document.fullscreenElement : false;
  });
  
  // Stdin & Inline Terminal Interactive Input State (start empty so interactive terminal mode works out of the box)
  const [currentStdin, setCurrentStdin] = useState('');
  const [awaitingPrompt, setAwaitingPrompt] = useState(null);

  const editorInstanceRef = useRef(null);
  const monacoInstanceRef = useRef(null);
  const errorFlashDecorationsRef = useRef([]);
  const wsRef = useRef(null);
  const lastRunTimeRef = useRef(0);
  const panesContainerRef = useRef(null);

  // Live Collaborative Workspace State (Real-time co-editing via Share link)
  const [liveRoomId, setLiveRoomId] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get('live') || null;
    } catch {
      return null;
    }
  });
  const [liveStatus, setLiveStatus] = useState('idle');
  const [livePeers, setLivePeers] = useState([]);
  const [remoteCursorsMap, setRemoteCursorsMap] = useState({});
  const liveControllerRef = useRef(null);
  const isApplyingRemoteRef = useRef(false);
  const latestLiveBufferRef = useRef({ code: '', language: 'python', fileName: 'main.py' });
  const activeFileIdRef = useRef(activeFileId);
  activeFileIdRef.current = activeFileId;
  const manualLanguageRef = useRef(manualLanguage);
  manualLanguageRef.current = manualLanguage;

  const [editorSplitPct, setEditorSplitPct] = useState(() => {
    try {
      const saved = parseFloat(localStorage.getItem('elite_ide_split_pct_v1'));
      if (!Number.isNaN(saved) && saved >= 28 && saved <= 72) return saved;
    } catch (e) {}
    return 50;
  });
  const [isResizingSplit, setIsResizingSplit] = useState(false);

  const handleSplitPointerDown = useCallback((e) => {
    if (isMobile || !panesContainerRef.current) return;
    e.preventDefault();
    setIsResizingSplit(true);

    const onPointerMove = (moveEvent) => {
      if (!panesContainerRef.current) return;
      const rect = panesContainerRef.current.getBoundingClientRect();
      if (!rect.width) return;
      const rawPct = ((moveEvent.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.min(72, Math.max(28, rawPct));
      setEditorSplitPct(Math.round(clamped * 10) / 10);
    };

    const onPointerUp = () => {
      setIsResizingSplit(false);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  }, [isMobile]);

  useEffect(() => {
    try {
      localStorage.setItem('elite_ide_split_pct_v1', String(editorSplitPct));
    } catch (e) {}
  }, [editorSplitPct]);

  // Mobile viewport & iOS Safari visualViewport keyboard synchronization
  const wasMobileRef = useRef(typeof window !== 'undefined' && window.innerWidth <= 768);
  useEffect(() => {
    const syncViewportMetrics = () => {
      const mobile = window.innerWidth <= 768;
      if (mobile !== wasMobileRef.current) {
        wasMobileRef.current = mobile;
        if (mobile) {
          setIsSidebarOpen(false);
        }
      }
      setIsMobile(mobile);

      const vv = window.visualViewport;
      if (vv && (mobile || window.innerWidth <= 1024)) {
        document.documentElement.style.setProperty('--app-height', `${Math.round(vv.height)}px`);
        const keyboardVisible = mobile && (window.innerHeight - vv.height > 140);
        setIsKeyboardOpen(keyboardVisible);
        if (window.scrollY !== 0 || window.scrollX !== 0) {
          window.scrollTo(0, 0);
        }
      } else {
        document.documentElement.style.removeProperty('--app-height');
        setIsKeyboardOpen(false);
      }

      if (editorInstanceRef.current) {
        editorInstanceRef.current.layout();
      }
    };

    syncViewportMetrics();
    window.addEventListener('resize', syncViewportMetrics);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncViewportMetrics);
      window.visualViewport.addEventListener('scroll', syncViewportMetrics);
    }
    return () => {
      window.removeEventListener('resize', syncViewportMetrics);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', syncViewportMetrics);
        window.visualViewport.removeEventListener('scroll', syncViewportMetrics);
      }
    };
  }, []);

  // When switching views on mobile, trigger Monaco layout recalculation
  useEffect(() => {
    if (mobileActiveTab === 'editor' && editorInstanceRef.current) {
      const t = setTimeout(() => {
        editorInstanceRef.current?.layout();
      }, 60);
      return () => clearTimeout(t);
    }
  }, [mobileActiveTab]);

  // Smooth inertial mouse-wheel & mouse-drag horizontal scrolling across IDE tab/toolbar strips
  useEffect(() => {
    const HORIZONTAL_BAR_SELECTOR = [
      '[data-hscroll="true"]',
      '.view-mode-tabs',
      '.editor-tabs-container',
      '.graphical-subtabs-bar',
      '.graphical-actions-bar',
      '.mobile-view-tabs',
      '.accessory-scroll-container',
      '.oj-tabs-bar',
      '.algo-category-tabs',
      '.lang-matrix-categories'
    ].join(',');

    const animMap = new WeakMap();

    const stopAnim = (el) => {
      const state = animMap.get(el);
      if (state?.rafId) {
        cancelAnimationFrame(state.rafId);
        state.rafId = 0;
      }
      if (state) state.target = el.scrollLeft;
    };

    const findScrollableBar = (target) => {
      if (!target || typeof target.closest !== 'function') return null;
      if (target.closest('.svg-viewport-wrapper, .monaco-editor, textarea, input[type="range"]')) return null;

      let el = target.closest(HORIZONTAL_BAR_SELECTOR);
      if (!el) {
        let cur = target;
        while (cur && cur !== document.body && cur !== document.documentElement) {
          const style = window.getComputedStyle(cur);
          const canScrollX = (style.overflowX === 'auto' || style.overflowX === 'scroll') && cur.scrollWidth > cur.clientWidth + 2;
          const canScrollY = (style.overflowY === 'auto' || style.overflowY === 'scroll') && cur.scrollHeight > cur.clientHeight + 2;
          if (canScrollX && !canScrollY) {
            el = cur;
            break;
          }
          cur = cur.parentElement;
        }
      }
      if (!el || el.scrollWidth <= el.clientWidth + 1) return null;
      return el;
    };

    const animateTo = (el, nextTarget) => {
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      const clampedTarget = Math.min(maxScroll, Math.max(0, nextTarget));
      let state = animMap.get(el);
      if (!state) {
        state = { target: el.scrollLeft, rafId: 0 };
        animMap.set(el, state);
      }
      state.target = clampedTarget;

      if (state.rafId) return;

      const step = () => {
        const diff = state.target - el.scrollLeft;
        if (Math.abs(diff) < 0.6) {
          el.scrollLeft = state.target;
          state.rafId = 0;
          return;
        }
        el.scrollLeft += diff * 0.22;
        state.rafId = requestAnimationFrame(step);
      };
      state.rafId = requestAnimationFrame(step);
    };

    const handleWheelToHorizontal = (e) => {
      if (e.defaultPrevented) return;
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || e.deltaY === 0) return;
      const el = findScrollableBar(e.target);
      if (!el) return;

      const rawDelta = e.deltaMode === 1
        ? e.deltaY * 32
        : e.deltaMode === 2
        ? e.deltaY * el.clientWidth
        : e.deltaY;

      e.preventDefault();
      const existing = animMap.get(el);
      const base = existing?.rafId ? existing.target : el.scrollLeft;
      animateTo(el, base + rawDelta * 1.1);
    };

    let dragState = null;

    const handlePointerDown = (e) => {
      const el = findScrollableBar(e.target);
      if (!el) return;
      stopAnim(el);

      if (e.pointerType === 'touch') return;
      if (e.button !== 0 || e.target.closest('input, select, textarea')) return;

      dragState = {
        el,
        startX: e.clientX,
        startScrollLeft: el.scrollLeft,
        lastX: e.clientX,
        velocity: 0,
        lastTime: performance.now(),
        dragging: false
      };
    };

    const handlePointerMove = (e) => {
      if (!dragState) return;
      const dx = e.clientX - dragState.startX;
      if (!dragState.dragging && Math.abs(dx) > 6) {
        dragState.dragging = true;
        dragState.el.classList.add('is-hdragging');
      }
      if (!dragState.dragging) return;

      const now = performance.now();
      const dt = Math.max(1, now - dragState.lastTime);
      dragState.velocity = (dragState.lastX - e.clientX) / dt;
      dragState.lastX = e.clientX;
      dragState.lastTime = now;

      dragState.el.scrollLeft = dragState.startScrollLeft - dx;
    };

    const handlePointerUp = () => {
      if (!dragState) return;
      const { el, dragging, velocity } = dragState;
      dragState = null;
      el.classList.remove('is-hdragging');
      if (dragging) {
        const preventClickOnce = (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
        };
        el.addEventListener('click', preventClickOnce, { capture: true, once: true });
        setTimeout(() => el.removeEventListener('click', preventClickOnce, { capture: true }), 80);

        if (Math.abs(velocity) > 0.08) {
          animateTo(el, el.scrollLeft + velocity * 140);
        }
      }
    };

    const handleTouchStart = (e) => {
      const el = findScrollableBar(e.target);
      if (el) stopAnim(el);
    };

    document.addEventListener('wheel', handleWheelToHorizontal, { passive: false });
    document.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    window.addEventListener('pointercancel', handlePointerUp, { passive: true });
    document.addEventListener('touchstart', handleTouchStart, { passive: true });

    return () => {
      document.removeEventListener('wheel', handleWheelToHorizontal);
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      document.removeEventListener('touchstart', handleTouchStart);
    };
  }, []);

  // Active file resolution
  const activeFile = useMemo(() => {
    return files.find(f => f.id === activeFileId) || files[0] || DEFAULT_INITIAL_FILES[0];
  }, [files, activeFileId]);

  // Diagnostics & problems count for right pane tab bar
  const diagnosticsCount = useMemo(() => {
    const diags = parseDiagnostics(terminalEntries, activeFile);
    if (diags.length > 0) return diags.length;
    if (lastStats && lastStats.code !== 0) return 1;
    return 0;
  }, [terminalEntries, activeFile, lastStats]);

  // Auto-sync files on mount: if code is empty, populate starter template; if code has detectable language, sync extension
  useEffect(() => {
    setFiles(prev => {
      let changed = false;
      const updated = prev.map(f => {
        let code = f.code;
        if (!code || !code.trim()) {
          changed = true;
          code = STARTER_TEMPLATES[f.language] || STARTER_TEMPLATES.python;
          return { ...f, code };
        }
        const det = detectLanguage(code, f.language);
        if (det.detected && det.extension) {
          const parts = f.name.split('.');
          const base = parts.length > 1 ? parts.slice(0, -1).join('.') : parts[0];
          const properBase = (det.language === 'java' && base.toLowerCase() === 'main') ? 'Main' : base;
          const newName = `${properBase}.${det.extension}`;
          if (newName !== f.name || det.language !== f.language) {
            changed = true;
            return { ...f, name: newName, language: det.language };
          }
        }
        return f;
      });
      return changed ? updated : prev;
    });
  }, []);

  // Decode and load shared code from URL permalink (?share=..., ?code=..., ?live=...)
  useEffect(() => {
    const loadSharedFromUrl = async () => {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const shareId = urlParams.get('share');
        const sharedCodeEnc = urlParams.get('code');
        const sharedLang = urlParams.get('lang');
        const sharedName = urlParams.get('name');
        const liveParam = urlParams.get('live');

        const loadDecodedPayload = (decodedCode, langHint, nameHint) => {
          if (!decodedCode) return;
          const lang = langHint || detectLanguage(decodedCode).language || 'python';
          const extMap = { python: 'py', cpp: 'cpp', c: 'c', java: 'java', jdbc: 'java', javascript: 'js', rust: 'rs', go: 'go', sql: 'sql', html: 'html' };
          const ext = extMap[lang] || 'txt';
          const fileName = nameHint || `shared_${Math.random().toString(36).substring(4, 8)}.${ext}`;
          const newFileId = 'file-shared-' + Date.now();

          setFiles(prev => {
            // Deduplicate if exact same file name & code already exists
            const existing = prev.find(f => f.name === fileName && f.code === decodedCode);
            if (existing) {
              setActiveFileId(existing.id);
              return prev;
            }
            const newFile = {
              id: newFileId,
              name: fileName,
              code: decodedCode,
              language: lang,
              isModified: false
            };
            const filtered = prev.filter((f) => {
              if (liveParam) {
                return Boolean(f.isModified) && f.name !== fileName;
              }
              return !(prev.length === 1 && !f.isModified && f.name === fileName);
            });
            setActiveFileId(newFileId);
            return [newFile, ...filtered];
          });
          setManualLanguage(lang);

          setTerminalEntries([
            {
              type: 'system',
              text: liveParam
                ? `🌐 [Live Workspace Joined]: Connected to room "${liveParam}" (${fileName}). Real-time co-editing is active!\n`
                : `✨ [Shared Code Loaded]: Loaded "${fileName}" (${lang.toUpperCase()}) from shared permalink.\nClick Run Code to execute!\n`
            }
          ]);
        };

        if (shareId) {
          // 1. Check local cache first
          try {
            const cached = localStorage.getItem(`ewk_share_${shareId}`);
            if (cached) {
              const parsed = JSON.parse(cached);
              if (parsed?.code) {
                loadDecodedPayload(parsed.code, parsed.language || sharedLang, parsed.fileName || sharedName);
                return;
              }
            }
          } catch (e) {}
          // 2. Fetch from Supabase
          if (supabase) {
            try {
              const { data } = await supabase.from('leads').select('message').eq('id', shareId).limit(1);
              if (data && data[0]?.message) {
                const parsed = JSON.parse(data[0].message);
                if (parsed?.code) {
                  loadDecodedPayload(parsed.code, parsed.language || sharedLang, parsed.fileName || sharedName);
                  return;
                }
              }
            } catch (e) {}
          }
        }

        if (sharedCodeEnc) {
          let decodedCode = '';
          const normB64 = sharedCodeEnc.replace(/ /g, '+').replace(/-/g, '+').replace(/_/g, '/');
          const padded = normB64 + '='.repeat((4 - (normB64.length % 4)) % 4);
          try {
            decodedCode = decodeURIComponent(atob(padded));
          } catch (e) {
            decodedCode = atob(padded);
          }
          loadDecodedPayload(decodedCode, sharedLang, sharedName);
        } else if (liveParam) {
          const lang = sharedLang || 'python';
          const fileName = sharedName || 'main.py';
          const newFileId = 'file-live-' + Date.now();
          setFiles(prev => [
            { id: newFileId, name: fileName, code: STARTER_TEMPLATES[lang] || '', language: lang, isModified: false },
            ...prev.filter((f) => Boolean(f.isModified) && f.name !== fileName)
          ]);
          setActiveFileId(newFileId);
          setManualLanguage(lang);
          setTerminalEntries([
            { type: 'system', text: `🌐 [Live Workspace Joined]: Connecting to room "${liveParam}" and syncing latest buffer...\n` }
          ]);
        } else if (sharedLang && STARTER_TEMPLATES[sharedLang]) {
          const lang = sharedLang;
          const langInfo = getLanguageById(lang);
          const ext = (langInfo?.extension || 'txt').replace(/^\./, '');
          const fileName = sharedName || `${lang === 'java' ? 'Main' : 'main'}.${ext}`;
          const newFileId = 'file-lang-' + Date.now();
          setFiles(prev => [
            { id: newFileId, name: fileName, code: STARTER_TEMPLATES[lang], language: lang, isModified: false },
            ...prev.filter((f) => Boolean(f.isModified) && f.name !== fileName)
          ]);
          setActiveFileId(newFileId);
          setManualLanguage(lang);
        }
      } catch (err) {
        console.warn('Shared link parser error:', err);
      }
    };
    loadSharedFromUrl();
  }, []);


  // Persist files in local storage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FILES_KEY, JSON.stringify(files));
    } catch (e) {
      console.warn('Failed to persist files:', e);
    }
  }, [files]);

  // Persist active file ID
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVE_KEY, activeFileId);
    } catch (e) {}
  }, [activeFileId]);

  // Persist sidebar state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SIDEBAR_KEY, String(isSidebarOpen));
    } catch (e) {}
  }, [isSidebarOpen]);

  // Language detection: real-time automatic detection from code with manual override option
  const detectedLangInfo = useMemo(() => {
    const contentDetection = detectLanguage(activeFile.code);
    const parts = (activeFile.name || '').split('.');
    const ext = parts.length > 1 ? parts.pop().toLowerCase() : '';

    // If user explicitly selected a language from the dropdown
    if (manualLanguage !== 'auto') {
      const selected = getLanguageById(manualLanguage);
      return {
        language: selected.id,
        name: selected.name,
        extension: selected.extension,
        monaco: selected.monaco || 'plaintext',
        filename: activeFile.name,
        detected: true,
        isManual: true
      };
    }

    // Auto-detection mode:
    // 1. If code has content and syntax markers match a language with confidence, use it!
    if (contentDetection.detected) {
      return {
        ...contentDetection,
        filename: activeFile.name,
        isManual: false
      };
    }

    // 2. Fallback to file extension if recognized in registry
    if (ext) {
      const extMatch = ALL_LANGUAGES.find(l => l.extension.toLowerCase() === ext);
      if (extMatch) {
        return {
          language: extMatch.id,
          name: extMatch.name,
          extension: extMatch.extension,
          monaco: extMatch.monaco || 'plaintext',
          filename: activeFile.name,
          detected: false,
          isManual: false
        };
      }
    }

    // 3. Fallback default
    return {
      ...contentDetection,
      filename: activeFile.name,
      isManual: false
    };
  }, [activeFile.name, activeFile.code, manualLanguage]);

  const activeLanguage = detectedLangInfo.language;

  latestLiveBufferRef.current = {
    code: activeFile.code,
    language: activeLanguage,
    fileName: activeFile.name
  };

  // Connect & synchronize Live Collaborative Workspace when liveRoomId is active
  useEffect(() => {
    if (!liveRoomId) {
      if (liveControllerRef.current) {
        liveControllerRef.current.leave();
        liveControllerRef.current = null;
      }
      setLiveStatus('idle');
      setLivePeers([]);
      setRemoteCursorsMap({});
      return;
    }

    const applyMinimalMonacoPatch = (targetCode) => {
      const editor = editorInstanceRef.current;
      const model = editor?.getModel?.();
      if (!editor || !model) return;
      const current = model.getValue();
      if (current === targetCode) return;

      let prefixLen = 0;
      const minLen = Math.min(current.length, targetCode.length);
      while (prefixLen < minLen && current.charCodeAt(prefixLen) === targetCode.charCodeAt(prefixLen)) {
        prefixLen++;
      }

      let currentEnd = current.length;
      let targetEnd = targetCode.length;
      while (
        currentEnd > prefixLen &&
        targetEnd > prefixLen &&
        current.charCodeAt(currentEnd - 1) === targetCode.charCodeAt(targetEnd - 1)
      ) {
        currentEnd--;
        targetEnd--;
      }

      const startPos = model.getPositionAt(prefixLen);
      const endPos = model.getPositionAt(currentEnd);
      const prevSelections = editor.getSelections();

      model.pushEditOperations(
        prevSelections || [],
        [{
          range: {
            startLineNumber: startPos.lineNumber,
            startColumn: startPos.column,
            endLineNumber: endPos.lineNumber,
            endColumn: endPos.column
          },
          text: targetCode.slice(prefixLen, targetEnd),
          forceMoveMarkers: true
        }],
        () => prevSelections
      );
    };

    const controller = joinLiveWorkspace({
      roomId: liveRoomId,
      userName: userProfile?.name || getOrCreateUserName(),
      onStatusChange: (status) => setLiveStatus(status),
      onPeersChange: (peers) => {
        setLivePeers(peers);
        setRemoteCursorsMap((prev) => {
          const activeIds = new Set(peers.filter(p => !p.isSelf).map(p => p.clientId));
          const next = {};
          Object.entries(prev).forEach(([id, c]) => {
            if (activeIds.has(id)) next[id] = c;
          });
          return next;
        });
      },
      onRemoteCursor: (cursorData) => {
        if (!cursorData?.clientId) return;
        setRemoteCursorsMap((prev) => {
          if (cursorData.remove) {
            const copy = { ...prev };
            delete copy[cursorData.clientId];
            return copy;
          }
          return { ...prev, [cursorData.clientId]: cursorData };
        });
      },
      onSyncRequest: () => {
        controller.broadcastSyncState(latestLiveBufferRef.current);
      },
      onRemoteCodePatch: (payload) => {
        if (!payload || typeof payload.code !== 'string') return;
        isApplyingRemoteRef.current = true;
        try {
          applyMinimalMonacoPatch(payload.code);
          const targetId = activeFileIdRef.current;
          if (payload.language && payload.language !== manualLanguageRef.current) {
            setManualLanguage(payload.language);
          }
          setFiles(prev => prev.map(f => {
            if (f.id !== targetId) return f;
            return {
              ...f,
              code: payload.code,
              language: payload.language || f.language,
              name: payload.fileName || f.name,
              isModified: true
            };
          }));
        } finally {
          requestAnimationFrame(() => {
            isApplyingRemoteRef.current = false;
          });
        }
      },
      onRemoteRunOutput: (payload) => {
        if (!payload) return;
        const who = payload.senderName || 'Collaborator';
        setTerminalEntries(prev => [
          ...prev,
          { type: 'system', text: `\n⚡ [Live Run by ${who}]: ${payload.command || 'Execution'}\n` },
          ...(payload.stdout ? [{ type: 'stdout', text: payload.stdout }] : []),
          ...(payload.stderr ? [{ type: 'stderr', text: payload.stderr }] : []),
          {
            type: 'process-exit',
            exitCode: payload.exitCode ?? 0,
            time: payload.time ?? 1,
            runner: `${payload.runner || 'Cloud'} • ${who}`
          }
        ]);
      }
    });

    liveControllerRef.current = controller;
    return () => {
      controller?.leave();
      liveControllerRef.current = null;
    };
  }, [liveRoomId]);

  useEffect(() => {
    if (liveControllerRef.current && userProfile?.name) {
      liveControllerRef.current.updateUserName(userProfile.name);
    }
  }, [userProfile?.name]);

  const handleToggleLiveMode = useCallback((enable) => {
    if (enable) {
      const nextRoom = liveRoomId || createLiveRoomId();
      setLiveRoomId(nextRoom);
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('live', nextRoom);
        window.history.replaceState({}, '', url.toString());
      } catch {}
      setTerminalEntries(prev => [
        ...prev,
        { type: 'system', text: `\n🌐 [Live Workspace Enabled]: Room "${nextRoom}" is active. Anyone with the link can edit live with you!\n` }
      ]);
    } else {
      setLiveRoomId(null);
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete('live');
        url.searchParams.delete('code');
        window.history.replaceState({}, '', url.toString());
      } catch {}
      setTerminalEntries(prev => [
        ...prev,
        { type: 'system', text: `\n🔌 [Live Workspace]: Left live collaborative session.\n` }
      ]);
    }
  }, [liveRoomId]);

  const remoteCursorsList = useMemo(() => Object.values(remoteCursorsMap), [remoteCursorsMap]);

  // Initialize Real-time Live Compiler Telemetry & Presence Tracking
  useEffect(() => {
    initCompilerTelemetry(activeLanguage || 'python', collegeStudentInfo);
  }, []);

  // Sync active language to presence stream when language switches
  useEffect(() => {
    if (activeLanguage) {
      updateTelemetryLanguage(activeLanguage);
    }
  }, [activeLanguage]);

  // Language change handler (from dropdown selector) supporting 115+ languages
  const handleLanguageChange = (newLang) => {
    setManualLanguage(newLang);

    if (newLang === 'auto') {
      const detected = detectLanguage(activeFile.code);
      if (detected.detected) {
        const parts = activeFile.name.split('.');
        const base = parts.length > 1 ? parts.slice(0, -1).join('.') : parts[0];
        const properBase = (detected.language.startsWith('java') && base.toLowerCase() === 'main') ? 'Main' : base;
        const newName = `${properBase}.${detected.extension}`;
        setFiles(prev => prev.map(f => f.id === activeFileId ? { ...f, name: newName, language: detected.language } : f));
      }
      return;
    }

    const matched = getLanguageById(newLang);
    const ext = matched.extension || 'txt';
    const parts = activeFile.name.split('.');
    let base = parts.length > 1 ? parts.slice(0, -1).join('.') : parts[0];
    if (newLang.startsWith('java') && base.toLowerCase() === 'main') base = 'Main';
    const newName = `${base}.${ext}`;

    const currentCode = (activeFile.code || '').trim();
    const currentLang = activeFile.language || activeLanguage || 'python';

    // Helper: detect if current buffer is empty, minimal comment, or a default starter
    const isStarterOrEmpty = () => {
      if (!currentCode) return true;
      if (currentCode.length < 50 && (currentCode.startsWith('//') || currentCode.startsWith('#') || currentCode.startsWith('/*'))) return true;
      if (currentCode.includes('Hello from ') && currentCode.length < 350) return true;
      if (currentCode.includes('Elite Web Sandbox')) return true;
      const norm = currentCode.replace(/\s+/g, ' ');
      for (const starter of Object.values(STARTER_TEMPLATES)) {
        if (norm === starter.trim().replace(/\s+/g, ' ')) return true;
      }
      return false;
    };

    let updatedCode;
    if (isStarterOrEmpty()) {
      updatedCode = STARTER_TEMPLATES[newLang] || matched.starter || '';
    } else {
      try {
        if (currentLang !== newLang) {
          const transpiled = transpileCode(activeFile.code, currentLang, newLang);
          if (transpiled && !transpiled.startsWith('// Empty code buffer') && transpiled !== activeFile.code) {
            updatedCode = transpiled;
          } else {
            updatedCode = STARTER_TEMPLATES[newLang] || matched.starter || activeFile.code;
          }
        } else {
          updatedCode = activeFile.code;
        }
      } catch (err) {
        console.warn('Transpilation on language change failed, falling back to starter template:', err);
        updatedCode = STARTER_TEMPLATES[newLang] || matched.starter || activeFile.code;
      }
    }

    setFiles(prev => prev.map(f => f.id === activeFileId ? {
      ...f,
      name: newName,
      language: newLang,
      code: updatedCode
    } : f));

    if (editorInstanceRef.current && updatedCode) {
      isApplyingRemoteRef.current = true;
      editorInstanceRef.current.setValue(updatedCode);
      requestAnimationFrame(() => {
        isApplyingRemoteRef.current = false;
      });
    }

    if (liveControllerRef.current) {
      liveControllerRef.current.broadcastCodePatch({
        code: updatedCode,
        language: newLang,
        fileName: newName
      });
    }
  };

  // Code change in active file with dynamic real-time language detection and auto-renaming
  const handleCodeChange = (newCode) => {
    if (isApplyingRemoteRef.current) return;
    const detected = detectLanguage(newCode);
    let broadcastLang = activeLanguage;
    let broadcastName = activeFile.name;

    setFiles(prev => prev.map(f => {
      if (f.id === activeFileId) {
        let updatedName = f.name;
        let updatedLang = f.language;

        // In auto-mode, dynamically update file extension and language according to detected code
        if (manualLanguage === 'auto' && detected.detected) {
          updatedLang = detected.language;
          const parts = f.name.split('.');
          const base = parts.length > 1 ? parts.slice(0, -1).join('.') : parts[0];
          const properBase = (detected.language === 'java' && base.toLowerCase() === 'main') ? 'Main' : base;
          updatedName = `${properBase}.${detected.extension}`;
        }
        broadcastLang = updatedLang || activeLanguage;
        broadcastName = updatedName;

        return {
          ...f,
          name: updatedName,
          language: updatedLang,
          code: newCode,
          isModified: true
        };
      }
      return f;
    }));

    if (liveControllerRef.current) {
      liveControllerRef.current.broadcastCodePatch({
        code: newCode,
        language: manualLanguage === 'auto' ? broadcastLang : manualLanguage,
        fileName: broadcastName
      });
    }
  };

  // Switch active tab and sync language
  const handleSelectFile = (fileId) => {
    setActiveFileId(fileId);
    setSelectedLine(null);
    const targetFile = files.find(f => f.id === fileId);
    if (targetFile) {
      setManualLanguage(targetFile.language || 'auto');
    }
    if (isMobile) {
      setIsSidebarOpen(false);
      setMobileActiveTab('editor');
    }
  };

  // Create new file / scratchpad tab (adopts currently active language extension)
  const handleCreateFile = (type = 'file') => {
    const newId = `file-${Date.now()}`;
    const count = files.length + 1;
    const isScratch = type === 'scratchpad';
    const currentExt = detectedLangInfo?.extension || 'cpp';
    const currentLang = detectedLangInfo?.language || 'cpp';
    const base = isScratch ? `scratchpad_${count}` : `untitled_${count}`;
    const newName = `${base}.${currentExt}`;

    const initialCode = isScratch
      ? `// Scratchpad session ${count}\n`
      : (STARTER_TEMPLATES[currentLang] || `# Code file for ${currentLang}\n`);

    const newFile = {
      id: newId,
      name: newName,
      code: initialCode,
      language: currentLang,
      isModified: false
    };

    setFiles(prev => [...prev, newFile]);
    setActiveFileId(newId);
  };

  // Close file tab
  const handleCloseFile = (fileId) => {
    if (files.length <= 1) return; // Keep at least one file

    const closingIndex = files.findIndex(f => f.id === fileId);
    const remainingFiles = files.filter(f => f.id !== fileId);
    setFiles(remainingFiles);

    if (activeFileId === fileId) {
      const nextIndex = Math.max(0, closingIndex - 1);
      setActiveFileId(remainingFiles[nextIndex].id);
    }
  };

  // Rename file
  const handleRenameFile = (fileId, newName) => {
    setFiles(prev => prev.map(f => {
      if (f.id === fileId) {
        const ext = newName.split('.').pop()?.toLowerCase();
        let lang = f.language;
        if (ext === 'py') lang = 'python';
        else if (ext === 'cpp' || ext === 'cc') lang = 'cpp';
        else if (ext === 'c') lang = 'c';
        else if (ext === 'java') lang = 'java';
        else if (ext === 'js') lang = 'javascript';
        else if (ext === 'html') lang = 'html';

        return { ...f, name: newName, language: lang };
      }
      return f;
    }));
  };

  // Load algorithm into new tab
  const handleOpenAlgorithmInNewTab = (fileName, algoCode, lang) => {
    const newId = `algo-${Date.now()}`;
    const newFile = {
      id: newId,
      name: fileName,
      code: algoCode,
      language: lang,
      isModified: false
    };
    setFiles(prev => [...prev, newFile]);
    setActiveFileId(newId);
    setTerminalEntries([]);
    setLastStats(null);
  };

  // Load algorithm into current tab
  const handleLoadAlgorithmIntoCurrent = (algoCode, lang) => {
    setFiles(prev => prev.map(f => {
      if (f.id === activeFileId) {
        const ext = lang === 'python' ? 'py' : lang === 'cpp' ? 'cpp' : lang === 'java' ? 'java' : 'js';
        const base = f.name.split('.')[0] || 'algorithm';
        return {
          ...f,
          name: `${base}.${ext}`,
          code: algoCode,
          language: lang,
          isModified: true
        };
      }
      return f;
    }));
    setTerminalEntries([]);
    setLastStats(null);
  };

  // Listen for uploaded file
  useEffect(() => {
    const handleLoadCode = (e) => {
      if (e.detail) {
        if (typeof e.detail === 'object' && e.detail.content !== undefined) {
          const { content, name } = e.detail;
          const newId = `upload-${Date.now()}`;
          const newFile = {
            id: newId,
            name: name || 'uploaded_code.py',
            code: content,
            language: detectLanguage(content).language,
            isModified: false
          };
          setFiles(prev => [...prev, newFile]);
          setActiveFileId(newId);
        } else if (typeof e.detail === 'string') {
          handleCodeChange(e.detail);
        }
        setTerminalEntries([]);
        setLastStats(null);
      }
    };
    window.addEventListener('load_code', handleLoadCode);
    return () => window.removeEventListener('load_code', handleLoadCode);
  }, []);

  // Clear code in active file
  const handleClearCode = () => {
    handleCodeChange('');
    setTerminalEntries([]);
    setLastStats(null);
    setSelectedLine(null);
    if (wsRef.current) {
      try { wsRef.current.close(); } catch (e) {}
    }
  };

  // Format code via Monaco editor
  const handleFormatCode = () => {
    if (editorInstanceRef.current) {
      editorInstanceRef.current.getAction('editor.action.formatDocument')?.run();
    }
  };

  // Stop current running process
  const handleStopProcess = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'kill' }));
    }
    setIsRunning(false);
  }, []);

  // Send interactive stdin input to running process
  const handleSendStdin = useCallback((text) => {
    setTerminalEntries(prev => [
      ...prev,
      { type: 'stdin', text: `${text}\n` }
    ]);

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'stdin',
        data: `${text}\n`
      }));
    }
  }, []);

  // Clear terminal stream
  const handleClearConsole = useCallback(() => {
    setTerminalEntries([]);
    setLastStats(null);
  }, []);  // Generate authentic developer shell compilation/execution commands for 115+ languages
  const getShellExecutionCommand = useCallback((lang, fileName) => {
    const matched = getLanguageById(lang);
    if (matched && matched.shellCmd) {
      const ext = matched.extension || '';
      if (fileName && ext && fileName.toLowerCase().endsWith(`.${ext.toLowerCase()}`)) {
        return matched.shellCmd.replace(/main\.[a-z0-9]+/g, fileName).replace(/Main\.[a-z0-9]+/g, fileName);
      }
      return matched.shellCmd;
    }
    const name = fileName || 'main.txt';
    return `./run.sh ${name}`;
  }, []);

  // Shared cloud execution helper: Godbolt primary (C/C++/Python/Java/Rust), Wandbox fallback with retry
  const executeCloudDirect = async (lang, preparedCode, customStdin = '') => {
    const GODBOLT_MAP = {
      c: 'cg141',
      cpp: 'g141',
      python: 'python312',
      py: 'python312',
      java: 'java2100',
      rust: 'r1810'
    };
    const WANDBOX_MAP = {
      python: 'cpython-3.12.16',
      py: 'cpython-3.12.16',
      cpp: 'gcc-13.2.0',
      c: 'gcc-13.2.0-c',
      java: 'openjdk-jdk-22+36',
      javascript: 'nodejs-20.17.0',
      js: 'nodejs-20.17.0',
      typescript: 'typescript-5.6.2',
      ts: 'typescript-5.6.2',
      csharp: 'mono-6.12.0.199',
      cs: 'mono-6.12.0.199',
      rust: 'rust-1.100.0',
      go: 'go-1.27.4',
      php: 'php-8.3.12',
      ruby: 'ruby-4.0.2',
      bash: 'bash',
      sh: 'bash',
      swift: 'swift-6.0.1',
      lua: 'lua-5.4.7',
      r: 'r-4.4.1',
      scala: 'scala-3.5.1',
      haskell: 'ghc-9.10.1',
      perl: 'perl-5.44.0',
      elixir: 'elixir-1.17.3',
      erlang: 'erlang-27.1',
      pascal: 'fpc-3.2.2',
      groovy: 'groovy-4.0.23',
      julia: 'julia-1.10.5',
      nim: 'nim-2.4.2',
      ocaml: 'ocaml-5.2.0',
      zig: 'zig-head',
      d: 'dmd-2.109.1',
      crystal: 'crystal-1.13.3',
      sql: 'sqlite-3.46.1'
    };

    const gbCompiler = GODBOLT_MAP[lang];
    const wbCompiler = WANDBOX_MAP[lang] || 'cpython-3.12.16';
    const startTime = performance.now();

    let src = preparedCode;
    if (lang.startsWith('java')) {
      src = src.replace(/\bpublic\s+class\s+([A-Za-z0-9_]+)/g, 'class $1');
      if (!src.includes('class ')) {
        src = `class Main {\n    public static void main(String[] args) {\n${src}\n    }\n}`;
      }
    }

    if (gbCompiler) {
      try {
        const gbRes = await fetch(`https://godbolt.org/api/compiler/${gbCompiler}/compile`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({
            source: src,
            options: {
              executeParameters: { stdin: customStdin || '' },
              compilerOptions: { executorRequest: true }
            }
          })
        });
        if (gbRes.ok) {
          const gbData = await gbRes.json();
          const gbDuration = Math.max(1, Math.round(performance.now() - startTime));
          const buildErrLines = (gbData.buildResult?.stderr || []).map(l => l.text).join('\n');
          const runErrLines = (gbData.stderr || []).map(l => l.text).join('\n');
          const outLines = (gbData.stdout || []).map(l => l.text).join('\n');
          const combinedErr = [buildErrLines, runErrLines].filter(Boolean).join('\n');
          const exitCode = gbData.buildResult && gbData.buildResult.code !== 0
            ? gbData.buildResult.code
            : (typeof gbData.code === 'number' ? gbData.code : 0);

          return {
            stdout: outLines ? outLines + '\n' : '',
            stderr: combinedErr,
            code: exitCode,
            executionTime: gbData.execTime || gbDuration,
            status: exitCode === 0 ? 'SUCCESS' : 'RUNTIME_ERROR',
            runner: `Elite Cloud Engine (${gbCompiler})`
          };
        }
      } catch (gbErr) {
        console.warn('Godbolt fallback to Wandbox:', gbErr.message);
      }
    }

    let directRes = await fetch('https://wandbox.org/api/compile.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ compiler: wbCompiler, code: src, stdin: customStdin || '' })
    });
    let wbData = directRes.ok ? await directRes.json() : null;
    const transientErr = !directRes.ok || (wbData && /Resource temporarily unavailable|OCI runtime error|catatonit/i.test(wbData.program_error || wbData.compiler_error || ''));
    if (transientErr) {
      await new Promise(r => setTimeout(r, 600));
      const fallbackCompiler = lang === 'c' ? 'gcc-13.2.0-c' : (lang === 'cpp' ? 'gcc-13.2.0' : wbCompiler);
      directRes = await fetch('https://wandbox.org/api/compile.json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ compiler: fallbackCompiler, code: src, stdin: customStdin || '' })
      });
      wbData = directRes.ok ? await directRes.json() : null;
    }
    const realWbDuration = Math.max(1, Math.round(performance.now() - startTime));
    if (directRes.ok && wbData) {
      const statusCode = parseInt(wbData.status || '0', 10);
      return {
        stdout: wbData.program_output || wbData.program_message || '',
        stderr: wbData.compiler_error || wbData.compiler_message || wbData.program_error || '',
        code: statusCode,
        executionTime: realWbDuration,
        status: statusCode === 0 ? 'SUCCESS' : 'RUNTIME_ERROR',
        runner: `Elite Direct Engine (${wbCompiler})`
      };
    }
    throw new Error(`Cloud execution status ${directRes.status}`);
  };

  // Robust Cloud & Local Code Runner with Stdin Support
  const runHttpFallback = useCallback(async (codeToRun, lang, customStdin = '', inlineContext = null) => {
    setIsRunning(true);
    setRightPaneView('console');
    setLastStats(null);
    const runStartTime = performance.now();
    const shellCmd = getShellExecutionCommand(lang, activeFile?.name);
    if (!inlineContext || (inlineContext.interactiveSession && inlineContext.collectedInputs?.length === 0)) {
      setTerminalEntries([
        { type: 'cmd', text: shellCmd }
      ]);
    }

    try {
      // 1. If HTML / Web sandbox, switch to preview
      if (lang === 'html') {
        const renderTime = Math.max(1, Math.round(performance.now() - runStartTime));
        setRightPaneView('preview');
        setTerminalEntries([
          { type: 'cmd', text: 'vite preview --port 5173' },
          { type: 'system', text: '[Web Preview]: Rendering HTML, CSS & JavaScript in live DOM canvas...\n' }
        ]);
        setLastStats({ code: 0, executionTime: renderTime, status: 'SUCCESS', runner: 'Browser DOM Sandbox' });
        setIsRunning(false);
        return;
      }

      // Auto-detect GUI Window or Plot Code (MATLAB / JavaFX / Swing / Tkinter)
      const lowerCode = (codeToRun || '').toLowerCase();
      const hasGuiOrPlot = 
        lowerCode.includes('plot(') || 
        lowerCode.includes('bar(') || 
        lowerCode.includes('scatter(') || 
        lowerCode.includes('stem(') || 
        lowerCode.includes('javafx') || 
        lowerCode.includes('swing') || 
        lowerCode.includes('jframe') || 
        lowerCode.includes('tkinter');

      if (hasGuiOrPlot) {
        setRightPaneView('gui');
        if (isMobile) {
          setMobileActiveTab('gui');
        }
      }

      // 1.8 Client-side Java JDBC & Relational Database Virtual Engine
      const isJdbcCode = lang === 'jdbc' || (lang.startsWith('java') && (
        codeToRun.includes('java.sql') || 
        codeToRun.includes('DriverManager') || 
        codeToRun.includes('PreparedStatement') || 
        codeToRun.includes('ResultSet') || 
        /class\s+Jdbc/i.test(codeToRun)
      ));
      if (isJdbcCode) {
        try {
          const jdbcResult = evaluateJdbcLocally(codeToRun, customStdin);
          setTerminalEntries([
            { type: 'cmd', text: `javac Main.java && java -cp .:sqlite-jdbc.jar Main` },
            ...(jdbcResult.stdout ? [{ type: 'stdout', text: jdbcResult.stdout }] : []),
            ...(jdbcResult.stderr ? [{ type: 'stderr', text: jdbcResult.stderr }] : []),
            {
              type: 'process-exit',
              exitCode: jdbcResult.code || 0,
              time: jdbcResult.executionTime || 2,
              runner: jdbcResult.runner || 'Elite JDBC In-Memory Engine (JDK 17 + JDBC 4.3)'
            }
          ]);
          setLastStats(jdbcResult);
          setIsRunning(false);
          try {
            logCompilerRun({
              language: lang,
              success: jdbcResult.code === 0,
              code: codeToRun,
              executionTime: jdbcResult.executionTime || 2,
              errorMessage: jdbcResult.stderr || '',
              runner: jdbcResult.runner || 'Elite JDBC In-Memory Engine',
              collegeData: collegeStudentInfo
            });
          } catch (e) {}
          return;
        } catch (jdbcErr) {
          console.warn('Local JDBC runner fallback to Cloud:', jdbcErr);
        }
      }

      // 1.9 Client-side Instant In-Browser Relational SQL Engine (<5ms)
      if (lang === 'sql' || lang === 'sqlite' || lang === 'mysql' || lang === 'postgres' || lang === 'postgresql') {
        const sqlResult = evaluateSqlLocally(codeToRun);
        setTerminalEntries([
          { type: 'cmd', text: `sqlite3 :memory: < ${activeFile?.name || 'query.sql'}` },
          ...(sqlResult.stdout ? [{ type: 'stdout', text: sqlResult.stdout }] : []),
          ...(sqlResult.stderr ? [{ type: 'stderr', text: sqlResult.stderr }] : []),
          {
            type: 'process-exit',
            exitCode: sqlResult.code || 0,
            time: sqlResult.executionTime || 2,
            runner: sqlResult.runner
          }
        ]);
        setLastStats(sqlResult);
        setIsRunning(false);
        liveControllerRef.current?.broadcastRunOutput(sqlResult, lang);
        try {
          logCompilerRun({
            language: lang,
            success: sqlResult.code === 0,
            code: codeToRun,
            executionTime: sqlResult.executionTime || 2,
            errorMessage: sqlResult.stderr || '',
            runner: sqlResult.runner,
            collegeData: collegeStudentInfo
          });
        } catch (e) {}
        return;
      }

      // 2. Client-side Node.js / JavaScript Virtual Engine (Strategy 1)
      if ((lang === 'javascript' || lang === 'js') && (!customStdin || !customStdin.trim())) {
        try {
          const localResult = await executeInBrowserNode(codeToRun, customStdin);
          setTerminalEntries([
            { type: 'cmd', text: `node ${activeFile?.name || 'main.js'}` },
            ...(localResult.stdout ? [{ type: 'stdout', text: localResult.stdout + '\n' }] : []),
            ...(localResult.stderr ? [{ type: 'stderr', text: localResult.stderr + '\n' }] : []),
            {
              type: 'process-exit',
              exitCode: localResult.code || 0,
              time: localResult.executionTime || 1,
              runner: 'Browser Node V8 Virtual Engine (<5ms)'
            }
          ]);
          setLastStats(localResult);
          setIsRunning(false);
          try {
            logCompilerRun({
              language: lang,
              success: localResult.code === 0,
              code: codeToRun,
              executionTime: localResult.executionTime || 1,
              errorMessage: localResult.stderr || '',
              runner: 'Browser Node V8 Virtual Engine',
              collegeData: collegeStudentInfo
            });
          } catch (e) {}
          return;
        } catch (localErr) {
          console.warn('Browser Node runner fallback to Cloud:', localErr);
        }
      }

      let preparedCode = codeToRun;
      if (inlineContext?.interactiveSession) {
        if (lang === 'c' || lang === 'cpp') {
          const cWrapper = [
            '#include <stdio.h>',
            '#include <stdlib.h>',
            '__attribute__((constructor)) static void __ewk_unbuf_init(void) { setvbuf(stdout, NULL, _IONBF, 0); }',
            'static int __ewk_sr = 0;',
            'static char* __ewk_fr = NULL;',
            'static int __ewk_gc = 0;',
            '#define scanf(...) ((__ewk_sr = scanf(__VA_ARGS__)) == EOF ? (printf("__EWK_WAIT_INPUT__"), fflush(stdout), exit(0), 0) : __ewk_sr)',
            '#define fgets(buf, sz, st) (((st) == stdin) ? ((__ewk_fr = fgets((buf), (sz), (st))) == NULL ? (printf("__EWK_WAIT_INPUT__"), fflush(stdout), exit(0), (char*)NULL) : __ewk_fr) : fgets((buf), (sz), (st)))',
            '#define getchar() ((__ewk_gc = getchar()) == EOF ? (printf("__EWK_WAIT_INPUT__"), fflush(stdout), exit(0), 0) : __ewk_gc)'
          ].join('\n');
          preparedCode = `${cWrapper}\n${preparedCode}`;
        } else if (lang === 'python' || lang === 'py') {
          const pyWrapper = [
            'import builtins as _b, sys as _s',
            '_orig_input = _b.input',
            'def _ewk_input(prompt=""):',
            '    if prompt:',
            '        _s.stdout.write(str(prompt))',
            '        _s.stdout.flush()',
            '    try:',
            '        return _orig_input("")',
            '    except EOFError:',
            '        _s.stdout.write("__EWK_WAIT_INPUT__")',
            '        _s.stdout.flush()',
            '        _s.exit(0)',
            '_b.input = _ewk_input'
          ].join('\n');
          preparedCode = `${pyWrapper}\n${preparedCode}`;
        }
      }

      let data;
      const cloudStartTime = performance.now();
      const isStaticHosting = typeof window !== 'undefined' && (
        window.location.hostname.includes('elitewebkingdom.in') ||
        window.location.hostname.includes('github.io')
      );
      try {
        if (isStaticHosting) {
          throw new Error('Static hosting: using direct cloud compiler');
        }
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 12000); // 12s safe timeout for cloud compilation

        const response = await fetch('/api/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ language: lang, code: preparedCode, stdin: customStdin || '' }),
          signal: controller.signal
        });
        clearTimeout(timeoutId);

        const cloudElapsed = Math.max(1, Math.round(performance.now() - cloudStartTime));
        if (!response.ok) {
          throw new Error(`Server status ${response.status}`);
        }
        data = await response.json();

        // If backend does not provide executionTime, record real measured cloud roundtrip
        if (data && (!data.executionTime || data.executionTime <= 0)) {
          data.executionTime = cloudElapsed;
        }

        // If MATLAB cloud returned timeout or empty, activate instant local engine
        if (data && (lang === 'matlab' || lang === 'octave' || lang === 'm')) {
          if (!data.stdout && data.stderr && (data.stderr.includes('longer than expected') || data.status === 'TIMEOUT')) {
            data = evaluateMatlabLocally(codeToRun, customStdin);
          }
        }

        // If server cluster returned load notice, immediately trigger direct client execution
        if (data?.runner === 'Elite Cloud Queue' || data?.stderr?.includes('Server cluster')) {
          throw new Error('Server load reached, running direct engine');
        }
      } catch (apiErr) {
        console.warn('Activating direct high-speed engine:', apiErr.message);

        // Instant failover for MATLAB - NEVER route to Wandbox Python!
        if (lang === 'matlab' || lang === 'octave' || lang === 'm') {
          data = evaluateMatlabLocally(codeToRun, customStdin);
        } else {
          const wbStartTime = performance.now();
          try {
            data = await executeCloudDirect(lang, preparedCode, customStdin);
          } catch (wbErr) {
            const failDuration = Math.max(1, Math.round(performance.now() - wbStartTime));
            data = {
              stdout: '',
              stderr: `Execution gateway notice: ${apiErr.message || 'Server load limit'}. Direct fallback active.\n`,
              code: 1,
              executionTime: failDuration,
              status: 'RUNTIME_ERROR',
              runner: 'Elite Fallback Guard'
            };
          }
        }
      }

      // Record real execution telemetry for authentic streaks & badges, and real-time live admin monitor
      try {
        recordExecutionTelemetry(lang, data?.code === 0, codeToRun);
        logCompilerRun({
          language: lang,
          success: data?.code === 0,
          code: codeToRun,
          executionTime: (data && data.executionTime) ? data.executionTime : Math.max(1, Math.round(performance.now() - runStartTime)),
          errorMessage: data?.stderr || '',
          runner: data?.runner || 'Elite Cloud Multi-Cluster Engine',
          collegeData: collegeStudentInfo
        });
      } catch (e) {}

      // Handle Step-by-Step Interactive Replay Session (__EWK_WAIT_INPUT__)
      if (inlineContext?.interactiveSession) {
        const rawOut = (data.stdout || '').replace(/\r\n/g, '\n');
        const isWaiting = rawOut.includes('__EWK_WAIT_INPUT__');
        const cleanOut = isWaiting ? rawOut.split('__EWK_WAIT_INPUT__')[0] : rawOut;
        const prevLen = inlineContext.prevRawOutLen || 0;
        const delta = cleanOut.slice(prevLen);

        if (isWaiting) {
          const lastNl = delta.lastIndexOf('\n');
          const beforePrompt = lastNl >= 0 ? delta.slice(0, lastNl + 1) : '';
          const promptLabel = lastNl >= 0 ? delta.slice(lastNl + 1) : delta;

          setTerminalEntries(prev => [
            ...prev,
            ...(beforePrompt ? [{ type: 'stdout', text: beforePrompt }] : [])
          ]);
          setAwaitingPrompt({
            prompts: [promptLabel || '> '],
            currentIndex: 0,
            collected: inlineContext.collectedInputs || [],
            codeToRun,
            language: lang,
            interactiveSession: true,
            prevRawOutLen: cleanOut.length
          });
          setIsRunning(false);
          return;
        }

        // Program completed naturally (no more input needed)
        setAwaitingPrompt(null);
        setTerminalEntries(prev => [
          ...prev,
          ...(delta ? [{ type: 'stdout', text: delta }] : []),
          ...(data.stderr ? [{ type: 'stderr', text: data.stderr }] : []),
          {
            type: 'process-exit',
            exitCode: data.code || 0,
            time: (data && data.executionTime) ? data.executionTime : Math.max(1, Math.round(performance.now() - runStartTime)),
            runner: data.runner || 'Elite Cloud Interactive Engine'
          }
        ]);
        setLastStats(data);
        setIsRunning(false);
        return;
      }

      const entries = [
        { type: 'cmd', text: shellCmd }
      ];

      if (inlineContext && inlineContext.answeredPrompts?.length) {
        // Authentically construct terminal stream: display prompt line + user response, then program output
        let remainingStdout = (data.stdout || '').replace(/\r\n/g, '\n');
        inlineContext.answeredPrompts.forEach((p, idx) => {
          const userInp = inlineContext.answeredInputs?.[idx] || '';
          const cleanP = p || '';
          entries.push({ type: 'stdout', text: `${cleanP}${userInp}\n` });
          if (cleanP && remainingStdout.includes(cleanP)) {
            remainingStdout = remainingStdout.replace(cleanP, '');
          } else if (cleanP.trim() && remainingStdout.includes(cleanP.trim())) {
            remainingStdout = remainingStdout.replace(cleanP.trim(), '');
          }
        });
        remainingStdout = remainingStdout.replace(/^[\r\n]+/, '');
        if (remainingStdout.trim()) {
          entries.push({ type: 'stdout', text: remainingStdout });
        }
      } else {
        if (data.stdout) {
          entries.push({ type: 'stdout', text: data.stdout });
        }
      }

      if (data.stderr) {
        entries.push({ type: 'stderr', text: data.stderr });
      }
      if (!data.stdout && !data.stderr) {
        entries.push({ type: 'system', text: '[Execution completed with no console output]\n' });
      }

      const realDuration = (data.executionTime && data.executionTime > 0) 
        ? data.executionTime 
        : Math.max(1, Math.round(performance.now() - runStartTime));
      data.executionTime = realDuration;

      entries.push({
        type: 'process-exit',
        exitCode: data.code || 0,
        time: realDuration,
        runner: data.runner || 'Cloud Sandbox'
      });

      setTerminalEntries(entries);
      setLastStats(data);

      if (liveControllerRef.current) {
        liveControllerRef.current.broadcastRunOutput({
          command: shellCmd,
          stdout: (data.stdout || '').slice(0, 4000),
          stderr: (data.stderr || '').slice(0, 2000),
          exitCode: data.code || 0,
          time: realDuration,
          runner: data.runner || 'Cloud Sandbox'
        });
      }

      // Auto-switch to GUI & Plot view if MATLAB plotting or scientific visualization is detected
      const codeLower = (codeToRun || '').toLowerCase();
      const hasPlottingCommands = (
        codeLower.includes('tiledlayout') || 
        codeLower.includes('nexttile') || 
        codeLower.includes('plot(') || 
        codeLower.includes('subplot(') || 
        codeLower.includes('scatter(') || 
        codeLower.includes('bar(') || 
        codeLower.includes('stem(')
      );
      if (hasPlottingCommands && (lang === 'matlab' || lang === 'octave' || codeLower.includes('matplotlib'))) {
        setRightPaneView('gui');
        if (isMobile) setMobileActiveTab('gui');
      }
    } catch (err) {
      // In-browser JavaScript execution fallback if offline
      if (lang === 'javascript') {
        try {
          const logs = [];
          const customConsole = {
            log: (...args) => logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ')),
            error: (...args) => logs.push('[ERROR] ' + args.join(' ')),
            warn: (...args) => logs.push('[WARN] ' + args.join(' '))
          };
          const fn = new Function('console', codeToRun);
          fn(customConsole);
          setTerminalEntries([
            { type: 'stdout', text: (logs.join('\n') || '[Finished without output]') + '\n' },
            { type: 'system', text: '\r\n[Executed in Browser JavaScript Engine]\r\n' }
          ]);
          setLastStats({ code: 0, executionTime: 3, status: 'SUCCESS', runner: 'Browser V8 Engine' });
          return;
        } catch (jsErr) {
          setTerminalEntries([
            { type: 'stderr', text: `[JavaScript Error]: ${jsErr.message}\n` }
          ]);
          setLastStats({ code: 1, executionTime: 0, status: 'ERROR', runner: 'Browser V8 Engine' });
          return;
        }
      }

      setTerminalEntries([
        { type: 'stderr', text: `[Execution failed]: ${err.message}\nPlease check your network connection or try again.\n` }
      ]);
      setLastStats({ code: 1, executionTime: 0, status: 'ERROR', runner: 'Network' });
    } finally {
      setIsRunning(false);
    }
  }, []);

  // Run Code with auto-detected language & optional custom standard input (stdin)
  const handleRun = useCallback((customStdin) => {
    if (isRunning) return;

    // Rapid invocation guard (900ms) to prevent mobile double taps or touch/click double events
    const nowMs = Date.now();
    if (nowMs - lastRunTimeRef.current < 900) {
      console.log('Debouncing rapid handleRun invocation.');
      return;
    }
    lastRunTimeRef.current = nowMs;

    const currentCode = activeFile.code;
    const stdinToUse = typeof customStdin === 'string' ? customStdin : '';

    if (!currentCode || !currentCode.trim()) {
      setTerminalEntries([
        { type: 'stderr', text: 'Please enter code in the editor before running.\n' }
      ]);
      setLastStats({
        code: 1,
        executionTime: 0,
        status: 'ERROR',
        runner: 'Validator'
      });
      setRightPaneView('console');
      return;
    }

    // If language is HTML, render live WebPreview immediately
    if (activeLanguage === 'html') {
      setRightPaneView('preview');
      if (isMobile) setMobileActiveTab('preview');
      setTerminalEntries([
        { type: 'system', text: '[Web Preview]: Rendering HTML & CSS in live browser canvas...\n' }
      ]);
      setLastStats({ code: 0, executionTime: 5, status: 'SUCCESS', runner: 'Browser DOM Sandbox' });
      return;
    }

    if (isMobile) {
      setMobileActiveTab('terminal');
    }

    // If customStdin was passed explicitly as string, execute directly
    if (typeof customStdin === 'string') {
      setCurrentStdin(customStdin);
      try { localStorage.setItem('elite_ide_last_stdin_v1', customStdin); } catch (e) {}
      setAwaitingPrompt(null);
      const prompts = extractPromptsFromCode(currentCode, activeLanguage);
      if (prompts.length > 0) {
        const stdinLines = customStdin.split('\n');
        runHttpFallback(currentCode, activeLanguage, customStdin, {
          answeredPrompts: prompts,
          answeredInputs: stdinLines
        });
      } else {
        runHttpFallback(currentCode, activeLanguage, customStdin);
      }
      return;
    }

    // Interactive step-by-step terminal execution for C, C++, Python (including loops & login menus)
    const needsInput = /\b(scanf|cin\s*>>|getline|gets|fgets|getchar|input\s*\(|Scanner|BufferedReader|readline)\b/.test(currentCode);
    const supportsInteractiveReplay = ['c', 'cpp', 'python', 'py'].includes(activeLanguage);
    if (needsInput && supportsInteractiveReplay && (!currentStdin || !currentStdin.trim())) {
      setAwaitingPrompt(null);
      runHttpFallback(currentCode, activeLanguage, '', {
        interactiveSession: true,
        collectedInputs: [],
        prevRawOutLen: 0
      });
      return;
    }

    // Check if code has simple linear input statements (for Java, etc.)
    const hasLoop = /\b(while|for|do)\s*\(/.test(currentCode);
    const prompts = hasLoop ? [] : extractPromptsFromCode(currentCode, activeLanguage);
    if (prompts.length > 0 && prompts.length <= 8) {
      setRightPaneView('console');
      setLastStats(null);
      setTerminalEntries([
        { type: 'cmd', text: getShellExecutionCommand(activeLanguage, activeFile?.name) }
      ]);
      setAwaitingPrompt({
        prompts,
        currentIndex: 0,
        collected: [],
        codeToRun: currentCode,
        language: activeLanguage
      });
      return;
    }

    // For menu-driven / looped programs in other languages that need stdin
    if (hasLoop && needsInput && (!currentStdin || !currentStdin.trim())) {
      setRightPaneView('console');
      setLastStats(null);
      setAwaitingPrompt(null);
      setTerminalEntries([
        { type: 'cmd', text: getShellExecutionCommand(activeLanguage, activeFile?.name) },
        {
          type: 'system',
          text: '⌨️ Menu-Driven / Loop Program Detected!\nBecause static cloud execution runs in batch mode (no live PTY server connected), enter all your inputs in the "Stdin" box above (one per line, ending with your exit option like 5) and click "Run Code".\n'
        }
      ]);
      return;
    }

    // Otherwise run directly with currentStdin (or empty stdin)
    setAwaitingPrompt(null);
    runHttpFallback(currentCode, activeLanguage, currentStdin || '');
  }, [isRunning, activeFile.code, activeLanguage, isMobile, runHttpFallback]);

  // Handle submitting input from inline terminal input prompt
  const handleInlinePromptSubmit = useCallback((userInput) => {
    if (!awaitingPrompt) return;
    const { prompts, currentIndex, collected, codeToRun, language, interactiveSession } = awaitingPrompt;
    const promptText = prompts[currentIndex] || '';

    // Echo input into terminal stream
    setTerminalEntries(prev => [
      ...prev,
      { type: 'stdout', text: `${promptText}${userInput}\n` }
    ]);

    const newCollected = [...collected, userInput];

    if (interactiveSession) {
      const fullStdin = newCollected.join('\n') + '\n';
      const prevRawOutLen = awaitingPrompt.prevRawOutLen || 0;
      setAwaitingPrompt(null);
      runHttpFallback(codeToRun, language, fullStdin, {
        interactiveSession: true,
        collectedInputs: newCollected,
        prevRawOutLen
      });
      return;
    }

    if (currentIndex + 1 < prompts.length) {
      setAwaitingPrompt(prev => ({
        ...prev,
        currentIndex: prev.currentIndex + 1,
        collected: newCollected
      }));
    } else {
      setAwaitingPrompt(null);
      const fullStdin = newCollected.join('\n') + '\n';

      runHttpFallback(codeToRun, language, fullStdin, {
        answeredPrompts: prompts,
        answeredInputs: newCollected
      });
    }
  }, [awaitingPrompt, runHttpFallback]);

  // Run a single test case for Competitive Programming Workbench
  const handleRunSingleTestCase = useCallback(async (stdinInput) => {
    const lang = activeLanguage;
    const codeToRun = activeFile.code;
    if (!codeToRun || !codeToRun.trim()) {
      return { stdout: '', stderr: 'Empty code buffer', code: 1, executionTime: 0 };
    }

    try {
      const response = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: lang,
          code: codeToRun,
          stdin: stdinInput || ''
        })
      });
      if (response.ok) {
        return await response.json();
      }
      throw new Error(`Server returned ${response.status}`);
    } catch (apiErr) {
      // Instant in-browser Java JDBC evaluation
      if (lang === 'jdbc' || (lang.startsWith('java') && (codeToRun.includes('java.sql') || codeToRun.includes('DriverManager')))) {
        try {
          return evaluateJdbcLocally(codeToRun, stdinInput);
        } catch (jdbcErr) {
          return { stdout: '', stderr: jdbcErr.message, code: 1, executionTime: 0, status: 'ERROR' };
        }
      }

      // Instant in-browser JavaScript evaluation
      if (lang === 'javascript' || lang === 'js') {
        try {
          const logs = [];
          const customConsole = { log: (...args) => logs.push(args.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ')) };
          const fn = new Function('console', codeToRun);
          fn(customConsole);
          return { stdout: logs.join('\n') + '\n', stderr: '', code: 0, executionTime: 3, status: 'SUCCESS' };
        } catch (jsErr) {
          return { stdout: '', stderr: jsErr.message, code: 1, executionTime: 0, status: 'ERROR' };
        }
      }

      // High-speed direct cloud fallback (Godbolt primary + Wandbox retry)
      const tcStartTime = performance.now();
      try {
        return await executeCloudDirect(lang, codeToRun, stdinInput || '');
      } catch (directErr) {
        console.warn('Direct test case runner notice:', directErr);
      }
      const failDuration = Math.max(1, Math.round(performance.now() - tcStartTime));
      return { stdout: '', stderr: 'Execution notice: server load limit reached. Please retry.', code: 1, executionTime: failDuration };
    }
  }, [activeLanguage, activeFile.code]);

  // College Exam Mode Anti-Cheating & Lockdown Event Listeners (Desktop Only)
  useEffect(() => {
    if (!isCollegeMode || isMobile) return;

    // 1. Prevent leaving / reloading page
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = 'College Exam Session is active! Are you sure you want to leave?';
      return e.returnValue;
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    // 2. Fullscreen change detection (Esc or exiting fullscreen)
    const handleFullscreenChange = () => {
      const isNowFs = !!(
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.mozFullScreenElement ||
        document.msFullscreenElement
      );
      setIsFullscreenActive(isNowFs);

      if (!isNowFs) {
        setCollegeViolations(v => {
          const next = v + 1;
          const bound = getCurrentMachineSystem();
          if (bound) {
            updateSystemStatus(bound.systemId, { violationsCount: next });
            broadcastMessage({
              type: 'VIOLATION_REPORTED',
              systemName: bound.systemName,
              studentRoll: bound.currentStudentRoll,
              reason: 'Exited Fullscreen Kiosk Mode'
            });
          }
          return next;
        });
        setCollegeModalState({ isOpen: true, mode: 'locked_screen' });
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);

    // 3. Tab switch / Window blur detection
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setCollegeViolations(v => {
          const next = v + 1;
          const bound = getCurrentMachineSystem();
          if (bound) {
            updateSystemStatus(bound.systemId, { violationsCount: next });
            broadcastMessage({
              type: 'VIOLATION_REPORTED',
              systemName: bound.systemName,
              studentRoll: bound.currentStudentRoll,
              reason: 'Switched Browser Tab or Minimized'
            });
          }
          return next;
        });
        setCollegeModalState({ isOpen: true, mode: 'locked_screen' });
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const handleWindowBlur = () => {
      setCollegeViolations(v => {
        const next = v + 1;
        const bound = getCurrentMachineSystem();
        if (bound) {
          updateSystemStatus(bound.systemId, { violationsCount: next });
          broadcastMessage({
            type: 'VIOLATION_REPORTED',
            systemName: bound.systemName,
            studentRoll: bound.currentStudentRoll,
            reason: 'Lost Window Focus / Switched Application'
          });
        }
        return next;
      });
      setCollegeModalState({ isOpen: true, mode: 'locked_screen' });
    };
    window.addEventListener('blur', handleWindowBlur);

    // 4. Block Developer Tools & Bypass shortcuts
    const handleSecurityKeyDown = (e) => {
      if (e.key === 'F12') {
        e.preventDefault();
        return false;
      }
      if (e.ctrlKey && e.shiftKey && ['I', 'i', 'J', 'j', 'C', 'c'].includes(e.key)) {
        e.preventDefault();
        return false;
      }
      if (e.ctrlKey && ['u', 'U'].includes(e.key)) {
        e.preventDefault();
        return false;
      }
      if (e.key === 'F5' || (e.ctrlKey && ['r', 'R'].includes(e.key))) {
        e.preventDefault();
        return false;
      }
    };
    window.addEventListener('keydown', handleSecurityKeyDown, true);

    // 5. Disable context menu during College Exam
    const handleContextMenu = (e) => {
      e.preventDefault();
    };
    window.addEventListener('contextmenu', handleContextMenu);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('keydown', handleSecurityKeyDown, true);
      window.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [isCollegeMode, isMobile]);

  // Helper function to trigger Direct Fullscreen with vendor fallbacks
  const requestSystemFullscreen = useCallback(() => {
    try {
      const el = document.documentElement;
      const rfs = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
      if (rfs) {
        const p = rfs.call(el);
        if (p && typeof p.then === 'function') {
          p.then(() => setIsFullscreenActive(true)).catch((err) => {
            console.warn('Direct Fullscreen deferred for user click:', err);
          });
        } else {
          setIsFullscreenActive(true);
        }
      }
    } catch (e) {
      console.warn('Fullscreen request failed:', e);
    }
  }, []);

  // When college mode is active but browser hasn't entered fullscreen, listen for any interaction to enter fullscreen immediately
  useEffect(() => {
    if (!isCollegeMode || isFullscreenActive || isMobile) return;

    const enforceFullscreen = () => {
      if (!document.fullscreenElement) {
        requestSystemFullscreen();
      }
    };

    window.addEventListener('click', enforceFullscreen, true);
    window.addEventListener('pointerdown', enforceFullscreen, true);
    window.addEventListener('keydown', enforceFullscreen, true);

    return () => {
      window.removeEventListener('click', enforceFullscreen, true);
      window.removeEventListener('pointerdown', enforceFullscreen, true);
      window.removeEventListener('keydown', enforceFullscreen, true);
    };
  }, [isCollegeMode, isFullscreenActive, isMobile, requestSystemFullscreen]);

  // College Mode Activation Handler
  const handleActivateCollegeMode = useCallback((config) => {
    setCollegePin(config.pin);
    const info = {
      examName: config.examName || 'University Lab Practical Examination',
      studentRoll: config.studentRoll || 'LAB-STUDENT',
      studentName: config.studentName || 'Student'
    };
    setCollegeStudentInfo(info);
    setCollegeViolations(0);
    const now = Date.now();
    setCollegeStartTime(now);
    setIsCollegeMode(true);
    setIsSystemLocked(true);
    setCollegeModalState({ isOpen: false, mode: 'setup' });
    setIsCollegeAdminPortalOpen(false);

    try {
      localStorage.setItem('elite_college_exam_active', 'true');
      localStorage.setItem('elite_system_locked_active', 'true');
      localStorage.setItem('elite_college_exam_pin', config.pin);
      localStorage.setItem('elite_college_exam_info', JSON.stringify({ ...info, startTime: now }));
    } catch (e) {}

    // Update bound system status if registered
    const bound = getCurrentMachineSystem();
    if (bound) {
      updateSystemStatus(bound.systemId, {
        status: 'locked',
        currentStudentRoll: info.studentRoll,
        currentStudentName: info.studentName,
        currentExamName: info.examName,
        examStartTime: now,
        violationsCount: 0,
        currentLockPin: config.pin
      });
    }

    // DIRECT FULLSCREEN TRIGGER
    requestSystemFullscreen();
  }, [requestSystemFullscreen]);

  // College Mode Deactivation Handler
  const handleDeactivateCollegeMode = useCallback(() => {
    setIsCollegeMode(false);
    setIsSystemLocked(false);
    setIsFullscreenActive(false);
    setCollegeModalState({ isOpen: true, mode: 'summary' });

    try {
      localStorage.removeItem('elite_college_exam_active');
      localStorage.removeItem('elite_system_locked_active');
      localStorage.removeItem('elite_college_exam_pin');
      localStorage.removeItem('elite_college_exam_info');
    } catch (e) {}

    const bound = getCurrentMachineSystem();
    if (bound) {
      updateSystemStatus(bound.systemId, {
        status: 'idle',
        currentExamName: '',
        examStartTime: null
      });
    }

    // Exit Browser Fullscreen
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch (e) {}
  }, []);

  // Handle unlock when student/invigilator enters correct PIN and clicks Accept in SystemLockedOverlay
  const handleUnlockFromSystemLock = useCallback(() => {
    setIsSystemLocked(false);
    setIsCollegeMode(false);
    setIsFullscreenActive(false);

    try {
      localStorage.removeItem('elite_system_locked_active');
      localStorage.removeItem('elite_college_exam_active');
      localStorage.removeItem('elite_college_exam_pin');
      localStorage.removeItem('elite_college_exam_info');
    } catch (e) {}

    const bound = getCurrentMachineSystem();
    if (bound) {
      updateSystemStatus(bound.systemId, {
        status: 'idle',
        currentExamName: '',
        examStartTime: null
      });

      broadcastMessage({
        type: 'TARGET_UNLOCK',
        targetSystemId: bound.systemId,
        collegeId: bound.collegeId,
        systemName: bound.systemName
      });
    }

    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch (e) {}
  }, []);

  // Navigation helpers for College Admin Portal at /compilercollegeadmin
  const handleOpenCollegeAdmin = useCallback(() => {
    setIsCollegeAdminPortalOpen(true);
    if (typeof window !== 'undefined' && !window.location.pathname.includes('compilercollegeadmin')) {
      window.history.pushState(null, '', '/compilercollegeadmin');
    }
  }, []);

  const handleCloseCollegeAdmin = useCallback(() => {
    setIsCollegeAdminPortalOpen(false);
    if (typeof window !== 'undefined' && window.location.pathname.includes('compilercollegeadmin')) {
      window.history.pushState(null, '', '/compiler');
    }
  }, []);

  // Sync popstate (browser back/forward button)
  useEffect(() => {
    const handlePopState = () => {
      setIsCollegeAdminPortalOpen(checkIsCollegeAdminUrl());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Auto-bind current machine as a registered lab PC on mount so it's visible in admin portal
  useEffect(() => {
    autoBindCurrentMachine();
  }, []);

  // Listen to remote Broadcast Commands from College Admin Portal
  useEffect(() => {
    const unsubscribe = subscribeToCollegeEvents((msg) => {
      if (!msg) return;

      if (msg.type === 'TARGET_LOCKDOWN' || msg.type === 'BROADCAST_LOCKDOWN') {
        const bound = getCurrentMachineSystem();

        if (msg.type === 'TARGET_LOCKDOWN') {
          if (!bound || (bound.systemId !== msg.targetSystemId && bound.systemName !== msg.targetSystemId)) {
            return;
          }
        }

        if (msg.type === 'BROADCAST_LOCKDOWN') {
          if (bound && bound.collegeId !== msg.collegeId) {
            return;
          }
        }

        // Close Admin Portal & setup modal on this machine
        setIsCollegeAdminPortalOpen(false);
        setCollegeModalState({ isOpen: false, mode: 'setup' });

        const lockPin = String(msg.pin || '1234').trim();
        setCollegePin(lockPin);
        setIsSystemLocked(true);

        // Activate College Mode & Direct Fullscreen
        handleActivateCollegeMode({
          pin: lockPin,
          examName: msg.examName || 'University Lab Practical Examination',
          studentRoll: bound?.currentStudentRoll || 'LAB-STUDENT',
          studentName: bound?.currentStudentName || 'Student'
        });
      }

      if (msg.type === 'TARGET_UNLOCK' || msg.type === 'BROADCAST_UNLOCK') {
        const bound = getCurrentMachineSystem();

        if (msg.type === 'TARGET_UNLOCK') {
          if (!bound || (bound.systemId !== msg.targetSystemId && bound.systemName !== msg.targetSystemId)) {
            return;
          }
        }

        if (msg.type === 'BROADCAST_UNLOCK') {
          if (bound && bound.collegeId !== msg.collegeId) {
            return;
          }
        }

        setIsSystemLocked(false);
        try {
          localStorage.removeItem('elite_system_locked_active');
        } catch (e) {}

        handleDeactivateCollegeMode();
      }
    });

    return () => unsubscribe();
  }, [handleActivateCollegeMode, handleDeactivateCollegeMode]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleRun();
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'F' || e.key === 'f')) {
        e.preventDefault();
        handleFormatCode();
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'P' || e.key === 'p')) {
        e.preventDefault();
        setIsLabReportModalOpen(prev => !prev);
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'T' || e.key === 't')) {
        e.preventDefault();
        setIsTranspilerModalOpen(prev => !prev);
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'B' || e.key === 'b')) {
        e.preventDefault();
        setIsSidebarOpen(prev => !prev);
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'K' || e.key === 'k')) {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleRun, handleFormatCode]);

  // Jump to line in Monaco editor
  const handleSelectLine = (line) => {
    setSelectedLine(line);
    if (editorInstanceRef.current && line) {
      editorInstanceRef.current.revealLineInCenter(line);
      editorInstanceRef.current.setPosition({ lineNumber: line, column: 1 });
      editorInstanceRef.current.focus();
    }
  };

  // Jump to specific line and column in Monaco editor with glowing flash decoration
  const handleJumpToLine = useCallback((line, col = 1) => {
    const numLine = parseInt(line, 10);
    const numCol = parseInt(col, 10) || 1;
    if (isNaN(numLine) || numLine < 1) return;

    setSelectedLine(numLine);

    // If on mobile and in terminal view, switch to editor tab so the user sees the line!
    if (isMobile) {
      setMobileActiveTab('editor');
    }

    if (editorInstanceRef.current) {
      const editor = editorInstanceRef.current;
      editor.revealLineInCenter(numLine);
      editor.setPosition({ lineNumber: numLine, column: numCol });
      editor.focus();

      if (monacoInstanceRef.current) {
        const monaco = monacoInstanceRef.current;
        try {
          const decs = editor.deltaDecorations(errorFlashDecorationsRef.current, [
            {
              range: new monaco.Range(numLine, 1, numLine, 1),
              options: {
                isWholeLine: true,
                className: 'highlighted-error-line-flash'
              }
            }
          ]);
          errorFlashDecorationsRef.current = decs;
          setTimeout(() => {
            try {
              if (editorInstanceRef.current) {
                errorFlashDecorationsRef.current = editorInstanceRef.current.deltaDecorations(errorFlashDecorationsRef.current, []);
              }
            } catch (e) {}
          }, 2500);
        } catch (e) {
          console.warn('Monaco line flash decoration error:', e);
        }
      }
    }
  }, [isMobile]);

  // Mobile Code Accessory Bar Actions
  const handleInsertText = useCallback((text) => {
    if (!editorInstanceRef.current) return;
    const editor = editorInstanceRef.current;
    const selection = editor.getSelection();
    if (!selection) return;

    const isPair = ['()', '{}', '[]', '""', "''"].includes(text);

    const op = {
      identifier: { major: 1, minor: 1 },
      range: selection,
      text: text,
      forceMoveMarkers: true
    };
    editor.executeEdits('mobile-accessory', [op]);

    if (isPair) {
      const pos = editor.getPosition();
      if (pos) {
        editor.setPosition({ lineNumber: pos.lineNumber, column: pos.column - 1 });
      }
    }
    editor.focus();
  }, []);

  const handleUndo = useCallback(() => {
    if (editorInstanceRef.current) {
      editorInstanceRef.current.trigger('mobile-accessory', 'undo');
      editorInstanceRef.current.focus();
    }
  }, []);

  const handleRedo = useCallback(() => {
    if (editorInstanceRef.current) {
      editorInstanceRef.current.trigger('mobile-accessory', 'redo');
      editorInstanceRef.current.focus();
    }
  }, []);

  const handleEnter = useCallback(() => {
    if (editorInstanceRef.current) {
      const editor = editorInstanceRef.current;
      const selection = editor.getSelection();
      if (!selection) return;
      const op = {
        identifier: { major: 1, minor: 1 },
        range: selection,
        text: '\n',
        forceMoveMarkers: true
      };
      editor.executeEdits('mobile-accessory', [op]);
      editor.focus();
    }
  }, []);

  const handleDownloadCode = useCallback(() => {
    const ext = detectedLangInfo?.extension || 'txt';
    const filename = activeFile.name || `code.${ext}`;
    const blob = new Blob([activeFile.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }, [detectedLangInfo, activeFile]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'vs-dark' ? 'light' : 'vs-dark'));
  }, []);

  return (
    <div className={`ide-root ${theme} ${isMobile ? 'is-mobile-device' : ''} ${isResizingSplit ? 'is-resizing-split' : ''} ${isEmbedMode ? 'embed-widget-mode' : ''}`}>
      {/* Ambient Liquid-Glass Aura Layer */}
      <div className="ide-ambient-aura" aria-hidden="true" />

      {/* Top Professional IDE Header */}
      <Navbar
        detectedLangInfo={detectedLangInfo}
        onRun={handleRun}
        isRunning={isRunning}
        onClearCode={handleClearCode}
        onFormatCode={handleFormatCode}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        fontSize={fontSize}
        onChangeFontSize={setFontSize}
        code={activeFile.code}
        activeFileName={activeFile.name}
        userProfile={userProfile}
        onOpenProfileModal={() => setIsProfileModalOpen(true)}
        onCreateFile={handleCreateFile}
        onOpenTemplates={() => setIsAlgorithmModalOpen(true)}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
        selectedLanguage={manualLanguage}
        onSelectLanguage={handleLanguageChange}
        isMobile={isMobile}
        isCollegeMode={isCollegeMode}
        onOpenCollegeMode={() => setCollegeModalState({ isOpen: true, mode: 'setup' })}
        onExitCollegeMode={() => setCollegeModalState({ isOpen: true, mode: 'unlock' })}
        onOpenAiExplainer={() => setIsAiModalOpen(true)}
        onOpenLabReport={() => setIsLabReportModalOpen(true)}
        onOpenTranspiler={() => setIsTranspilerModalOpen(true)}
        onChangeRightPaneView={(view) => setRightPaneView(view)}
        onOpenShareCode={() => setIsShareModalOpen(true)}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        onOpenGitControl={() => setIsGitModalOpen(true)}
        onOpenLanguageModal={() => setIsLanguageModalOpen(true)}
        onOpenUniversalJudge={() => setIsUniversalJudgeOpen(true)}
        onOpenSpeedArena={() => setIsSpeedArenaOpen(true)}
        onOpenLeaderboards={() => setIsLeaderboardBadgesOpen(true)}
        onOpenFullStackWorkspace={() => setIsFullStackWorkspaceOpen(true)}
        onOpenEphemeralTerminal={() => setIsEphemeralTerminalOpen(true)}
        onOpenComplexityVisualizer={() => setIsComplexityVisualizerOpen(true)}
        onOpenServerlessDeploy={() => setIsServerlessDeployOpen(true)}
        onOpenSmartProctoring={() => setIsSmartProctoringOpen(true)}
        onOpenBatchGrading={() => setIsBatchGradingOpen(true)}
        isLiveMode={Boolean(liveRoomId)}
        livePeersCount={livePeers.length}
      />

      {/* College Exam Active Banner (Desktop Only) */}
      {isCollegeMode && !isMobile && (
        <CollegeExamBanner
          studentInfo={collegeStudentInfo}
          violationsCount={collegeViolations}
          startTime={collegeStartTime}
          onOpenExitModal={() => setCollegeModalState({ isOpen: true, mode: 'unlock' })}
        />
      )}

      {/* Embed Widget Banner when rendered inside an external blog/course iframe (?embed=1) */}
      {isEmbedMode && (
        <div
          className="embed-widget-topbar"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '5px 12px',
            background: 'rgba(10, 15, 29, 0.94)',
            borderBottom: '1px solid rgba(56, 189, 248, 0.25)',
            fontSize: '0.75rem',
            color: '#94a3b8'
          }}
        >
          <span>⚡ Powered by <strong style={{ color: '#38bdf8' }}>Elite IDE</strong> ({activeLanguage.toUpperCase()})</span>
          <a
            href={window.location.href.replace(/[?&]embed=1/, '')}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: '#34d399', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px', textDecoration: 'none' }}
          >
            <span>Open Full Studio</span>
            <ExternalLink size={12} />
          </a>
        </div>
      )}

      {/* Main Workspace: Split Pane on Desktop, Tabbed Switcher on Mobile */}
      <main className="ide-workspace">
        {/* Desktop VS Code-Grade Activity Bar (Hidden in Embed Widget mode) */}
        {!isMobile && !isEmbedMode && (
          <ActivityBar
            isSidebarOpen={isSidebarOpen}
            activeSidebarTab={activeSidebarTab}
            onSelectSidebarTab={(tab) => {
              if (isSidebarOpen && activeSidebarTab === tab) {
                setIsSidebarOpen(false);
              } else {
                setActiveSidebarTab(tab);
                setIsSidebarOpen(true);
              }
            }}
            onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
            onOpenGit={() => setIsGitModalOpen(true)}
            onToggleAiSidebar={() => setIsAiSidebarOpen(prev => !prev)}
            isAiSidebarOpen={isAiSidebarOpen}
            onOpenAiHealer={() => {
              const currentCode = activeFile ? activeFile.code : '';
              const currentLang = activeFile ? activeFile.language : manualLanguage;
              const stderrText = terminalEntries.filter(e => e.type === 'stderr').map(e => e.text).join('\n') || (lastStats ? lastStats.stderr : '');
              const stdoutText = terminalEntries.filter(e => e.type === 'stdout').map(e => e.text).join('\n');
              const diagnosis = diagnoseAndHealError(currentCode, currentLang, stderrText, stdoutText, lastStats);
              setAiHealingData(diagnosis);
              setIsAiHealerModalOpen(true);
            }}
            onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
            onOpenShortcuts={() => setIsCommandPaletteOpen(true)}
            onOpenTerminal={() => setRightPaneView('console')}
            hasError={lastStats && (lastStats.code !== 0 || lastStats.status === 'RUNTIME_ERROR' || lastStats.status === 'COMPILE_ERROR')}
          />
        )}

        {/* Mobile Backdrop for Sidebar Drawer */}
        {isMobile && isSidebarOpen && (
          <div 
            className="sidebar-backdrop"
            onClick={() => setIsSidebarOpen(false)}
            aria-label="Close files sidebar overlay"
          />
        )}

        {/* Workspace Files Sidebar (Hidden in compact Embed Widget mode) */}
        {!isEmbedMode && (
          <FileSidebar
            files={files}
            activeFileId={activeFileId}
            onSelectFile={handleSelectFile}
            onCreateFile={handleCreateFile}
            onCloseFile={handleCloseFile}
            onRenameFile={handleRenameFile}
            onOpenTemplates={() => setIsAlgorithmModalOpen(true)}
            isOpen={isSidebarOpen}
            onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
            isMobile={isMobile}
            activeSidebarTab={activeSidebarTab}
            onJumpToMatch={(fileId, line) => {
              handleSelectFile(fileId);
              setTimeout(() => handleJumpToLine(line), 80);
            }}
            extensionsConfig={extensionsConfig}
            onToggleExtension={(key) => setExtensionsConfig((prev) => ({ ...prev, [key]: prev[key] === false }))}
          />
        )}

        {/* Editor & Right Output Resizable Panes Container */}
        <div className="ide-panes-container" ref={panesContainerRef}>
          {/* Editor Section */}
          <section
            className={`ide-editor-section ${isMobile && mobileActiveTab !== 'editor' ? 'mobile-hidden' : ''}`}
            style={!isMobile ? { flex: `0 0 calc(${editorSplitPct}% - 4px)` } : undefined}
          >
            <EditorPanel
              files={files}
              activeFileId={activeFileId}
              onSelectFile={handleSelectFile}
              onCloseFile={handleCloseFile}
              onCreateFile={handleCreateFile}
              onOpenTemplates={() => setIsAlgorithmModalOpen(true)}
              isSidebarOpen={isSidebarOpen}
              onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
              code={activeFile.code}
              onChange={handleCodeChange}
              language={activeLanguage}
              theme={theme}
              fontSize={fontSize}
              filename={activeFile.name}
              isMobile={isMobile}
              onMountEditor={(editor, monaco) => {
                editorInstanceRef.current = editor;
                monacoInstanceRef.current = monaco;
              }}
              onCursorChange={(line, col) => {
                setSelectedLine(line);
                if (col) setCursorPos({ line, col });
                if (liveControllerRef.current && line) {
                  liveControllerRef.current.broadcastCursor({ line, col: col || 1 });
                }
              }}
              remoteCursors={remoteCursorsList}
              isLiveMode={Boolean(liveRoomId)}
              livePeersCount={livePeers.length}
              extensionsConfig={extensionsConfig}
              onSelectionChange={setSelectedEditorCode}
            />
          </section>

          {/* Desktop Interactive Split Pane Resizer */}
          {!isMobile && (
            <div
              className={`ide-split-resizer ${isResizingSplit ? 'dragging' : ''}`}
              onPointerDown={handleSplitPointerDown}
              onDoubleClick={() => setEditorSplitPct(50)}
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize editor and output panes (double-click to reset)"
              title="Drag to resize panes (Double-click to reset 50/50)"
            >
              <div className="ide-split-resizer-pill" />
            </div>
          )}

          {/* Right Side: View Switcher (Terminal / Graphical Flow / Web Preview) */}
          <section
            className={`ide-terminal-section ${isMobile && mobileActiveTab === 'editor' ? 'mobile-hidden' : ''}`}
            style={!isMobile ? { flex: '1 1 0%' } : undefined}
          >
          {/* View Switcher Header Bar (Desktop Only) */}
          {!isMobile && (
            <div className="view-mode-bar">
              <div className="view-mode-tabs" data-hscroll="true">
                <button
                  className={`view-mode-btn ${rightPaneView === 'console' ? 'active' : ''}`}
                  onClick={() => setRightPaneView('console')}
                  id="btn-view-console"
                  title="Compiler Terminal Output"
                >
                  <Terminal size={14} />
                  <span>Terminal</span>
                  {lastStats && (
                    <span className={`pill-badge ${lastStats.code === 0 ? 'success' : 'error'}`} />
                  )}
                </button>

                <button
                  className={`view-mode-btn ${rightPaneView === 'problems' ? 'active' : ''}`}
                  onClick={() => setRightPaneView('problems')}
                  id="btn-view-problems"
                  title="Diagnostics & Problems"
                >
                  <AlertCircle size={14} className={diagnosticsCount > 0 ? "text-rose-400" : "text-slate-400"} />
                  <span>Problems</span>
                  {diagnosticsCount > 0 && (
                    <span className="pill-badge error">{diagnosticsCount}</span>
                  )}
                </button>

                <button
                  className={`view-mode-btn ${rightPaneView === 'xray' ? 'active' : ''}`}
                  onClick={() => setRightPaneView('xray')}
                  id="btn-view-xray"
                  title="X-Ray Live Dry-Run Stepper & Auto Lab Viva Q&A"
                >
                  <Cpu size={14} className="text-emerald-400" />
                  <span>X-Ray Trace</span>
                </button>

                <button
                  className={`view-mode-btn ${rightPaneView === 'graphical' ? 'active' : ''}`}
                  onClick={() => setRightPaneView('graphical')}
                  id="btn-view-graphical"
                  title="ISO Flowchart Visualizer"
                >
                  <GitFork size={14} />
                  <span>Flowchart</span>
                </button>

                <button
                  className={`view-mode-btn ${rightPaneView === 'testcases' ? 'active' : ''}`}
                  onClick={() => setRightPaneView('testcases')}
                  id="btn-view-testcases"
                  title="Competitive Programming TestCases & Judge"
                >
                  <FlaskConical size={14} className="text-amber-400" />
                  <span>CP Judge</span>
                </button>

                <button
                  className={`view-mode-btn ${rightPaneView === 'memory' ? 'active' : ''}`}
                  onClick={() => setRightPaneView('memory')}
                  id="btn-view-memory"
                  title="3D Array Memory Matrix & Pointers"
                >
                  <Database size={14} className="text-cyan-400" />
                  <span>Memory</span>
                </button>

                <button
                  className={`view-mode-btn ${rightPaneView === 'recursion' ? 'active' : ''}`}
                  onClick={() => setRightPaneView('recursion')}
                  id="btn-view-recursion"
                  title="Recursive Call Stack Frames & Tree"
                >
                  <GitCommit size={14} className="text-pink-400" />
                  <span>Recursion</span>
                </button>

                <button
                  className={`view-mode-btn ${rightPaneView === 'gui' ? 'active' : ''}`}
                  onClick={() => setRightPaneView('gui')}
                  id="btn-view-gui"
                  title="Interactive Visual GUI Window, MATLAB Plots & Swing/JavaFX Canvas"
                >
                  <Monitor size={14} className="text-violet-400" />
                  <span>GUI & Plot</span>
                  <span className="pill-badge" style={{ backgroundColor: '#a855f7' }} />
                </button>

                <button
                  className={`view-mode-btn ${rightPaneView === 'history' ? 'active' : ''}`}
                  onClick={() => setRightPaneView('history')}
                  id="btn-view-history"
                  title="Execution History"
                >
                  <span>History ({executionHistory.length})</span>
                </button>

                {activeLanguage === 'html' && (
                  <button
                    className={`view-mode-btn ${rightPaneView === 'preview' ? 'active' : ''}`}
                    onClick={() => setRightPaneView('preview')}
                    id="btn-view-preview"
                  >
                    <Globe size={14} />
                    <span>Sandbox</span>
                  </button>
                )}
              </div>

              <div className="view-mode-actions">
                <button
                  type="button"
                  className="view-mode-action-btn trans-btn"
                  onClick={() => setIsTranspilerModalOpen(true)}
                  title="Polyglot Code Transpiler: Convert code to C++, Python, Java or JS"
                  id="btn-quick-transpiler"
                >
                  <Languages size={13} className="text-cyan-400" />
                  <span>Transpile</span>
                </button>

                <button
                  type="button"
                  className="view-mode-action-btn lab-btn"
                  onClick={() => setIsLabReportModalOpen(true)}
                  title="Generate Official University Lab Practical Record / Interview Sheet PDF"
                  id="btn-quick-lab-record"
                >
                  <FileCheck2 size={13} className="text-emerald-400" />
                  <span>Lab PDF</span>
                </button>
              </div>
            </div>
          )}

          {/* Right Pane Body */}
          <div className="right-pane-body">
            {rightPaneView === 'console' && (
              <ConsolePanel
                terminalEntries={terminalEntries}
                isRunning={isRunning}
                onSendStdin={handleSendStdin}
                onStopProcess={handleStopProcess}
                onClearConsole={handleClearConsole}
                onRun={handleRun}
                lastStats={lastStats}
                activeLanguage={activeLanguage}
                isMobile={isMobile}
                awaitingPrompt={awaitingPrompt}
                onInlinePromptSubmit={handleInlinePromptSubmit}
                onOpenAiHealer={() => {
                  const currentCode = activeFile ? activeFile.code : '';
                  const currentLang = activeFile ? activeFile.language : manualLanguage;
                  const stderrText = terminalEntries.filter(e => e.type === 'stderr').map(e => e.text).join('\n') || (lastStats ? lastStats.stderr : '');
                  const stdoutText = terminalEntries.filter(e => e.type === 'stdout').map(e => e.text).join('\n');
                  const diagnosis = diagnoseAndHealError(currentCode, currentLang, stderrText, stdoutText, lastStats);
                  setAiHealingData(diagnosis);
                  setIsAiHealerModalOpen(true);
                }}
                onJumpToLine={handleJumpToLine}
                onSwitchToProblems={() => setRightPaneView('problems')}
                files={files}
              />
            )}

            {rightPaneView === 'problems' && (
              <ProblemsPanel
                terminalEntries={terminalEntries}
                lastStats={lastStats}
                files={files}
                onJumpToLine={handleJumpToLine}
                onOpenAiHealer={() => {
                  const currentCode = activeFile ? activeFile.code : '';
                  const currentLang = activeFile ? activeFile.language : manualLanguage;
                  const stderrText = terminalEntries.filter(e => e.type === 'stderr').map(e => e.text).join('\n') || (lastStats ? lastStats.stderr : '');
                  const stdoutText = terminalEntries.filter(e => e.type === 'stdout').map(e => e.text).join('\n');
                  const diagnosis = diagnoseAndHealError(currentCode, currentLang, stderrText, stdoutText, lastStats);
                  setAiHealingData(diagnosis);
                  setIsAiHealerModalOpen(true);
                }}
                onSwitchToTerminal={() => setRightPaneView('console')}
              />
            )}

            {rightPaneView === 'graphical' && (
              <GraphicalView
                code={activeFile.code}
                language={activeLanguage}
                onSelectLine={handleSelectLine}
                selectedLine={selectedLine}
                onUpdateCode={handleCodeChange}
                onOpenAiExplainer={() => setIsAiModalOpen(true)}
                isMobile={isMobile}
              />
            )}

            <Suspense fallback={<div style={{ padding: '18px', fontSize: '0.82rem', color: '#94a3b8' }}>Loading studio module...</div>}>
              {rightPaneView === 'xray' && (
                <XRayDryRunPanel
                  code={activeFile.code}
                  language={activeLanguage}
                  onSelectLine={handleSelectLine}
                  terminalEntries={terminalEntries}
                  lastStats={lastStats}
                />
              )}

              {rightPaneView === 'testcases' && (
                <CpTestCaseWorkbench
                  code={activeFile.code}
                  language={activeLanguage}
                  onRunSingle={handleRunSingleTestCase}
                  isRunning={isRunning}
                  isMobile={isMobile}
                />
              )}

              {rightPaneView === 'memory' && (
                <MemoryArrayVisualizer
                  code={activeFile.code}
                  language={activeLanguage}
                  isMobile={isMobile}
                />
              )}

              {rightPaneView === 'recursion' && (
                <RecursionVisualizer
                  code={activeFile.code}
                  language={activeLanguage}
                  onApplyCode={handleCodeChange}
                  isMobile={isMobile}
                />
              )}

              {rightPaneView === 'preview' && (
                <EmbeddedMiniBrowser 
                  files={files} 
                  activeCode={activeFile.code} 
                  isRunning={isRunning} 
                />
              )}

              {rightPaneView === 'gui' && (
                <VisualGuiPlotViewer
                  code={activeFile ? activeFile.code : ''}
                  language={activeLanguage}
                  isMobile={isMobile}
                  onClose={() => {
                    if (isMobile) {
                      setMobileActiveTab('editor');
                    } else {
                      setRightPaneView('console');
                    }
                  }}
                />
              )}

              {rightPaneView === 'history' && (
                <div className="exec-history-panel">
                  <div className="exec-history-head">
                    <strong>Execution History</strong>
                    {executionHistory.length > 0 && (
                      <button
                        type="button"
                        className="exec-history-clear"
                        onClick={() => {
                          setExecutionHistory([]);
                          try { localStorage.removeItem('elite_ide_exec_history_v2'); } catch {}
                        }}
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  {executionHistory.length === 0 ? (
                    <div className="exec-history-empty">No runs recorded yet. Execute code to populate history.</div>
                  ) : (
                    <div className="exec-history-list">
                      {executionHistory.map((item) => (
                        <div key={item.id} className="exec-history-item">
                          <div className="exec-history-row">
                            <span className={`exec-status-tag ${item.code === 0 ? 'ok' : 'err'}`}>{item.status}</span>
                            <strong>{item.fileName}</strong>
                            <span className="exec-meta-muted">{item.language.toUpperCase()} &bull; {item.timestamp}</span>
                            {item.executionTime !== null && <span className="exec-meta-muted">{item.executionTime}ms</span>}
                          </div>
                          <div className="exec-history-row">
                            <span className="exec-meta-muted">{item.runner}</span>
                            {item.snapshot && (
                              <button
                                type="button"
                                className="exec-restore-btn"
                                onClick={() => handleCodeChange(item.snapshot)}
                              >
                                Restore Snapshot
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Suspense>
          </div>
        </section>
        </div>

        {/* Right Sidebar: Elite AI Developer */}
        {!isEmbedMode && isAiSidebarOpen && (
          <Suspense fallback={null}>
            <AiDeveloperSidebar
              isOpen={isAiSidebarOpen}
              onClose={() => setIsAiSidebarOpen(false)}
              activeFile={activeFile}
              language={activeLanguage}
              selectedCode={selectedEditorCode}
              stderrText={terminalEntries.filter((e) => e.type === 'stderr').map((e) => e.text).join('\n') || (lastStats ? lastStats.stderr : '')}
              lastStats={lastStats}
              onApplyCode={(newCode) => handleCodeChange(newCode)}
            />
          </Suspense>
        )}
      </main>

      {/* Mobile Code Typing Accessory Bar (Symbols, Tab, Undo/Redo) */}
      {isMobile && mobileActiveTab === 'editor' && (
        <MobileAccessoryBar
          onInsertText={handleInsertText}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onEnter={handleEnter}
        />
      )}

      {/* Mobile Bottom Navigation Bar (Visible only on mobile devices when keyboard is closed) */}
      {isMobile && !isKeyboardOpen && (
        <nav className="mobile-view-tabs" aria-label="Mobile workspace view tabs">
          <button
            className={`mobile-tab-btn ${mobileActiveTab === 'editor' ? 'active' : ''}`}
            onClick={() => setMobileActiveTab('editor')}
            id="mobile-tab-editor"
          >
            <Code2 size={16} />
            <span>Code</span>
          </button>

          <button
            className={`mobile-tab-btn ${mobileActiveTab === 'terminal' ? 'active' : ''}`}
            onClick={() => { setMobileActiveTab('terminal'); setRightPaneView('console'); }}
            id="mobile-tab-terminal"
          >
            <Terminal size={16} />
            <span>Terminal</span>
            {lastStats && (
              <span className={`mobile-tab-dot ${lastStats.code === 0 ? 'success' : 'error'}`} />
            )}
          </button>

          <button
            className={`mobile-tab-btn ${mobileActiveTab === 'xray' ? 'active' : ''}`}
            onClick={() => { setMobileActiveTab('xray'); setRightPaneView('xray'); }}
            id="mobile-tab-xray"
          >
            <Cpu size={16} />
            <span>X-Ray</span>
          </button>

          <button
            className={`mobile-tab-btn ${mobileActiveTab === 'graphical' ? 'active' : ''}`}
            onClick={() => { setMobileActiveTab('graphical'); setRightPaneView('graphical'); }}
            id="mobile-tab-flowchart"
          >
            <GitFork size={16} />
            <span>Flowchart</span>
          </button>

          <button
            className={`mobile-tab-btn ${mobileActiveTab === 'testcases' ? 'active' : ''}`}
            onClick={() => { setMobileActiveTab('testcases'); setRightPaneView('testcases'); }}
            id="mobile-tab-testcases"
          >
            <FlaskConical size={16} />
            <span>Judge</span>
          </button>

          <button
            className={`mobile-tab-btn ${mobileActiveTab === 'memory' ? 'active' : ''}`}
            onClick={() => { setMobileActiveTab('memory'); setRightPaneView('memory'); }}
            id="mobile-tab-memory"
          >
            <Database size={16} />
            <span>Memory</span>
          </button>

          <button
            className={`mobile-tab-btn ${mobileActiveTab === 'gui' ? 'active' : ''}`}
            onClick={() => { setMobileActiveTab('gui'); setRightPaneView('gui'); }}
            id="mobile-tab-gui"
            title="Visual GUI & MATLAB Plot Output"
          >
            <Monitor size={16} />
            <span>GUI/Plot</span>
          </button>

          {activeLanguage === 'html' && (
            <button
              className={`mobile-tab-btn ${mobileActiveTab === 'preview' ? 'active' : ''}`}
              onClick={() => { setMobileActiveTab('preview'); setRightPaneView('preview'); }}
              id="mobile-tab-preview"
            >
              <Globe size={16} />
              <span>Preview</span>
            </button>
          )}

          <button
            className={`mobile-tab-btn ${isSidebarOpen ? 'active' : ''}`}
            onClick={() => setIsSidebarOpen(prev => !prev)}
            id="mobile-tab-files"
          >
            <FolderTree size={16} />
            <span>Files</span>
          </button>
        </nav>
      )}

      <Suspense fallback={null}>
        {/* Algorithm & Data Structures Template Library Modal */}
        {isAlgorithmModalOpen && (
          <AlgorithmModal
            isOpen={isAlgorithmModalOpen}
            onClose={() => setIsAlgorithmModalOpen(false)}
            onOpenInNewTab={handleOpenAlgorithmInNewTab}
            onLoadIntoCurrent={handleLoadAlgorithmIntoCurrent}
            currentLanguage={activeLanguage}
          />
        )}

        {/* AI Code & Flow Intelligence Modal */}
        {isAiModalOpen && (
          <AiExplainerModal
            isOpen={isAiModalOpen}
            onClose={() => setIsAiModalOpen(false)}
            code={activeFile.code}
            language={activeLanguage}
            onApplyOptimizedCode={handleCodeChange}
            onSelectLine={handleSelectLine}
          />
        )}

        {/* University Lab Practical Report & Interview Record Modal */}
        {isLabReportModalOpen && (
          <LabReportModal
            isOpen={isLabReportModalOpen}
            onClose={() => setIsLabReportModalOpen(false)}
            code={activeFile.code}
            language={activeLanguage}
            studentInfo={collegeStudentInfo}
            terminalOutput={terminalEntries.map(e => e.text).join('')}
            lastStats={lastStats}
            activeFileName={activeFile.name}
          />
        )}

        {/* Polyglot Code Transpiler Modal */}
        {isTranspilerModalOpen && (
          <CodeTranspilerModal
            isOpen={isTranspilerModalOpen}
            onClose={() => setIsTranspilerModalOpen(false)}
            sourceCode={activeFile.code}
            sourceLanguage={activeLanguage}
            onApplyConvertedCode={(newCode, newLang) => {
              const extMap = {
                python: 'py', cpp: 'cpp', c: 'c', java: 'java', jdbc: 'java', javascript: 'js',
                typescript: 'ts', rust: 'rs', go: 'go', csharp: 'cs', php: 'php',
                ruby: 'rb', kotlin: 'kt', swift: 'swift', dart: 'dart', sql: 'sql'
              };
              const ext = extMap[newLang] || 'txt';
              const parts = activeFile.name.split('.');
              let base = parts.length > 1 ? parts.slice(0, -1).join('.') : parts[0];
              if (newLang === 'java' && base.toLowerCase() === 'main') base = 'Main';
              const newName = `${base}.${ext}`;

              setManualLanguage(newLang);
              setFiles(prev => prev.map(f => f.id === activeFileId ? {
                ...f,
                name: newName,
                language: newLang,
                code: newCode
              } : f));

              if (editorInstanceRef.current) {
                editorInstanceRef.current.setValue(newCode);
              }
            }}
          />
        )}

        {/* College Exam Mode Setup / PIN Exit / Security Lockdown Modal */}
        <CollegeModeModal
          isOpen={collegeModalState.isOpen}
          mode={collegeModalState.mode}
          onClose={() => setCollegeModalState({ isOpen: false, mode: 'setup' })}
          onActivateCollegeMode={handleActivateCollegeMode}
          onDeactivateCollegeMode={handleDeactivateCollegeMode}
          onOpenAdminPortal={() => {
            setCollegeModalState({ isOpen: false, mode: 'setup' });
            handleOpenCollegeAdmin();
          }}
          currentPin={collegePin}
          violationsCount={collegeViolations}
          studentInfo={collegeStudentInfo}
          examDuration={collegeStartTime ? Math.floor((Date.now() - collegeStartTime) / 1000) : 0}
          code={activeFile.code}
        />

        {/* Separate College Admin Portal */}
        <CollegeAdminPortal
          isOpen={isCollegeAdminPortalOpen}
          onClose={handleCloseCollegeAdmin}
          onLockSystemFromPortal={(config) => handleActivateCollegeMode(config)}
          onUnlockSystemFromPortal={() => handleDeactivateCollegeMode()}
        />
      </Suspense>

      {/* Strict System Locked Overlay (Only PIN Text and Accept Button) */}
      <SystemLockedOverlay
        isLocked={isSystemLocked}
        correctPin={collegePin}
        onUnlock={handleUnlockFromSystemLock}
      />

      {/* Direct Fullscreen Enforcer Takeover Screen (Desktop Only) */}
      {isCollegeMode && !isMobile && !isFullscreenActive && (
        <div 
          className="college-fullscreen-takeover"
          onClick={requestSystemFullscreen}
          onPointerDown={requestSystemFullscreen}
          role="dialog"
          aria-modal="true"
        >
          <div className="takeover-box">
            <div className="takeover-radar">
              <ShieldAlert size={52} className="takeover-icon" />
            </div>
            <h2 className="takeover-title">🔒 COLLEGE EXAM LOCKDOWN ACTIVATED</h2>
            <p className="takeover-desc">
              The College Administrator has placed this lab terminal into strict Exam Kiosk Mode.
            </p>
            <div className="takeover-action-prompt">
              <span className="takeover-pulse-circle"></span>
              <span>CLICK ANYWHERE ON SCREEN TO ENTER FULLSCREEN MODE</span>
            </div>
            <button 
              type="button" 
              className="takeover-launch-btn"
              onClick={requestSystemFullscreen}
              id="btn-takeover-fullscreen"
            >
              Enter Fullscreen Exam Now ➔
            </button>
            <p className="takeover-fineprint">
              ⚠️ Note: Exiting fullscreen, switching tabs (Alt+Tab), or inspecting code will be reported to the College Admin Portal as a cheating violation.
            </p>
          </div>
        </div>
      )}

      <Suspense fallback={null}>
        {/* Share Code Modal */}
        {isShareModalOpen && (
          <ShareCodeModal
            isOpen={isShareModalOpen}
            onClose={() => setIsShareModalOpen(false)}
            code={activeFile.code}
            language={activeLanguage}
            fileName={activeFile.name}
            isLiveMode={Boolean(liveRoomId)}
            liveRoomId={liveRoomId}
            liveStatus={liveStatus}
            livePeers={livePeers}
            onToggleLiveMode={handleToggleLiveMode}
            onEndLiveSession={() => handleToggleLiveMode(false)}
          />
        )}

        {/* VS Code-Style Command Palette */}
        {isCommandPaletteOpen && (
          <CommandPaletteModal
            isOpen={isCommandPaletteOpen}
            onClose={() => setIsCommandPaletteOpen(false)}
            onRun={handleRun}
            onClearConsole={handleClearConsole}
            onFormatCode={handleFormatCode}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
            onOpenTemplates={() => setIsAlgorithmModalOpen(true)}
            onOpenAiExplainer={() => setIsAiModalOpen(true)}
            onOpenLabReport={() => setIsLabReportModalOpen(true)}
            onOpenTranspiler={() => setIsTranspilerModalOpen(true)}
            onOpenCollegeMode={() => setCollegeModalState({ isOpen: true, mode: 'setup' })}
            onOpenShareCode={() => setIsShareModalOpen(true)}
            onChangeRightPaneView={(view) => setRightPaneView(view)}
            onSelectLanguage={handleLanguageChange}
            onDownloadCode={handleDownloadCode}
          />
        )}

        {/* AI-Powered One-Click Fix Debugger & Code Doctor Modal */}
        {isAiHealerModalOpen && (
          <AiOneClickDebuggerModal
            isOpen={isAiHealerModalOpen}
            onClose={() => setIsAiHealerModalOpen(false)}
            healingData={aiHealingData}
            code={activeFile ? activeFile.code : ''}
            language={activeFile ? activeFile.language : manualLanguage}
            stderr={terminalEntries.filter(e => e.type === 'stderr').map(e => e.text).join('\n') || (lastStats ? lastStats.stderr : '')}
            stdout={terminalEntries.filter(e => e.type === 'stdout').map(e => e.text).join('\n')}
            lastStats={lastStats}
            onApplyFix={(fixedCode) => {
              if (!fixedCode || !activeFile) return;
              handleCodeChange(fixedCode);
              if (editorInstanceRef.current) {
                editorInstanceRef.current.setValue(fixedCode);
              }
              setTerminalEntries(prev => [
                ...prev,
                { type: 'system', text: '\n✨ [AI One-Click Fix]: Clean AST repaired patch applied to editor!\n' }
              ]);
            }}
            onApplyAndRun={(fixedCode) => {
              if (!fixedCode || !activeFile) return;
              handleCodeChange(fixedCode);
              if (editorInstanceRef.current) {
                editorInstanceRef.current.setValue(fixedCode);
              }
              setTerminalEntries(prev => [
                ...prev,
                { type: 'system', text: '\n⚡ [AI One-Click Fix]: Applied patch! Re-running code pipeline...\n' }
              ]);
              setTimeout(() => {
                handleRun();
              }, 150);
            }}
          />
        )}

        {/* GitHub Version Control & Codespaces Modal */}
        {isGitModalOpen && (
          <GitControlModal
            isOpen={isGitModalOpen}
            onClose={() => setIsGitModalOpen(false)}
            files={files}
            activeFile={activeFile}
            onUpdateFileCode={(code) => handleCodeChange(code)}
            onAddFiles={(newFiles) => {
              if (!newFiles || !newFiles.length) return;
              setFiles(prev => [...prev, ...newFiles]);
              setActiveFileId(newFiles[0].id);
              setTerminalEntries(prev => [
                ...prev,
                { type: 'system', text: `\n[Git Engine]: Cloned ${newFiles.length} file(s) into workspace successfully!\n` }
              ]);
            }}
          />
        )}
      </Suspense>

      {/* Desktop Professional Status Bar (Hidden in Embed Widget mode) */}
      {!isMobile && !isEmbedMode && (
        <StatusBar
          cursorLine={cursorPos.line}
          cursorCol={cursorPos.col}
          language={activeLanguage}
          langName={detectedLangInfo?.name || 'Python 3.12'}
          lastStats={lastStats}
          userProfile={userProfile}
          onOpenProfileModal={() => setIsProfileModalOpen(true)}
          onOpenGit={() => setIsGitModalOpen(true)}
          onOpenAiHealer={() => {
            const currentCode = activeFile ? activeFile.code : '';
            const currentLang = activeFile ? activeFile.language : manualLanguage;
            const stderrText = terminalEntries.filter(e => e.type === 'stderr').map(e => e.text).join('\n') || (lastStats ? lastStats.stderr : '');
            const stdoutText = terminalEntries.filter(e => e.type === 'stdout').map(e => e.text).join('\n');
            const diagnosis = diagnoseAndHealError(currentCode, currentLang, stderrText, stdoutText, lastStats);
            setAiHealingData(diagnosis);
            setIsAiHealerModalOpen(true);
          }}
          onOpenTerminal={() => setRightPaneView('console')}
          onOpenLanguageModal={() => setIsLanguageModalOpen(true)}
          theme={theme}
        />
      )}

      <Suspense fallback={null}>
        {/* Universal 116+ Languages & Compiler Hub Modal */}
        {isLanguageModalOpen && (
          <LanguageMatrixModal
            isOpen={isLanguageModalOpen}
            onClose={() => setIsLanguageModalOpen(false)}
            currentLanguage={activeLanguage}
            onSelectLanguage={handleLanguageChange}
          />
        )}

        {/* S-Tier 1: Universal Virtual Judge (OJ System) */}
        {isUniversalJudgeOpen && (
          <UniversalJudgeModal
            isOpen={isUniversalJudgeOpen}
            onClose={() => setIsUniversalJudgeOpen(false)}
            activeLanguage={activeLanguage}
            currentCode={activeFile.code}
            onLoadProblemIntoEditor={({ code, language, problem }) => {
              if (!activeFile) return;
              handleCodeChange(code);
              if (editorInstanceRef.current) {
                editorInstanceRef.current.setValue(code);
              }
              if (language && language !== manualLanguage) {
                setManualLanguage(language);
              }
              setRightPaneView('testcases');
              setTerminalEntries(prev => [
                ...prev,
                { type: 'system', text: `\n✨ [Virtual Judge]: Problem "${problem.title}" (${problem.platformName}) loaded into editor.\n` }
              ]);
            }}
          />
        )}

        {/* S-Tier 1: 1v1 Speed Coding Arenas */}
        {isSpeedArenaOpen && (
          <SpeedCodingArenaModal
            isOpen={isSpeedArenaOpen}
            onClose={() => setIsSpeedArenaOpen(false)}
            activeLanguage={activeLanguage}
          />
        )}

        {/* S-Tier 1: Global Leaderboards, Streaks & Coding Badges */}
        {isLeaderboardBadgesOpen && (
          <LeaderboardBadgesModal
            isOpen={isLeaderboardBadgesOpen}
            onClose={() => setIsLeaderboardBadgesOpen(false)}
          />
        )}

        {/* S-Tier 2: Full-Stack Cloud Workspace Architectures */}
        {isFullStackWorkspaceOpen && (
          <FullStackWorkspaceModal
            isOpen={isFullStackWorkspaceOpen}
            onClose={() => setIsFullStackWorkspaceOpen(false)}
            onApplyWorkspaceFiles={(newFiles) => {
              if (!newFiles || !newFiles.length) return;
              setFiles(newFiles);
              setActiveFileId(newFiles[0].id);
              const lang = newFiles[0].language || 'javascript';
              setManualLanguage(lang);
              setRightPaneView('preview');
              setTerminalEntries(prev => [
                ...prev,
                { type: 'system', text: `\n🚀 [Full-Stack Sandbox Initialized]: Loaded ${newFiles.length} workspace files. Hot-reload preview online.\n` }
              ]);
            }}
          />
        )}

        {/* S-Tier 2: Ephemeral Web Terminal */}
        {isEphemeralTerminalOpen && (
          <EphemeralTerminalModal
            isOpen={isEphemeralTerminalOpen}
            onClose={() => setIsEphemeralTerminalOpen(false)}
            files={files}
            onCreateFileFromTerminal={(fileName) => {
              handleCreateFile('file');
            }}
            onRunDevServer={() => {
              setRightPaneView('preview');
            }}
          />
        )}

        {/* S-Tier 3: Time & Space Complexity Visualizer */}
        {isComplexityVisualizerOpen && (
          <ComplexityVisualizerModal
            isOpen={isComplexityVisualizerOpen}
            onClose={() => setIsComplexityVisualizerOpen(false)}
            code={activeFile.code}
            language={activeLanguage}
          />
        )}

        {/* S-Tier 3: One-Click Serverless Deployment */}
        {isServerlessDeployOpen && (
          <ServerlessDeploymentModal
            isOpen={isServerlessDeployOpen}
            onClose={() => setIsServerlessDeployOpen(false)}
            files={files}
          />
        )}

        {/* S-Tier 4: AI Smart Proctoring Hub */}
        {isSmartProctoringOpen && (
          <AiSmartProctoringModal
            isOpen={isSmartProctoringOpen}
            onClose={() => setIsSmartProctoringOpen(false)}
            violationsCount={collegeViolations}
            isCollegeMode={isCollegeMode}
            onViolationOccurred={(count) => {
              setCollegeViolations(count);
            }}
          />
        )}

        {/* S-Tier 4: Automated Batch Grading Engine */}
        {isBatchGradingOpen && (
          <BatchGradingModal
            isOpen={isBatchGradingOpen}
            onClose={() => setIsBatchGradingOpen(false)}
          />
        )}
      </Suspense>

      {/* Developer Profile Modal (Name, Mobile, Email) - Access Gatekeeper */}
      <UserProfileModal
        isOpen={isProfileModalOpen}
        isMandatory={!isProfileRegistered(userProfile)}
        onClose={() => {
          if (isProfileRegistered(userProfile)) {
            setIsProfileModalOpen(false);
          }
        }}
        onProfileUpdated={(updatedProfile) => {
          setUserProfile(updatedProfile);
          if (isProfileRegistered(updatedProfile)) {
            setIsProfileModalOpen(false);
          }
        }}
      />

    </div>
  );
}
