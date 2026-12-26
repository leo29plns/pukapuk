/**
 * Opens the dialog named by the `data-opens` attribute of a clicked element. An
 * opener that is a link still leads to an equivalent page without JavaScript.
 */
document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) {
    return;
  }
  if (event.target instanceof HTMLDialogElement) {
    closeFromBackdrop(event.target, event);
    return;
  }
  const opener = event.target.closest<HTMLElement>("[data-opens]");
  const dialog = document.getElementById(opener?.dataset.opens ?? "");
  if (opener !== null && dialog instanceof HTMLDialogElement) {
    event.preventDefault();
    opener.closest<HTMLElement>("[popover]")?.hidePopover();
    dialog.showModal();
  }
});

/**
 * Safari on iPhone leaves a menu open when the tap lands on something that is
 * not interactive.
 */
document.addEventListener("pointerup", ({ target }) => {
  const menu = document.querySelector<HTMLElement>(":popover-open");
  if (target instanceof Element && !menu?.contains(target)) {
    menu?.hidePopover();
  }
});

function closeFromBackdrop(dialog: HTMLDialogElement, event: MouseEvent): void {
  const box = dialog.getBoundingClientRect();
  const inside =
    event.clientX >= box.left &&
    event.clientX <= box.right &&
    event.clientY >= box.top &&
    event.clientY <= box.bottom;
  if (!inside) {
    dialog.close();
  }
}
