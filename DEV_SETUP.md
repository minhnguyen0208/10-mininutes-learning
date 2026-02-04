# Development Setup Guide

## Current Configuration

I've updated your project to support **hot reload** without needing to rebuild after every change.

### What Changed

#### 1. Vite Proxy Configuration (`vite.config.ts`)
Added a proxy that forwards all `/api` requests from the Vite dev server (port 3000) to your Laravel backend (port 8000):

```typescript
server: {
  port: 3000,
  host: '0.0.0.0',
  proxy: {
    '/api': {
      target: 'http://localhost:8000',
      changeOrigin: true,
      secure: false,
    }
  }
}
```

#### 2. Modal Height Adjustment
Increased the vocabulary lookup modal from `60vh` to `70vh` to ensure flashcard content is fully visible.

## How to Use

### For Development (Hot Reload)

**Option 1: Use Vite Dev Server (Recommended for Development)**

1. **Terminal 1** - Start Laravel backend:
   ```bash
   cd backend
   php artisan serve --port=8000
   ```

2. **Terminal 2** - Start Vite dev server:
   ```bash
   npm run dev
   ```

3. **Open your browser at:** `http://localhost:3000`
   - Changes to `.tsx`, `.ts`, `.css` files will reload automatically ⚡
   - No need to rebuild!

**Option 2: Use Laravel with Built Files (For Production Testing)**

1. **Terminal 1** - Start both Laravel and Vite:
   ```bash
   cd backend
   php artisan config:clear && npm run dev & php artisan serve --port=8000
   ```

2. **Build frontend when needed:**
   ```bash
   npm run build
   ```

3. **Open your browser at:** `http://localhost:8000`
   - Requires rebuild after changes
   - Tests production build

### Key Differences

| Feature | Port 3000 (Vite) | Port 8000 (Laravel) |
|---------|------------------|---------------------|
| Hot Reload | ✅ Yes | ❌ No (requires build) |
| API Requests | ✅ Proxied to :8000 | ✅ Direct |
| Use Case | Development | Production testing |
| Speed | ⚡ Instant | 🐢 Rebuild needed |

## Recommended Workflow

1. **Development:** Use `localhost:3000` for fast iteration
2. **Final Testing:** Run `npm run build` and test on `localhost:8000`
3. **Deploy:** Deploy the built files from `backend/public/`

## Troubleshooting

### Port 3000 shows "Cannot connect"
- Make sure Laravel is running on port 8000
- The Vite proxy needs the backend to be available

### Changes not reflecting on port 8000
- You're viewing the built version
- Run `npm run build` to rebuild
- Or switch to port 3000 for hot reload

### API calls failing on port 3000
- Check that Laravel backend is running on port 8000
- The proxy configuration forwards `/api/*` requests automatically
