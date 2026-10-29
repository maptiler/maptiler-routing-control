/**
 * Hands the browser something to save. The link has to be on the page for a moment: a click on one that is
 * not there does nothing in some browsers, and the address it points at is only let go of afterwards, since
 * revoking it before the download has started cancels the download.
 */
export function downloadFile(content: string, { filename, type }: { filename: string; type: string }, ownerDocument: Document = document): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = ownerDocument.createElement("a");

  link.href = url;
  link.download = filename;
  ownerDocument.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  });
}
