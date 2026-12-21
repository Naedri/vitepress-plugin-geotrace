// Download the trace file via blob (exact filename on iOS Safari),
// resolving local paths against the site base.
export async function downloadTrace(sourceFile: string): Promise<void> {
  const url = /^https?:\/\//.test(sourceFile)
    ? sourceFile
    : import.meta.env.BASE_URL + sourceFile.replace(/^\//, "");
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  const objectUrl = URL.createObjectURL(await response.blob());
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = sourceFile.split("/").pop() ?? "trace";
  a.click();
  setTimeout(() => URL.revokeObjectURL(objectUrl));
}
