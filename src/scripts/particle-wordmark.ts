const TEXT_A = 'holtsdav';
const TEXT_B = 'David Holtschke';
const FONT_FAMILY = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const SAMPLE_WIDTH = 1400;
const SAMPLE_HEIGHT = 440;
const HOLD_DURATION_MS = 3600;
const MORPH_DURATION_MS = 1350;

type Tier = 'mobile' | 'tablet' | 'desktop';

interface SamplePoint {
	x: number;
	y: number;
	order: number;
}

interface GpuParticleData {
	count: number;
	tier: Tier;
	aspect: number;
	targetA: Float32Array;
	targetB: Float32Array;
	groups: Float32Array;
	seeds: Float32Array;
	sizes: Float32Array;
	flows: Float32Array;
}

interface Rgb {
	r: number;
	g: number;
	b: number;
}

const LIGHT_COLOR_0: Rgb = { r: 23 / 255, g: 23 / 255, b: 27 / 255 };   // #17171B (holts / Holtschke)
const LIGHT_COLOR_1: Rgb = { r: 79 / 255, g: 70 / 255, b: 229 / 255 };  // #4F46E5 (dav / David)
const DARK_COLOR_0: Rgb = { r: 244 / 255, g: 245 / 255, b: 248 / 255 }; // #F4F5F8
const DARK_COLOR_1: Rgb = { r: 129 / 255, g: 140 / 255, b: 248 / 255 }; // #818CF8

const VERTEX_SHADER = `
	attribute vec2 aTargetA;
	attribute vec2 aTargetB;
	attribute float aGroup;
	attribute float aSeed;
	attribute float aSize;
	attribute float aFlow;

	uniform vec2 uResolution;
	uniform float uLayoutWidth;
	uniform float uDpr;
	uniform float uMorph;
	uniform float uTime;
	uniform vec2 uPointer;
	uniform vec2 uPointerVelocity;
	uniform float uPointerStrength;
	uniform float uRadius;
	uniform float uMaxDisp;
	uniform vec2 uRippleOrigin;
	uniform float uRippleAge;
	uniform vec3 uColor0;
	uniform vec3 uColor1;

	varying vec3 vColor;
	varying float vEdge;

	void main() {
		float stagger = (aSeed - 0.5) * 0.16;
		float localMorph = smoothstep(0.0, 1.0, clamp(uMorph + stagger, 0.0, 1.0));
		float env = sin(localMorph * 3.14159265);
		float dir = aGroup < 0.5 ? -1.0 : 1.0;

		vec2 fromPx = aTargetA * uLayoutWidth;
		vec2 toPx = aTargetB * uLayoutWidth;
		vec2 ribbonOffset = vec2(
			sin(localMorph * 6.2831853 + aFlow * 6.2831853) * 7.5,
			dir * (14.0 + aSeed * 11.0) * sin(localMorph * 3.14159265 + aFlow * 1.4)
		) * env;

		vec2 base = mix(fromPx, toPx, localMorph) + ribbonOffset;
		base += vec2(
			sin(uTime * 1.35 + aSeed * 18.0),
			cos(uTime * 1.15 + aFlow * 15.0)
		) * 0.35;

		// Smooth pointer repulsion + gentle swirl + velocity drag
		vec2 delta = base - uPointer;
		float dist = length(delta);
		float normD = dist / max(uRadius, 1.0);
		float falloff = exp(-normD * normD * 2.4) * uPointerStrength;
		vec2 radDir = dist > 0.5 ? delta / dist : vec2(0.0, -1.0);
		vec2 tanDir = vec2(-radDir.y, radDir.x);

		float velLen = length(uPointerVelocity);
		vec2 velDir = velLen > 1.0 ? uPointerVelocity / velLen : vec2(0.0);
		float velAmt = clamp(velLen / 900.0, 0.0, 1.0);

		vec2 pointerFlow = (
			radDir * uMaxDisp * (0.68 + velAmt * 0.2) +
			tanDir * uMaxDisp * 0.26 +
			velDir * uMaxDisp * 0.18 * velAmt
		) * falloff * (0.85 + aSeed * 0.3);

		// Click/tap radial shockwave crest
		vec2 rDelta = base - uRippleOrigin;
		float rDist = length(rDelta);
		float waveRadius = max(0.0, uRippleAge) * 440.0;
		float ringBand = exp(-pow((rDist - waveRadius) / 52.0, 2.0));
		float waveFade = smoothstep(1.1, 0.0, uRippleAge) * step(0.0, uRippleAge);
		vec2 rDir = rDist > 0.5 ? rDelta / rDist : vec2(1.0, 0.0);
		vec2 rippleFlow = (rDir * 22.0 + vec2(-rDir.y, rDir.x) * 8.0) * ringBand * waveFade * (0.8 + aSeed * 0.4);

		vec2 finalPx = base + pointerFlow + rippleFlow;
		vec2 screenPx = uResolution * 0.5 + finalPx;
		vec2 clip = (screenPx / uResolution) * 2.0 - 1.0;
		vec2 edgeDist = min(screenPx, uResolution - screenPx);
		vEdge = smoothstep(0.0, 26.0, min(edgeDist.x, edgeDist.y));
		gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
		gl_PointSize = aSize * uDpr;

		vec3 baseCol = mix(uColor0, uColor1, aGroup);
		vColor = baseCol * (0.94 + aSeed * 0.08);
	}
`;

const FRAGMENT_SHADER = `
	precision mediump float;
	varying vec3 vColor;
	varying float vEdge;

	void main() {
		vec2 d = gl_PointCoord - vec2(0.5);
		float dist = length(d) * 2.0;
		float alpha = (1.0 - smoothstep(0.55, 1.0, dist)) * vEdge;
		if (alpha < 0.02) discard;
		gl_FragColor = vec4(vColor, alpha * 0.94);
	}
`;

function createRng(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state += 0x6d2b79f5;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function getTier(width: number): Tier {
	if (width <= 520) return 'mobile';
	if (width < 820) return 'tablet';
	return 'desktop';
}

function getParticleCount(tier: Tier): number {
	if (tier === 'mobile') return 10000;
	if (tier === 'tablet') return 14000;
	return 18000;
}

function interleaveBits(v: number): number {
	let r = v & 0xffff;
	r = (r | (r << 8)) & 0x00ff00ff;
	r = (r | (r << 4)) & 0x0f0f0f0f;
	r = (r | (r << 2)) & 0x33333333;
	r = (r | (r << 1)) & 0x55555555;
	return r;
}

function mortonOrder(x: number, y: number): number {
	const nx = Math.max(0, Math.min(1023, Math.round((x / SAMPLE_WIDTH) * 1023)));
	const ny = Math.max(0, Math.min(1023, Math.round((y / SAMPLE_HEIGHT) * 1023)));
	return interleaveBits(nx) | (interleaveBits(ny) << 1);
}

function measureTrackedWidths(
	ctx: CanvasRenderingContext2D,
	text: string,
	fontSize: number,
): { widths: number[]; tracking: number; totalWidth: number } {
	ctx.font = `800 ${fontSize}px ${FONT_FAMILY}`;
	const tracking = fontSize * -0.035;
	const widths = Array.from(text, (ch) => ctx.measureText(ch).width);
	const totalWidth =
		widths.reduce((sum, w) => sum + w, 0) + tracking * Math.max(0, text.length - 1);
	return { widths, tracking, totalWidth };
}

function findFontSize(
	ctx: CanvasRenderingContext2D,
	text: string,
	maxWidthRatio: number,
	maxHeightRatio: number,
): number {
	const maxWidth = SAMPLE_WIDTH * maxWidthRatio;
	const maxFont = SAMPLE_HEIGHT * maxHeightRatio;
	let low = 36;
	let high = maxFont;

	for (let i = 0; i < 14; i += 1) {
		const mid = (low + high) * 0.5;
		if (measureTrackedWidths(ctx, text, mid).totalWidth <= maxWidth) {
			low = mid;
		} else {
			high = mid;
		}
	}
	return low;
}

function drawCharacters(
	ctx: CanvasRenderingContext2D,
	text: string,
	fontSize: number,
	y: number,
	indices: Set<number>,
): void {
	const { widths, tracking, totalWidth } = measureTrackedWidths(ctx, text, fontSize);
	let x = (SAMPLE_WIDTH - totalWidth) * 0.5;

	for (let i = 0; i < text.length; i += 1) {
		if (indices.has(i)) {
			ctx.fillText(text[i], x, y);
		}
		x += widths[i] + tracking;
	}
}

function extractMaskPoints(
	ctx: CanvasRenderingContext2D,
	step: number,
	rng: () => number,
): SamplePoint[] {
	const image = ctx.getImageData(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT).data;
	const points: SamplePoint[] = [];
	const jitter = step * 0.42;

	for (let y = 0; y < SAMPLE_HEIGHT; y += step) {
		const xOffset = Math.floor(rng() * step);
		for (let x = xOffset; x < SAMPLE_WIDTH; x += step) {
			const alpha = image[(y * SAMPLE_WIDTH + x) * 4 + 3];
			if (alpha < 110) continue;
			const jx = x + (rng() - 0.5) * jitter;
			const jy = y + (rng() - 0.5) * jitter;
			points.push({ x: jx, y: jy, order: mortonOrder(jx, jy) });
		}
	}

	points.sort((a, b) => a.order - b.order);
	return points;
}

function sampleSegmentedWord(
	word: 'A' | 'B',
	tier: Tier,
	seed: number,
): { group0: SamplePoint[]; group1: SamplePoint[] } {
	const canvas0 = document.createElement('canvas');
	const canvas1 = document.createElement('canvas');
	canvas0.width = SAMPLE_WIDTH;
	canvas0.height = SAMPLE_HEIGHT;
	canvas1.width = SAMPLE_WIDTH;
	canvas1.height = SAMPLE_HEIGHT;

	const ctx0 = canvas0.getContext('2d', { willReadFrequently: true });
	const ctx1 = canvas1.getContext('2d', { willReadFrequently: true });
	if (!ctx0 || !ctx1) return { group0: [], group1: [] };

	for (const ctx of [ctx0, ctx1]) {
		ctx.clearRect(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);
		ctx.fillStyle = '#ffffff';
		ctx.textAlign = 'left';
		ctx.textBaseline = 'middle';
	}

	if (word === 'A') {
		const fontSize = findFontSize(ctx0, TEXT_A, tier === 'mobile' ? 0.92 : 0.86, 0.72);
		drawCharacters(ctx0, TEXT_A, fontSize, SAMPLE_HEIGHT * 0.5, new Set([0, 1, 2, 3, 4]));
		drawCharacters(ctx1, TEXT_A, fontSize, SAMPLE_HEIGHT * 0.5, new Set([5, 6, 7]));
	} else if (tier === 'mobile') {
		const lineFont = findFontSize(ctx0, 'Holtschke', 0.9, 0.42);
		drawCharacters(ctx1, 'David', lineFont, SAMPLE_HEIGHT * 0.28, new Set([0, 1, 2, 3, 4]));
		drawCharacters(
			ctx0,
			'Holtschke',
			lineFont,
			SAMPLE_HEIGHT * 0.72,
			new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]),
		);
	} else {
		const fontSize = findFontSize(ctx0, TEXT_B, 0.92, 0.64);
		drawCharacters(ctx1, TEXT_B, fontSize, SAMPLE_HEIGHT * 0.5, new Set([0, 1, 2, 3, 4]));
		drawCharacters(
			ctx0,
			TEXT_B,
			fontSize,
			SAMPLE_HEIGHT * 0.5,
			new Set([6, 7, 8, 9, 10, 11, 12, 13, 14]),
		);
	}

	const rng = createRng(seed);
	// Step 1 on tablet/desktop guarantees > 18,000 crisp unique interior pixel samples
	const step = tier === 'mobile' ? 2 : 1;
	return {
		group0: extractMaskPoints(ctx0, step, rng),
		group1: extractMaskPoints(ctx1, step, rng),
	};
}

function getBoundsCenter(groups: SamplePoint[][]): { cx: number; cy: number; width: number; height: number } {
	let minX = Number.POSITIVE_INFINITY;
	let maxX = Number.NEGATIVE_INFINITY;
	let minY = Number.POSITIVE_INFINITY;
	let maxY = Number.NEGATIVE_INFINITY;

	for (const list of groups) {
		for (const p of list) {
			if (p.x < minX) minX = p.x;
			if (p.x > maxX) maxX = p.x;
			if (p.y < minY) minY = p.y;
			if (p.y > maxY) maxY = p.y;
		}
	}

	return {
		cx: (minX + maxX) * 0.5,
		cy: (minY + maxY) * 0.5,
		width: Math.max(1, maxX - minX),
		height: Math.max(1, maxY - minY),
	};
}

function sampleOrdered(points: SamplePoint[], count: number): SamplePoint[] {
	const result: SamplePoint[] = new Array(count);
	for (let i = 0; i < count; i += 1) {
		const idx = Math.min(points.length - 1, Math.floor(((i + 0.5) * points.length) / count));
		result[i] = points[idx];
	}
	return result;
}

function buildGpuData(width: number, height: number): GpuParticleData | null {
	const tier = getTier(width);
	const aspect = Math.max(0.18, height / Math.max(1, width));
	const requested = getParticleCount(tier);
	const wordA = sampleSegmentedWord('A', tier, 0x686f6c74);
	const wordB = sampleSegmentedWord('B', tier, 0x64617669);

	if (
		wordA.group0.length === 0 ||
		wordA.group1.length === 0 ||
		wordB.group0.length === 0 ||
		wordB.group1.length === 0
	) {
		return null;
	}

	const totalA = wordA.group0.length + wordA.group1.length;
	const totalB = wordB.group0.length + wordB.group1.length;
	const g0Ratio = (wordA.group0.length / totalA + wordB.group0.length / totalB) * 0.5;

	const count0 = Math.max(1, Math.round(requested * g0Ratio));
	const count1 = Math.max(1, requested - count0);
	const totalCount = count0 + count1;

	const boundsA = getBoundsCenter([wordA.group0, wordA.group1]);
	const boundsB = getBoundsCenter([wordB.group0, wordB.group1]);

	const targetA = new Float32Array(totalCount * 2);
	const targetB = new Float32Array(totalCount * 2);
	const groups = new Float32Array(totalCount);
	const seeds = new Float32Array(totalCount);
	const sizes = new Float32Array(totalCount);
	const flows = new Float32Array(totalCount);

	const selA0 = sampleOrdered(wordA.group0, count0);
	const selB0 = sampleOrdered(wordB.group0, count0);
	const selA1 = sampleOrdered(wordA.group1, count1);
	const selB1 = sampleOrdered(wordB.group1, count1);

	const scaleNormA = Math.min(
		(tier === 'mobile' ? 0.88 : 0.68) / boundsA.width,
		(aspect * 0.72) / boundsA.height,
	);
	const scaleNormB = Math.min(
		(tier === 'mobile' ? 0.92 : 0.94) / boundsB.width,
		(aspect * (tier === 'mobile' ? 0.84 : 0.76)) / boundsB.height,
	);

	const rng = createRng(0x6d6f7270);
	let cursor = 0;

	const fillGroup = (listA: SamplePoint[], listB: SamplePoint[], groupId: number) => {
		for (let i = 0; i < listA.length; i += 1) {
			const pa = listA[i];
			const pb = listB[i];
			const o = cursor * 2;
			targetA[o] = (pa.x - boundsA.cx) * scaleNormA;
			targetA[o + 1] = (pa.y - boundsA.cy) * scaleNormA;
			targetB[o] = (pb.x - boundsB.cx) * scaleNormB;
			targetB[o + 1] = (pb.y - boundsB.cy) * scaleNormB;
			groups[cursor] = groupId;
			const s = rng();
			seeds[cursor] = s;
			sizes[cursor] = tier === 'mobile' ? 1.15 + s * 0.45 : 1.35 + s * 0.6;
			flows[cursor] = rng();
			cursor += 1;
		}
	};

	fillGroup(selA0, selB0, 0);
	fillGroup(selA1, selB1, 1);

	return { count: totalCount, tier, aspect, targetA, targetB, groups, seeds, sizes, flows };
}

function easeInOutCubic(t: number): number {
	return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number): number {
	return a + (b - a) * t;
}

function initParticleWordmark(root: HTMLElement): () => void {
	const canvas = root.querySelector('canvas');
	if (!canvas) return () => {};

	const gl =
		(canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'high-performance' }) as WebGLRenderingContext | null) ??
		(canvas.getContext('experimental-webgl', { alpha: true, antialias: true }) as WebGLRenderingContext | null);
	if (!gl) return () => {};

	const compile = (type: number, source: string): WebGLShader | null => {
		const shader = gl.createShader(type);
		if (!shader) return null;
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
			gl.deleteShader(shader);
			return null;
		}
		return shader;
	};

	const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
	const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
	if (!vs || !fs) return () => {};

	const program = gl.createProgram();
	if (!program) return () => {};
	gl.attachShader(program, vs);
	gl.attachShader(program, fs);
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		gl.deleteProgram(program);
		return () => {};
	}

	// `width`/`height` describe the layout box the wordmark is laid out in; the canvas
	// is larger (it bleeds past the box) so displaced particles are not clipped.
	let width = Math.max(280, root.clientWidth);
	let height = Math.max(110, root.clientHeight);
	let canvasWidth = Math.max(width, canvas.clientWidth);
	let canvasHeight = Math.max(height, canvas.clientHeight);
	let dpr = Math.min(window.devicePixelRatio || 1, 2);

	let data = buildGpuData(width, height);
	if (!data) return () => {};

	canvas.width = Math.round(canvasWidth * dpr);
	canvas.height = Math.round(canvasHeight * dpr);

	const bufTargetA = gl.createBuffer();
	const bufTargetB = gl.createBuffer();
	const bufGroups = gl.createBuffer();
	const bufSeeds = gl.createBuffer();
	const bufSizes = gl.createBuffer();
	const bufFlows = gl.createBuffer();
	if (!bufTargetA || !bufTargetB || !bufGroups || !bufSeeds || !bufSizes || !bufFlows) {
		return () => {};
	}

	const aTargetA = gl.getAttribLocation(program, 'aTargetA');
	const aTargetB = gl.getAttribLocation(program, 'aTargetB');
	const aGroup = gl.getAttribLocation(program, 'aGroup');
	const aSeed = gl.getAttribLocation(program, 'aSeed');
	const aSize = gl.getAttribLocation(program, 'aSize');
	const aFlow = gl.getAttribLocation(program, 'aFlow');

	const uploadData = (next: GpuParticleData) => {
		gl.bindBuffer(gl.ARRAY_BUFFER, bufTargetA);
		gl.bufferData(gl.ARRAY_BUFFER, next.targetA, gl.STATIC_DRAW);
		gl.enableVertexAttribArray(aTargetA);
		gl.vertexAttribPointer(aTargetA, 2, gl.FLOAT, false, 0, 0);

		gl.bindBuffer(gl.ARRAY_BUFFER, bufTargetB);
		gl.bufferData(gl.ARRAY_BUFFER, next.targetB, gl.STATIC_DRAW);
		gl.enableVertexAttribArray(aTargetB);
		gl.vertexAttribPointer(aTargetB, 2, gl.FLOAT, false, 0, 0);

		gl.bindBuffer(gl.ARRAY_BUFFER, bufGroups);
		gl.bufferData(gl.ARRAY_BUFFER, next.groups, gl.STATIC_DRAW);
		gl.enableVertexAttribArray(aGroup);
		gl.vertexAttribPointer(aGroup, 1, gl.FLOAT, false, 0, 0);

		gl.bindBuffer(gl.ARRAY_BUFFER, bufSeeds);
		gl.bufferData(gl.ARRAY_BUFFER, next.seeds, gl.STATIC_DRAW);
		gl.enableVertexAttribArray(aSeed);
		gl.vertexAttribPointer(aSeed, 1, gl.FLOAT, false, 0, 0);

		gl.bindBuffer(gl.ARRAY_BUFFER, bufSizes);
		gl.bufferData(gl.ARRAY_BUFFER, next.sizes, gl.STATIC_DRAW);
		gl.enableVertexAttribArray(aSize);
		gl.vertexAttribPointer(aSize, 1, gl.FLOAT, false, 0, 0);

		gl.bindBuffer(gl.ARRAY_BUFFER, bufFlows);
		gl.bufferData(gl.ARRAY_BUFFER, next.flows, gl.STATIC_DRAW);
		gl.enableVertexAttribArray(aFlow);
		gl.vertexAttribPointer(aFlow, 1, gl.FLOAT, false, 0, 0);
	};

	gl.useProgram(program);
	gl.enable(gl.BLEND);
	gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
	uploadData(data);

	const uResolution = gl.getUniformLocation(program, 'uResolution');
	const uLayoutWidth = gl.getUniformLocation(program, 'uLayoutWidth');
	const uDpr = gl.getUniformLocation(program, 'uDpr');
	const uMorph = gl.getUniformLocation(program, 'uMorph');
	const uTime = gl.getUniformLocation(program, 'uTime');
	const uPointer = gl.getUniformLocation(program, 'uPointer');
	const uPointerVelocity = gl.getUniformLocation(program, 'uPointerVelocity');
	const uPointerStrength = gl.getUniformLocation(program, 'uPointerStrength');
	const uRadius = gl.getUniformLocation(program, 'uRadius');
	const uMaxDisp = gl.getUniformLocation(program, 'uMaxDisp');
	const uRippleOrigin = gl.getUniformLocation(program, 'uRippleOrigin');
	const uRippleAge = gl.getUniformLocation(program, 'uRippleAge');
	const uColor0 = gl.getUniformLocation(program, 'uColor0');
	const uColor1 = gl.getUniformLocation(program, 'uColor1');

	let destroyed = false;
	let rafId = 0;
	let inViewport = true;
	let tabVisible = document.visibilityState === 'visible';
	let contextLost = false;

	let targetWord: 0 | 1 = 0;
	let morphProgress = 0;
	let holdElapsedMs = 0;

	let pointerInside = false;
	let pointerDown = false;
	let targetPxX = 0;
	let targetPxY = 0;
	let pointerPxX = 0;
	let pointerPxY = 0;
	let pointerVelX = 0;
	let pointerVelY = 0;
	let pointerStrength = 0;
	let downClientX = 0;
	let downClientY = 0;

	let rippleOriginX = 0;
	let rippleOriginY = 0;
	let rippleAge = -1;

	const isDark = () => document.documentElement.classList.contains('dark');
	const curC0: Rgb = { ...(isDark() ? DARK_COLOR_0 : LIGHT_COLOR_0) };
	const curC1: Rgb = { ...(isDark() ? DARK_COLOR_1 : LIGHT_COLOR_1) };

	let lastFrame = performance.now();

	const renderFrame = (now: number) => {
		if (destroyed || contextLost || !data) return;
		const dt = Math.max(0.001, Math.min(0.033, (now - lastFrame) * 0.001));
		lastFrame = now;

		// Smooth theme color transition
		const tgtC0 = isDark() ? DARK_COLOR_0 : LIGHT_COLOR_0;
		const tgtC1 = isDark() ? DARK_COLOR_1 : LIGHT_COLOR_1;
		const colorBlend = Math.min(1, dt * 8);
		curC0.r = lerp(curC0.r, tgtC0.r, colorBlend);
		curC0.g = lerp(curC0.g, tgtC0.g, colorBlend);
		curC0.b = lerp(curC0.b, tgtC0.b, colorBlend);
		curC1.r = lerp(curC1.r, tgtC1.r, colorBlend);
		curC1.g = lerp(curC1.g, tgtC1.g, colorBlend);
		curC1.b = lerp(curC1.b, tgtC1.b, colorBlend);

		// Morph timeline (holds while user plays with pointer)
		const morphDiff = targetWord - morphProgress;
		if (Math.abs(morphDiff) < 0.001) {
			morphProgress = targetWord;
			if (!pointerInside && !pointerDown) {
				holdElapsedMs += dt * 1000;
				if (holdElapsedMs >= HOLD_DURATION_MS) {
					holdElapsedMs = 0;
					targetWord = targetWord === 0 ? 1 : 0;
				}
			}
		} else {
			const step = (dt * 1000) / MORPH_DURATION_MS;
			morphProgress =
				morphDiff > 0
					? Math.min(targetWord, morphProgress + step)
					: Math.max(targetWord, morphProgress - step);
		}

		// Smooth pointer & shockwave decay
		const targetStrength = pointerInside || pointerDown ? 1 : 0;
		pointerStrength = lerp(pointerStrength, targetStrength, Math.min(1, dt * 10));
		const prevPxX = pointerPxX;
		const prevPxY = pointerPxY;
		pointerPxX = lerp(pointerPxX, targetPxX, Math.min(1, dt * 14));
		pointerPxY = lerp(pointerPxY, targetPxY, Math.min(1, dt * 14));
		pointerVelX = lerp(pointerVelX, (pointerPxX - prevPxX) / dt, Math.min(1, dt * 10));
		pointerVelY = lerp(pointerVelY, (pointerPxY - prevPxY) / dt, Math.min(1, dt * 10));

		if (rippleAge >= 0) {
			rippleAge += dt;
			if (rippleAge > 1.2) rippleAge = -1;
		}

		gl.viewport(0, 0, canvas.width, canvas.height);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);

		const isMobile = width <= 520;
		gl.uniform2f(uResolution, canvasWidth, canvasHeight);
		gl.uniform1f(uLayoutWidth, width);
		// Grow the dots with the wordmark so it stays as dense on large screens.
		gl.uniform1f(uDpr, dpr * Math.max(1, width / 780));
		gl.uniform1f(uMorph, easeInOutCubic(morphProgress));
		gl.uniform1f(uTime, now * 0.001);
		gl.uniform2f(uPointer, pointerPxX, pointerPxY);
		gl.uniform2f(uPointerVelocity, pointerVelX, pointerVelY);
		gl.uniform1f(uPointerStrength, pointerStrength);
		gl.uniform1f(uRadius, isMobile ? 78 : 96);
		gl.uniform1f(uMaxDisp, isMobile ? 28 : 38);
		gl.uniform2f(uRippleOrigin, rippleOriginX, rippleOriginY);
		gl.uniform1f(uRippleAge, rippleAge);
		gl.uniform3f(uColor0, curC0.r, curC0.g, curC0.b);
		gl.uniform3f(uColor1, curC1.r, curC1.g, curC1.b);

		gl.drawArrays(gl.POINTS, 0, data.count);

		if (inViewport && tabVisible) {
			rafId = window.requestAnimationFrame(renderFrame);
		} else {
			rafId = 0;
		}
	};

	const ensureRunning = () => {
		if (!destroyed && !contextLost && !rafId && inViewport && tabVisible) {
			lastFrame = performance.now();
			rafId = window.requestAnimationFrame(renderFrame);
		}
	};

	const stopRunning = () => {
		if (rafId) {
			window.cancelAnimationFrame(rafId);
			rafId = 0;
		}
	};

	const updatePointerTarget = (clientX: number, clientY: number) => {
		const rect = root.getBoundingClientRect();
		targetPxX = clientX - (rect.left + rect.width * 0.5);
		targetPxY = clientY - (rect.top + rect.height * 0.5);
	};

	const onPointerEnter = (e: PointerEvent) => {
		if (e.pointerType === 'touch') return;
		pointerInside = true;
		updatePointerTarget(e.clientX, e.clientY);
		pointerPxX = targetPxX;
		pointerPxY = targetPxY;
	};

	const onPointerMove = (e: PointerEvent) => {
		if (e.pointerType === 'touch' && !pointerDown) return;
		pointerInside = true;
		updatePointerTarget(e.clientX, e.clientY);
	};

	const onPointerDown = (e: PointerEvent) => {
		pointerDown = true;
		pointerInside = true;
		downClientX = e.clientX;
		downClientY = e.clientY;
		updatePointerTarget(e.clientX, e.clientY);
		pointerPxX = targetPxX;
		pointerPxY = targetPxY;
		rippleOriginX = targetPxX;
		rippleOriginY = targetPxY;
		rippleAge = 0;
	};

	const onPointerUp = (e: PointerEvent) => {
		const moved = Math.hypot(e.clientX - downClientX, e.clientY - downClientY);
		if (pointerDown && moved < 10) {
			targetWord = targetWord === 0 ? 1 : 0;
			holdElapsedMs = 0;
		}
		pointerDown = false;
		if (e.pointerType === 'touch') {
			pointerInside = false;
		}
	};

	const onPointerLeave = (e: PointerEvent) => {
		pointerDown = false;
		if (e.pointerType !== 'touch') {
			pointerInside = false;
		}
	};

	const onPointerCancel = () => {
		pointerDown = false;
		pointerInside = false;
	};

	const onResize = () => {
		const nextWidth = Math.max(280, root.clientWidth);
		const nextHeight = Math.max(110, root.clientHeight);
		const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
		const nextAspect = Math.max(0.18, nextHeight / Math.max(1, nextWidth));

		width = nextWidth;
		height = nextHeight;
		canvasWidth = Math.max(width, canvas.clientWidth);
		canvasHeight = Math.max(height, canvas.clientHeight);
		dpr = nextDpr;
		canvas.width = Math.round(canvasWidth * dpr);
		canvas.height = Math.round(canvasHeight * dpr);

		if (!data || getTier(width) !== data.tier || Math.abs(nextAspect - data.aspect) > 0.04) {
			const rebuilt = buildGpuData(width, height);
			if (rebuilt) {
				data = rebuilt;
				uploadData(data);
			}
		}
	};

	const onContextLost = (e: Event) => {
		e.preventDefault();
		contextLost = true;
		stopRunning();
		delete root.dataset.particleReady;
	};

	const onContextRestored = () => {
		if (destroyed) return;
		contextLost = false;
		if (data) uploadData(data);
		root.dataset.particleReady = 'true';
		ensureRunning();
	};

	const io = new IntersectionObserver(
		([entry]) => {
			inViewport = entry?.isIntersecting ?? false;
			if (inViewport) ensureRunning();
			else stopRunning();
		},
		{ threshold: 0.01 },
	);

	const ro = new ResizeObserver(onResize);
	const onVisibility = () => {
		tabVisible = document.visibilityState === 'visible';
		if (tabVisible) ensureRunning();
		else stopRunning();
	};

	root.addEventListener('pointerenter', onPointerEnter, { passive: true });
	root.addEventListener('pointermove', onPointerMove, { passive: true });
	root.addEventListener('pointerdown', onPointerDown, { passive: true });
	window.addEventListener('pointerup', onPointerUp, { passive: true });
	root.addEventListener('pointerleave', onPointerLeave, { passive: true });
	root.addEventListener('pointercancel', onPointerCancel, { passive: true });
	canvas.addEventListener('webglcontextlost', onContextLost);
	canvas.addEventListener('webglcontextrestored', onContextRestored);
	document.addEventListener('visibilitychange', onVisibility);
	io.observe(root);
	ro.observe(root);

	root.dataset.particleReady = 'true';
	ensureRunning();

	return () => {
		destroyed = true;
		stopRunning();
		delete root.dataset.particleReady;
		root.removeEventListener('pointerenter', onPointerEnter);
		root.removeEventListener('pointermove', onPointerMove);
		root.removeEventListener('pointerdown', onPointerDown);
		window.removeEventListener('pointerup', onPointerUp);
		root.removeEventListener('pointerleave', onPointerLeave);
		root.removeEventListener('pointercancel', onPointerCancel);
		canvas.removeEventListener('webglcontextlost', onContextLost);
		canvas.removeEventListener('webglcontextrestored', onContextRestored);
		document.removeEventListener('visibilitychange', onVisibility);
		io.disconnect();
		ro.disconnect();
		gl.deleteBuffer(bufTargetA);
		gl.deleteBuffer(bufTargetB);
		gl.deleteBuffer(bufGroups);
		gl.deleteBuffer(bufSeeds);
		gl.deleteBuffer(bufSizes);
		gl.deleteBuffer(bufFlows);
		gl.deleteProgram(program);
		gl.deleteShader(vs);
		gl.deleteShader(fs);
	};
}

class ParticleWordmarkElement extends HTMLElement {
	private cleanup?: () => void;
	private disconnected = false;
	private token = 0;
	private motionQuery?: MediaQueryList;

	private start = async () => {
		const runToken = ++this.token;
		try {
			await document.fonts?.ready;
		} catch {
			// System font metrics remain available.
		}

		if (
			this.disconnected ||
			runToken !== this.token ||
			this.motionQuery?.matches ||
			this.cleanup
		) {
			return;
		}

		this.cleanup = initParticleWordmark(this);
	};

	private handleMotionChange = (event: MediaQueryListEvent) => {
		this.token += 1;
		if (event.matches) {
			this.cleanup?.();
			this.cleanup = undefined;
		} else {
			void this.start();
		}
	};

	connectedCallback() {
		this.disconnected = false;
		this.motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
		this.motionQuery.addEventListener('change', this.handleMotionChange);
		if (!this.motionQuery.matches) {
			void this.start();
		}
	}

	disconnectedCallback() {
		this.disconnected = true;
		this.token += 1;
		this.cleanup?.();
		this.cleanup = undefined;
		this.motionQuery?.removeEventListener('change', this.handleMotionChange);
		this.motionQuery = undefined;
	}
}

if (!customElements.get('particle-wordmark')) {
	customElements.define('particle-wordmark', ParticleWordmarkElement);
}
