# Security and privacy

WhiteHub is an independent local desktop workspace.

- Discord and email profiles are manually managed metadata, not authenticated sessions.
- No reading credentials, tokens, cookies, browser profiles, or login codes.
- Renderer process is sandboxed with context isolation, no Node integration and no arbitrary remote navigation.
- IPC exposes only narrow application operations; external destinations are allowlisted.
- The file browser stays within the directory selected by the user and resolves paths before use.
- Local records use Electron safeStorage and Windows DPAPI. If OS encryption is unavailable, the app refuses to persist plaintext records. Legacy files are migrated atomically; ciphertext failures never reset the store. Explicit JSON backups remain unencrypted.
- Update checks contact only the official GitHub Releases endpoint. The installer name, size and digest are validated; downloads are marked as internet files, and installation is user-initiated. Checksums are integrity checks, not publisher signatures. No credential fields, auto-execution, or arbitrary update URLs are supported.

If you discover a security issue, report it privately to the repository owner so it can be fixed before details are published. Never attach credentials or personal application data.
