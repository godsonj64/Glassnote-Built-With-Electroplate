# Contributing to Glass Note

Thank you for considering contributing! Here are the guidelines.

## How to Contribute

1. **Fork** the repository.
2. **Create a feature branch** (`git checkout -b feature/amazing-feature`).
3. **Commit your changes** (`git commit -m 'Add some amazing feature'`).
4. **Push to the branch** (`git push origin feature/amazing-feature`).
5. **Open a Pull Request**.

## Code Style

- Use modern JavaScript (ES6+) with strict mode.
- Follow the existing formatting (no linter yet; keep files clean).
- Use `const` and `let` instead of `var`.
- Keep functions small and focused.
- Use async/await for asynchronous code.

## Security

- **Never** disable `contextIsolation` or `nodeIntegration` in `webPreferences`.
- **Always** validate and sanitize user input in IPC handlers.
- **Do not** expose Node.js APIs to the renderer without explicit need.
- If you change encryption logic, ensure backward compatibility is documented.

## Testing

Currently there is no test suite. If you add tests, use a framework like Jest or Mocha. Ensure any changes do not break the existing functionality.

## Pull Request Checklist

- [ ] My code follows the project's code style.
- [ ] I have performed a self-review of my changes.
- [ ] I have commented my code, particularly in hard‑to‑understand areas.
- [ ] My changes generate no new warnings.
- [ ] I have updated the README.md if necessary.

## Reporting Issues

Open an issue on GitHub with:
- A clear description of the problem.
- Steps to reproduce.
- Your OS and Electron version (run `npm ls electron`).

Thank you for helping improve Glass Note!
