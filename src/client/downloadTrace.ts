// Trigger a client download of the source trace file
export function downloadTrace(sourceFile: string): void {
  const a = document.createElement("a");
  a.href = sourceFile;
  a.download = sourceFile.split("/").pop() ?? "trace";
  a.click();
}
