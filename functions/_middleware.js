import { resolveCanonicalProjectPath } from '../src/data/project-routes.mjs';

/**
 * Cloudflare Pages middleware redirecting any capitalization of project routes
 * (e.g. /budgetcard, /Budgetcard, /bugetcard) to the canonical path (/BudgetCard),
 * plus privacy policy and old live-site paths (e.g. /privacy/glassdays/de -> /Glassdays/privacy/de).
 * @param {{ request: Request; next: () => Promise<Response> }} context
 */
export async function onRequest(context) {
	const url = new URL(context.request.url);
	const canonical = resolveCanonicalProjectPath(url.pathname);
	if (canonical && url.pathname !== canonical && url.pathname !== `${canonical}/`) {
		const target = new URL(canonical, url);
		if (!target.hash) target.search = url.search;
		return Response.redirect(target.toString(), 308);
	}
	return context.next();
}
