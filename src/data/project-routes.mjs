/** @typedef {'Glassdays' | 'GlassIcons' | 'BudgetCard' | 'RoomPlaner' | 'PDFEditor' | 'MuteOnLocation' | 'RogueColor' | 'SaveShelf' | 'Pocketmind' | 'NotiLog'} CanonicalProjectSlug */

export const CANONICAL_PROJECT_ROUTES = [
	{
		slug: 'Glassdays',
		aliases: ['glassdays'],
	},
	{
		slug: 'GlassIcons',
		aliases: ['glassicons', 'glass-icons'],
	},
	{
		slug: 'BudgetCard',
		aliases: ['budgetcard', 'bugetcard', 'budget-card'],
	},
	{
		slug: 'SaveShelf',
		aliases: ['saveshelf', 'save-shelf'],
	},
	{
		slug: 'Pocketmind',
		aliases: ['pocketmind', 'pocket-mind'],
	},
	{
		slug: 'NotiLog',
		aliases: ['notilog', 'noti-log'],
	},
	{
		slug: 'RoomPlaner',
		aliases: ['roomplaner', 'roomplanner', 'room-planer', 'room-planner'],
	},
	{
		slug: 'PDFEditor',
		aliases: ['pdfeditor', 'pdf-editor', 'pdfeditorobsidianplugin'],
	},
	{
		slug: 'MuteOnLocation',
		aliases: ['muteonlocation', 'mute-on-location'],
	},
	{
		slug: 'RogueColor',
		aliases: ['roguecolor', 'rougecolor', 'rogue-color', 'rouge-color'],
	},
];

export const STATIC_PAGE_ROUTES = [
	{
		slug: 'about',
		aliases: ['about'],
	},
	{
		slug: 'contact',
		aliases: ['contact'],
	},
	{
		slug: 'resume',
		aliases: ['resume', 'cv'],
	},
	{
		slug: 'privacy',
		aliases: ['privacy', 'privacypolicy'],
	},
	{
		slug: 'impressum',
		aliases: ['impressum', 'legalnotice', 'legal'],
	},
];

/**
 * Normalize a single route segment for case-insensitive matching.
 * @param {string} segment
 */
export function normalizeRouteKey(segment) {
	return segment.toLowerCase().replace(/[-_\s]+/g, '');
}

/** @type {Record<string, string>} */
export const PROJECT_ROUTE_ALIASES = Object.fromEntries(
	[...CANONICAL_PROJECT_ROUTES, ...STATIC_PAGE_ROUTES].flatMap(({ slug, aliases }) => {
		const keys = new Set([normalizeRouteKey(slug), ...aliases.map(normalizeRouteKey)]);
		return Array.from(keys, (key) => [key, slug]);
	}),
);

/**
 * Projects with a privacy policy. The first language is the default and lives at
 * /<Slug>/privacy; the others live at /<Slug>/privacy/<lang>. `updated` is the
 * policy's last revision date (YYYY-MM-DD).
 * @type {{ slug: CanonicalProjectSlug; productName: string; languages: string[]; updated: string }[]}
 */
export const PRIVACY_POLICY_ROUTES = [
	{ slug: 'Glassdays', productName: 'Glassdays', languages: ['en', 'de', 'es'], updated: '2026-09-07' },
	{ slug: 'GlassIcons', productName: 'Glass Icons', languages: ['en'], updated: '2026-12-06' },
	{ slug: 'MuteOnLocation', productName: 'Mute On Location', languages: ['en'], updated: '2026-12-09' },
	{ slug: 'BudgetCard', productName: 'BudgetCard', languages: ['en'], updated: '2026-12-09' },
	{ slug: 'SaveShelf', productName: 'SaveShelf', languages: ['en'], updated: '2026-12-20' },
	{ slug: 'Pocketmind', productName: 'Pocketmind', languages: ['en'], updated: '2026-12-28' },
	{ slug: 'NotiLog', productName: 'NotiLog', languages: ['en'], updated: '2026-12-30' },
];

/**
 * Canonical path of a project's privacy policy page.
 * @param {string} slug
 * @param {string} lang
 */
export function privacyPolicyPath(slug, lang) {
	const route = PRIVACY_POLICY_ROUTES.find((entry) => entry.slug === slug);
	if (!route) throw new Error(`No privacy policy for ${slug}`);
	return lang === route.languages[0] ? `/${slug}/privacy` : `/${slug}/privacy/${lang}`;
}

/**
 * Old live-site paths (lowercased, no surrounding slashes) and where they live now.
 * @type {Record<string, string>}
 */
const LEGACY_PATHS = {
	'apps/glassdays-countdown': '/Glassdays',
	'apps/glassdays-countdown/privacy': '/Glassdays/privacy/de',
	'apps/glassdays-countdown/privacy/en': '/Glassdays/privacy',
	'apps/glassdays-countdown/privacy/es': '/Glassdays/privacy/es',
	'apps/mute-on-location': '/MuteOnLocation',
	'apps/mute-on-location/privacy': '/MuteOnLocation/privacy',
	'apps/rogue-color': '/RogueColor',
};

/**
 * @param {string} segment
 */
function resolveProjectSlug(segment) {
	const key = normalizeRouteKey(segment);
	return Object.hasOwn(PROJECT_ROUTE_ALIASES, key) ? PROJECT_ROUTE_ALIASES[key] : null;
}

/**
 * @param {string} projectSegment
 * @param {string | undefined} langSegment
 */
function resolvePrivacyPath(projectSegment, langSegment) {
	const slug = resolveProjectSlug(projectSegment);
	const route = PRIVACY_POLICY_ROUTES.find((entry) => entry.slug === slug);
	if (!route) return null;
	const lang = (langSegment ?? route.languages[0]).toLowerCase();
	return route.languages.includes(lang) ? privacyPolicyPath(route.slug, lang) : null;
}

/**
 * Resolve a project, static subpage, privacy policy, or old live-site path (any
 * capitalization/hyphenation) to its canonical path. Returns null if the path
 * does not match a known route.
 * @param {string} pathname
 * @returns {string | null}
 */
export function resolveCanonicalProjectPath(pathname) {
	let decoded = pathname.replace(/^\/+|\/+$/g, '');
	try {
		decoded = decodeURIComponent(decoded);
	} catch {
		// keep the raw path
	}
	if (!decoded) return null;

	const legacyKey = decoded.toLowerCase();
	if (Object.hasOwn(LEGACY_PATHS, legacyKey)) return LEGACY_PATHS[legacyKey];

	const segments = decoded.split('/');
	if (segments.length === 1) {
		const canonicalSlug = resolveProjectSlug(segments[0]);
		return canonicalSlug ? `/${canonicalSlug}` : null;
	}

	const [first, second, third, ...rest] = segments;
	if (rest.length > 0) return null;
	if (first.toLowerCase() === 'project' && third === undefined) {
		const canonicalSlug = resolveProjectSlug(second);
		return canonicalSlug ? `/${canonicalSlug}` : null;
	}
	if (normalizeRouteKey(first) === 'privacy') return resolvePrivacyPath(second, third);
	if (normalizeRouteKey(second) === 'privacy') return resolvePrivacyPath(first, third);
	return null;
}
