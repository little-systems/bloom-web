import { test } from "node:test";
import assert from "node:assert/strict";
import { windowGeometry } from "../src/lib/workspace.ts";

test("windows stay inside the workspace across desktop, narrow, short and phone sizes", () => {
 for (const w of [320, 390, 768, 1024, 1099, 1100, 1280, 1920]) {
  for (const h of [320, 568, 619, 620, 720, 1080]) {
   for (const size of [{w:560,h:540},{w:800,h:520},{w:480,h:560}]) {
    for (const maximized of [false,true]) {
     const g = windowGeometry({w,h},size,{x:1800,y:900},maximized);
     assert.ok(g.w > 0 && g.h > 0);
     assert.ok(g.x >= 0 && g.y >= 0);
     assert.ok(g.x + g.w <= w - 32);
     assert.ok(g.y + g.h <= h - 152);
    }
   }
  }
 }
});
test("small workspaces use one fitted surface; desktops retain app sizes", () => {
 const phone = windowGeometry({w:390,h:844},{w:800,h:520},{x:200,y:50});
 assert.deepEqual({x:phone.x,y:phone.y,w:phone.w,h:phone.h}, {x:0,y:0,w:358,h:692});
 const desktop = windowGeometry({w:1440,h:900},{w:560,h:540},{x:100,y:50});
 assert.equal(desktop.compact,false);
 assert.deepEqual({x:desktop.x,y:desktop.y,w:desktop.w,h:desktop.h}, {x:100,y:50,w:560,h:540});
});
