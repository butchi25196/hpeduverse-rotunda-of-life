// Vite cho HPEduVerse Rotunda. Tài nguyên (assets/, config/, brand/) giữ nguyên tại root và được
// phục vụ trực tiếp qua HTTP; khi build chúng được SAO CHÉP nguyên trạng sang dist/ (không bundle, không Base64).
import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const DRACO_SRC = path.join(ROOT, 'node_modules/three/examples/jsm/libs/draco/gltf');
const STATIC_DIRS = ['assets', 'assets-derived', 'config', 'brand'];

function rotundaStatic() {
  return {
    name: 'rotunda-static',
    configureServer(server) {
      // Bộ giải mã Draco đúng phiên bản three đang dùng, phục vụ tại /vendor/draco/.
      server.middlewares.use('/vendor/draco/', (req, res, next) => {
        const file = path.join(DRACO_SRC, decodeURIComponent(req.url.split('?')[0]));
        if (!file.startsWith(DRACO_SRC) || !fs.existsSync(file)) return next();
        res.setHeader('Content-Type', file.endsWith('.wasm') ? 'application/wasm' : 'text/javascript');
        fs.createReadStream(file).pipe(res);
      });
    },
    closeBundle() {
      const out = path.join(ROOT, 'dist');
      if (!fs.existsSync(out)) return;
      fs.mkdirSync(path.join(out, 'vendor/draco'), { recursive: true });
      for (const f of fs.readdirSync(DRACO_SRC)) fs.copyFileSync(path.join(DRACO_SRC, f), path.join(out, 'vendor/draco', f));
      for (const dir of STATIC_DIRS) {
        const src = path.join(ROOT, dir);
        if (fs.existsSync(src)) fs.cpSync(src, path.join(out, dir), { recursive: true });
      }
    },
  };
}

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [rotundaStatic()],
  build: {
    outDir: 'dist',
    assetsDir: '_app',
    target: 'es2020',
    chunkSizeWarningLimit: 1500,
    rollupOptions: { input: { main: path.join(ROOT, 'index.html') } },
  },
  // Gom three + addons vào một bản tối ưu duy nhất ở chế độ dev (tránh cảnh báo nhiều bản Three.js).
  optimizeDeps: {
    include: ['three', 'three/addons/loaders/GLTFLoader.js', 'three/addons/loaders/DRACOLoader.js', 'three/addons/libs/meshopt_decoder.module.js', 'three/addons/loaders/RGBELoader.js', 'three/addons/environments/RoomEnvironment.js', 'three/addons/utils/BufferGeometryUtils.js'],
  },
  server: { host: '127.0.0.1', port: 5173 },
  preview: { host: '127.0.0.1', port: 4173 },
});
