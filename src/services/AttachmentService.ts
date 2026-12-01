import { Directory, File, Paths } from "expo-file-system";

export type SupportedAttachmentFormat = "jpeg" | "pdf";

// Raw file info passed in from a document/image picker
export interface AttachmentSourceInput {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
  sizeBytes?: number | null;
}

// IDs used so a file can still be linked back to a vehicle/task/service
export interface AttachmentContextMetadata {
  vehicleId: number;
  taskId: number;
  serviceId?: number;
}

// Metadata saved in the JSON sidecar file in case the SQLite DB is reset
export interface AttachmentRecoveryEntry {
  storedFileName: string;
  fileLocation: string;
  format: SupportedAttachmentFormat;
  vehicleId: number;
  taskId: number;
  serviceId: number | null;
  originalName: string;
  sizeBytes: number | null;
  savedAt: string;
  compressed: boolean;
  encrypted: boolean;
}

export interface RecoveredAttachmentMapping extends AttachmentRecoveryEntry {
  fileExists: boolean;
}

// Dedicated folder separate from the SQLite database file and temporary cache
const ATTACHMENT_DIR_NAME = "PolarVehicleAttachments";
// Sidecar JSON file mapping stored files back to vehicle/task/service IDs
const RECOVERY_MANIFEST_NAME = "attachment_recovery_manifest.json";
// Matches the 10 MB per-file limit in NFR-04
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

export function getAttachmentStorageDirectory(): Directory {
  return new Directory(Paths.document, ATTACHMENT_DIR_NAME);
}

// Creates the attachment folder on first use if it does not exist yet
export async function ensureAttachmentStorageDirAsync(): Promise<Directory> {
  const dir = getAttachmentStorageDirectory();
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  return dir;
}

function getRecoveryManifestFile(dir: Directory): File {
  return new File(dir, RECOVERY_MANIFEST_NAME);
}

// Reads existing recovery entries from disk (returns [] if none exist yet)
export async function loadRecoveryManifestAsync(): Promise<
  AttachmentRecoveryEntry[]
> {
  const dir = await ensureAttachmentStorageDirAsync();
  const manifestFile = getRecoveryManifestFile(dir);

  if (!manifestFile.exists) {
    return [];
  }

  const rawText = await manifestFile.text();
  if (!rawText.trim()) {
    return [];
  }

  const parsed: unknown = JSON.parse(rawText);
  return Array.isArray(parsed) ? (parsed as AttachmentRecoveryEntry[]) : [];
}

// Appends one new file mapping entry to the recovery manifest JSON file
async function appendRecoveryManifestEntryAsync(
  entry: AttachmentRecoveryEntry,
): Promise<void> {
  const dir = await ensureAttachmentStorageDirAsync();
  const manifestFile = getRecoveryManifestFile(dir);
  const entries = await loadRecoveryManifestAsync();
  entries.push(entry);

  if (!manifestFile.exists) {
    manifestFile.create({ intermediates: true, overwrite: true });
  }
  manifestFile.write(JSON.stringify(entries, null, 2));
}

// Resolves file size from picker metadata first, falling back to the file on disk
function resolveFileSizeBytes(
  providedSize: number | null | undefined,
  file: File,
): number | null {
  if (
    typeof providedSize === "number" &&
    Number.isFinite(providedSize) &&
    providedSize >= 0
  ) {
    return Math.round(providedSize);
  }
  if (typeof file.size === "number" && file.size >= 0) {
    return file.size;
  }
  return null;
}

// Detects whether a file is JPEG or PDF using MIME type first, then file extension
function detectSupportedFormat(
  mimeType: string | null | undefined,
  fileName: string | null | undefined,
  uri: string,
): SupportedAttachmentFormat | null {
  const mime = (mimeType ?? "").toLowerCase();
  const nameAndUri = `${fileName ?? ""} ${uri}`.toLowerCase();

  if (
    mime.includes("image/jpeg") ||
    mime.includes("image/jpg") ||
    /\.(jpe?g)(\b|\?|#|$)/.test(nameAndUri)
  ) {
    return "jpeg";
  }

  if (mime.includes("application/pdf") || /\.pdf(\b|\?|#|$)/.test(nameAndUri)) {
    return "pdf";
  }

  return null;
}

// Checks that a file exists, is <= 10 MB, and is either JPEG or PDF
export async function validateAttachmentFileAsync(
  file: AttachmentSourceInput,
): Promise<{ format: SupportedAttachmentFormat; sizeBytes: number | null }> {
  const trimmedUri = file.uri?.trim();
  if (!trimmedUri) {
    throw new Error("No attachment file selected.");
  }

  const targetFile = new File(trimmedUri);
  if (!targetFile.exists) {
    throw new Error("Selected attachment file could not be found on device.");
  }

  const sizeBytes = resolveFileSizeBytes(file.sizeBytes, targetFile);
  if (sizeBytes !== null && sizeBytes > MAX_ATTACHMENT_BYTES) {
    throw new Error("Attachment must be 10 MB or smaller.");
  }

  const format = detectSupportedFormat(
    file.mimeType,
    file.fileName,
    trimmedUri,
  );
  if (!format) {
    throw new Error("Unsupported file type. Please select a JPEG or PDF file.");
  }

  return { format, sizeBytes };
}

// Builds a clean filename that embeds vehicle/task IDs and a timestamp
function buildStoredFileName(
  context: AttachmentContextMetadata,
  format: SupportedAttachmentFormat,
  timestamp: number,
): string {
  const extension = format === "jpeg" ? "jpg" : "pdf";
  return `v${context.vehicleId}_t${context.taskId}_${timestamp}.${extension}`;
}

// Sanitizes the user's original filename for safe storage in the recovery manifest
function sanitizeOriginalFileName(
  fileName: string | null | undefined,
  format: SupportedAttachmentFormat,
  timestamp: number,
): string {
  const extension = format === "jpeg" ? "jpg" : "pdf";
  const fallback = `service_${timestamp}.${extension}`;
  return (fileName ?? fallback).replace(/[^a-zA-Z0-9._-]/g, "_");
}

// Validates, saves the file into PolarVehicleAttachments/, and logs recovery metadata
export async function saveAttachmentToDedicatedStorageAsync(
  file: AttachmentSourceInput,
  context: AttachmentContextMetadata,
): Promise<{
  fileLocation: string;
  format: SupportedAttachmentFormat;
  recoveryEntry: AttachmentRecoveryEntry;
}> {
  const { format, sizeBytes } = await validateAttachmentFileAsync(file);
  const dir = await ensureAttachmentStorageDirAsync();

  // TODO: Future phase — compress file (keeping size <= 10 MB) before encryption
  // TODO: Future phase — encrypt compressed file bytes before writing to disk

  const timestamp = Date.now();
  const storedFileName = buildStoredFileName(context, format, timestamp);
  const safeOriginalName = sanitizeOriginalFileName(
    file.fileName,
    format,
    timestamp,
  );

  const sourceFile = new File(file.uri.trim());
  const destinationFile = new File(dir, storedFileName);
  sourceFile.copy(destinationFile);

  const recoveryEntry: AttachmentRecoveryEntry = {
    storedFileName,
    fileLocation: destinationFile.uri,
    format,
    vehicleId: context.vehicleId,
    taskId: context.taskId,
    serviceId: context.serviceId ?? null,
    originalName: safeOriginalName,
    sizeBytes,
    savedAt: new Date().toISOString(),
    compressed: false,
    encrypted: false,
  };

  await appendRecoveryManifestEntryAsync(recoveryEntry);

  return {
    fileLocation: destinationFile.uri,
    format,
    recoveryEntry,
  };
}

// Reads the sidecar manifest and checks whether each file is still present on disk
export async function recoverAttachmentMappingsAsync(): Promise<
  RecoveredAttachmentMapping[]
> {
  const manifestEntries = await loadRecoveryManifestAsync();
  const dir = await ensureAttachmentStorageDirAsync();

  return manifestEntries.map((entry) => {
    const fileInDir = new File(dir, entry.storedFileName);
    const fileExists = fileInDir.exists || new File(entry.fileLocation).exists;

    return {
      ...entry,
      fileExists,
    };
  });
}

// Remove a saved file and its manifest entry if rolling back a failed save
export async function removeSavedAttachmentAsync(
  fileLocation: string,
  storedFileName: string,
): Promise<void> {
  const dir = await ensureAttachmentStorageDirAsync();
  const fileInDir = new File(dir, storedFileName);
  const directFile = new File(fileLocation);

  if (fileInDir.exists) {
    fileInDir.delete();
  }
  if (directFile.exists) {
    directFile.delete();
  }

  const manifestFile = getRecoveryManifestFile(dir);
  if (manifestFile.exists) {
    const entries = await loadRecoveryManifestAsync();
    const filtered = entries.filter(
      (item) =>
        item.storedFileName !== storedFileName &&
        item.fileLocation !== fileLocation,
    );
    manifestFile.write(JSON.stringify(filtered, null, 2));
  }
}

// TODO: Future phase — decrypt and decompress stored files when opening/reading them
