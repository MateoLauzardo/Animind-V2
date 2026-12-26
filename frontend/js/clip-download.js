// Starts the download of a clip. Every link the API gives counts as a download, so call this only when the
// visitor clicks, and once per click.
import { getDownloadLink } from "./api.js";

export async function startDownload(clipId) {
  const link = await getDownloadLink(clipId);
  // the storage says that it is a file to save, so this page stays open
  window.location.assign(link);
}
