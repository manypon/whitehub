# Security and privacy

WhiteHub is an independent local desktop workspace.

- Discord and email profiles are manually managed metadata, not authenticated sessions.
- No reading credentials, tokens, cookies, browser profiles, or login codes.
- Renderer process is sandboxed with context isolation, no Node integration and no arbitrary remote navigation.
- IPC exposes only narrow application operations; external destinations are allowlisted.
- The file browser stays within the directory selected by the user and resolves paths before use.
- Records and backup JSON are local and unencrypted. Do not store passwords or API secrets in records.

If you discover a security issue, report it privately to the repository owner so it can be fixed before details are published. Never attach credentials or personal application data.
