// 네 시험이 함께 쓰는 화면 확인
import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
export const names = ["가람", "나래", "다온", "라온", "마루", "보람", "사랑"];
export const seq = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
export function screen(mount, title) {
  test("화면: 이름, 버튼, 결과 자리가 있다", () => {
    const { window } = new JSDOM("<main></main>"); globalThis.document = window.document;
    const root = window.document.querySelector("main"); mount(root, [...names]);
    assert.equal(root.querySelector("h2")?.textContent.trim(), title);
    const buttons = [...root.querySelectorAll("button")]; assert.ok(buttons.length > 0, "버튼이 없어요");
    assert.ok(buttons.every((b) => (b.textContent.trim() || b.getAttribute("aria-label"))), "이름 없는 버튼이 있어요");
    assert.ok(root.querySelector('[aria-live="polite"]'), "결과 자리가 없어요");
    for (const b of buttons) b.click();
  });
  test("화면: 이름에 든 태그를 실행하지 않는다", () => {
    const { window } = new JSDOM("<main></main>"); globalThis.document = window.document;
    const root = window.document.querySelector("main"); mount(root, ["<img src=x>", "<img src=y>"]);
    const safe = () => assert.equal(root.querySelectorAll("img").length, 0, "이름이 태그로 들어갔어요"); safe();
    for (const b of [...root.querySelectorAll("button")]) { b.click(); safe(); }
  });
}
