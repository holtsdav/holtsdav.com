function prefersReducedMotion(): boolean {
	return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Document-relative top of an element. Uses offsets, so the reveal-section translate does not skew it. */
function documentTop(el: HTMLElement): number {
	let top = 0;
	let node: HTMLElement | null = el;
	while (node) {
		top += node.offsetTop;
		node = node.offsetParent as HTMLElement | null;
	}
	return top;
}

/**
 * Scrolls to a section in at most ~0.6s, however far away it is. Native smooth scrolling
 * crawls across long distances; this eases out quickly instead. Wheel or touch input cancels it.
 */
function scrollToSection(target: HTMLElement): void {
	const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
	const maxY = document.documentElement.scrollHeight - window.innerHeight;
	const to = Math.min(maxY, Math.max(0, documentTop(target) - margin));
	const from = window.scrollY;
	const distance = to - from;
	if (prefersReducedMotion() || Math.abs(distance) < 2) {
		window.scrollTo(0, to);
		return;
	}

	const duration = Math.min(600, 260 + Math.abs(distance) * 0.12);
	const start = performance.now();
	let cancelled = false;
	const cancel = () => {
		cancelled = true;
	};
	window.addEventListener('wheel', cancel, { passive: true, once: true });
	window.addEventListener('touchstart', cancel, { passive: true, once: true });

	const step = (now: number) => {
		if (cancelled) return;
		const t = Math.min(1, (now - start) / duration);
		const eased = 1 - Math.pow(1 - t, 3);
		window.scrollTo(0, from + distance * eased);
		if (t < 1) {
			requestAnimationFrame(step);
		} else {
			window.removeEventListener('wheel', cancel);
			window.removeEventListener('touchstart', cancel);
		}
	};
	requestAnimationFrame(step);
}

/** Same-page links to a section (View work, Contact, dock Home) use the quick scroll above. */
function initSectionLinks(): void {
	document.addEventListener('click', (event) => {
		if (event.defaultPrevented || event.button !== 0) return;
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href*="#"]');
		if (!link || link.target === '_blank') return;

		const url = new URL(link.href);
		if (url.origin !== window.location.origin || url.pathname !== window.location.pathname) return;
		const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
		if (!target?.hasAttribute('data-section')) return;

		event.preventDefault();
		scrollToSection(target);
		history.replaceState(history.state, '', url.hash);
	});
}

/**
 * Back links go through browser history when the visitor came from the page the link points to,
 * so the browser restores their exact scroll position. Opened directly, they navigate as normal.
 */
function initBackLinks(): void {
	const normalize = (path: string) => path.toLowerCase().replace(/\/+$/, '') || '/';
	document.querySelectorAll<HTMLAnchorElement>('a[data-back-link]').forEach((link) => {
		link.addEventListener('click', (event) => {
			if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
			if (!document.referrer || window.history.length < 2) return;

			let referrer: URL;
			try {
				referrer = new URL(document.referrer);
			} catch {
				return;
			}
			const destination = new URL(link.href);
			if (referrer.origin !== window.location.origin) return;
			if (normalize(referrer.pathname) !== normalize(destination.pathname)) return;

			event.preventDefault();
			window.history.back();
		});
	});
}

function initScrollHeader(): void {
	const nav = document.getElementById('site-header-nav');
	if (!nav) return;

	let ticking = false;
	const syncHeader = () => {
		nav.dataset.scrolled = window.scrollY > 24 ? 'true' : 'false';
		ticking = false;
	};

	syncHeader();
	window.addEventListener(
		'scroll',
		() => {
			if (!ticking) {
				ticking = true;
				requestAnimationFrame(syncHeader);
			}
		},
		{ passive: true },
	);
}

function initThemeToggle(): void {
	const btn = document.getElementById('theme-toggle');
	if (!btn) return;

	const syncAria = () => {
		const isDark = document.documentElement.classList.contains('dark');
		btn.setAttribute('aria-pressed', String(isDark));
	};

	syncAria();
	btn.addEventListener('click', () => {
		const isDark = document.documentElement.classList.toggle('dark');
		try {
			localStorage.setItem('holtsdav-theme', isDark ? 'dark' : 'light');
		} catch {
			// Ignore storage failures in private sessions.
		}
		syncAria();
	});
}

function initSoftwareFilter(): void {
	const filterBar = document.getElementById('software-filter-bar');
	const indicator = filterBar?.querySelector<HTMLElement>('[data-filter-indicator]');
	const filterBtns = filterBar?.querySelectorAll<HTMLButtonElement>('[data-software-filter]');
	const cards = document.querySelectorAll<HTMLElement>('[data-software-card]');

	const moveIndicator = (activeBtn: HTMLButtonElement) => {
		if (!indicator) return;
		indicator.style.width = `${activeBtn.offsetWidth}px`;
		indicator.style.transform = `translateX(${activeBtn.offsetLeft - 4}px)`;
	};

	if (filterBar && filterBtns && filterBtns.length > 0) {
		const initialBtn =
			filterBar.querySelector<HTMLButtonElement>('[data-software-filter][aria-selected="true"]') ??
			filterBtns[0];
		requestAnimationFrame(() => moveIndicator(initialBtn));

		window.addEventListener('resize', () => {
			const current = filterBar.querySelector<HTMLButtonElement>('[aria-selected="true"]');
			if (current) moveIndicator(current);
		});

		filterBtns.forEach((btn) => {
			btn.addEventListener('click', () => {
				const selected = btn.dataset.softwareFilter ?? 'All';
				filterBtns.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
				moveIndicator(btn);

				cards.forEach((card) => {
					const matches = selected === 'All' || card.dataset.category === selected;
					card.classList.toggle('hidden', !matches);
				});
			});
		});
	}
}

function initCopyEmail(): void {
	const copyButtons = document.querySelectorAll<HTMLButtonElement>('[data-copy-email]');
	copyButtons.forEach((copyBtn) => {
		const copyIcon = copyBtn.querySelector<SVGElement>('[data-copy-icon]');
		const checkIcon = copyBtn.querySelector<SVGElement>('[data-check-icon]');

		copyBtn.addEventListener('click', async () => {
			const email = copyBtn.dataset.copyEmail ?? 'contact@holtsdav.com';
			try {
				await navigator.clipboard.writeText(email);
			} catch {
				// Clipboard blocked: open the mail client instead of showing a false success.
				window.location.href = `mailto:${email}`;
				return;
			}
			copyIcon?.classList.add('hidden');
			checkIcon?.classList.remove('hidden');
			window.setTimeout(() => {
				copyIcon?.classList.remove('hidden');
				checkIcon?.classList.add('hidden');
			}, 1800);
		});
	});
}

function initDockAndSectionSync(): void {
	const dockContainer = document.getElementById('dock-container');
	const dockAnchor = document.getElementById('dock-anchor');
	const dock = document.getElementById('section-dock');
	const dockItems = Array.from(document.querySelectorAll<HTMLElement>('[data-dock-item]'));
	const folderButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-dock-folder]'));
	const folderPopovers = Array.from(document.querySelectorAll<HTMLElement>('[data-dock-popover]'));
	const navLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-nav-target]'));
	const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-section]'));

	const setActiveSection = (id: string) => {
		dockItems.forEach((item) => {
			item.dataset.active = String(item.dataset.dockItem === id);
		});
		navLinks.forEach((link) => {
			link.dataset.active = String(link.dataset.navTarget === id);
		});
	};

	const pathname = window.location.pathname.toLowerCase().replace(/\/+$/, '');
	if (pathname === '/about') {
		setActiveSection('about');
	} else if (pathname === '/resume') {
		setActiveSection('resume');
	}

	const positionPopover = (folderId: string) => {
		if (!dockAnchor || !dock) return;
		const btn = folderButtons.find((item) => item.dataset.dockFolder === folderId);
		const pop = folderPopovers.find((item) => item.dataset.dockPopover === folderId);
		if (!btn || !pop || pop.classList.contains('hidden')) return;

		const btnCenterInAnchor = dock.offsetLeft + dock.clientLeft + btn.offsetLeft + btn.offsetWidth / 2;
		const desiredLeft = btnCenterInAnchor - pop.offsetWidth / 2;
		const anchorRect = dockAnchor.getBoundingClientRect();
		const minLeft = 12 - anchorRect.left;
		const maxLeft = window.innerWidth - 12 - pop.offsetWidth - anchorRect.left;
		const clampedLeft = Math.max(minLeft, Math.min(maxLeft, desiredLeft));
		pop.style.left = `${Math.round(clampedLeft)}px`;
	};

	const closeAllFolders = () => {
		folderButtons.forEach((btn) => btn.setAttribute('aria-expanded', 'false'));
		folderPopovers.forEach((pop) => {
			pop.dataset.open = 'false';
			pop.classList.add('hidden');
		});
	};

	const openFolder = (folderId: string) => {
		folderButtons.forEach((btn) => {
			btn.setAttribute('aria-expanded', String(btn.dataset.dockFolder === folderId));
		});
		folderPopovers.forEach((pop) => {
			const match = pop.dataset.dockPopover === folderId;
			pop.dataset.open = String(match);
			pop.classList.toggle('hidden', !match);
		});
		positionPopover(folderId);
	};

	window.addEventListener('resize', () => {
		const openPopover = folderPopovers.find((pop) => pop.dataset.open === 'true');
		if (openPopover?.dataset.dockPopover) {
			positionPopover(openPopover.dataset.dockPopover);
		}
	});

	folderButtons.forEach((btn) => {
		btn.addEventListener('click', (event) => {
			event.stopPropagation();
			const folderId = btn.dataset.dockFolder;
			if (!folderId) return;
			const isOpen = btn.getAttribute('aria-expanded') === 'true';
			if (isOpen) {
				closeAllFolders();
			} else {
				openFolder(folderId);
			}
		});
	});

	document.querySelectorAll<HTMLElement>('[data-dock-popover-close]').forEach((el) => {
		el.addEventListener('click', () => closeAllFolders());
	});

	document.addEventListener('click', (event) => {
		if (!dockContainer?.contains(event.target as Node)) {
			closeAllFolders();
		}
	});

	if (sections.length > 0 && 'IntersectionObserver' in window) {
		const observer = new IntersectionObserver(
			(entries) => {
				const visible = entries
					.filter((entry) => entry.isIntersecting)
					.sort((a, b) => b.intersectionRatio - a.intersectionRatio);
				if (visible.length > 0) {
					const id = (visible[0].target as HTMLElement).dataset.section;
					if (id) setActiveSection(id);
				}
			},
			{
				rootMargin: '-32% 0px -48% 0px',
				threshold: [0.05, 0.25, 0.5],
			},
		);
		sections.forEach((section) => observer.observe(section));
	}

	// Liquid sheen + macOS-style magnification. Mouse: follows the cursor. Touch: follows
	// the finger while it is down on the dock, and springs back on release.
	if (dock && !prefersReducedMotion()) {
		const finePointer = window.matchMedia('(pointer: fine)');
		let touchPointerId: number | null = null;

		const magnify = (clientX: number, clientY: number, touch: boolean) => {
			const rect = dock.getBoundingClientRect();
			dock.style.setProperty('--mx', `${clientX - rect.left}px`);
			dock.style.setProperty('--my', `${clientY - rect.top}px`);

			const range = touch ? 96 : 110;
			const maxScale = touch ? 0.2 : 0.11;
			const maxLift = touch ? 7 : 4;
			dockItems.forEach((item) => {
				// offsetLeft ignores the transform we apply, so centers stay stable while scaling.
				const center = rect.left + dock.clientLeft + item.offsetLeft + item.offsetWidth / 2;
				const factor = Math.max(0, 1 - Math.abs(clientX - center) / range);
				const eased = factor * factor * (3 - 2 * factor);
				const scale = 1 + eased * maxScale;
				const lift = -eased * maxLift;
				item.style.transform = `translateY(${lift.toFixed(1)}px) scale(${scale.toFixed(3)})`;
			});
		};

		const release = () => {
			touchPointerId = null;
			dock.classList.remove('is-touching');
			dockItems.forEach((item) => {
				item.style.transform = '';
			});
		};

		dock.addEventListener('pointerdown', (event) => {
			if (event.pointerType === 'mouse') return;
			touchPointerId = event.pointerId;
			dock.classList.add('is-touching');
			magnify(event.clientX, event.clientY, true);
		});

		dock.addEventListener('pointermove', (event) => {
			if (event.pointerType === 'mouse') {
				if (finePointer.matches) magnify(event.clientX, event.clientY, false);
				return;
			}
			if (event.pointerId === touchPointerId) magnify(event.clientX, event.clientY, true);
		});

		dock.addEventListener('pointerup', release);
		dock.addEventListener('pointercancel', release);
		dock.addEventListener('pointerleave', (event) => {
			if (event.pointerType === 'mouse' || event.pointerId === touchPointerId) release();
		});
	}

	// Escape closes open folder; quiet keyboard shortcuts (1-5) jump to sections
	window.addEventListener('keydown', (event) => {
		if (event.key === 'Escape') {
			closeAllFolders();
			return;
		}
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		const activeTag = document.activeElement?.tagName;
		if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

		const match = dockItems.find((item) => item.dataset.hotkey === event.key);
		if (!match) return;

		closeAllFolders();
		const selector = match.dataset.scrollTarget;
		if (selector) {
			const target = document.querySelector(selector);
			if (target) {
				scrollToSection(target as HTMLElement);
				return;
			}
		}

		const href = match.getAttribute('href') ?? match.dataset.sectionHref;
		if (href) {
			window.location.href = href;
		}
	});
}

function initHoverVideos(): void {
	if (prefersReducedMotion()) return;
	const containers = document.querySelectorAll<HTMLElement>('[data-hover-video]');
	if (containers.length === 0) return;

	// WebKit needs HEVC for transparency, and every iOS browser runs on WebKit, not just Safari.
	const useHevcAlpha =
		/iphone|ipad|ipod|crios|fxios|edgios/i.test(navigator.userAgent) ||
		/^((?!chrome|android).)*safari/i.test(navigator.userAgent);
	const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
	const saveData = Boolean(
		(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData,
	);

	type LayerName = 'poster' | 'fwd' | 'rev';
	type Phase =
		| 'closed'
		| 'starting-open'
		| 'opening'
		| 'open'
		| 'starting-close'
		| 'closing'
		| 'finishing-close';
	type VideoFrameMetadata = { mediaTime?: number };
	type VideoWithVFC = HTMLVideoElement & {
		requestVideoFrameCallback?: (cb: (now: number, metadata?: VideoFrameMetadata) => void) => number;
		cancelVideoFrameCallback?: (handle: number) => void;
	};

	const EARLY_LEAVE_RATE = 2;

	const hasMetadata = (video: HTMLVideoElement): boolean =>
		video.readyState >= 1 && Number.isFinite(video.duration) && video.duration > 0;

	const safePlay = async (video: HTMLVideoElement): Promise<boolean> => {
		try {
			await video.play();
			return true;
		} catch {
			return false;
		}
	};

	// Wait until the video has genuinely decoded and presented frame(s) near the start of the clip.
	// Checking mediaTime prevents revealing a stale end-of-clip frame after rewinding to 0.
	const waitForStartFrame = (
		video: VideoWithVFC,
		isCurrent: () => boolean,
		minFrames = 1,
	): Promise<boolean> => {
		if (!isCurrent()) return Promise.resolve(false);
		const rVFC = video.requestVideoFrameCallback;
		const cancelRVFC = video.cancelVideoFrameCallback;

		const hasValidStartFrame = (time: number): boolean => {
			const maxStart = hasMetadata(video) ? Math.min(0.25, video.duration * 0.35) : 0.25;
			return (
				video.readyState >= 2 &&
				video.videoWidth > 0 &&
				!video.seeking &&
				Number.isFinite(time) &&
				time <= maxStart
			);
		};

		return new Promise((resolve) => {
			let settled = false;
			let remaining = minFrames;
			let vfcHandle: number | null = null;

			const done = (ok: boolean) => {
				if (settled) return;
				settled = true;
				if (vfcHandle !== null && typeof cancelRVFC === 'function') {
					cancelRVFC.call(video, vfcHandle);
				}
				video.removeEventListener('timeupdate', onTimeUpdate);
				video.removeEventListener('loadeddata', onFallback);
				video.removeEventListener('canplay', onFallback);
				video.removeEventListener('playing', onFallback);
				video.removeEventListener('seeked', onFallback);
				video.removeEventListener('ended', onAbort);
				video.removeEventListener('error', onAbort);
				window.clearTimeout(timer);
				resolve(ok && isCurrent());
			};

			const onAbort = () => done(false);
			// Secondary safeguard if rVFC is throttled: real playback advance near t=0 confirms decoding.
			const onTimeUpdate = () => {
				if (video.currentTime > 0.015 && hasValidStartFrame(video.currentTime)) {
					requestAnimationFrame(() => done(hasValidStartFrame(video.currentTime)));
				}
			};
			const onFallback = () => {
				if (hasValidStartFrame(video.currentTime)) {
					requestAnimationFrame(() =>
						requestAnimationFrame(() => done(hasValidStartFrame(video.currentTime))),
					);
				}
			};

			// Never return true on timeout if no valid start frame is decoded.
			const timer = window.setTimeout(() => done(hasValidStartFrame(video.currentTime)), 2500);

			video.addEventListener('error', onAbort);
			video.addEventListener('ended', onAbort);
			video.addEventListener('timeupdate', onTimeUpdate);

			if (typeof rVFC === 'function') {
				const onFrame = (_now: number, metadata?: VideoFrameMetadata) => {
					vfcHandle = null;
					if (settled || !isCurrent()) {
						done(false);
						return;
					}
					const frameTime =
						typeof metadata?.mediaTime === 'number' && Number.isFinite(metadata.mediaTime)
							? metadata.mediaTime
							: video.currentTime;
					if (hasValidStartFrame(frameTime)) {
						remaining--;
						if (remaining <= 0) {
							done(true);
							return;
						}
					}
					vfcHandle = rVFC.call(video, onFrame);
				};
				vfcHandle = rVFC.call(video, onFrame);
			} else {
				video.addEventListener('loadeddata', onFallback);
				video.addEventListener('canplay', onFallback);
				video.addEventListener('playing', onFallback);
				video.addEventListener('seeked', onFallback);
				onFallback();
			}
		});
	};

	// Always start clips from keyframe 0 (never mid-clip seeks, which stall/jump on iOS HEVC-alpha).
	const playFromStart = async (
		video: VideoWithVFC,
		isCurrent: () => boolean,
		minFrames: number,
	): Promise<boolean> => {
		if (!isCurrent()) return false;
		if (hasMetadata(video) && (video.ended || video.currentTime > 0.04)) {
			video.currentTime = 0;
		}
		if (!(await safePlay(video)) || !isCurrent()) return false;
		if (hasMetadata(video) && (video.ended || video.currentTime > 0.25)) {
			video.currentTime = 0;
			if (video.paused && (!(await safePlay(video)) || !isCurrent())) return false;
		}
		return waitForStartFrame(video, isCurrent, minFrames);
	};

	type TouchController = {
		evaluate: (vh: number, isFastScroll: boolean, isIdle: boolean) => void;
		onViewportChange: (near: boolean) => void;
	};

	const autoplayOnScroll = !canHover && !saveData && 'IntersectionObserver' in window;
	const nearControllers = new Set<TouchController>();
	let scrollListening = false;
	let scrollRaf = 0;
	let scrollIdleTimer = 0;
	let lastScrollY = window.scrollY;
	let lastScrollAt = performance.now();
	let scrollSpeed = 0;
	// False from the first tick after a pause until a second one allows measuring the speed.
	let speedKnown = true;

	// Velocity threshold (~1500 px/s) above which we hold off changing open/close targets
	// mid-fling, avoiding premature transitions and whiplash when flinging past or reversing.
	const FAST_SCROLL_PX_PER_MS = 1.5;
	// Hysteresis bands measured on the video container's center against live viewport height:
	// entering [26%, 74%] opens; leaving [16%, 84%] closes.
	const OPEN_MIN_RATIO = 0.26;
	const OPEN_MAX_RATIO = 0.74;
	const CLOSE_MIN_RATIO = 0.16;
	const CLOSE_MAX_RATIO = 0.84;
	// A card opens once it has been in the open zone this long at reading speed (up to ~1000 px/s),
	// so previews play while scrolling slowly but not when flicking past.
	const OPEN_DWELL_MS = 120;
	const SLOW_SCROLL_PX_PER_MS = 1;

	const runTouchEvaluation = (isFastScroll: boolean, isIdle: boolean) => {
		if (nearControllers.size === 0 || document.hidden) return;
		const vh = window.innerHeight;
		if (vh <= 0) return;
		nearControllers.forEach((ctrl) => ctrl.evaluate(vh, isFastScroll, isIdle));
	};

	const scheduleScrollIdle = () => {
		window.clearTimeout(scrollIdleTimer);
		scrollIdleTimer = window.setTimeout(() => {
			scrollIdleTimer = 0;
			scrollSpeed = 0;
			speedKnown = true;
			runTouchEvaluation(false, true);
		}, 110);
	};

	const onScrollTick = () => {
		scrollRaf = 0;
		const now = performance.now();
		const y = window.scrollY;
		const dt = now - lastScrollAt;
		const dy = Math.abs(y - lastScrollY);
		lastScrollY = y;
		lastScrollAt = now;

		if (dt > 120) {
			// First tick after an idle pause: seed position/timestamp before measuring velocity
			// so Frame 1 of a fast fling from rest is not treated as a slow scroll.
			scrollSpeed = 0;
			speedKnown = false;
			return;
		}
		if (dt > 4) {
			speedKnown = true;
			const instantSpeed = dy / dt;
			// Capture first-frame fling speed immediately; rise quickly, decay gently so a
			// single-frame direction-reversal apex (dy ≈ 0) does not falsely drop below threshold.
			if (scrollSpeed === 0) {
				scrollSpeed = instantSpeed;
			} else if (instantSpeed > scrollSpeed) {
				scrollSpeed = scrollSpeed * 0.4 + instantSpeed * 0.6;
			} else {
				scrollSpeed = scrollSpeed * 0.75 + instantSpeed * 0.25;
			}
		}

		runTouchEvaluation(scrollSpeed > FAST_SCROLL_PX_PER_MS, false);
	};

	// Includes movement since the last sampled tick, so a flick that has just begun counts.
	const isScrollSlow = () => {
		if (!speedKnown || scrollSpeed > SLOW_SCROLL_PX_PER_MS) return false;
		const elapsed = Math.max(16, performance.now() - lastScrollAt);
		return Math.abs(window.scrollY - lastScrollY) / elapsed <= SLOW_SCROLL_PX_PER_MS;
	};

	const onScroll = () => {
		if (!scrollRaf) {
			scrollRaf = requestAnimationFrame(onScrollTick);
		}
		scheduleScrollIdle();
	};

	const onLayoutSync = () => {
		scrollSpeed = 0;
		runTouchEvaluation(false, true);
	};

	const syncScrollListeners = () => {
		const shouldListen = autoplayOnScroll && nearControllers.size > 0;
		if (shouldListen === scrollListening) return;
		scrollListening = shouldListen;
		if (shouldListen) {
			lastScrollY = window.scrollY;
			lastScrollAt = performance.now();
			scrollSpeed = 0;
			window.addEventListener('scroll', onScroll, { passive: true });
			window.addEventListener('resize', onLayoutSync, { passive: true });
			document.addEventListener('visibilitychange', onLayoutSync);
			window.addEventListener('pageshow', onLayoutSync);
		} else {
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onLayoutSync);
			document.removeEventListener('visibilitychange', onLayoutSync);
			window.removeEventListener('pageshow', onLayoutSync);
			if (scrollRaf) {
				cancelAnimationFrame(scrollRaf);
				scrollRaf = 0;
			}
			window.clearTimeout(scrollIdleTimer);
			scrollIdleTimer = 0;
		}
	};

	// Generous 240px margin keeps off-screen resets invisible even with iOS Safari's dynamic
	// toolbar and quick fling-and-reverse overshoots.
	const viewportObserver =
		'IntersectionObserver' in window
			? new IntersectionObserver(
					(entries) => {
						entries.forEach((entry) => {
							const host = entry.target as HTMLElement & {
								__onNearViewport?: (near: boolean) => void;
							};
							host.__onNearViewport?.(entry.isIntersecting);
						});
					},
					{ rootMargin: '240px 0px', threshold: 0 },
				)
			: null;

	const isDarkTheme = () => document.documentElement.classList.contains('dark');
	const themeChangeHandlers: (() => void)[] = [];

	// Pointer devices: the first card opens and closes by itself once per visit to show what hovering
	// does. Any real hover or focus before that cancels it.
	let discovered = false;
	let endDemo: (() => void) | null = null;
	const markDiscovered = () => {
		discovered = true;
		endDemo?.();
		document.documentElement.classList.add('previews-discovered');
	};

	containers.forEach((container, index) => {
		const poster = container.querySelector<HTMLElement>('[data-hover-video-poster]');
		const fwd = container.querySelector<VideoWithVFC>('[data-hover-video-fwd]');
		const rev = container.querySelector<VideoWithVFC>('[data-hover-video-rev]');
		if (!poster || !fwd || !rev) return;
		// The clips are translucent, so two stacked layers double every shadow and glow, and a video
		// can paint a new frame before its hiding takes effect. Drawing the clips into one canvas
		// rules out both. WebKit's drawImage darkens HEVC alpha, so there the videos stay visible.
		const canvas = container.querySelector<HTMLCanvasElement>('[data-hover-video-canvas]');
		const ctx = useHevcAlpha ? null : (canvas?.getContext('2d') ?? null);
		let drawRaf = 0;

		const trigger = (container.closest('article') as HTMLElement | null) ?? container;
		let activeLayer: LayerName = 'poster';
		let phase: Phase = 'closed';
		// Clips that have decoded once and can be shown on their first frame right away.
		const primed = new Set<HTMLVideoElement>();
		let priming = false;
		let isHovered = false;
		let isFocused = false;
		let isScrollOpen = false;
		let isDemoOpen = false;
		let dwellTimer = 0;
		let isNearViewport = false;
		let desiredOpen = false;
		let gen = 0;

		const getLayerEl = (layer: LayerName): HTMLElement =>
			layer === 'poster' ? poster : layer === 'fwd' ? fwd : rev;

		const drawFrame = (video: HTMLVideoElement) => {
			if (!ctx || !canvas || video.readyState < 2 || video.seeking) return;
			ctx.clearRect(0, 0, canvas.width, canvas.height);
			ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
		};

		let drawVideo: VideoWithVFC | null = null;
		const stopDraw = () => {
			if (drawVideo) drawVideo.cancelVideoFrameCallback?.(drawRaf);
			else window.cancelAnimationFrame(drawRaf);
			drawRaf = 0;
		};
		// Copies the active clip until it stops, leaving its last frame in place. Driven by the video's
		// own frame callback: without one, Chromium stops updating a hidden video for up to 250 ms.
		const drawLoop = () => {
			drawRaf = 0;
			if (activeLayer === 'poster') return;
			const video = activeLayer === 'fwd' ? fwd : rev;
			drawFrame(video);
			if (video.ended || video.paused) return;
			drawVideo = typeof video.requestVideoFrameCallback === 'function' ? video : null;
			drawRaf = drawVideo ? drawVideo.requestVideoFrameCallback!(drawLoop) : requestAnimationFrame(drawLoop);
		};

		const settleLayers = () => {
			container.toggleAttribute('data-preview-open', activeLayer !== 'poster');
			if (ctx && canvas) {
				const showPoster = activeLayer === 'poster';
				poster.style.opacity = showPoster ? '1' : '0';
				canvas.style.opacity = showPoster ? '0' : '1';
				fwd.style.opacity = '0';
				rev.style.opacity = '0';
				return;
			}
			(['poster', 'fwd', 'rev'] as const).forEach((layer) => {
				const el = getLayerEl(layer);
				if (layer === activeLayer) {
					el.style.zIndex = '20';
					el.style.opacity = '1';
				} else {
					el.style.zIndex = '10';
					el.style.opacity = '0';
				}
			});
		};

		const waitPaintCommit = (layer: LayerName, isCurrent: () => boolean): Promise<boolean> => {
			if (!isCurrent()) return Promise.resolve(false);
			if (layer === 'poster') {
				return new Promise((resolve) => {
					requestAnimationFrame(() => {
						if (!isCurrent()) {
							resolve(false);
							return;
						}
						requestAnimationFrame(() => resolve(isCurrent()));
					});
				});
			}

			const video = layer === 'fwd' ? fwd : rev;
			const rVFC = video.requestVideoFrameCallback;
			const cancelRVFC = video.cancelVideoFrameCallback;

			return new Promise((resolve) => {
				let settled = false;
				let vfcHandle: number | null = null;
				const done = () => {
					if (settled) return;
					settled = true;
					if (vfcHandle !== null && typeof cancelRVFC === 'function') {
						cancelRVFC.call(video, vfcHandle);
					}
					window.clearTimeout(timer);
					resolve(isCurrent());
				};
				const timer = window.setTimeout(done, 80);
				if (typeof rVFC === 'function' && !video.ended && !video.paused) {
					vfcHandle = rVFC.call(video, () => {
						vfcHandle = null;
						requestAnimationFrame(done);
					});
				} else {
					requestAnimationFrame(() => requestAnimationFrame(done));
				}
			});
		};

		// Swap the visible layer in a single style commit, once the incoming one has a decoded frame.
		const revealLayer = async (
			nextLayer: LayerName,
			isCurrent: () => boolean,
		): Promise<boolean> => {
			if (!isCurrent()) return false;
			activeLayer = nextLayer;
			settleLayers();
			if (ctx && nextLayer !== 'poster') {
				stopDraw();
				drawLoop();
				// The canvas already holds the new picture, so there is no paint to wait for.
				return true;
			}
			// Callers pause and rewind the outgoing clip only after the swap is on screen.
			return waitPaintCommit(nextLayer, isCurrent);
		};

		const pickSource = ({ dataset }: HTMLVideoElement): string | undefined => {
			const light = useHevcAlpha ? dataset.srcMov : dataset.srcWebm;
			const dark = useHevcAlpha ? dataset.srcMovDark : dataset.srcWebmDark;
			return (isDarkTheme() && dark) || light;
		};

		const loadClip = (video: HTMLVideoElement) => {
			const src = pickSource(video);
			if (!src || video.hasAttribute('src')) return;
			video.preload = 'auto';
			video.src = src;
			video.load();
		};

		const ensureLoaded = () => {
			loadClip(fwd);
			loadClip(rev);
		};

		// With a pointer, most cards are scrolled past without opening, so the reverse clip waits
		// until opening starts; the forward clip's full playback leaves it time to load.
		const preloadNearViewport = () => {
			if (saveData) return;
			if (canHover) loadClip(fwd);
			else ensureLoaded();
		};

		const resetToPoster = () => {
			gen++;
			phase = 'closed';
			fwd.pause();
			rev.pause();
			activeLayer = 'poster';
			stopDraw();
			settleLayers();
			if (hasMetadata(fwd)) fwd.currentTime = 0;
			if (hasMetadata(rev)) rev.currentTime = 0;
		};

		const cancelDwell = () => {
			window.clearTimeout(dwellTimer);
			dwellTimer = 0;
		};

		// Silently reset only when the card is well off-screen (outside the 240px observer margin).
		const resetOffscreen = () => {
			isHovered = false;
			isFocused = false;
			isScrollOpen = false;
			isDemoOpen = false;
			cancelDwell();
			desiredOpen = false;
			resetToPoster();
		};

		// CSS swaps the poster with the theme; the clips follow by restarting from that poster with
		// the other theme's sources, replaying the open animation if the card is still active.
		const onThemeChange = () => {
			if (!fwd.hasAttribute('src')) return;
			resetToPoster();
			primed.clear();
			// Drop the old theme's clips, cancelling any download still in progress.
			[fwd, rev].forEach((video) => {
				video.preload = 'none';
				video.removeAttribute('src');
				video.load();
			});
			// Off-screen cards and Save-Data visitors fetch the new clips only when next needed.
			if (isNearViewport) preloadNearViewport();
			reconcile();
		};

		// Stack a clip invisibly under the current picture. iOS WebKit only attaches a layer and decodes
		// alpha above opacity 0, and a parked clip must keep its layer to show its first frame at once.
		// Clips drawn into the canvas need no layer of their own.
		const tuckBehind = (video: HTMLVideoElement) => {
			video.style.zIndex = '10';
			video.style.opacity = ctx ? '0' : '0.001';
		};

		const rewind = (video: HTMLVideoElement): Promise<void> => {
			if (video.currentTime < 0.001 && !video.seeking) return Promise.resolve();
			return new Promise((resolve) => {
				const done = () => {
					video.removeEventListener('seeked', done);
					window.clearTimeout(timer);
					// Give the compositor a frame to pick up the first picture.
					requestAnimationFrame(() => resolve());
				};
				const timer = window.setTimeout(done, 600);
				video.addEventListener('seeked', done);
				video.currentTime = 0;
			});
		};

		// Decode a clip out of sight and park it, paused, on its first frame. A clip that is shown
		// while its decoder is still spinning up loses its first frames, which hold most of the motion.
		const prime = async (video: VideoWithVFC, isCurrent: () => boolean): Promise<boolean> => {
			if (!primed.has(video)) {
				loadClip(video);
				tuckBehind(video);
				if (!(await playFromStart(video, isCurrent, 1))) return false;
				primed.add(video);
			}
			video.pause();
			await rewind(video);
			return isCurrent() && video.readyState >= 2;
		};

		// Get the clip that is needed next ready while the card rests.
		const primeNext = async () => {
			const video = phase === 'closed' ? fwd : phase === 'open' ? rev : null;
			if (!video || priming || saveData || !isNearViewport) return;
			if (primed.has(video)) {
				// Swapping layers hid it completely; put its WebKit layer back before it is needed again.
				tuckBehind(video);
				return;
			}
			priming = true;
			const myGen = gen;
			const ok = await prime(video, () => myGen === gen && isNearViewport);
			priming = false;
			// Leave the clip alone if a newer transition has taken it over.
			if (!ok && myGen === gen) {
				video.pause();
				video.style.opacity = '0';
			}
		};

		const startOpen = async () => {
			phase = 'starting-open';
			const myGen = ++gen;
			const isCurrent = () => myGen === gen;

			settleLayers();
			rev.pause();
			fwd.playbackRate = 1;
			tuckBehind(fwd);

			const ok = await prime(fwd, isCurrent);
			if (!isCurrent()) return;
			if (!ok || !desiredOpen) {
				fwd.pause();
				fwd.style.opacity = '0';
				phase = 'closed';
				return;
			}

			// The first frame looks like the poster, so the swap is invisible; playback starts after it.
			phase = 'opening';
			loadClip(rev);
			if (!(await revealLayer('fwd', isCurrent))) return;
			if (!(await safePlay(fwd)) && isCurrent()) resetToPoster();
		};

		const startClose = async () => {
			phase = 'starting-close';
			const myGen = ++gen;
			const isCurrent = () => myGen === gen;

			settleLayers();
			fwd.pause();
			tuckBehind(rev);

			let ok: boolean;
			if (primed.has(rev)) {
				ok = await prime(rev, isCurrent);
			} else {
				// Keep it running once it shows a frame: parking it first would restart the decoder.
				loadClip(rev);
				ok = await playFromStart(rev, isCurrent, 1);
				if (ok) {
					primed.add(rev);
					// On a slow start it may already be past its nearly still first frames, and would jump.
					if (rev.currentTime > 0.1) ok = await prime(rev, isCurrent);
				}
			}
			if (!isCurrent()) return;
			if (!ok && !desiredOpen) {
				// The reverse clip cannot play: close by swapping to the poster rather than
				// leaving the preview open with nothing to retry it.
				void finishClose();
				return;
			}
			if (desiredOpen) {
				rev.pause();
				rev.style.opacity = '0';
				phase = 'open';
				return;
			}

			phase = 'closing';
			if (!(await revealLayer('rev', isCurrent))) return;
			if (rev.paused && !rev.ended && !(await safePlay(rev)) && isCurrent()) void finishClose();
		};

		const finishClose = async () => {
			phase = 'finishing-close';
			const myGen = ++gen;
			const isCurrent = () => myGen === gen;

			if (!(await revealLayer('poster', isCurrent))) return;
			fwd.pause();
			rev.pause();
			if (hasMetadata(fwd)) fwd.currentTime = 0;
			if (hasMetadata(rev)) rev.currentTime = 0;
			phase = 'closed';
			reconcile();
		};

		const onForwardEnded = () => {
			if (phase !== 'opening' || activeLayer !== 'fwd') return;
			phase = 'open';
			reconcile();
		};

		const onReverseEnded = () => {
			if (phase !== 'closing' || activeLayer !== 'rev') return;
			void finishClose();
		};

		// Clips always play continuously to their rest frames (closed or open) before switching
		// direction, so every layer handoff happens between identical rest frames with zero seeking.
		const reconcile = () => {
			if (phase === 'closed') {
				if (desiredOpen) void startOpen();
				else void primeNext();
				return;
			}

			if (phase === 'starting-open') {
				if (!desiredOpen) {
					gen++;
					fwd.pause();
					fwd.style.opacity = '0';
					phase = 'closed';
				}
				return;
			}

			if (phase === 'opening') {
				// Nobody is waiting for the rest of the opening once the card should close.
				fwd.playbackRate = desiredOpen ? 1 : EARLY_LEAVE_RATE;
				if (activeLayer === 'fwd') {
					if (fwd.ended) {
						onForwardEnded();
					} else if (fwd.paused) {
						void safePlay(fwd);
					}
				}
				return;
			}

			if (phase === 'open') {
				if (!desiredOpen) {
					void startClose();
				} else {
					void primeNext();
				}
				return;
			}

			if (phase === 'starting-close') {
				if (desiredOpen) {
					gen++;
					rev.pause();
					rev.style.opacity = '0';
					phase = 'open';
				}
				return;
			}

			if (phase === 'closing') {
				if (activeLayer === 'rev') {
					if (rev.ended) {
						onReverseEnded();
					} else if (rev.paused) {
						void safePlay(rev);
					}
				}
			}
		};

		const updateDesired = () => {
			desiredOpen = isHovered || isFocused || isScrollOpen || isDemoOpen;
			reconcile();
		};

		if (fwd.dataset.srcWebmDark) themeChangeHandlers.push(onThemeChange);

		fwd.addEventListener('ended', onForwardEnded);
		rev.addEventListener('ended', onReverseEnded);
		if (ctx) {
			// Clips are shown paused and then played, and the browser may pause them in between.
			([['fwd', fwd], ['rev', rev]] as const).forEach(([layer, video]) => {
				video.addEventListener('play', () => {
					if (activeLayer === layer && !drawRaf) drawLoop();
				});
				video.addEventListener('ended', () => {
					if (activeLayer === layer) drawFrame(video);
				});
			});
		}

		trigger.addEventListener('pointerenter', (event) => {
			if (event.pointerType === 'touch') return;
			isHovered = true;
			markDiscovered();
			updateDesired();
		});

		trigger.addEventListener('pointerleave', (event) => {
			if (event.pointerType === 'touch') return;
			isHovered = false;
			updateDesired();
		});

		if (canHover) {
			trigger.addEventListener('focusin', () => {
				isFocused = true;
				markDiscovered();
				updateDesired();
			});

			trigger.addEventListener('focusout', (event) => {
				const nextTarget = event.relatedTarget as Node | null;
				if (nextTarget && trigger.contains(nextTarget)) return;
				isFocused = false;
				updateDesired();
			});
		}

		const isInOpenZone = () => {
			const { top, height } = container.getBoundingClientRect();
			const ratio = (top + height / 2) / window.innerHeight;
			return height > 0 && ratio >= OPEN_MIN_RATIO && ratio <= OPEN_MAX_RATIO;
		};

		const controller: TouchController = {
			evaluate: (vh, isFastScroll, isIdle) => {
				if (scrollSpeed > SLOW_SCROLL_PX_PER_MS) cancelDwell();
				if (isFastScroll) return;

				const rect = container.getBoundingClientRect();
				if (rect.height <= 0) return;

				const centerY = rect.top + rect.height / 2;
				const inCloseZone =
					centerY >= vh * CLOSE_MIN_RATIO && centerY <= vh * CLOSE_MAX_RATIO;

				if (!isScrollOpen) {
					if (!isInOpenZone()) {
						cancelDwell();
					} else if (!dwellTimer && scrollSpeed <= SLOW_SCROLL_PX_PER_MS) {
						dwellTimer = window.setTimeout(() => {
							dwellTimer = 0;
							// If this no longer holds, the next scroll tick or idle check starts over.
							if (document.hidden || !isScrollSlow() || !isInOpenZone()) return;
							isScrollOpen = true;
							updateDesired();
						}, OPEN_DWELL_MS);
					}
				} else if (!inCloseZone) {
					isScrollOpen = false;
					updateDesired();
					return;
				}

				if (isIdle) reconcile();
			},
			onViewportChange: (near) => {
				isNearViewport = near;
				if (near) {
					preloadNearViewport();
					if (autoplayOnScroll) {
						nearControllers.add(controller);
						syncScrollListeners();
						// Defer initial evaluation until scroll settles (or normal scroll ticks
						// measure real speed), so flinging back into view does not bypass gating.
						scheduleScrollIdle();
					} else {
						reconcile();
					}
				} else {
					// Stop a clip that was still being primed.
					if (phase === 'closed') fwd.pause();
					nearControllers.delete(controller);
					syncScrollListeners();
					if (phase !== 'closed' || activeLayer !== 'poster' || desiredOpen) {
						resetOffscreen();
					}
				}
			},
		};

		const videoHost = container as HTMLElement & {
			__onNearViewport?: (near: boolean) => void;
		};
		videoHost.__onNearViewport = controller.onViewportChange;
		viewportObserver?.observe(container);

		if (index === 0 && canHover && !saveData && 'IntersectionObserver' in window) {
			let demoTimer = 0;
			const isFullyVisible = () => {
				const { top, bottom, height } = container.getBoundingClientRect();
				// Same tolerance as the observer's 0.99 threshold, plus a pixel for rounding.
				const slack = height * 0.01 + 1;
				return !document.hidden && top >= -slack && bottom <= window.innerHeight + slack;
			};
			const runDemo = () => {
				if (discovered) return;
				if (!isFullyVisible()) {
					// Hidden tab: try again later. Scrolled away: the observer rearms on return.
					if (document.hidden) demoTimer = window.setTimeout(runDemo, 1000);
					return;
				}
				demoObserver.disconnect();
				isDemoOpen = true;
				updateDesired();
				// Also called by the first real hover or focus, which then decides alone.
				endDemo = () => {
					endDemo = null;
					window.clearTimeout(demoTimer);
					isDemoOpen = false;
					updateDesired();
				};
				demoTimer = window.setTimeout(endDemo, 2600);
			};
			const demoObserver = new IntersectionObserver(
				([entry]) => {
					window.clearTimeout(demoTimer);
					if (discovered) {
						demoObserver.disconnect();
					} else if (entry.intersectionRatio >= 0.99) {
						demoTimer = window.setTimeout(runDemo, 1000);
					}
				},
				{ threshold: [0, 0.99] },
			);
			demoObserver.observe(container);
		}
	});

	if (themeChangeHandlers.length > 0) {
		let wasDark = isDarkTheme();
		new MutationObserver(() => {
			const isDark = isDarkTheme();
			if (isDark === wasDark) return;
			wasDark = isDark;
			themeChangeHandlers.forEach((handler) => handler());
		}).observe(document.documentElement, { attributeFilter: ['class'] });
	}
}

function initScrollReveals(): void {
	const sections = document.querySelectorAll<HTMLElement>('.reveal-section');
	if (sections.length === 0) return;

	if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
		sections.forEach((s) => s.classList.add('is-seen'));
		return;
	}

	const observer = new IntersectionObserver(
		(entries, obs) => {
			entries.forEach((entry) => {
				if (entry.isIntersecting) {
					entry.target.classList.add('is-seen');
					obs.unobserve(entry.target);
				}
			});
		},
		// Fire as soon as a sliver shows, so the section peeking in under the hero is not left invisible.
		{ threshold: 0, rootMargin: '0px 0px -40px 0px' },
	);

	sections.forEach((section) => observer.observe(section));
}

/** Desktop hero icons drift a few px with the pointer; each icon scales it by its own --depth. */
function initHeroFloat(): void {
	const layer = document.getElementById('hero-float');
	if (!layer || prefersReducedMotion()) return;
	if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

	const MAX_SHIFT = 10;
	let frame = 0;
	let nx = 0;
	let ny = 0;

	window.addEventListener(
		'pointermove',
		(event) => {
			// Past the hero the icons are off-screen; skip the style writes.
			if (window.scrollY > window.innerHeight) return;
			nx = (event.clientX / window.innerWidth) * 2 - 1;
			ny = (event.clientY / window.innerHeight) * 2 - 1;
			if (frame) return;
			frame = requestAnimationFrame(() => {
				frame = 0;
				layer.style.setProperty('--px', `${(nx * MAX_SHIFT).toFixed(1)}px`);
				layer.style.setProperty('--py', `${(ny * MAX_SHIFT).toFixed(1)}px`);
			});
		},
		{ passive: true },
	);
}

function bootstrap(): void {
	initScrollHeader();
	initThemeToggle();
	initHoverVideos();
	initSoftwareFilter();
	initCopyEmail();
	initDockAndSectionSync();
	initScrollReveals();
	initHeroFloat();
	initSectionLinks();
	initBackLinks();
}

bootstrap();
