function prefersReducedMotion(): boolean {
	return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
				target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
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

	const useHevcAlpha = /^((?!chrome|android|crios|fxios|edgios).)*safari/i.test(navigator.userAgent);
	const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
	const saveData = Boolean(
		(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData,
	);

	// Metadata is enough to seek and call play(); play() then buffers the clip. iOS Safari
	// does not preload media data for a video that has not played yet, so waiting for
	// HAVE_CURRENT_DATA here would time out for the reverse clip and leave the card open.
	const hasMetadata = (video: HTMLVideoElement) =>
		video.readyState >= 1 && Number.isFinite(video.duration) && video.duration > 0;

	const waitReady = (video: HTMLVideoElement, isCurrent: () => boolean): Promise<boolean> => {
		if (!isCurrent()) return Promise.resolve(false);
		if (hasMetadata(video)) {
			return Promise.resolve(true);
		}
		return new Promise((resolve) => {
			let settled = false;
			const done = (ok: boolean) => {
				if (settled) return;
				settled = true;
				video.removeEventListener('loadedmetadata', onReady);
				video.removeEventListener('canplay', onReady);
				video.removeEventListener('loadeddata', onReady);
				video.removeEventListener('error', onError);
				window.clearTimeout(timer);
				resolve(ok && isCurrent());
			};
			const onReady = () => {
				if (hasMetadata(video)) done(true);
			};
			const onError = () => done(false);
			const timer = window.setTimeout(() => done(false), 6000);
			video.addEventListener('loadedmetadata', onReady);
			video.addEventListener('canplay', onReady);
			video.addEventListener('loadeddata', onReady);
			video.addEventListener('error', onError);
		});
	};

	const seekVideo = (
		video: HTMLVideoElement,
		targetTime: number,
		isCurrent: () => boolean,
	): Promise<boolean> => {
		if (!isCurrent()) return Promise.resolve(false);
		const dur = video.duration;
		const clamped = Number.isFinite(dur) ? Math.max(0, Math.min(dur, targetTime)) : 0;
		if (Math.abs(video.currentTime - clamped) <= 0.015) {
			return Promise.resolve(true);
		}
		return new Promise((resolve) => {
			let settled = false;
			const done = (ok: boolean) => {
				if (settled) return;
				settled = true;
				video.removeEventListener('seeked', onSeeked);
				window.clearTimeout(timer);
				resolve(ok && isCurrent());
			};
			const onSeeked = () => done(true);
			// Generous: the clip on screen stays paused on its frame until the other clip has
			// really reached the matching frame, so switching direction does not jump.
			const timer = window.setTimeout(() => done(true), 800);
			video.addEventListener('seeked', onSeeked);
			video.currentTime = clamped;
		});
	};

	const waitNextFrame = (video: HTMLVideoElement, isCurrent: () => boolean): Promise<boolean> => {
		if (!isCurrent()) return Promise.resolve(false);
		const rVFC = (
			video as HTMLVideoElement & {
				requestVideoFrameCallback?: (cb: () => void) => number;
			}
		).requestVideoFrameCallback;
		if (typeof rVFC === 'function') {
			return new Promise((resolve) => {
				let settled = false;
				const finish = (ok: boolean) => {
					if (settled) return;
					settled = true;
					window.clearTimeout(timer);
					resolve(ok && isCurrent());
				};
				const timer = window.setTimeout(() => finish(true), 300);
				rVFC.call(video, () => finish(true));
			});
		}
		return new Promise((resolve) => {
			requestAnimationFrame(() => resolve(isCurrent()));
		});
	};

	const safePlay = async (video: HTMLVideoElement): Promise<boolean> => {
		try {
			await video.play();
			return true;
		} catch {
			return false;
		}
	};

	const viewportObserver =
		'IntersectionObserver' in window
			? new IntersectionObserver(
					(entries) => {
						entries.forEach((entry) => {
							const host = entry.target as HTMLElement & {
								__warmHoverVideo?: () => void;
								__pauseHoverVideo?: () => void;
							};
							if (entry.isIntersecting) {
								if (!saveData) host.__warmHoverVideo?.();
							} else {
								host.__pauseHoverVideo?.();
							}
						});
					},
					{ rootMargin: '160px 0px', threshold: 0.01 },
				)
			: null;

	// Touch screens have no hover: play the clip while the video itself (not the whole,
	// much taller card) sits in the middle band of the viewport, and reverse it once it
	// scrolls away. The band is set in px
	// because rootMargin percentages are not resolved against the viewport height everywhere.
	const centerTargets: HTMLElement[] = [];
	let centerObserver: IntersectionObserver | null = null;
	const observeCenter = () => {
		centerObserver?.disconnect();
		const inset = Math.round(window.innerHeight * 0.3);
		centerObserver = new IntersectionObserver(
			(entries) => {
				entries.forEach((entry) => {
					const host = entry.target as HTMLElement & {
						__setCentered?: (centered: boolean) => void;
					};
					host.__setCentered?.(entry.isIntersecting);
				});
			},
			{ rootMargin: `-${inset}px 0px -${inset}px 0px`, threshold: 0 },
		);
		centerTargets.forEach((target) => centerObserver?.observe(target));
	};
	const autoplayOnCenter = !canHover && !saveData && 'IntersectionObserver' in window;
	if (autoplayOnCenter) {
		let lastHeight = window.innerHeight;
		window.addEventListener('resize', () => {
			// Ignore small changes from mobile browser toolbars collapsing while scrolling.
			if (Math.abs(window.innerHeight - lastHeight) < 120) return;
			lastHeight = window.innerHeight;
			observeCenter();
		});
	}

	containers.forEach((container) => {
		const poster = container.querySelector<HTMLImageElement>('[data-hover-video-poster]');
		const fwd = container.querySelector<HTMLVideoElement>('[data-hover-video-fwd]');
		const rev = container.querySelector<HTMLVideoElement>('[data-hover-video-rev]');
		if (!poster || !fwd || !rev) return;

		const trigger = (container.closest('article') as HTMLElement | null) ?? container;
		let loaded = false;
		let activeLayer: 'poster' | 'fwd' | 'rev' = 'poster';
		let hasPlayedOnce = false;
		let isActive = false;
		let isCentered = false;
		let gen = 0;

		const showLayer = (layer: 'poster' | 'fwd' | 'rev') => {
			activeLayer = layer;
			poster.classList.toggle('opacity-100', layer === 'poster');
			poster.classList.toggle('opacity-0', layer !== 'poster');
			fwd.classList.toggle('opacity-100', layer === 'fwd');
			fwd.classList.toggle('opacity-0', layer !== 'fwd');
			rev.classList.toggle('opacity-100', layer === 'rev');
			rev.classList.toggle('opacity-0', layer !== 'rev');
		};

		const resetToPoster = () => {
			fwd.pause();
			rev.pause();
			showLayer('poster');
			hasPlayedOnce = false;
			if (fwd.readyState >= 1) fwd.currentTime = 0;
		};

		const ensureLoaded = () => {
			if (loaded) return;
			loaded = true;
			const fwdSrc = useHevcAlpha ? fwd.dataset.srcMov : fwd.dataset.srcWebm;
			const revSrc = useHevcAlpha ? rev.dataset.srcMov : rev.dataset.srcWebm;
			if (fwdSrc) {
				fwd.preload = 'auto';
				fwd.src = fwdSrc;
				fwd.load();
			}
			if (revSrc) {
				rev.preload = 'auto';
				rev.src = revSrc;
				rev.load();
			}
		};

		const startForward = async () => {
			if (isActive) return;
			isActive = true;
			const myGen = ++gen;
			const isCurrent = () => myGen === gen;

			ensureLoaded();
			rev.pause();

			if (!(await waitReady(fwd, isCurrent))) return;

			if (activeLayer === 'rev' && Number.isFinite(rev.duration) && rev.duration > 0) {
				const target = Math.max(0, Math.min(fwd.duration, fwd.duration - rev.currentTime));
				if (!(await seekVideo(fwd, target, isCurrent))) return;
			} else if (activeLayer === 'poster') {
				if (!(await seekVideo(fwd, 0, isCurrent))) return;
			}

			if (!(await safePlay(fwd)) || !isCurrent()) return;
			if (!(await waitNextFrame(fwd, isCurrent))) return;

			showLayer('fwd');
			hasPlayedOnce = true;
		};

		const startReverse = async () => {
			const stillHovered = canHover && trigger.matches(':hover');
			const stillFocused = trigger.contains(document.activeElement);
			if (stillHovered || stillFocused || isCentered) return;
			if (!isActive && activeLayer === 'poster') return;

			isActive = false;
			const myGen = ++gen;
			const isCurrent = () => myGen === gen;

			fwd.pause();

			if (!hasPlayedOnce || activeLayer === 'poster') {
				showLayer('poster');
				return;
			}

			// If the reverse clip cannot play, close the card instead of leaving it open.
			const fallBackToPoster = () => {
				if (!isCurrent()) return;
				resetToPoster();
			};

			if (!(await waitReady(rev, isCurrent))) return fallBackToPoster();

			if (activeLayer === 'fwd' && Number.isFinite(fwd.duration) && fwd.duration > 0) {
				const target = fwd.ended
					? 0
					: Math.max(0, Math.min(rev.duration, rev.duration - fwd.currentTime));
				if (!(await seekVideo(rev, target, isCurrent))) return fallBackToPoster();
			}

			if (!(await safePlay(rev)) || !isCurrent()) return fallBackToPoster();
			if (!(await waitNextFrame(rev, isCurrent))) return;

			showLayer('rev');
		};

		rev.addEventListener('ended', () => {
			if (activeLayer !== 'rev' || isActive) return;
			resetToPoster();
		});

		trigger.addEventListener('pointerenter', (event) => {
			if (event.pointerType === 'touch') return;
			void startForward();
		});

		trigger.addEventListener('pointerleave', (event) => {
			if (event.pointerType === 'touch') return;
			void startReverse();
		});

		trigger.addEventListener('focusin', () => {
			void startForward();
		});

		trigger.addEventListener('focusout', (event) => {
			const nextTarget = event.relatedTarget as Node | null;
			if (nextTarget && trigger.contains(nextTarget)) return;
			void startReverse();
		});

		const host = container as HTMLElement & {
			__setCentered?: (centered: boolean) => void;
		};
		// Only react once the video has settled in (or out of) the middle band, so a fast
		// fling past the card does not start, seek and reverse the clips mid-scroll.
		let settleTimer = 0;
		host.__setCentered = (centered) => {
			isCentered = centered;
			window.clearTimeout(settleTimer);
			settleTimer = window.setTimeout(
				() => {
					if (isCentered !== centered) return;
					void (centered ? startForward() : startReverse());
				},
				centered ? 220 : 120,
			);
		};

		const videoHost = container as HTMLElement & {
			__warmHoverVideo?: () => void;
			__pauseHoverVideo?: () => void;
		};
		videoHost.__warmHoverVideo = ensureLoaded;
		// Scrolled well out of view: stop and snap closed (unseen), so a fast scroll that
		// cut the reverse clip short never leaves the card open for the next visit.
		videoHost.__pauseHoverVideo = () => {
			if (!isActive && activeLayer === 'poster') return;
			gen++;
			isActive = false;
			resetToPoster();
		};
		viewportObserver?.observe(container);
		if (autoplayOnCenter) centerTargets.push(container);
	});

	if (autoplayOnCenter) observeCenter();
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
		{ threshold: 0.08 },
	);

	sections.forEach((section) => observer.observe(section));
}

function bootstrap(): void {
	initScrollHeader();
	initThemeToggle();
	initHoverVideos();
	initSoftwareFilter();
	initCopyEmail();
	initDockAndSectionSync();
	initScrollReveals();
}

bootstrap();
