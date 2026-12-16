import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Plus,
  Trash2,
  Send,
  Copy,
  Check,
  X,
  Eye,
  Play,
  FileCode2,
  AlertTriangle,
  Languages
} from 'lucide-react';
import { diagnoseAndHealError } from '../services/aiErrorHealer';

const STORAGE_KEY = 'elite_ide_ai_chats_v2';

function extractFirstCodeBlock(text) {
  if (!text) return null;
  const match = text.match(/```[a-zA-Z0-9_+-]*\n([\s\S]*?)```/);
  return match ? match[1].trimEnd() : null;
}

export default function AiDeveloperSidebar({
  isOpen,
  onClose,
  activeFile,
  language,
  selectedCode,
  stderrText,
  lastStats,
  onApplyCode
}) {
  const [conversations, setConversations] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (Array.isArray(saved) && saved.length) return saved;
    } catch {}
    return [{ id: 'conv_1', title: 'New Session', messages: [] }];
  });
  const [activeConvId, setActiveConvId] = useState(() => conversations[0]?.id || 'conv_1');
  const [input, setInput] = useState('');
  const [responseLang, setResponseLang] = useState('en');
  const [includeFileCtx, setIncludeFileCtx] = useState(true);
  const [includeSelectionCtx, setIncludeSelectionCtx] = useState(true);
  const [includeErrorCtx, setIncludeErrorCtx] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedMsgIdx, setCopiedMsgIdx] = useState(null);
  const [previewMsgIdx, setPreviewMsgIdx] = useState(null);
  const [dismissedBlocks, setDismissedBlocks] = useState({});
  const scrollRef = useRef(null);

  const activeConv = conversations.find((c) => c.id === activeConvId) || conversations[0];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations.slice(0, 10)));
    } catch {}
  }, [conversations]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeConv?.messages?.length, isLoading]);

  if (!isOpen) return null;

  const updateActiveMessages = (updater) => {
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== activeConv.id) return c;
        const nextMsgs = typeof updater === 'function' ? updater(c.messages) : updater;
        const firstUser = nextMsgs.find((m) => m.role === 'user');
        return {
          ...c,
          title: firstUser ? firstUser.content.slice(0, 32) : 'New Session',
          messages: nextMsgs
        };
      })
    );
  };

  const handleNewConversation = () => {
    const newId = `conv_${Date.now()}`;
    setConversations((prev) => [{ id: newId, title: 'New Session', messages: [] }, ...prev.slice(0, 9)]);
    setActiveConvId(newId);
    setPreviewMsgIdx(null);
  };

  const handleClearConversation = () => {
    updateActiveMessages([]);
    setPreviewMsgIdx(null);
  };

  const sendPrompt = async (promptText) => {
    const text = (promptText ?? input).trim();
    if (!text || isLoading) return;
    if (!promptText) setInput('');

    const userMsg = { role: 'user', content: text, ts: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
    const nextHistory = [...(activeConv?.messages || []), userMsg];
    updateActiveMessages(nextHistory);
    setIsLoading(true);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ide_copilot',
          message: text,
          language,
          filename: activeFile?.name || 'main',
          code: includeFileCtx ? (activeFile?.code || '') : '',
          selectedCode: includeSelectionCtx ? (selectedCode || '') : '',
          stderr: includeErrorCtx ? (stderrText || '') : '',
          responseLanguage: responseLang,
          history: nextHistory.slice(-8).map((m) => ({ role: m.role, content: m.content }))
        })
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.configured && data.reply) {
        updateActiveMessages((msgs) => [
          ...msgs,
          { role: 'assistant', content: data.reply, source: 'llm', ts: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
        ]);
      } else if (res.ok && data.configured === false) {
        // Honest unconfigured state + real local static diagnostic if error exists
        const diag = stderrText
          ? diagnoseAndHealError(activeFile?.code || '', language, stderrText, '', lastStats)
          : null;
        const diagNote = diag && diag.title
          ? `\n\n**Local Static Diagnostic:** ${diag.title}\n${diag.explanation || ''}${diag.healedCode ? `\n\n\`\`\`${language}\n${diag.healedCode}\n\`\`\`` : ''}`
          : '';
        updateActiveMessages((msgs) => [
          ...msgs,
          {
            role: 'assistant',
            content: `${data.setupNote}${diagNote}`,
            source: 'unconfigured',
            ts: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      } else {
        updateActiveMessages((msgs) => [
          ...msgs,
          {
            role: 'assistant',
            content: data.error || 'Unable to reach AI Developer endpoint.',
            source: 'error',
            ts: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      }
    } catch {
      updateActiveMessages((msgs) => [
        ...msgs,
        {
          role: 'assistant',
          content: 'Network error while contacting /api/assistant.',
          source: 'error',
          ts: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const quickPrompts = [
    { label: 'Explain Code', prompt: selectedCode ? 'Explain the selected code step by step.' : 'Explain this file step by step.' },
    { label: 'Find Bugs', prompt: 'Inspect this code for syntax errors, edge cases, and logical bugs.' },
    { label: 'Optimize', prompt: 'Optimize time and space complexity while preserving behavior, and return the improved code.' },
    { label: 'Unit Tests', prompt: 'Generate unit tests for this code.' },
    { label: 'Explain Error', prompt: stderrText ? 'Explain the latest compiler/runtime error and provide a fixed version.' : 'Review this code for potential runtime errors.' },
    { label: 'README', prompt: 'Generate a concise README.md documenting how this file works.' }
  ];

  return (
    <aside className="ide-ai-sidebar" aria-label="Elite AI Developer">
      <div className="ai-sidebar-header">
        <div className="ai-sidebar-title">
          <Sparkles size={16} />
          <span>Elite AI Developer</span>
        </div>
        <div className="ai-sidebar-header-actions">
          <button
            type="button"
            className="ai-icon-btn"
            onClick={() => setResponseLang((l) => (l === 'en' ? 'te' : 'en'))}
            title="Switch AI response language (English / Telugu)"
          >
            <Languages size={14} />
            <span>{responseLang === 'te' ? 'తెలుగు' : 'EN'}</span>
          </button>
          <button type="button" className="ai-icon-btn" onClick={handleNewConversation} title="New Conversation">
            <Plus size={14} />
          </button>
          <button type="button" className="ai-icon-btn" onClick={handleClearConversation} title="Clear Conversation">
            <Trash2 size={14} />
          </button>
          <button type="button" className="ai-icon-btn" onClick={onClose} title="Close AI Sidebar" aria-label="Close AI Sidebar">
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Conversation History Selector */}
      {conversations.length > 1 && (
        <div className="ai-history-bar">
          <select
            className="ai-history-select"
            value={activeConv.id}
            onChange={(e) => {
              setActiveConvId(e.target.value);
              setPreviewMsgIdx(null);
            }}
            aria-label="Select conversation history"
          >
            {conversations.map((c) => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
        </div>
      )}

      {/* Context Toggles */}
      <div className="ai-context-bar">
        <label className="ai-ctx-pill">
          <input type="checkbox" checked={includeFileCtx} onChange={(e) => setIncludeFileCtx(e.target.checked)} />
          <FileCode2 size={12} />
          <span>{activeFile?.name || 'File'}</span>
        </label>
        <label className="ai-ctx-pill">
          <input type="checkbox" checked={includeSelectionCtx} onChange={(e) => setIncludeSelectionCtx(e.target.checked)} />
          <span>Selection {selectedCode ? `(${selectedCode.split('\n').length}L)` : ''}</span>
        </label>
        {stderrText && (
          <label className="ai-ctx-pill ai-ctx-err">
            <input type="checkbox" checked={includeErrorCtx} onChange={(e) => setIncludeErrorCtx(e.target.checked)} />
            <AlertTriangle size={12} />
            <span>Error</span>
          </label>
        )}
      </div>

      {/* Quick Prompt Chips */}
      <div className="ai-quick-actions">
        {quickPrompts.map((q) => (
          <button key={q.label} type="button" className="ai-quick-chip" onClick={() => sendPrompt(q.prompt)} disabled={isLoading}>
            {q.label}
          </button>
        ))}
      </div>

      {/* Chat Messages */}
      <div className="ai-chat-messages" ref={scrollRef}>
        {(!activeConv?.messages || activeConv.messages.length === 0) ? (
          <div className="ai-empty-state">
            <Sparkles size={22} />
            <p>Ask Elite AI Developer to generate, explain (English or Telugu), debug, optimize, or write tests for <strong>{activeFile?.name}</strong>.</p>
          </div>
        ) : (
          activeConv.messages.map((msg, idx) => {
            const codeSuggestion = msg.role === 'assistant' && !dismissedBlocks[`${activeConv.id}_${idx}`]
              ? extractFirstCodeBlock(msg.content)
              : null;

            return (
              <div key={idx} className={`ai-msg ai-msg-${msg.role}`}>
                <div className="ai-msg-meta">
                  <span>{msg.role === 'user' ? 'You' : 'Elite AI Developer'}</span>
                  {msg.ts && <span>{msg.ts}</span>}
                </div>
                <div className="ai-msg-body">{msg.content}</div>

                {codeSuggestion && (
                  <div className="ai-suggestion-actions">
                    <button
                      type="button"
                      className="ai-sug-btn"
                      onClick={() => {
                        navigator.clipboard?.writeText(codeSuggestion);
                        setCopiedMsgIdx(idx);
                        setTimeout(() => setCopiedMsgIdx(null), 1500);
                      }}
                    >
                      {copiedMsgIdx === idx ? <Check size={12} /> : <Copy size={12} />}
                      <span>{copiedMsgIdx === idx ? 'Copied' : 'Copy'}</span>
                    </button>
                    <button
                      type="button"
                      className="ai-sug-btn"
                      onClick={() => setPreviewMsgIdx(previewMsgIdx === idx ? null : idx)}
                    >
                      <Eye size={12} />
                      <span>{previewMsgIdx === idx ? 'Hide Preview' : 'Preview'}</span>
                    </button>
                    <button
                      type="button"
                      className="ai-sug-btn ai-sug-apply"
                      onClick={() => onApplyCode?.(codeSuggestion)}
                    >
                      <Play size={12} />
                      <span>Apply</span>
                    </button>
                    <button
                      type="button"
                      className="ai-sug-btn"
                      onClick={() => setDismissedBlocks((d) => ({ ...d, [`${activeConv.id}_${idx}`]: true }))}
                    >
                      <X size={12} />
                      <span>Reject</span>
                    </button>
                  </div>
                )}

                {previewMsgIdx === idx && codeSuggestion && (
                  <pre className="ai-diff-preview"><code>{codeSuggestion}</code></pre>
                )}
              </div>
            );
          })
        )}
        {isLoading && (
          <div className="ai-msg ai-msg-assistant">
            <div className="ai-msg-body">Analyzing workspace context...</div>
          </div>
        )}
      </div>

      {/* Input Form */}
      <form
        className="ai-chat-input-form"
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt();
        }}
      >
        <textarea
          className="ai-chat-textarea"
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              sendPrompt();
            }
          }}
          placeholder={responseLang === 'te' ? 'కోడ్ గురించి అడగండి (తెలుగు / English)...' : 'Ask AI Developer about your code...'}
        />
        <button type="submit" className="ai-send-btn" disabled={isLoading || !input.trim()} aria-label="Send prompt">
          <Send size={15} />
        </button>
      </form>
    </aside>
  );
}
