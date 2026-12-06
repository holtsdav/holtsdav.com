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

	type LayerName = 'poster' | 'fwd' | 'rev';
	type VideoWithVFC = HTMLVideoElement & {
		requestVideoFrameCallback?: (cb: () => void) => number;
		cancelVideoFrameCallback?: (handle: number) => void;
	};

	const hasMetadata = (video: HTMLVideoElement): boolean =>
		video.readyState >= 1 && Number.isFinite(video.duration) && video.duration > 0;

	const clampSeekTarget = (video: HTMLVideoElement, targetTime: number): number => {
		const dur = video.duration;
		if (!Number.isFinite(dur) || dur <= 0) return 0;
		// Keep a small margin from the end so seeking does not jump straight into `ended`.
		const maxTime = Math.max(0, dur - 0.02);
		return Math.max(0, Math.min(maxTime, targetTime));
	};

	const waitForMetadata = (video: HTMLVideoElement, isCurrent: () => boolean): Promise<boolean> => {
		if (!isCurrent()) return Promise.resolve(false);
		if (hasMetadata(video)) return Promise.resolve(true);
		return new Promise((resolve) => {
			let settled = false;
			const done = (ok: boolean) => {
				if (settled) return;
				settled = true;
				video.removeEventListener('loadedmetadata', onReady);
				video.removeEventListener('loadeddata', onReady);
				video.removeEventListener('canplay', onReady);
				video.removeEventListener('durationchange', onReady);
				video.removeEventListener('error', onError);
				window.clearTimeout(timer);
				resolve(ok && isCurrent());
			};
			const onReady = () => {
				if (hasMetadata(video)) done(true);
			};
			const onError = () => done(false);
			const timer = window.setTimeout(() => done(false), 5000);
			video.addEventListener('loadedmetadata', onReady);
			video.addEventListener('loadeddata', onReady);
			video.addEventListener('canplay', onReady);
			video.addEventListener('durationchange', onReady);
			video.addEventListener('error', onError);
		});
	};

	const seekVideo = (
		video: HTMLVideoElement,
		targetTime: number,
		isCurrent: () => boolean,
	): Promise<boolean> => {
		if (!isCurrent()) return Promise.resolve(false);
		const clamped = clampSeekTarget(video, targetTime);
		if (!video.seeking && Math.abs(video.currentTime - clamped) <= 0.02) {
			return Promise.resolve(true);
		}
		return new Promise((resolve) => {
			let settled = false;
			const done = (ok: boolean) => {
				if (settled) return;
				settled = true;
				video.removeEventListener('seeked', onSeeked);
				video.removeEventListener('error', onError);
				window.clearTimeout(timer);
				resolve(ok && isCurrent());
			};
			const onSeeked = () => done(true);
			const onError = () => done(false);
			// Never resolve true on timeout: revealing before `seeked` causes a wrong-frame jump.
			const timer = window.setTimeout(() => done(false), 1500);
			video.addEventListener('seeked', onSeeked);
			video.addEventListener('error', onError);
			if (Math.abs(video.currentTime - clamped) > 0.02) {
				video.currentTime = clamped;
			}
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

	// On iOS Safari, preload="auto" and .load() do not buffer frames (and may not even load
	// metadata) until play() is invoked. Triggering play() alongside seeking lets iOS fetch
	// and decode the target byte range instead of stalling on a paused readyState <= 1 element.
	const seekAndPlay = async (
		video: HTMLVideoElement,
		getTarget: (duration: number) => number,
		isCurrent: () => boolean,
	): Promise<boolean> => {
		if (hasMetadata(video)) {
			const target = clampSeekTarget(video, getTarget(video.duration));
			const needsSeek = video.seeking || Math.abs(video.currentTime - target) > 0.02;
			const seekPromise = needsSeek
				? seekVideo(video, target, isCurrent)
				: Promise.resolve(true);
			if (!(await safePlay(video)) || !isCurrent()) return false;
			if (!(await seekPromise) || !isCurrent()) return false;
			if (video.paused && !video.ended) {
				if (!(await safePlay(video)) || !isCurrent()) return false;
			}
			return true;
		}

		if (!(await safePlay(video)) || !isCurrent()) return false;
		if (!(await waitForMetadata(video, isCurrent))) return false;

		const target = clampSeekTarget(video, getTarget(video.duration));
		if (target > 0.02 || Math.abs(video.currentTime - target) > 0.05) {
			if (!(await seekVideo(video, target, isCurrent))) return false;
			if (video.paused && !video.ended) {
				if (!(await safePlay(video)) || !isCurrent()) return false;
			}
		}
		return true;
	};

	const waitForDecodedFrame = (
		video: VideoWithVFC,
		isCurrent: () => boolean,
		minFrames = 1,
	): Promise<boolean> => {
		if (!isCurrent()) return Promise.resolve(false);
		const initialTime = video.currentTime;
		const rVFC = video.requestVideoFrameCallback;
		const cancelRVFC = video.cancelVideoFrameCallback;

		return new Promise((resolve) => {
			let settled = false;
			let remaining = minFrames;
			let vfcHandle: number | null = null;

			const hasRealFrame = () =>
				video.readyState >= 2 && video.videoWidth > 0 && !video.seeking;

			const done = (ok: boolean) => {
				if (settled) return;
				settled = true;
				if (vfcHandle !== null && typeof cancelRVFC === 'function') {
					cancelRVFC.call(video, vfcHandle);
				}
				video.removeEventListener('timeupdate', onTimeUpdate);
				video.removeEventListener('loadeddata', onFallback);
				video.removeEventListener('canplay', onFallback);
				video.removeEventListener('ended', onEnded);
				video.removeEventListener('error', onError);
				window.clearTimeout(timer);
				resolve(ok && isCurrent());
			};

			const onError = () => done(false);
			const onEnded = () => done(video.readyState >= 2 && video.videoWidth > 0);
			// Secondary safeguard if rVFC is throttled: real playback advance confirms decoding.
			const onTimeUpdate = () => {
				if (hasRealFrame() && Math.abs(video.currentTime - initialTime) > 0.015) {
					requestAnimationFrame(() => done(true));
				}
			};
			const onFallback = () => {
				if (hasRealFrame()) {
					requestAnimationFrame(() => requestAnimationFrame(() => done(true)));
				}
			};

			// Never return true on timeout if no frame is genuinely decoded.
			const timer = window.setTimeout(() => done(hasRealFrame()), 2500);

			video.addEventListener('error', onError);
			video.addEventListener('ended', onEnded);
			video.addEventListener('timeupdate', onTimeUpdate);

			if (typeof rVFC === 'function') {
				const onFrame = () => {
					vfcHandle = null;
					if (settled || !isCurrent()) {
						done(false);
						return;
					}
					if (hasRealFrame()) {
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
				onFallback();
			}
		});
	};

	type TouchController = {
		evaluate: (vh: number, isFastScroll: boolean) => void;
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

	// Velocity threshold (~1800 px/s) above which we hold off starting a new open mid-fling,
	// avoiding decoder churn when flinging straight past the card.
	const FAST_SCROLL_PX_PER_MS = 1.8;
	// Hysteresis bands measured on the video container's center against live viewport height:
	// entering [26%, 74%] opens; leaving [16%, 84%] closes immediately.
	const OPEN_MIN_RATIO = 0.26;
	const OPEN_MAX_RATIO = 0.74;
	const CLOSE_MIN_RATIO = 0.16;
	const CLOSE_MAX_RATIO = 0.84;

	const runTouchEvaluation = (isFastScroll: boolean) => {
		if (nearControllers.size === 0 || document.hidden) return;
		const vh = window.innerHeight;
		if (vh <= 0) return;
		nearControllers.forEach((ctrl) => ctrl.evaluate(vh, isFastScroll));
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
			scrollSpeed = 0;
		} else if (dt > 4) {
			const instantSpeed = dy / dt;
			scrollSpeed = scrollSpeed * 0.4 + instantSpeed * 0.6;
		}

		runTouchEvaluation(scrollSpeed > FAST_SCROLL_PX_PER_MS);
	};

	const onScroll = () => {
		if (!scrollRaf) {
			scrollRaf = requestAnimationFrame(onScrollTick);
		}
		window.clearTimeout(scrollIdleTimer);
		scrollIdleTimer = window.setTimeout(() => {
			scrollSpeed = 0;
			runTouchEvaluation(false);
		}, 90);
	};

	const onLayoutSync = () => {
		scrollSpeed = 0;
		runTouchEvaluation(false);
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
					{ rootMargin: '200px 0px', threshold: 0 },
				)
			: null;

	containers.forEach((container) => {
		const poster = container.querySelector<HTMLImageElement>('[data-hover-video-poster]');
		const fwd = container.querySelector<VideoWithVFC>('[data-hover-video-fwd]');
		const rev = container.querySelector<VideoWithVFC>('[data-hover-video-rev]');
		if (!poster || !fwd || !rev) return;

		const trigger = (container.closest('article') as HTMLElement | null) ?? container;
		let loaded = false;
		let activeLayer: LayerName = 'poster';
		let hasPlayedOnce = false;
		let fwdWarmed = false;
		let revWarmed = false;
		let isActive = false;
		let isDesiredOpen = false;
		let gen = 0;

		const getLayerEl = (layer: LayerName): HTMLElement =>
			layer === 'poster' ? poster : layer === 'fwd' ? fwd : rev;

		const settleLayers = () => {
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
				const timer = window.setTimeout(done, 60);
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

		// Cover-then-hide handoff: reveal the incoming layer at opacity: 1 above the current
		// layer (z-30 over z-20), wait for the compositor commit, then hide the old layer.
		// Unlike simultaneous swaps or CSS opacity crossfades, no frame ever exposes the light
		// card background behind the dark phone mockup.
		const revealLayer = async (
			nextLayer: LayerName,
			isCurrent: () => boolean,
		): Promise<boolean> => {
			if (!isCurrent()) return false;
			if (activeLayer === nextLayer) {
				settleLayers();
				return true;
			}
			const prevLayer = activeLayer;
			const prevEl = getLayerEl(prevLayer);
			const nextEl = getLayerEl(nextLayer);

			prevEl.style.zIndex = '20';
			prevEl.style.opacity = '1';
			nextEl.style.zIndex = '30';
			nextEl.style.opacity = '1';
			activeLayer = nextLayer;

			(['poster', 'fwd', 'rev'] as const).forEach((layer) => {
				if (layer !== prevLayer && layer !== nextLayer) {
					const el = getLayerEl(layer);
					el.style.zIndex = '10';
					el.style.opacity = '0';
				}
			});

			if (!(await waitPaintCommit(nextLayer, isCurrent))) return false;

			nextEl.style.zIndex = '20';
			prevEl.style.zIndex = '10';
			prevEl.style.opacity = '0';
			return true;
		};

		const resetToPoster = () => {
			fwd.pause();
			rev.pause();
			activeLayer = 'poster';
			settleLayers();
			hasPlayedOnce = false;
			if (hasMetadata(fwd)) fwd.currentTime = 0;
			if (hasMetadata(rev)) rev.currentTime = 0;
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

		// Once forward finishes and is idle on its open frame, quietly prime the reverse clip
		// behind it at opacity: 0.001 so scrolling away reverses immediately on iOS Safari.
		const primeReverse = async () => {
			if (revWarmed || !isActive || activeLayer !== 'fwd' || saveData) return;
			const myGen = gen;
			const stillIdleOpen = () => myGen === gen && isActive && activeLayer === 'fwd';

			ensureLoaded();
			rev.style.zIndex = '10';
			rev.style.opacity = '0.001';
			if (hasMetadata(rev) && rev.currentTime > 0.02) {
				rev.currentTime = 0;
			}
			if (!(await safePlay(rev)) || !stillIdleOpen()) return;
			if (!(await waitForDecodedFrame(rev, stillIdleOpen, 2))) {
				if (stillIdleOpen()) {
					rev.pause();
					rev.style.opacity = '0';
				}
				return;
			}
			rev.pause();
			if (hasMetadata(rev)) rev.currentTime = 0;
			rev.style.opacity = '0';
			revWarmed = true;
		};

		const startForward = async () => {
			if (isActive) return;
			isActive = true;
			const myGen = ++gen;
			const isCurrent = () => myGen === gen;

			ensureLoaded();
			settleLayers();
			rev.pause();

			// If we interrupted a reverse before `rev` revealed, simply resume `fwd` in place.
			if (activeLayer === 'fwd') {
				if (fwd.ended) {
					if (!revWarmed && !saveData) void primeReverse();
					return;
				}
				if (!(await safePlay(fwd)) || !isCurrent()) {
					if (isCurrent()) isActive = false;
				}
				return;
			}

			const fromRev = activeLayer === 'rev' && hasMetadata(rev);
			const revTime = rev.currentTime;
			const getTarget = (fwdDur: number) =>
				fromRev ? Math.max(0, Math.min(fwdDur - 0.02, fwdDur - revTime)) : 0;

			// Keep opacity > 0 behind the active layer so iOS WebKit attaches AVPlayerLayer,
			// syncs HEVC color + alpha decoding, and fires requestVideoFrameCallback.
			fwd.style.zIndex = '10';
			fwd.style.opacity = '0.001';

			const abortForward = () => {
				if (!isCurrent()) return;
				fwd.pause();
				fwd.style.opacity = '0';
				isActive = false;
			};

			if (!(await seekAndPlay(fwd, getTarget, isCurrent))) {
				abortForward();
				return;
			}
			if (!(await waitForDecodedFrame(fwd, isCurrent, fwdWarmed ? 1 : 2))) {
				abortForward();
				return;
			}
			fwdWarmed = true;

			if (!(await revealLayer('fwd', isCurrent))) return;
			hasPlayedOnce = true;
			if (fwd.ended && isCurrent() && isActive && !revWarmed && !saveData) {
				void primeReverse();
			}
		};

		const startReverse = async () => {
			const stillHovered = canHover && trigger.matches(':hover');
			const stillFocused = canHover && trigger.contains(document.activeElement);
			if (stillHovered || stillFocused || isDesiredOpen) return;
			if (!isActive && activeLayer === 'poster') return;

			isActive = false;
			const myGen = ++gen;
			const isCurrent = () => myGen === gen;

			settleLayers();
			fwd.pause();

			if (!hasPlayedOnce || activeLayer === 'poster') {
				resetToPoster();
				return;
			}

			// If we interrupted a forward before `fwd` revealed, resume `rev` in place.
			if (activeLayer === 'rev') {
				if (rev.ended) {
					if (await revealLayer('poster', isCurrent)) {
						resetToPoster();
					}
					return;
				}
				if (!(await safePlay(rev)) || !isCurrent()) {
					if (isCurrent()) resetToPoster();
				}
				return;
			}

			// Barely off frame 0: still matches poster, so transition straight back without seeking rev.
			if (fwd.currentTime <= 0.03 && !fwd.ended) {
				if (await revealLayer('poster', isCurrent)) {
					resetToPoster();
				}
				return;
			}

			const fallbackToPoster = () => {
				if (!isCurrent()) return;
				resetToPoster();
			};

			const fwdEnded = fwd.ended;
			const fwdTime = fwd.currentTime;
			const fwdHasMeta = hasMetadata(fwd);
			const getTarget = (revDur: number) => {
				if (fwdEnded || !fwdHasMeta) return 0;
				return Math.max(0, Math.min(revDur - 0.02, revDur - fwdTime));
			};

			ensureLoaded();
			rev.style.zIndex = '10';
			rev.style.opacity = '0.001';

			if (!(await seekAndPlay(rev, getTarget, isCurrent))) {
				fallbackToPoster();
				return;
			}
			if (!(await waitForDecodedFrame(rev, isCurrent, revWarmed ? 1 : 2))) {
				fallbackToPoster();
				return;
			}
			revWarmed = true;

			if (!(await revealLayer('rev', isCurrent))) return;
			if (rev.ended && isCurrent() && !isActive) {
				if (await revealLayer('poster', isCurrent)) {
					hasPlayedOnce = false;
					if (hasMetadata(fwd)) fwd.currentTime = 0;
					if (hasMetadata(rev)) rev.currentTime = 0;
				}
			}
		};

		fwd.addEventListener('ended', () => {
			if (activeLayer !== 'fwd' || !isActive || revWarmed || saveData) return;
			void primeReverse();
		});

		rev.addEventListener('ended', () => {
			if (activeLayer !== 'rev' || isActive) return;
			const myGen = ++gen;
			const isCurrent = () => myGen === gen;
			void (async () => {
				if (!(await revealLayer('poster', isCurrent))) return;
				hasPlayedOnce = false;
				if (hasMetadata(fwd)) fwd.currentTime = 0;
				if (hasMetadata(rev)) rev.currentTime = 0;
			})();
		});

		trigger.addEventListener('pointerenter', (event) => {
			if (event.pointerType === 'touch') return;
			void startForward();
		});

		trigger.addEventListener('pointerleave', (event) => {
			if (event.pointerType === 'touch') return;
			void startReverse();
		});

		if (canHover) {
			trigger.addEventListener('focusin', () => {
				void startForward();
			});

			trigger.addEventListener('focusout', (event) => {
				const nextTarget = event.relatedTarget as Node | null;
				if (nextTarget && trigger.contains(nextTarget)) return;
				void startReverse();
			});
		}

		const controller: TouchController = {
			evaluate: (vh, isFastScroll) => {
				const rect = container.getBoundingClientRect();
				if (rect.height <= 0) return;

				const offScreen = rect.bottom <= -24 || rect.top >= vh + 24;
				if (offScreen) {
					isDesiredOpen = false;
					if (isActive || activeLayer !== 'poster') {
						gen++;
						isActive = false;
						resetToPoster();
					}
					return;
				}

				const centerY = rect.top + rect.height / 2;
				const inOpenZone = centerY >= vh * OPEN_MIN_RATIO && centerY <= vh * OPEN_MAX_RATIO;
				const inCloseZone =
					centerY >= vh * CLOSE_MIN_RATIO && centerY <= vh * CLOSE_MAX_RATIO;

				if (!isDesiredOpen) {
					if (inOpenZone && !isFastScroll) {
						isDesiredOpen = true;
						void startForward();
					}
				} else if (!inCloseZone) {
					isDesiredOpen = false;
					void startReverse();
				}
			},
			onViewportChange: (near) => {
				if (near) {
					if (!saveData) ensureLoaded();
					if (autoplayOnScroll) {
						nearControllers.add(controller);
						syncScrollListeners();
						const vh = window.innerHeight;
						if (vh > 0 && !document.hidden) {
							controller.evaluate(vh, false);
						}
					}
				} else {
					nearControllers.delete(controller);
					syncScrollListeners();
					isDesiredOpen = false;
					if (isActive || activeLayer !== 'poster') {
						gen++;
						isActive = false;
						resetToPoster();
					}
				}
			},
		};

		const videoHost = container as HTMLElement & {
			__onNearViewport?: (near: boolean) => void;
		};
		videoHost.__onNearViewport = controller.onViewportChange;
		viewportObserver?.observe(container);
	});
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
