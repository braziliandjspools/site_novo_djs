import { getGoogleDriveAccessToken } from "./google-drive-auth";
import { isGmailAccount, verifyVipDriveFile, type DriveMetadata } from "./vip-drive-view-policy";
import { GOOGLE_DRIVE_API_KEY, GOOGLE_DRIVE_PRIVATE_ACCESS, GOOGLE_DRIVE_VIP_MUSIC_FOLDER_ID } from "./site";
import { isDownloaderPlanExpired } from "./plan-billing";
import { requireVipMusicAccess } from "./vip-music-access";

async function getMetadata(fileId: string): Promise<DriveMetadata | null> {
  const token = await getGoogleDriveAccessToken();
  if (GOOGLE_DRIVE_PRIVATE_ACCESS && !token) {
    throw new Error("OAuth privado do Google Drive não está configurado no servidor.");
  }
  if (!token && !GOOGLE_DRIVE_API_KEY) throw new Error("Drive metadata access unavailable");
  const params = new URLSearchParams({ fields: "id,name,mimeType,parents,trashed", supportsAllDrives: "true" });
  if (!token && !GOOGLE_DRIVE_PRIVATE_ACCESS) params.set("key", GOOGLE_DRIVE_API_KEY);
  const response = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?${params}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    cache: "no-store",
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Drive metadata request failed: ${response.status}`);
  return (await response.json()) as DriveMetadata;
}

export type VipDriveTrackValidation = "valid" | "not_found" | "unavailable";

/** Distinguishes a missing/out-of-library file from a temporary Drive validation failure. */
export async function validateVipDriveTrackFile(fileId: string): Promise<VipDriveTrackValidation> {
  if (!/^[a-zA-Z0-9_-]+$/.test(fileId)) return "not_found";
  if (!GOOGLE_DRIVE_VIP_MUSIC_FOLDER_ID) return "unavailable";
  try {
    return (await verifyVipDriveFile(fileId, GOOGLE_DRIVE_VIP_MUSIC_FOLDER_ID, getMetadata))
      ? "valid"
      : "not_found";
  } catch {
    return "unavailable";
  }
}

/** Confirm a media ID belongs to the configured VIP Drive root before private OAuth streams it. */
export async function isVipDriveTrackFile(fileId: string): Promise<boolean> {
  return (await validateVipDriveTrackFile(fileId)) === "valid";
}

/** Verify the file and its ancestry server side; a client supplied ID is never authority. */
export async function getAuthorizedVipDriveTrack(
  fileId: string,
  { requireGmail = true }: { requireGmail?: boolean } = {},
) {
  const access = await requireVipMusicAccess();
  if (!access.ok) return { ok: false as const, status: access.status, error: access.error };
  if (isDownloaderPlanExpired(access.user)) {
    return { ok: false as const, status: 403, error: "Plano VIP necessário para acessar esta faixa." };
  }
  if (requireGmail && !isGmailAccount(access.user.email)) {
    return { ok: false as const, status: 403, error: "Acesso ao Drive exige plano ativo e conta Gmail cadastrada na BRS." };
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(fileId) || !GOOGLE_DRIVE_VIP_MUSIC_FOLDER_ID) {
    return { ok: false as const, status: 404, error: "Faixa não encontrada." };
  }

  try {
    const name = await verifyVipDriveFile(fileId, GOOGLE_DRIVE_VIP_MUSIC_FOLDER_ID, getMetadata);
    if (name) return { ok: true as const, name };
    return { ok: false as const, status: 404, error: "Faixa fora do acervo BRS." };
  } catch (error) {
    console.error("[vip-drive-view] metadata check failed", error);
    return { ok: false as const, status: 503, error: "Não foi possível validar o arquivo agora." };
  }
}
