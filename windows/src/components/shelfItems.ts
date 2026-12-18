import wallpaper from "../assets/wallpaper-3.jpg";

export interface ShelfItem { id: string; name: string; text?: string; image?: string }
export const sampleShelfItems: ShelfItem[] = [
	{ id: "note", name: "A thought for later", text: "Less switching. More doing.\nKeep the little things close." },
	{ id: "wallpaper", name: "bloom-wallpaper.jpg", image: wallpaper },
	{ id: "readme", name: "weekend-plans.md", text: "A few good ideas.\nSome room to think." }
];
