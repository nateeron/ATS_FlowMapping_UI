# ATS Flow Mapping UI

React app with dark theme and 8 data boxes. Each box shows a label, count, search, and list; clicking a list item calls the API and refreshes all boxes with that filter.

## Setup

```bash
npm install
npm run dev
```

## Config (Base URL & Sub APIs)

Edit **`public/config/apiConfig.json`**:

- **`baseUrl`** – Base URL for all API calls (e.g. `https://api.example.com`).
- **`subApis`** – Object mapping each box key to its path (appended to `baseUrl`).

Example:

```json
{
  "baseUrl": "https://api.example.com",
  "subApis": {
    "ServiceName": "/api/ServiceName",
    "UIFunctionName": "/api/UIFunctionName",
    "Path": "/api/Path",
    "ProjectBase_API_Name": "/api/ProjectBase_API_Name",
    "Name_API_ControllerName": "/api/Name_API_ControllerName",
    "Name_API_Function": "/api/Name_API_Function",
    "Name_DataBase": "/api/Name_DataBase",
    "Name_Stored": "/api/Name_Stored"
  }
}
```

When a list item is clicked, the app refetches all 8 endpoints with a `?filter=...` query so the backend can return filtered data.

## Layout

- Full page (position: fixed, inset 0).
- Dark theme.
- 8 boxes in a grid: ServiceName, UIFunctionName, Path, ProjectBase_API_Name, Name_API_ControllerName, Name_API_Function, Name_DataBase, Name_Stored.
- Each box: label, count, search field, scrollable data list; click item to set active filter and refresh all boxes.

## Build

```bash
npm run build
npm run preview
```

## Troubleshooting

**404 on `/@vite/client` or "Failed to resolve module specifier 'react'"**

This happens when the project path contains **`#`** (e.g. `...\c#\ATS_FlowMapping_UI`). Vite then fails to transform files, so the browser gets raw source and can't resolve `import 'react'`.

- **Fix (automatic on Windows):** Use `npm run dev` as usual. The dev script runs a launcher that creates a directory junction (path without `#`) and starts Vite from there. The first run may print "Created junction: ...".
- **Fix (manual):** Move the project to a folder whose path does **not** contain `#`, then run `npm run dev` from that folder.
- To run Vite directly without the launcher (only if your path has no `#`): `npm run dev:vite`.
