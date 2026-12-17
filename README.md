# Where's Rust?

A fast, client-side open-source app gallery for discovering Rust-built applications and finding Rust alternatives to classic software.

Powered by a single JSON dataset (`src/data/apps.json`), **Where's Rust?** lets you search by original program name, alias, app title, tag, or description, and inspect repository links, platforms, highlights, and build/run instructions across both smartphones and desktop screens.

## Features

- **Original Program Lookup**: Search by the program you already use (e.g., `CapCut`, `Photoshop`, `Premiere Pro`, `Lightroom`, `explorer.exe`) to immediately surface its Rust alternative.
- **JSON-Driven Gallery**: All app entries live in [`src/data/apps.json`](src/data/apps.json) with zero backend or database required.
- **Responsive Mobile & Desktop UI**: Mobile-first card grid (`1` column on phones, `2` on tablets, `3` on wide desktop screens), touch-friendly controls, and a responsive bottom-sheet / modal detail view.
- **Flexible Icons**: Accepts either an image URL (with automatic fallback if the image fails to load) or a Material Symbols Rounded icon name.
- **Dark & Light Themes**: Persisted theme toggle respecting system preferences, plus `/` keyboard shortcut to focus search on desktop.
- **Offline-Ready Icons**: Bundles `material-symbols` locally via Vite—no external icon CDN required.

## Tech Stack

- **[Svelte 5](https://svelte.dev/)** (runes + TypeScript)
- **[Bun](https://bun.sh/)** (package manager & script runner)
- **[Vite](https://vite.dev/)** (dev server & static client build)
- **[Tailwind CSS v4](https://tailwindcss.com/)** (`@tailwindcss/vite`)
- **[Material Symbols](https://fonts.google.com/icons)** (`material-symbols` rounded font)

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) installed (`bun --version`)

### Installation & Development

```bash
# Install dependencies
bun install

# Start the development server
bun run dev
```

### Type Checking & Production Build

```bash
# Run Svelte and TypeScript checks
bun run check

# Build the static client-side bundle into dist/
bun run build

# Preview the production build locally
bun run preview
```

## Project Structure

```text
.
├── index.html
├── package.json
├── vite.config.ts
└── src/
    ├── App.svelte                       # Main search, filters, grid, and theme toggle
    ├── app.css                          # Tailwind CSS v4 & Material Symbols setup
    ├── main.ts                          # App entry point
    ├── data/
    │   └── apps.json                    # App catalog data source
    └── lib/
        ├── types.ts                     # TypeScript interfaces (AppEntry, SortMode, etc.)
        ├── search.ts                    # Search, original-program matching, and sorting
        └── components/
            ├── AppCard.svelte           # Gallery card component
            ├── AppDetailModal.svelte    # Responsive details sheet / modal
            ├── AppIcon.svelte           # Image URL + Material Symbol fallback icon
            └── Icon.svelte              # Material Symbols wrapper
```

## Contributing by Adding Apps (`src/data/apps.json`)

Contributions are welcome! Adding a new open-source Rust app only requires editing [`src/data/apps.json`](src/data/apps.json) and opening a pull request.

### 1. Entry Schema (`AppEntry`)

Each object in the `src/data/apps.json` array follows the [`AppEntry`](src/lib/types.ts) interface:

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | Unique lowercase slug (e.g., `"photocraft"`). |
| `name` | `string` | Yes | Display name of the app. |
| `repoUrl` | `string` | Yes | Direct URL to the open-source repository. |
| `homepageUrl` | `string` | No | Optional project website or documentation URL. |
| `description` | `string` | Yes | Clear, concise summary of what the app does. |
| `originalProgram` | `string` | Yes | The classic/original program this app replaces or parallels (e.g., `"Adobe Photoshop"`). |
| `originalAliases` | `string[]` | Yes | Lowercase search aliases and related tool names (e.g., `["photoshop", "psd", "gimp"]`). |
| `originalLanguage` | `string` | Yes | Language/stack of the original program (e.g., `"C++"`). |
| `rustNote` | `string` | Yes | Brief note explaining the Rust implementation or relationship to the original program. |
| `category` | `string` | Yes | Category label (existing categories auto-populate the filter bar; e.g., `"Photo & Design"`, `"Video & Media"`, `"System & Desktop"`). |
| `tags` | `string[]` | Yes | Short lowercase keywords for discovery and search (e.g., `["photo-editor", "pure-rust"]`). |
| `license` | `string` | Yes | SPDX or short license identifier (e.g., `"Apache-2.0"`, `"MIT / Apache-2.0"`). |
| `platforms` | `string[]` | Yes | Supported platforms (e.g., `["Linux", "macOS", "Windows", "Web"]`). |
| `installCommand` | `string` | No | Optional copyable CLI install or build command shown in the Details modal. |
| `icon` | `string` | No | Image URL (`https://...`, `/icons/...`) **or** a [Material Symbols](https://fonts.google.com/icons) icon name (e.g., `"palette"`). |
| `fallbackIcon` | `string` | No | Material Symbol name used if `icon` is an image URL that fails to load (defaults to `"deployed_code"`). |
| `highlights` | `string[]` | Yes | 2–4 concise bullet points highlighting key features shown in the Details modal. |

### 2. Icon Behavior (`icon` & `fallbackIcon`)

[`AppIcon.svelte`](src/lib/components/AppIcon.svelte) handles icons automatically:

- **Image URL**: If `icon` starts with `http://`, `https://`, `data:image/`, `/`, or ends with an image extension (`.png`, `.jpg`, `.jpeg`, `.svg`, `.webp`, `.gif`, `.ico`), it renders an `<img>`. If that image fails to load, it gracefully falls back to `fallbackIcon` (or `"deployed_code"`).
- **Material Symbol**: If `icon` is a Material Symbols ligature name (such as `"movie"`, `"palette"`, or `"tune"`), it renders the bundled vector symbol directly.

### 3. Example Entry

```json
{
  "id": "example-app",
  "name": "ExampleApp",
  "repoUrl": "https://github.com/org/example-app",
  "homepageUrl": "https://example.org",
  "description": "Concise description of the open-source Rust application.",
  "originalProgram": "Original Tool",
  "originalAliases": ["original tool", "alias-one", "alias-two"],
  "originalLanguage": "C++",
  "rustNote": "Written from scratch in Rust with native desktop support.",
  "category": "Video & Media",
  "tags": ["rust", "open-source", "cli"],
  "license": "MIT / Apache-2.0",
  "platforms": ["Linux", "macOS", "Windows"],
  "installCommand": "cargo install example-app",
  "icon": "https://example.org/logo.png",
  "fallbackIcon": "deployed_code",
  "highlights": [
    "Key capability or performance advantage",
    "Notable format, protocol, or workflow support",
    "Cross-platform or offline-first benefit"
  ]
}
```

### 4. Contribution Checklist

1. Fork the repository and create a new branch.
2. Add your entry to [`src/data/apps.json`](src/data/apps.json) with valid JSON syntax and an accurate `repoUrl` and `license`.
3. Optionally add a well-known alias to `QUICK_ORIGINAL_LOOKUPS` in [`src/lib/search.ts`](src/lib/search.ts) if appropriate.
4. Run checks and build locally to ensure there are no schema or TypeScript errors:
   ```bash
   bun run check
   bun run build
   ```
5. Open a pull request describing the app you added.

## License

Check individual application cards and repositories for each listed project's open-source license.
