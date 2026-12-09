import { useState } from "react";

const WINDOWS = [
  { id: "kitty", title: "kitty — ~/Projects/bloom-dots", focus: false },
  { id: "music", title: "Bloom Music", focus: true },
  { id: "settings", title: "Bloom Settings", focus: false },
];

const TILED = [
  { left: 4, top: 8, width: 29.5, height: 84 },
  { left: 35.25, top: 8, width: 29.5, height: 84 },
  { left: 66.5, top: 8, width: 29.5, height: 84 },
];

const FLOATED = [
  { left: 7, top: 12, width: 45, height: 55 },
  { left: 26, top: 33, width: 46, height: 55 },
  { left: 50, top: 17, width: 44, height: 54 },
];

export function TilingDiagram() {
  const [floated, setFloated] = useState(false);
  const rects = floated ? FLOATED : TILED;

  return (
    <div className="bl-diagram" aria-label="Tiled and floated window layout">
      {WINDOWS.map((win, index) => {
        const rect = rects[index];
        return (
          <div
            key={win.id}
            className="bl-diagram-window"
            data-focus={win.focus && !floated}
            style={{
              left: `${rect.left}%`,
              top: `${rect.top}%`,
              width: `${rect.width}%`,
              height: `${rect.height}%`,
              zIndex: floated ? (win.focus ? 4 : 2 + index) : 2,
            }}
          >
            <div className="tb">
              <span>{win.title}</span>
              <i />
            </div>
            <div className="body">
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>
        );
      })}

      <div className="bl-diagram-controls">
        <div className="bl-seg" role="group" aria-label="Window layout">
          <button type="button" aria-pressed={!floated} onClick={() => setFloated(false)}>
            tiled
          </button>
          <button type="button" aria-pressed={floated} onClick={() => setFloated(true)}>
            float all
          </button>
        </div>
        <span style={{ marginLeft: "auto" }}>{floated ? "3 floating" : "3 tiled"}</span>
      </div>
    </div>
  );
}
