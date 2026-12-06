// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import { resolveCanonicalProjectPath } from './src/data/project-routes.mjs';
import { contactDev } from './scripts/contact-dev.mjs';

/**
 * @returns {import('vite').Plugin}
 */
function caseInsensitiveProjectsPlugin() {
	/**
	 * @param {import('vite').Connect.Server} middlewares
	 */
	const attachMiddleware = (middlewares) => {
		middlewares.use((req, res, next) => {
			if (!req.url) return next();
			const urlObj = new URL(req.url, 'http://localhost');
			const canonical = resolveCanonicalProjectPath(urlObj.pathname);
			if (canonical && urlObj.pathname !== canonical && urlObj.pathname !== `${canonical}/`) {
				res.statusCode = 302;
				res.setHeader('Location', canonical.includes('#') ? canonical : `${canonical}${urlObj.search}`);
				res.end();
				return;
			}
			next();
		});
	};

	return {
		name: 'case-insensitive-projects',
		configureServer(server) {
			attachMiddleware(server.middlewares);
		},
		configurePreviewServer(server) {
			attachMiddleware(server.middlewares);
		},
	};
}

// https://astro.build/config
export default defineConfig({
	site: 'https://holtsdav.com',
	vite: {
		plugins: [tailwindcss(), caseInsensitiveProjectsPlugin(), contactDev()],
		server: {
			strictPort: true,
			proxy: {
				'/api/contact': { target: 'http://127.0.0.1:8787', changeOrigin: true },
			},
		},
	},
});
