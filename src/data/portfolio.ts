export type ProjectDemoKind =
	| 'glassdays'
	| 'glassicons'
	| 'budgetcard'
	| 'saveshelf'
	| 'pocketmind'
	| 'notilog'
	| 'muteonlocation'
	| 'roomplaner'
	| 'pdfeditor'
	| 'roguecolor';

export type ProjectIconGlyph =
	| 'hourglass'
	| 'layers'
	| 'card'
	| 'shelf'
	| 'lock'
	| 'message'
	| 'map-pin'
	| 'blueprint'
	| 'file-text'
	| 'palette';

export interface ProjectHoverVideoSources {
	posterSrc: string;
	forwardWebmSrc: string;
	reverseWebmSrc: string;
	forwardMovSrc: string;
	reverseMovSrc: string;
}

export interface ProjectHoverVideoConfig extends ProjectHoverVideoSources {
	/** Dark mode variant; must share the default clips' framing and timing. */
	dark?: ProjectHoverVideoSources;
	width: number;
	height: number;
	alt: string;
}

export interface ProjectPreviewImageConfig {
	src: string;
	width: number;
	height: number;
	alt: string;
}

export interface PortfolioProject {
	slug: string;
	href: string;
	group: 'iOS' | 'Software' | 'Games';
	category: 'iOS' | 'macOS' | 'Web' | 'Plugin' | 'Game';
	title: string;
	subtitle?: string;
	tagline: string;
	platform: string;
	stack: string[];
	accent: string;
	demoKind: ProjectDemoKind;
	hoverVideo?: ProjectHoverVideoConfig;
	previewImage?: ProjectPreviewImageConfig;
	iconAccentFrom: string;
	iconAccentTo: string;
	iconGlyph: ProjectIconGlyph;
	/** Show the gradient glyph tile as the project's logo on cards when there is no app icon image. */
	glyphIsLogo?: boolean;
	appIconSrc?: string;
	appIconDarkSrc?: string;
	githubHref: string;
	appStoreHref?: string;
	itchHref?: string;
}

export interface DockFolder {
	id: 'ios' | 'software' | 'games';
	label: string;
	sectionId: 'ios-apps' | 'software' | 'games';
	sectionHref: string;
	hotkey: string;
	projects: PortfolioProject[];
}

export const SITE_INFO = {
	name: 'David Holtschke',
	handle: 'holtsdav',
	role: 'Software & iOS Developer',
	location: 'Munich, Germany',
	email: 'contact@holtsdav.com',
	socials: [
		{
			label: 'GitHub',
			href: 'https://github.com/holtsdav',
			ariaLabel: 'David Holtschke on GitHub',
			key: 'github' as const,
		},
		{
			label: 'LinkedIn',
			href: 'https://www.linkedin.com/in/david-holtschke',
			ariaLabel: 'David Holtschke on LinkedIn',
			key: 'linkedin' as const,
		},
		{
			label: 'X',
			href: 'https://x.com/realholtsdav',
			ariaLabel: 'David Holtschke on X',
			key: 'x' as const,
		},
	],
};

/** Light and dark icon-bloom clips; every app's set shares the same framing and timing. */
function iconBloomVideo(slug: string, alt: string): ProjectHoverVideoConfig {
	const sources = (theme: 'light' | 'dark'): ProjectHoverVideoSources => ({
		posterSrc: `/videos/${slug}-${theme}-poster.webp`,
		forwardWebmSrc: `/videos/${slug}-${theme}-forward.webm`,
		reverseWebmSrc: `/videos/${slug}-${theme}-reverse.webm`,
		forwardMovSrc: `/videos/${slug}-${theme}-forward.mov`,
		reverseMovSrc: `/videos/${slug}-${theme}-reverse.mov`,
	});
	return { ...sources('light'), dark: sources('dark'), width: 720, height: 540, alt };
}

export const IOS_PROJECTS: PortfolioProject[] = [
	{
		slug: 'Glassdays',
		href: '/Glassdays',
		group: 'iOS',
		category: 'iOS',
		title: 'Glassdays',
		tagline: 'More Info coming soon',
		platform: 'iOS & iPadOS',
		stack: ['Soon', 'Soon', 'Soon'],
		accent: '#7C3AED',
		demoKind: 'glassdays',
		hoverVideo: iconBloomVideo('glassdays', 'Glassdays countdown screens preview'),
		iconAccentFrom: '#7C3AED',
		iconAccentTo: '#EC4899',
		iconGlyph: 'hourglass',
		appIconSrc: '/app-icons/glassdays-light.webp',
		appIconDarkSrc: '/app-icons/glassdays-dark.webp',
		githubHref: 'https://github.com/holtsdav/Glassdays',
		appStoreHref: 'https://apps.apple.com/de/app/glassdays-countdown/id6785538729',
	},
	{
		slug: 'GlassIcons',
		href: '/GlassIcons',
		group: 'iOS',
		category: 'iOS',
		title: 'Glass Icons',
		tagline: 'More Info coming soon',
		platform: 'iOS & iPadOS',
		stack: ['Soon', 'Soon', 'Soon'],
		accent: '#0EA5E9',
		demoKind: 'glassicons',
		hoverVideo: iconBloomVideo('glassicons', 'Glass Icons setup and icon studio screens preview'),
		iconAccentFrom: '#38BDF8',
		iconAccentTo: '#2563EB',
		iconGlyph: 'layers',
		appIconSrc: '/app-icons/glassicons-light.webp',
		appIconDarkSrc: '/app-icons/glassicons-dark.webp',
		githubHref: 'https://github.com/holtsdav',
		appStoreHref: 'https://apps.apple.com/app/id6834382092',
	},
	{
		slug: 'BudgetCard',
		href: '/BudgetCard',
		group: 'iOS',
		category: 'iOS',
		title: 'BudgetCard',
		tagline: 'More Info coming soon',
		platform: 'iPhone & iPad',
		stack: ['Soon', 'Soon', 'Soon'],
		accent: '#10B981',
		demoKind: 'budgetcard',
		hoverVideo: iconBloomVideo('budgetcard', 'BudgetCard budget and wishlist screens preview'),
		iconAccentFrom: '#10B981',
		iconAccentTo: '#0D9488',
		iconGlyph: 'card',
		appIconSrc: '/app-icons/budgetcard-light.webp',
		appIconDarkSrc: '/app-icons/budgetcard-dark.webp',
		githubHref: 'https://github.com/holtsdav',
		appStoreHref: 'https://apps.apple.com',
	},
	{
		slug: 'SaveShelf',
		href: '/SaveShelf',
		group: 'iOS',
		category: 'iOS',
		title: 'SaveShelf',
		tagline: 'More Info coming soon',
		platform: 'iPhone & iPad',
		stack: ['Soon', 'Soon', 'Soon'],
		accent: '#6366F1',
		demoKind: 'saveshelf',
		hoverVideo: iconBloomVideo('saveshelf', 'SaveShelf game library and Hades detail screens preview'),
		iconAccentFrom: '#818CF8',
		iconAccentTo: '#4F46E5',
		iconGlyph: 'shelf',
		appIconSrc: '/app-icons/saveshelf-light.webp',
		appIconDarkSrc: '/app-icons/saveshelf-dark.webp',
		githubHref: 'https://github.com/holtsdav',
		appStoreHref: 'https://apps.apple.com',
	},
	{
		slug: 'Pocketmind',
		href: '/Pocketmind',
		group: 'iOS',
		category: 'iOS',
		title: 'Pocketmind',
		tagline: 'More Info coming soon',
		platform: 'iPhone & iPad',
		stack: ['Soon', 'Soon', 'Soon'],
		accent: '#16A34A',
		demoKind: 'pocketmind',
		hoverVideo: iconBloomVideo('pocketmind', 'Pocketmind wall and settings screens preview'),
		iconAccentFrom: '#22C55E',
		iconAccentTo: '#15803D',
		iconGlyph: 'lock',
		appIconSrc: '/app-icons/pocketmind-light.webp',
		appIconDarkSrc: '/app-icons/pocketmind-dark.webp',
		githubHref: 'https://github.com/holtsdav',
	},
	{
		slug: 'NotiLog',
		href: '/NotiLog',
		group: 'iOS',
		category: 'iOS',
		title: 'NotiLog',
		tagline: 'More Info coming soon',
		platform: 'iPhone & iPad',
		stack: ['Soon', 'Soon', 'Soon'],
		accent: '#5E5CE6',
		demoKind: 'notilog',
		hoverVideo: iconBloomVideo('notilog', 'NotiLog notification history and detail screens preview'),
		iconAccentFrom: '#5E5CE6',
		iconAccentTo: '#0A84FF',
		iconGlyph: 'message',
		appIconSrc: '/app-icons/notilog-light.webp',
		appIconDarkSrc: '/app-icons/notilog-dark.webp',
		githubHref: 'https://github.com/holtsdav',
		appStoreHref: 'https://apps.apple.com/app/id6800716748',
	},
];

export const SOFTWARE_PROJECTS: PortfolioProject[] = [
	{
		slug: 'MuteOnLocation',
		href: '/MuteOnLocation',
		group: 'Software',
		category: 'macOS',
		title: 'MuteOnLocation',
		tagline: 'More Info coming soon',
		platform: 'macOS',
		stack: ['Soon', 'Soon', 'Soon'],
		accent: '#10B981',
		demoKind: 'muteonlocation',
		iconAccentFrom: '#34D399',
		iconAccentTo: '#059669',
		iconGlyph: 'map-pin',
		appIconSrc: '/app-icons/muteonlocation-light.webp',
		appIconDarkSrc: '/app-icons/muteonlocation-dark.webp',
		githubHref: 'https://github.com/holtsdav/MuteOnLocation',
		appStoreHref: 'https://apps.apple.com/de/app/mute-on-location/id6790398791?l=en-GB&mt=12',
	},
	{
		slug: 'RoomPlaner',
		href: '/RoomPlaner',
		group: 'Software',
		category: 'Web',
		title: 'RoomPlaner',
		tagline: 'More Info coming soon',
		platform: 'Web App',
		stack: ['Soon', 'Soon', 'Soon'],
		accent: '#3B82F6',
		demoKind: 'roomplaner',
		iconAccentFrom: '#60A5FA',
		iconAccentTo: '#2563EB',
		iconGlyph: 'blueprint',
		appIconSrc: '/app-icons/roomplaner-light.svg',
		appIconDarkSrc: '/app-icons/roomplaner-dark.svg',
		githubHref: 'https://github.com/holtsdav/RoomPlanner',
	},
	{
		slug: 'PDFEditor',
		href: '/PDFEditor',
		group: 'Software',
		category: 'Plugin',
		title: 'PDF Editor',
		tagline: 'More Info coming soon',
		platform: 'Obsidian Plugin',
		stack: ['Soon', 'Soon', 'Soon'],
		accent: '#8B5CF6',
		demoKind: 'pdfeditor',
		iconAccentFrom: '#A78BFA',
		iconAccentTo: '#6D28D9',
		iconGlyph: 'file-text',
		glyphIsLogo: true,
		githubHref: 'https://github.com/holtsdav',
	},
];

export const GAMES_PROJECTS: PortfolioProject[] = [
	{
		slug: 'RogueColor',
		href: '/RogueColor',
		group: 'Games',
		category: 'Game',
		title: 'Rogue Color',
		tagline: 'More Info coming soon',
		platform: 'Desktop Game',
		stack: ['Soon', 'Soon', 'Soon'],
		accent: '#F59E0B',
		demoKind: 'roguecolor',
		previewImage: {
			src: '/previews/roguecolor.webp',
			width: 630,
			height: 500,
			alt: 'Rogue Color game title screen preview',
		},
		iconAccentFrom: '#FBBF24',
		iconAccentTo: '#EA580C',
		iconGlyph: 'palette',
		appIconSrc: '/app-icons/roguecolor-light.webp',
		appIconDarkSrc: '/app-icons/roguecolor-dark.webp',
		githubHref: 'https://github.com/holtsdav/RogueColor',
		itchHref: 'https://holtsdav.itch.io/rouge-color',
	},
];

export const ALL_PROJECTS: PortfolioProject[] = [
	...IOS_PROJECTS,
	...SOFTWARE_PROJECTS,
	...GAMES_PROJECTS,
];

export const DOCK_FOLDERS: DockFolder[] = [
	{
		id: 'ios',
		label: 'iOS',
		sectionId: 'ios-apps',
		sectionHref: '/#ios-apps',
		hotkey: '2',
		projects: IOS_PROJECTS,
	},
	{
		id: 'software',
		label: 'Software',
		sectionId: 'software',
		sectionHref: '/#software',
		hotkey: '3',
		projects: SOFTWARE_PROJECTS,
	},
	{
		id: 'games',
		label: 'Games',
		sectionId: 'games',
		sectionHref: '/#games',
		hotkey: '4',
		projects: GAMES_PROJECTS,
	},
];
