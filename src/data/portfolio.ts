export type ProjectDemoKind =
	| 'glassdays'
	| 'glassicons'
	| 'budgetcard'
	| 'muteonlocation'
	| 'roomplaner'
	| 'pdfeditor'
	| 'roguecolor';

export type ProjectIconGlyph =
	| 'hourglass'
	| 'layers'
	| 'card'
	| 'map-pin'
	| 'blueprint'
	| 'file-text'
	| 'palette';

export interface ProjectHoverVideoConfig {
	posterSrc: string;
	forwardWebmSrc: string;
	reverseWebmSrc: string;
	forwardMovSrc: string;
	reverseMovSrc: string;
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

export interface FloatingProjectIconItem {
	id: string;
	project: PortfolioProject;
	size: number;
	xDesktop: string;
	yDesktop: string;
	rot: string;
	fx: string;
	fy: string;
	delayMs: number;
	depth: number;
	bobDuration: string;
	swayDuration: string;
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
		hoverVideo: {
			posterSrc: '/videos/glassdays-poster.webp',
			forwardWebmSrc: '/videos/glassdays-forward.webm',
			reverseWebmSrc: '/videos/glassdays-reverse.webm',
			forwardMovSrc: '/videos/glassdays-forward.mov',
			reverseMovSrc: '/videos/glassdays-reverse.mov',
			width: 720,
			height: 540,
			alt: 'Glassdays countdown screens preview',
		},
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
		iconAccentFrom: '#38BDF8',
		iconAccentTo: '#2563EB',
		iconGlyph: 'layers',
		appIconSrc: '/app-icons/glassicons-light.webp',
		appIconDarkSrc: '/app-icons/glassicons-dark.webp',
		githubHref: 'https://github.com/holtsdav',
		appStoreHref: 'https://apps.apple.com',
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
		iconAccentFrom: '#10B981',
		iconAccentTo: '#0D9488',
		iconGlyph: 'card',
		githubHref: 'https://github.com/holtsdav',
		appStoreHref: 'https://apps.apple.com',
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
		iconAccentFrom: '#FBBF24',
		iconAccentTo: '#EA580C',
		iconGlyph: 'palette',
		appIconSrc: '/app-icons/roguecolor.webp',
		githubHref: 'https://github.com/holtsdav/RogueColor',
		itchHref: 'https://holtsdav.itch.io/rouge-color',
	},
];

export const ALL_PROJECTS: PortfolioProject[] = [
	...IOS_PROJECTS,
	...SOFTWARE_PROJECTS,
	...GAMES_PROJECTS,
];

function findProject(slug: string): PortfolioProject {
	const match = ALL_PROJECTS.find((project) => project.slug === slug);
	if (!match) {
		throw new Error(`Missing project for floating icon: ${slug}`);
	}
	return match;
}

export const FLOATING_PROJECT_ICONS: FloatingProjectIconItem[] = [
	{
		id: 'float-glassicons',
		project: findProject('GlassIcons'),
		size: 64,
		xDesktop: 'clamp(-390px, -34vw, -295px)',
		yDesktop: '-18px',
		rot: '-7deg',
		fx: '-44px',
		fy: '-56px',
		delayMs: 320,
		depth: 0.56,
		bobDuration: '4.1s',
		swayDuration: '5.7s',
	},
	{
		id: 'float-glassdays',
		project: findProject('Glassdays'),
		size: 78,
		xDesktop: 'clamp(-470px, -40vw, -365px)',
		yDesktop: '166px',
		rot: '-9deg',
		fx: '-78px',
		fy: '-22px',
		delayMs: 380,
		depth: 0.74,
		bobDuration: '3.6s',
		swayDuration: '5.1s',
	},
	{
		id: 'float-pdfeditor',
		project: findProject('PDFEditor'),
		size: 62,
		xDesktop: 'clamp(-395px, -33vw, -290px)',
		yDesktop: '300px',
		rot: '6deg',
		fx: '-64px',
		fy: '52px',
		delayMs: 480,
		depth: 0.9,
		bobDuration: '3.4s',
		swayDuration: '4.6s',
	},
	{
		id: 'float-roomplaner',
		project: findProject('RoomPlaner'),
		size: 64,
		xDesktop: 'clamp(295px, 34vw, 390px)',
		yDesktop: '-16px',
		rot: '7deg',
		fx: '44px',
		fy: '-56px',
		delayMs: 360,
		depth: 0.58,
		bobDuration: '3.9s',
		swayDuration: '4.9s',
	},
	{
		id: 'float-muteonlocation',
		project: findProject('MuteOnLocation'),
		size: 78,
		xDesktop: 'clamp(365px, 40vw, 470px)',
		yDesktop: '168px',
		rot: '8deg',
		fx: '78px',
		fy: '-22px',
		delayMs: 430,
		depth: 0.76,
		bobDuration: '4.4s',
		swayDuration: '5.5s',
	},
	{
		id: 'float-roguecolor',
		project: findProject('RogueColor'),
		size: 62,
		xDesktop: 'clamp(290px, 33vw, 395px)',
		yDesktop: '298px',
		rot: '-7deg',
		fx: '64px',
		fy: '52px',
		delayMs: 540,
		depth: 0.88,
		bobDuration: '4.2s',
		swayDuration: '5.3s',
	},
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
