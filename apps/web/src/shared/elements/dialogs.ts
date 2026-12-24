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
