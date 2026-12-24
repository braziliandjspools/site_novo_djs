/**
 * Constrói a URL pública de uma pasta do Google Drive a partir do seu ID.
 * Retorna `null` para IDs sintéticos (ex.: SendNow `sendnow:...`) ou inválidos.
 */
export function googleDriveFolderUrl(folderId: string | null | undefined): string | null {
  const id = folderId?.trim() ?? "";
  if (!id || id.startsWith("sendnow:") || !/^[a-zA-Z0-9_-]{10,}$/.test(id)) {
    return null;
  }
  return `https://drive.google.com/drive/folders/${id}`;
}
