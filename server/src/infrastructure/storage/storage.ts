export interface UploadResult {
  provider: string;
  publicId: string;
  secureUrl: string;
  resourceType: string;
  format: string | undefined;
  bytes: number;
}

export interface UploadSignature {
  timestamp: number;
  signature: string;
  apiKey: string;
  cloudName: string;
  publicId: string;
  folder: string;
  resourceType: "image" | "raw" | "video";
}

export interface StorageService {
  createUploadSignature(options: {
    publicId: string;
    folder: string;
    resourceType: "image" | "raw" | "video";
  }): UploadSignature;

  uploadBuffer(
    buffer: Buffer,
    options: {
      publicId?: string;
      folder?: string;
      resourceType?: "image" | "raw" | "video" | "auto";
    },
  ): Promise<UploadResult>;

 downloadFile(
  publicId: string,
  resourceType?: "image" | "raw" | "video",
): Promise<Buffer>;

  deleteFile(
    publicId: string,
    resourceType?: "image" | "raw" | "video",
  ): Promise<void>;
}