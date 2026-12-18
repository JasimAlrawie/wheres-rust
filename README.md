# Where's Rust?

**Discover open-source Rust alternatives to the software you already use.**

👉 **[Browse the directory at Where's Rust](https://jasimalrawie.github.io/wheres-rust/)**

Whether you're looking for a lighter native replacement for an Electron wrapper, a pure-Rust creative suite, or a faster developer tool, **Where's Rust** helps you search by the classic program you know and find its open-source Rust counterpart in seconds.

---

## What You Can Do on the Website

- **Search by Original Program**: Type a familiar app name (such as `Photoshop`, `CapCut`, `WhatsApp`, `Minecraft`, `SQLite`, or `Playwright`) to immediately surface its Rust alternative.
- **Filter by Category & OS**: Narrow results using the category dropdown (`Communication`, `Games & Engines`, `System & Desktop`, `Photo & Design`, `Video & Media`, `Office & Productivity`, `CAD & 3D`, `Databases & Dev Tools`, `Editors & IDEs`) and OS chips (`Windows`, `macOS`, `Linux`, `Android`, `iOS`, `Web`).
- **Sort Your Way**: Switch between **Recently Added**, **App Name (A–Z)**, or **Original Program (A–Z)**.
- **Inspect Details & Install Commands**: Click any app card to view highlights, supported platforms, license info, repository/homepage links, and copyable install commands.
- **Installable & Offline-Ready (PWA)**: Install **Where's Rust** as an app on desktop or mobile for offline directory browsing, dark/light theme support, and the `/` keyboard shortcut to jump straight to search.

---

## Contributing by Adding Apps (`src/data/apps.json`)

Contributions are welcome! Adding a new open-source Rust app only requires appending an entry to [`src/data/apps.json`](src/data/apps.json) and opening a pull request.

> **Tip:** Add new entries to the **end** of [`src/data/apps.json`](src/data/apps.json) — the site reverses the list so the newest entries appear first under **Sort: Recently Added**.

### 1. Entry Schema (`AppEntry`)

Each object in the `src/data/apps.json` array follows the [`AppEntry`](src/lib/types.ts) interface:

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | Unique lowercase slug (e.g., `"zapfast"`). |
| `name` | `string` | Yes | Display name of the app. |
| `repoUrl` | `string` | Yes | Direct URL to the open-source repository. |
| `homepageUrl` | `string` | No | Optional project website or documentation URL. |
| `description` | `string` | Yes | Clear, concise summary of what the app does. |
| `originalProgram` | `string` | Yes | The classic/original program this app replaces or parallels (e.g., `"WhatsApp Desktop"`). |
| `originalAliases` | `string[]` | Yes | Lowercase search aliases and related tool names (e.g., `["whatsapp", "whatsapp web"]`). |
| `originalLanguage` | `string` | Yes | Language/stack of the original program (e.g., `"C++"`, `"Java"`, `"Proprietary (Electron / WebView2)"`). |
| `rustNote` | `string` | Yes | Brief note explaining the Rust implementation or relationship to the original program. |
| `category` | `string` | Yes | Category label (`"Databases & Dev Tools"`, `"Office & Productivity"`, `"CAD & 3D"`, `"Video & Media"`, `"Photo & Design"`, `"System & Desktop"`, `"Editors & IDEs"`, `"Communication"`, `"Games & Engines"`). New categories auto-populate the filter dropdown and can be assigned an order and icon in [`src/lib/search.ts`](src/lib/search.ts). |
| `tags` | `string[]` | Yes | Short lowercase keywords for discovery and search (e.g., `["pure-rust", "egui"]`). |
| `license` | `string` | Yes | SPDX or short license identifier (e.g., `"MIT"`, `"Apache-2.0"`, `"MIT / Apache-2.0"`). |
| `platforms` | `string[]` | Yes | Supported platforms (e.g., `["Linux", "macOS", "Windows", "Android", "iOS", "Web"]`). |
| `installCommand` | `string` | No | Optional copyable CLI install or build command shown in the Details modal. |
| `icon` | `string` | No | Image URL (`https://...`, `/icons/...`) **or** a [Material Symbols](https://fonts.google.com/icons) icon name (e.g., `"palette"`). |
| `fallbackIcon` | `string` | No | Material Symbol name used if `icon` is an image URL that fails to load (defaults to `"deployed_code"`). |
| `highlights` | `string[]` | Yes | 2–4 concise bullet points highlighting key features shown in the Details modal. |

### 2. Icon Behavior (`icon` & `fallbackIcon`)

[`AppIcon.svelte`](src/lib/components/AppIcon.svelte) resolves icons in the following priority order:

1. **Explicit Image URL**: If `icon` is an image URL (`http://`, `https://`, `data:image/`, `/`, or `.png`/`.jpg`/`.svg`/`.webp`/`.gif`/`.ico`), it renders that image.
2. **GitHub Publisher Avatar**: If no image URL is provided in `icon` (or if the explicit image fails to load), it extracts the owner/organization from `repoUrl` (`https://github.com/<owner>.png?size=128`) and displays the publisher's GitHub avatar.
3. **Material Symbol Fallback**: If `repoUrl` is not a GitHub repository or the GitHub avatar fails to load, it falls back to the Material Symbol name in `icon` (if provided), `fallbackIcon`, or `"deployed_code"`.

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
  "icon": "https://example.org/logo.svg",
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
2. Append your entry to the end of [`src/data/apps.json`](src/data/apps.json) with valid JSON syntax and an accurate `repoUrl` and `license`.
3. If you introduced a new category, optionally add its display order and Material Symbol icon to [`src/lib/search.ts`](src/lib/search.ts).
4. Verify locally with [Bun](https://bun.sh/) before opening your PR:
   ```bash
   bun install
   bun run check
   bun run build
   ```
5. Open a pull request describing the app you added.

## License

Check individual application cards and repositories for each listed project's open-source license.
