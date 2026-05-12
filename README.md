# Glass Note

[![Electron](https://img.shields.io/badge/Electron-33%2B-blueviolet)](https://www.electronjs.org/)
[![sql.js](https://img.shields.io/badge/sql.js-SQLite-informational)](https://github.com/sql-js/sql.js)
[![License](https://img.shields.io/badge/License-MIT-success)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)
[![Maintenance](https://img.shields.io/badge/Maintained%3F-yes-green.svg)](https://github.com/yourusername/glass-note/graphs/commit-activity)

A beautifully designed, glassmorphic note‑taking desktop app built with **Electron**, **SQLite** (AES‑256‑GCM encrypted on disk), and pure **CSS** animations. Inspired by iOS/Material design, it combines a sleek dark theme with smooth, Framer‑Motion‑like transitions and an animated RGB border on the sidebar.

![Screenshot](./screenshot.png) <!-- Replace with an actual screenshot (e.g. screen.png) when ready -->

---

## Features

- **Glassmorphic UI** — Frosted glass panels, backdrop blur, and subtle shadows.
- **Full CRUD** — Create, read, update, and delete notes with titles, content, and tags.
- **Real‑time search** — Filter notes by title, content, or tags.
- **Export / Import** — Save all notes as JSON or load them back.
- **Reset to Demo** — Instantly restore three sample notes, including a large essay.
- **Encrypted Persistence** — SQLite database file is AES‑256‑GCM encrypted at rest.
- **Custom Title Bar** — Frameless window with drag area, minimize/maximize/close buttons.
- **Keyboard Shortcuts** — `Cmd/Ctrl+S` save, `Cmd/Ctrl+N` new note, `Esc` close settings.
- **Smooth Animations** — Item entry/dismissal, modal slide‑up, and an animated RGB border on selected/hovered notes.
- **Dark / Light Theme Toggle** — Switch between dark and light color schemes from the settings drawer.

## Tech Stack

| Layer          | Technology                                                      |
| -------------- | --------------------------------------------------------------- |
| Desktop Shell  | [Electron](https://www.electronjs.org/) (secure defaults)       |
| Database       | [sql.js](https://github.com/sql-js/sql.js) + AES‑256‑GCM encryption |
| Frontend       | Vanilla JS (ES6), HTML5, CSS3                                   |
| Fonts          | [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans) via Google Fonts |
| Encryption     | Node.js `crypto` module (AES‑256‑GCM)                           |
| Build          | [electron-builder](https://www.electron.build/) (NSIS for Windows) |

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher (v20+ recommended)
- npm (comes with Node.js)

### Installation & Run

```bash
git clone https://github.com/yourusername/glass-note.git
cd glass-note
npm install
npm start
```

The app will open immediately. On first launch it creates a new encrypted database with three sample notes.

### Build (Windows)

```bash
npm run build
```

This uses `electron-builder` to produce an NSIS installer in the `dist/` directory.

### Build (macOS / Linux)

If you want to build for other platforms, add the appropriate targets in `package.json` and run:

```bash
npx electron-builder --mac   # or --linux
```

See [electron-builder documentation](https://www.electron.build/multi-platform-build) for details.

## Project Structure

```
glass-note/
├── main.js               # Electron main process – IPC handlers, encryption, DB
├── preload.js            # Context bridge – exposes API to renderer
├── package.json
├── README.md
├── CONTRIBUTING.md
├── LICENSE
├── .gitignore
├── renderer/
│   ├── index.html        # App UI (title bar, sidebar, editor, settings modal)
│   ├── style.css         # Glassmorphic styles, animations, RGB glow
│   └── app.js            # Renderer logic – event handlers, state management
└── assets/               # (optional) store screenshots, icons
```

## Encryption & Security

The SQLite database file (`notes.db`) is encrypted with **AES‑256‑GCM** using a key stored in the app’s user data folder (`encryption.key`). If that key is lost, your notes become unrecoverable. The key is generated automatically on first launch.

**Important:** Back up the `encryption.key` file if you need to recover notes after reinstallation. You can find it in:

- **Windows:** `%APPDATA%\glass-note\`
- **macOS:** `~/Library/Application Support/glass-note/`
- **Linux:** `~/.config/glass-note/`

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## License

Distributed under the MIT License. See [LICENSE](LICENSE) for more information.

## FAQ

**Is my data safe?**  
Yes. The database is encrypted with AES‑256‑GCM. However, you must keep the `encryption.key` file safe — without it the notes cannot be decrypted.

**Can I sync notes across devices?**  
Not currently. Notes are stored locally only. You can manually export/import JSON files.

**How do I report a bug?**  
Open an issue on GitHub. Please include steps to reproduce, your OS and Electron version.

**Where are the notes stored?**  
In the app’s user data folder (see Encryption & Security section above).

---

*Made with ❤️ by [Your Name / Org]*
