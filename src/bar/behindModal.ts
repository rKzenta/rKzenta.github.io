/** Whether `el` is under an open modal dialog that isn't its own: the keyboard shortcuts of what it is in are off. */
export const behindModal = (el: Element) => [...document.querySelectorAll("dialog[open]")].some((d) => !d.contains(el));
