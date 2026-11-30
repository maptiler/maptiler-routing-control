/**
 * Hands the browser a file to save - either the file itself, or an address it can be fetched from.
 *
 * The link has to be on the page for a moment: a click on one that is not there does nothing in some browsers.
 * An address made here for a file is only let go of afterwards, since revoking it before the download has
 * started cancels the download; an address that was given is left alone, as it is not ours to let go of.
 *
 * Browsers only go by `filename` for addresses on the page's own origin (and those made for a file). From
 * anywhere else, the file is named - and saved rather than shown - as its server says, by `Content-Disposition`.
 */
export function downloadFile(file: Blob | string, filename: string, ownerDocument: Document = document): void {
  const url = typeof file === "string" ? file : URL.createObjectURL(file);
  const link = ownerDocument.createElement("a");

  link.href = url;
  link.download = filename;
  ownerDocument.body.appendChild(link);
  link.click();
  link.remove();

  if (typeof file !== "string") {
    setTimeout(() => {
      URL.revokeObjectURL(url);
    });
  }
}
