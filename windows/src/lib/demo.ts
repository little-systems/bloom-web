export type DemoTarget = "status" | "music" | "calendar" | "command-center" | "shelf" | "overlays";
export interface DemoRequest { target: DemoTarget; sequence: number }
