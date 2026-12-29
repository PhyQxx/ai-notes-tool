import { defineConfig, type Plugin } from 'vite';
import vue from '@vitejs/plugin-vue';
import { VitePWA } from 'vite-plugin-pwa';
import { resolve, join, extname, sep } from 'path';
import { readdirSync, readFileSync, statSync, createReadStream } from 'node:fs';

// Vditor dynamically loads locale, parser and diagram assets from its CDN path.
// Serve the installed dependency locally in both development and production.
function localVditorAssets(): Plugin {
  const source = resolve(__dirname, 'node_modules/vditor/dist');
  const prefix = '/vditor/dist/';
  const assetDirs = ['js', 'css', 'images'];
  const mime: Record<string, string> = {
    '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
    '.png': 'image/png', '.gif': 'image/gif', '.woff': 'font/woff',
    '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.wasm': 'application/wasm',
  };
  return {
    name: 'local-vditor-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0] || '';
        if (!url.startsWith(prefix)) return next();
        try {
          const path = decodeURIComponent(url.slice(prefix.length));
          const file = resolve(source, path);
          if (!assetDirs.includes(path.split('/')[0]) || !file.startsWith(source + sep) || !statSync(file).isFile()) return next();
          res.setHeader('Content-Type', mime[extname(file)] || 'application/octet-stream');
          createReadStream(file).pipe(res);
        } catch {
          next();
        }
      });
    },
    generateBundle() {
      const emitDir = (dir: string) => {
        for (const entry of readdirSync(join(source, dir), { withFileTypes: true })) {
          const path = dir + '/' + entry.name;
          if (entry.isDirectory()) emitDir(path);
          else if (entry.isFile() && !path.endsWith('.map')) {
            this.emitFile({ type: 'asset', fileName: 'vditor/dist/' + path, source: readFileSync(join(source, path)) });
          }
        }
      };
      assetDirs.forEach(emitDir);
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const isProduction = mode === 'production';

  return {
    plugins: [
      vue(),
      localVditorAssets(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'icons.svg', 'vditor/**'],
        manifest: {
          name: 'AI笔记工具',
          short_name: 'AI笔记',
          description: '集成AI智能体的现代化Web笔记工具',
          theme_color: '#3370FF',
          icons: [
            {
              src: 'favicon.svg',
              sizes: '192x192',
              type: 'image/svg+xml'
            },
            {
              src: 'favicon.svg',
              sizes: '512x512',
              type: 'image/svg+xml'
            }
          ]
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
          globIgnores: ['vditor/dist/js/{abcjs,echarts,flowchart.js,graphviz,mathjax,mermaid,plantuml,smiles-drawer,wavedrom,markmap}/**'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365 // <== 365 days
                },
                cacheableResponse: {
                  statuses: [0, 200]
                }
              }
            }
          ]
        }
      })
    ],
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src'),
        '@components': resolve(__dirname, 'src/components'),
        '@views': resolve(__dirname, 'src/views'),
        '@api': resolve(__dirname, 'src/api'),
        '@stores': resolve(__dirname, 'src/stores'),
        '@utils': resolve(__dirname, 'src/utils'),
        '@types': resolve(__dirname, 'src/types'),
        '@assets': resolve(__dirname, 'src/assets'),
        '@styles': resolve(__dirname, 'src/styles'),
        '@layouts': resolve(__dirname, 'src/layouts'),
      },
    },
    server: {
      port: 3001,
      host: '0.0.0.0',
      open: true,
      proxy: {
        '/api': {
          target: 'http://localhost:8093',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, '/api'),
        },
      },
    },
    build: {
      target: 'es2015',
      outDir: 'dist',
      assetsDir: 'assets',
      sourcemap: isProduction ? false : true,
      minify: isProduction ? 'esbuild' : false,
      // chunk 大小警告限制（KB）
      chunkSizeWarningLimit: 1500,
      rollupOptions: {
        output: {
          // 分包策略
          manualChunks(id) {
            // node_modules 下的模块打包成单独的 chunk
            if (id.includes('node_modules')) {
              // Vue 相关
              if (id.includes('vue') || id.includes('pinia') || id.includes('vue-router')) {
                return 'vendor-vue';
              }
              // Element Plus
              if (id.includes('element-plus') || id.includes('@element-plus')) {
                return 'vendor-element-plus';
              }
              // 编辑器相关
              if (id.includes('vditor') || id.includes('@tiptap')) {
                return 'vendor-editor';
              }
              // 其他第三方库
              return 'vendor';
            }
          },
          // 文件名命名
          chunkFileNames: 'js/[name]-[hash].js',
          entryFileNames: 'js/[name]-[hash].js',
          assetFileNames: '[ext]/[name]-[hash].[ext]',
        },
      },
    },
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: `@import "@/styles/variables.scss";`,
        },
      },
    },
    optimizeDeps: {
      include: ['vue', 'vue-router', 'pinia', 'axios', 'element-plus'],
    },
  };
});
