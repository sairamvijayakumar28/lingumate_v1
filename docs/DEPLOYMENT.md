# Deployment

```bash
npm install
npm run typecheck && npm test
npm run build        # outputs dist/
npm run preview
```

- Static hosting only. SPA fallback is configured by `public/_redirects` (Netlify/Cloudflare Pages) and `vercel.json` (Vercel). On other hosts, rewrite all unknown paths to /index.html.
- The service worker and manifest assume the site root ("/"). For a sub-path, set `base` in vite.config.ts and update `public/manifest.webmanifest` and `public/sw.js`.
- Do not put API keys in environment variables. There is no shared AI backend.
- Check that `dist/models/aiteacher.vrm` exists, and RESOLVE THE MODEL LICENCE (docs/MODEL_LICENSE.md) before any public release.
- Review docs/PRIVACY.md and docs/TERMS.md, add contact details, and add a consent flow if required in your region.
