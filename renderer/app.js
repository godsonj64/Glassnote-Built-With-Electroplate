(function() {
  'use strict';

  const api = window.notesAPI;
  let allNotes = [];
  let currentNoteId = null;  // null = no selection, 'new' = creating new
  let isDirty = false;
  let searchQuery = '';
  let isMaximized = false;

  // DOM refs
  const splashScreen = document.getElementById('splash-screen');
  const notesListEl = document.getElementById('notes-list');
  const searchInput = document.getElementById('search-input');
  const newNoteBtn = document.getElementById('new-note-btn');
  const noteTitle = document.getElementById('note-title');
  const noteTags = document.getElementById('note-tags');
  const noteContent = document.getElementById('note-content');
  const noteDate = document.getElementById('note-date');
  const editor = document.getElementById('editor');
  const emptyState = document.getElementById('empty-state');
  const saveBtn = document.getElementById('save-btn');
  const deleteBtn = document.getElementById('delete-btn');
  const settingsBtn = document.getElementById('settings-btn');
  const settingsModal = document.getElementById('settings-modal');
  const settingsClose = document.getElementById('settings-close');
  const themeToggle = document.getElementById('theme-toggle');
  const exportBtn = document.getElementById('export-btn');
  const importBtn = document.getElementById('import-btn');
  const resetBtn = document.getElementById('reset-btn');

  // Title bar controls
  const minimizeBtn = document.getElementById('minimize-btn');
  const maximizeBtn = document.getElementById('maximize-btn');
  const closeBtn = document.getElementById('close-btn');
  const maximizeIcon = document.getElementById('maximize-icon');
  const restoreIcon = document.getElementById('restore-icon');
  const titlebar = document.getElementById('titlebar');

  // Helpers
  function formatDate(dateStr) {
    const d = new Date(dateStr + (dateStr.endsWith('Z') ? '' : 'Z'));
    const now = new Date();
    const diff = now - d;
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff/60000)} min ago`;
    if (diff < 86400000) return `${Math.floor(diff/3600000)}h ago`;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function showError(msg) {
    alert(msg);
  }

  function hideSplash() {
    if (!splashScreen) return;
    splashScreen.classList.add('splash-hidden');
    // Remove from DOM after transition ends for safety
    setTimeout(() => {
      if (splashScreen.parentNode) splashScreen.parentNode.removeChild(splashScreen);
    }, 600);
  }

  async function loadNotes() {
    try {
      allNotes = await api.getAll();
      renderList();
      if (currentNoteId && currentNoteId !== 'new') {
        const exists = allNotes.find(n => n.id === currentNoteId);
        if (!exists) {
          setCurrentNote(null);
        }
      }
      if (!currentNoteId && allNotes.length > 0) {
        selectNote(allNotes[0].id);
      }
    } catch (err) {
      showError('Failed to load notes: ' + err.message);
    }
  }

  function renderList(notes) {
    const list = notes || allNotes;
    notesListEl.innerHTML = '';
    if (list.length === 0) {
      notesListEl.innerHTML = '<div style="padding: 20px; text-align: center; color: var(--text-secondary);">No notes found.</div>';
      return;
    }
    for (const note of list) {
      const item = document.createElement('div');
      item.className = 'note-item' + (note.id === currentNoteId ? ' active' : '');
      item.dataset.id = note.id;
      const title = note.title || 'Untitled';
      const preview = note.content.slice(0, 80).replace(/\n/g, ' ') || 'No content';
      const date = formatDate(note.updated_at);
      item.innerHTML = `<h3>${escapeHTML(title)}</h3><div class="preview">${escapeHTML(preview)}</div><div class="date">${date}</div>`;
      item.addEventListener('click', () => selectNote(note.id));
      notesListEl.appendChild(item);
    }
  }

  function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  async function selectNote(id) {
    if (isDirty) {
      const confirm = window.confirm('You have unsaved changes. Discard?');
      if (!confirm) return;
      isDirty = false;
    }
    try {
      const note = await api.getById(id);
      if (!note) {
        setCurrentNote(null);
        return;
      }
      setCurrentNote(note.id);
      noteTitle.value = note.title || '';
      noteTags.value = note.tags || '';
      noteContent.value = note.content || '';
      noteDate.textContent = 'Updated ' + formatDate(note.updated_at);
      editor.classList.remove('hidden');
      emptyState.classList.add('hidden');
      isDirty = false;
      updateActiveItem();
    } catch (err) {
      showError('Failed to load note: ' + err.message);
    }
  }

  function setCurrentNote(id) {
    currentNoteId = id;
    if (!id) {
      editor.classList.add('hidden');
      emptyState.classList.remove('hidden');
      noteTitle.value = '';
      noteTags.value = '';
      noteContent.value = '';
      noteDate.textContent = '';
    }
  }

  function updateActiveItem() {
    document.querySelectorAll('.note-item').forEach(el => el.classList.remove('active'));
    if (currentNoteId) {
      const active = document.querySelector(`.note-item[data-id="${currentNoteId}"]`);
      if (active) active.classList.add('active');
    }
  }

  async function saveCurrentNote() {
    const title = noteTitle.value.trim();
    const content = noteContent.value.trim();
    const tags = noteTags.value.trim();
    if (!title && !content) {
      showError('Note must have a title or content.');
      return;
    }
    // Brief visual feedback on save button
    saveBtn.style.transform = 'scale(0.95)';
    setTimeout(() => { saveBtn.style.transform = ''; }, 150);
    try {
      const result = await api.save({ id: currentNoteId === 'new' ? null : currentNoteId, title, content, tags });
      if (result.success) {
        isDirty = false;
        if (currentNoteId === 'new') {
          currentNoteId = result.id;
        }
        await loadNotes();
        selectNote(result.id);
      }
    } catch (err) {
      showError('Failed to save: ' + err.message);
    }
  }

  async function deleteCurrentNote() {
    if (!currentNoteId || currentNoteId === 'new') return;
    const confirm = window.confirm('Delete this note? This cannot be undone.');
    if (!confirm) return;
    try {
      await api.delete(currentNoteId);
      currentNoteId = null;
      await loadNotes();
      if (allNotes.length > 0) {
        selectNote(allNotes[0].id);
      } else {
        setCurrentNote(null);
      }
    } catch (err) {
      showError('Failed to delete: ' + err.message);
    }
  }

  async function newNote() {
    if (isDirty) {
      const confirm = window.confirm('Discard unsaved changes?');
      if (!confirm) return;
    }
    currentNoteId = 'new';
    noteTitle.value = '';
    noteTags.value = '';
    noteContent.value = '';
    noteDate.textContent = '';
    editor.classList.remove('hidden');
    emptyState.classList.add('hidden');
    isDirty = false;
    updateActiveItem();
    noteTitle.focus();
  }

  async function searchNotes(query) {
    searchQuery = query.trim();
    if (!searchQuery) {
      await loadNotes();
      return;
    }
    try {
      const results = await api.search(searchQuery);
      allNotes = results;
      renderList(results);
    } catch (err) {
      showError('Search failed: ' + err.message);
    }
  }

  // Window controls
  function updateWindowButtons() {
    if (isMaximized) {
      maximizeIcon.classList.add('hidden');
      restoreIcon.classList.remove('hidden');
      maximizeBtn.title = 'Restore';
    } else {
      maximizeIcon.classList.remove('hidden');
      restoreIcon.classList.add('hidden');
      maximizeBtn.title = 'Maximize';
    }
  }

  minimizeBtn.addEventListener('click', () => api.minimize());
  maximizeBtn.addEventListener('click', () => api.maximize());
  closeBtn.addEventListener('click', () => api.close());

  // Double-click title bar to toggle maximize
  titlebar.addEventListener('dblclick', (e) => {
    // Don't toggle if clicking on a button or control
    if (e.target.closest('.titlebar-btn, #titlebar-controls')) return;
    api.maximize();
  });

  // Listen for maximize state changes from main process
  api.onMaximizeChange((maximized) => {
    isMaximized = maximized;
    updateWindowButtons();
  });

  // Check initial maximize state
  api.isMaximized().then((maximized) => {
    isMaximized = maximized;
    updateWindowButtons();
  });

  // Event listeners
  saveBtn.addEventListener('click', saveCurrentNote);

  deleteBtn.addEventListener('click', deleteCurrentNote);

  newNoteBtn.addEventListener('click', newNote);

  searchInput.addEventListener('input', debounce(function() {
    searchNotes(this.value);
  }, 300));

  noteTitle.addEventListener('input', () => { isDirty = true; });
  noteTags.addEventListener('input', () => { isDirty = true; });
  noteContent.addEventListener('input', () => { isDirty = true; });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 's' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      saveCurrentNote();
    }
    if (e.key === 'n' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      newNote();
    }
    if (e.key === 'Escape') {
      settingsModal.classList.add('hidden');
    }
  });

  // Settings modal
  settingsBtn.addEventListener('click', () => {
    settingsModal.classList.remove('hidden');
  });

  settingsClose.addEventListener('click', () => {
    settingsModal.classList.add('hidden');
  });

  settingsModal.querySelector('.modal-overlay').addEventListener('click', () => {
    settingsModal.classList.add('hidden');
  });

  // Theme toggle - simple dark theme by default, toggle switches to light
  themeToggle.addEventListener('change', () => {
    if (themeToggle.checked) {
      document.documentElement.style.setProperty('--bg', '#0e0e12');
      document.documentElement.style.setProperty('--glass-bg', 'rgba(255,255,255,0.07)');
      document.documentElement.style.setProperty('--text-primary', '#e8e8ed');
      document.documentElement.style.setProperty('--text-secondary', '#98989d');
    } else {
      document.documentElement.style.setProperty('--bg', '#f2f2f7');
      document.documentElement.style.setProperty('--glass-bg', 'rgba(255,255,255,0.6)');
      document.documentElement.style.setProperty('--text-primary', '#1c1c1e');
      document.documentElement.style.setProperty('--text-secondary', '#636366');
    }
  });

  // Export
  exportBtn.addEventListener('click', async () => {
    try {
      const result = await api.exportJSON();
      if (result.success) {
        alert('Notes exported successfully.');
      }
    } catch (err) {
      showError('Export failed: ' + err.message);
    }
  });

  // Import
  importBtn.addEventListener('click', async () => {
    try {
      const result = await api.importJSON();
      if (result.success) {
        alert(`Imported ${result.count} notes.`);
        await loadNotes();
        if (allNotes.length > 0) selectNote(allNotes[0].id);
      }
    } catch (err) {
      showError('Import failed: ' + err.message);
    }
  });

  // Reset demo
  resetBtn.addEventListener('click', async () => {
    const confirm = window.confirm('Reset to demo notes? All current notes will be lost.');
    if (!confirm) return;
    try {
      await api.resetDemo();
      alert('Demo notes restored.');
      await loadNotes();
      if (allNotes.length > 0) selectNote(allNotes[0].id);
    } catch (err) {
      showError('Reset failed: ' + err.message);
    }
  });

  // Initialize
  async function init() {
    // Show splash immediately (already visible by default)
    await loadNotes();
    // Ensure splash is shown for at least 1.5 seconds for a smooth appearance
    setTimeout(() => {
      hideSplash();
    }, 1500);
  }
  init();

  // Utility
  function debounce(fn, delay) {
    let timer;
    return function(...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }
})();
