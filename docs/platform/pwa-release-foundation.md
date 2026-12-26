# PWA packaging (historical)

The playable website beta is permanently cancelled. These notes document the
legacy package and local browser build. Do not publish the package. See the
[current release workflow](release-candidate-workflow.md).

The Web release is packaged exclusively for `/play/`. Vite's base path, the
manifest `start_url` and `scope`, icon URLs, generated service worker, and
Cloudflare header fragment all use that same route. The canonical public URL
is `https://ids.blindsidedgames.com/play/`.

## Offline and update behavior

The build plugin generates `service-worker.js` from the final hashed Vite
bundle. Installation precaches the application shell, hashed JavaScript, CSS,
fonts, images, manifest, and PWA icons. Navigations remain network-first and
fall back to the cached `/play/` shell when offline. Static precached assets
fall back to their cache entries.

The service worker never writes arbitrary requests to CacheStorage. It caches
only the generated package allowlist and never reads or writes IndexedDB,
`localStorage`, save exports, or canonical save envelopes. Browser save data
therefore remains exclusively under the existing persistence repository.

A newly installed worker remains waiting. The current session shows a small
update prompt only after a controlling worker already exists. Selecting
**Save and update** first invokes the production safe-reload boundary. That
boundary must verify a checkpoint and finish orderly runtime shutdown before
the client sends `ACTIVATE_UPDATE` to the waiting worker. The page reloads only
after `controllerchange`. If the browser never confirms activation, a bounded
15-second fallback reloads the already-verified checkpoint instead of leaving
a shut-down runtime on screen. A failed checkpoint leaves the worker waiting
and the current game open so the player can retry.

The controller asks for an update at startup and hourly during a long-running
session. Registration failure is non-fatal and never blocks the game.

## Local verification

```powershell
npm run pwa:icons
npm test -- src/browser/productionPackaging.test.ts
npm run lint
npm run build
```

Serve `dist` through an HTTPS-capable static host with `/play/` mapped to the
dist root when testing installation, offline navigation, or worker updates.
Vite preview is suitable for package inspection but a real preview deployment
remains the acceptance authority.

## Archived website promotion

See the [historical deployment record](website-deployment-rules.md).
