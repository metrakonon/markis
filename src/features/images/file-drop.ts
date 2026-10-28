export function isFileDrop(transfer: DataTransfer): boolean {
  return transfer.files.length > 0 || Array.from(transfer.types).some((type) => type.toLowerCase() === "files") || Array.from(transfer.items).some((item) => item.kind === "file");
}
