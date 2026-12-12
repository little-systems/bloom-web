import { FileText, Plus, StickyNote, X } from "lucide-react";
import wallpaper from "../assets/wallpaper-3.jpg";
import "./ShelfSurface.css";

export interface ShelfItem { id: string; name: string; text?: string; image?: string }
export const sampleShelfItems: ShelfItem[] = [
	{ id: "note", name: "A thought for later", text: "Less switching. More doing.\nKeep the little things close." },
	{ id: "wallpaper", name: "bloom-wallpaper.jpg", image: wallpaper },
	{ id: "readme", name: "weekend-plans.md", text: "A few good ideas.\nSome room to think." }
];

export default function ShelfSurface({ items, onChange }: { items: ShelfItem[]; onChange: (items: ShelfItem[]) => void }) {
	const addNote = () => onChange([...items, { id: crypto.randomUUID(), name: "Quick note", text: "Something worth keeping." }].slice(-12));
	return <div className="demo-shelf" onDragOver={(e) => e.preventDefault()} onDrop={(e) => {
		e.preventDefault(); e.stopPropagation();
		const files = [...e.dataTransfer.files].map((file) => ({ id: crypto.randomUUID(), name: file.name }));
		const text = e.dataTransfer.getData("text/plain").trim();
		const incoming = files.length ? files : text ? [{ id: crypto.randomUUID(), name: "Saved text", text: text.slice(0, 1000) }] : [];
		onChange([...items, ...incoming].slice(-12));
	}}>
		<div className="demo-shelf-items" role="list" aria-label="Shelf items">
			{items.map((item) => <div className={`demo-shelf-tile ${item.text ? "is-text" : ""}`} key={item.id} role="listitem">
				<div className="demo-shelf-preview">
					{item.image ? <img src={item.image} alt="Bloom wallpaper" /> : item.text ? <div className="demo-shelf-note"><StickyNote size={12} /><span>{item.text}</span></div> : <FileText size={28} />}
				</div>
				<span className="demo-shelf-name" title={item.name}>{item.name}</span>
				<button className="demo-shelf-remove" aria-label={`Remove ${item.name}`} onClick={() => onChange(items.filter((entry) => entry.id !== item.id))}><X size={11} /></button>
			</div>)}
			<button className="demo-shelf-add" onClick={addNote} aria-label="Add a sample note"><Plus size={20} /><span>{items.length ? "Add note" : "Drop files or text"}</span></button>
		</div>
	</div>;
}
