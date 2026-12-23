import type { Page } from "@playwright/test";

/**
 * What's wrong with the layout on screen, in words: a page wider than its window, text on top of
 * other text, text that sticks out of its panel, card or button, and short words split over two
 * lines. Text that has scrolled out of sight inside a table or the pipeline doesn't count.
 */
export function layoutProblems(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    // The charts are redrawn just after the window changes size
    for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);

    const problems = new Set<string>();
    const { scrollWidth, clientWidth } = document.documentElement;
    if (scrollWidth > clientWidth) problems.add(`the page is ${scrollWidth - clientWidth}px too wide`);

    /** The part of a box that isn't cut off by anything around it. */
    function visiblePart(box: DOMRect, element: Element) {
      let { left, right, top, bottom } = box;
      for (let around: Element | null = element; around; around = around.parentElement) {
        const { overflowX, overflowY } = getComputedStyle(around);
        if (overflowX === "visible" && overflowY === "visible") continue;
        const edge = around.getBoundingClientRect();
        left = Math.max(left, edge.left);
        right = Math.min(right, edge.right);
        top = Math.max(top, edge.top);
        bottom = Math.min(bottom, edge.bottom);
      }
      return { left, right, top, bottom };
    }

    // With a dialog open, the page behind it is covered on purpose
    const root = document.querySelector("[role=dialog]") ?? document.body;
    const lines: { text: string; element: Element; box: ReturnType<typeof visiblePart> }[] = [];
    const nodes = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (nodes.nextNode()) {
      const text = nodes.currentNode.textContent?.trim();
      const element = nodes.currentNode.parentElement;
      if (!text || !element || element.closest("script, style, title, option")) continue;
      const range = document.createRange();
      range.selectNodeContents(nodes.currentNode);
      for (const line of range.getClientRects()) {
        const box = visiblePart(line, element);
        // Anything smaller is hidden, or only there for screen readers
        if (box.right - box.left > 1 && box.bottom - box.top > 1) lines.push({ text, element, box });
      }
      // Long ones, such as email addresses, are allowed to split
      for (const { 0: word, index } of nodes.currentNode.textContent!.matchAll(/[^\s-]{2,14}(?=[\s-]|$)/g)) {
        range.setStart(nodes.currentNode, index);
        range.setEnd(nodes.currentNode, index + word.length);
        const tops = [...range.getClientRects()].filter(({ width }) => width > 1).map(({ top }) => top);
        if (Math.max(...tops) - Math.min(...tops) > 4) problems.add(`"${word}" is split over two lines`);
      }
    }

    lines.forEach(({ text, element, box }, index) => {
      for (const other of lines.slice(index + 1)) {
        if (other.element === element) continue;
        const across = Math.min(box.right, other.box.right) - Math.max(box.left, other.box.left);
        const down = Math.min(box.bottom, other.box.bottom) - Math.max(box.top, other.box.top);
        // Line boxes are taller than their letters, so they can touch without looking wrong
        if (across > 2 && down > 4) problems.add(`"${text}" is on top of "${other.text}"`);
      }
      const holder = element.closest("section, article, aside, button, [role=group], [role=dialog]");
      if (!holder) return;
      const name = `the ${holder.getAttribute("aria-label") ?? ""} ${holder.role ?? holder.tagName.toLowerCase()}`;
      const edge = holder.getBoundingClientRect();
      const out = Math.round(Math.max(box.right - edge.right, edge.left - box.left));
      if (out > 1) problems.add(`"${text}" sticks out of ${name} by ${out}px`);
    });
    return [...problems];
  });
}
