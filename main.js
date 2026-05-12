const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const initSqlJs = require('sql.js');

let mainWindow;

// Database reference
let db;
const dbPath = path.join(app.getPath('userData'), 'notes.db');
const keyFilePath = path.join(app.getPath('userData'), 'encryption.key');

// --- Encryption helpers (AES-256-GCM) ---
function getOrCreateKey() {
  if (fs.existsSync(keyFilePath)) {
    return fs.readFileSync(keyFilePath);
  }
  const key = crypto.randomBytes(32);
  fs.writeFileSync(keyFilePath, key);
  return key;
}

function encryptBuffer(buffer) {
  const key = getOrCreateKey();
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const authTag = cipher.getAuthTag();
  // Format: iv (16) + authTag (16) + ciphertext
  return Buffer.concat([iv, authTag, encrypted]);
}

function decryptBuffer(encryptedBuffer) {
  const key = getOrCreateKey();
  const iv = encryptedBuffer.slice(0, 16);
  const authTag = encryptedBuffer.slice(16, 32);
  const data = encryptedBuffer.slice(32);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(data), decipher.final()]);
}
// ---------------------------------------

async function loadDatabase() {
  const SQL = await initSqlJs();
  if (fs.existsSync(dbPath)) {
    try {
      const encryptedBuffer = fs.readFileSync(dbPath);
      const buffer = decryptBuffer(encryptedBuffer);
      db = new SQL.Database(buffer);
    } catch (err) {
      // If decryption fails (e.g. key mismatch), fall back to empty DB
      console.error('Failed to decrypt database, creating new one:', err.message);
      db = new SQL.Database();
    }
  } else {
    db = new SQL.Database();
  }
  db.run(`
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL DEFAULT '',
      tags TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    )
  `);
  // Add sample notes if empty
  const count = db.exec("SELECT COUNT(*) as c FROM notes")[0].values[0][0];
  if (count === 0) {
    const insert = db.prepare("INSERT INTO notes (title, content, tags, created_at, updated_at) VALUES (?,?,?,datetime('now','localtime'),datetime('now','localtime'))");
    insert.run(["Welcome", "This is your first note. Start typing!", "getting-started"]);
    insert.run(["Glassmorphic Design", "Notes have a glass-like effect with blur and transparency.", "design"]);
    insert.run(["The Art of Note-Taking",
`There is something profoundly human about the act of writing down our thoughts. Long before screens illuminated our desks, scribes pressed stylus into wax, monks illuminated manuscripts by candlelight, and thinkers filled journals with the raw material of ideas. Note-taking, in its essence, is the art of transforming ephemeral thought into permanent form.

When we write, we do more than record. We slow down the frantic pace of the mind. A thought, once captured, can be examined from different angles. It can be connected to other ideas, challenged, refined, or discarded. The blank page or empty document is a space of infinite possibility — a laboratory where hypotheses about the world and about ourselves can be tested without consequence.

The best note-taking systems are those that fade into the background, allowing the writer to focus entirely on content. Whether you prefer the tactile feel of fountain pen on cotton paper or the crisp glow of a digital editor, the medium matters less than the practice. What matters is the habit of capturing, of reflecting, of making visible the invisible architecture of our thinking.

In an age of information overload, the humble note is an act of curation. It says: this matters enough to preserve. This idea deserves a home. And in that small act of preservation, we build the foundation for deeper understanding, creativity, and wisdom. The note you take today may be the seed of something extraordinary tomorrow.`, "essay,reflection,philosophy"]);
    insert.free();
    db.run("UPDATE notes SET created_at = datetime('now','-3 days') WHERE id=1");
  }
  saveDatabase();
}

function saveDatabase() {
  const data = db.export();
  const buffer = Buffer.from(data);
  const encryptedBuffer = encryptBuffer(buffer);
  fs.writeFileSync(dbPath, encryptedBuffer);
}

function createWindow() {
  const winOptions = {
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    frame: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  };
  mainWindow = new BrowserWindow(winOptions);
  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  mainWindow.on('closed', () => { mainWindow = null; });

  // Maximize state change events for custom title bar
  mainWindow.on('maximize', () => {
    mainWindow.webContents.send('window:maximize-changed', true);
  });
  mainWindow.on('unmaximize', () => {
    mainWindow.webContents.send('window:maximize-changed', false);
  });
}

app.whenReady().then(async () => {
  await loadDatabase();
  createWindow();

  ipcMain.handle('notes:getAll', () => {
    const result = db.exec("SELECT * FROM notes ORDER BY updated_at DESC")[0];
    if (!result) return [];
    const cols = result.columns;
    return result.values.map(row => {
      const obj = {};
      row.forEach((val, i) => { obj[cols[i]] = val; });
      return obj;
    });
  });

  ipcMain.handle('notes:getById', (event, id) => {
    const idNum = parseInt(id, 10);
    if (isNaN(idNum)) throw new Error('Invalid note ID');
    const stmt = db.prepare("SELECT * FROM notes WHERE id = ?");
    stmt.bind([idNum]);
    if (stmt.step()) {
      const cols = stmt.getColumnNames();
      const vals = stmt.get();
      const obj = {};
      cols.forEach((col, i) => { obj[col] = vals[i]; });
      stmt.free();
      return obj;
    }
    stmt.free();
    return null;
  });

  ipcMain.handle('notes:save', (event, note) => {
    if (!note || typeof note !== 'object') throw new Error('Invalid note data');
    const title = (note.title || '').trim();
    const content = (note.content || '').trim();
    const tags = (note.tags || '').trim();
    if (!title && !content) throw new Error('Note must have a title or content');
    let savedId;
    if (note.id) {
      const idNum = parseInt(note.id, 10);
      if (isNaN(idNum)) throw new Error('Invalid note ID');
      db.run("UPDATE notes SET title=?, content=?, tags=?, updated_at=datetime('now','localtime') WHERE id=?", [title, content, tags, idNum]);
      savedId = idNum;
    } else {
      db.run("INSERT INTO notes (title, content, tags, created_at, updated_at) VALUES (?,?,?,datetime('now','localtime'),datetime('now','localtime'))", [title, content, tags]);
      savedId = db.exec("SELECT last_insert_rowid() as id")[0].values[0][0];
    }
    saveDatabase();
    return { success: true, id: savedId };
  });

  ipcMain.handle('notes:delete', (event, id) => {
    const idNum = parseInt(id, 10);
    if (isNaN(idNum)) throw new Error('Invalid note ID');
    db.run("DELETE FROM notes WHERE id=?", [idNum]);
    saveDatabase();
    return { success: true };
  });

  ipcMain.handle('notes:search', (event, query) => {
    const q = `%${query}%`;
    const result = db.exec("SELECT * FROM notes WHERE title LIKE ? OR content LIKE ? OR tags LIKE ? ORDER BY updated_at DESC", [q, q, q])[0];
    if (!result) return [];
    const cols = result.columns;
    return result.values.map(row => {
      const obj = {};
      row.forEach((val, i) => { obj[cols[i]] = val; });
      return obj;
    });
  });

  ipcMain.handle('notes:exportJSON', async () => {
    try {
      const result = db.exec("SELECT * FROM notes ORDER BY id")[0];
      if (!result) return { success: true, path: null };
      const cols = result.columns;
      const notes = result.values.map(row => {
        const obj = {};
        row.forEach((val, i) => { obj[cols[i]] = val; });
        return obj;
      });
      const filePath = await dialog.showSaveDialog(mainWindow, {
        defaultPath: 'notes-export.json',
        filters: [{ name: 'JSON', extensions: ['json'] }]
      });
      if (filePath.canceled) return { success: false, path: null };
      fs.writeFileSync(filePath.filePath, JSON.stringify(notes, null, 2));
      return { success: true, path: filePath.filePath };
    } catch (err) {
      throw new Error('Export failed: ' + err.message);
    }
  });

  ipcMain.handle('notes:importJSON', async () => {
    try {
      const filePath = await dialog.showOpenDialog(mainWindow, {
        filters: [{ name: 'JSON', extensions: ['json'] }],
        properties: ['openFile']
      });
      if (filePath.canceled) return { success: false, count: 0 };
      const data = fs.readFileSync(filePath.filePaths[0], 'utf8');
      let notes;
      try { notes = JSON.parse(data); } catch { throw new Error('Invalid JSON file'); }
      if (!Array.isArray(notes)) throw new Error('Expected an array of notes');
      let count = 0;
      const insert = db.prepare("INSERT INTO notes (title, content, tags, created_at, updated_at) VALUES (?,?,?,?,?)");
      for (const note of notes) {
        if (note.title || note.content) {
          insert.run([note.title || '', note.content || '', note.tags || '', note.created_at || new Date().toISOString(), note.updated_at || new Date().toISOString()]);
          count++;
        }
      }
      insert.free();
      saveDatabase();
      return { success: true, count };
    } catch (err) {
      throw new Error('Import failed: ' + err.message);
    }
  });

  ipcMain.handle('notes:resetDemo', () => {
    try {
      db.run("DELETE FROM notes");
      const insert = db.prepare("INSERT INTO notes (title, content, tags) VALUES (?,?,?)");
      insert.run(["Welcome", "This is your first note. Start typing!", "getting-started"]);
      insert.run(["Glassmorphic Design", "Notes have a glass-like effect with blur and transparency.", "design"]);
      insert.run(["The Art of Note-Taking",
`There is something profoundly human about the act of writing down our thoughts. Long before screens illuminated our desks, scribes pressed stylus into wax, monks illuminated manuscripts by candlelight, and thinkers filled journals with the raw material of ideas. Note-taking, in its essence, is the art of transforming ephemeral thought into permanent form.

When we write, we do more than record. We slow down the frantic pace of the mind. A thought, once captured, can be examined from different angles. It can be connected to other ideas, challenged, refined, or discarded. The blank page or empty document is a space of infinite possibility — a laboratory where hypotheses about the world and about ourselves can be tested without consequence.

The best note-taking systems are those that fade into the background, allowing the writer to focus entirely on content. Whether you prefer the tactile feel of fountain pen on cotton paper or the crisp glow of a digital editor, the medium matters less than the practice. What matters is the habit of capturing, of reflecting, of making visible the invisible architecture of our thinking.

In an age of information overload, the humble note is an act of curation. It says: this matters enough to preserve. This idea deserves a home. And in that small act of preservation, we build the foundation for deeper understanding, creativity, and wisdom. The note you take today may be the seed of something extraordinary tomorrow.`, "essay,reflection,philosophy"]);
      insert.free();
      saveDatabase();
      return { success: true };
    } catch (err) {
      throw new Error('Reset failed: ' + err.message);
    }
  });

  // Window control IPC handlers
  ipcMain.handle('window:minimize', () => {
    if (mainWindow) mainWindow.minimize();
  });
  ipcMain.handle('window:maximize', () => {
    if (mainWindow) {
      if (mainWindow.isMaximized()) mainWindow.unmaximize();
      else mainWindow.maximize();
    }
  });
  ipcMain.handle('window:close', () => {
    if (mainWindow) mainWindow.close();
  });
  ipcMain.handle('window:isMaximized', () => {
    return mainWindow ? mainWindow.isMaximized() : false;
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
