# Frontend Conventions

- Use function declarations for React components: `function Component() {}`.
- Component props use boolean naming like `isVisible`, `hasChildren`.
- Sort imports and exports with the `simple-import-sort` rules in the root ESLint config. Use the plugin's default grouping (side effects, Node built-ins, external packages, other absolute imports, relative imports), with alphabetical order within groups.
- Self-close empty components and HTML tags.
- Avoid direct DOM manipulation (e.g. `document.querySelector`); use React state/refs.
- Use controlled form components (`value` + `onChange`).
- Use `cn()` for conditional Tailwind classes.
- Use toast notifications for user-facing error handling.
