// Faster answering everywhere a question is on screen:
//   1 to 4 (or A to D) picks a choice in the first answer group, and Enter presses the button marked data-next.
//   After answering, a tap on the question card (not on a link or button) also presses data-next.
// Screens opt in only by marking their "Next" button with data-next.

const typing = (t: EventTarget | null) => t instanceof HTMLElement && !!t.closest('input, textarea, select, [contenteditable]');
const nextButton = () => [...document.querySelectorAll<HTMLButtonElement>('button[data-next]')].find((b) => !b.disabled && b.offsetParent);

export function onKey(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
  const k = e.key.toLowerCase();
  const n = '1234'.indexOf(k) >= 0 ? '1234'.indexOf(k) : 'abcd'.indexOf(k);
  if (n >= 0 && k.length === 1) {
    const group = document.querySelector('[role=radiogroup]');
    const choice = group?.querySelectorAll<HTMLButtonElement>(':scope > button')[n];
    if (choice && !choice.disabled) { e.preventDefault(); choice.click(); choice.focus(); }
    return;
  }
  // Enter on a focused enabled button already presses it; otherwise it means Next.
  if (e.key === 'Enter' && !(e.target instanceof HTMLElement && e.target.closest('a, button:not(:disabled)'))) {
    const b = nextButton();
    if (b) { e.preventDefault(); b.click(); }
  }
}

export function onTap(e: MouseEvent) {
  const t = e.target as HTMLElement;
  if (!t.closest('.card, .qc, .ob-body') || t.closest('a, button, input, label, select, textarea')) return;
  nextButton()?.click();
}
