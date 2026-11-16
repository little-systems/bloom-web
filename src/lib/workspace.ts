export const SINGLE_WINDOW_WIDTH = 1100;

export function windowGeometry(
	viewport: { w: number; h: number },
	size: { w: number; h: number },
	position: { x: number; y: number },
	maximized = false
) {
	const compact = viewport.w < SINGLE_WINDOW_WIDTH || viewport.h < 620;
	const availableWidth = Math.max(1, viewport.w - 32);
	const availableHeight = Math.max(1, viewport.h - 152);
	const w = compact || maximized ? availableWidth : Math.min(size.w, availableWidth);
	const h = compact || maximized ? availableHeight : Math.min(size.h, availableHeight);
	return {
		compact, w, h,
		x: compact || maximized ? 0 : Math.max(0, Math.min(position.x, availableWidth - w)),
		y: compact || maximized ? 0 : Math.max(0, Math.min(position.y, availableHeight - h)),
		maxX: availableWidth - w,
		maxY: availableHeight - h
	};
}
