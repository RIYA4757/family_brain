import { v2 as cloudinary } from "cloudinary";
import { env } from "../../config/env.js";
import type {
  StorageService,
  UploadResult,
} from "./storage.js";

cloudinary.config({
  cloud_name: env.cloudinaryCloudName,
  api_key: env.cloudinaryApiKey,
  api_secret: env.cloudinaryApiSecret,
});

const cloudinaryStorage: StorageService = {
    createUploadSignature({ publicId, folder, resourceType }) {
  const timestamp = Math.floor(Date.now() / 1000);

  const signature = cloudinary.utils.api_sign_request(
    {
      public_id: publicId,
      folder,
      timestamp,
    },
    env.cloudinaryApiSecret,
  );

  return {
    timestamp,
    signature,
    apiKey: env.cloudinaryApiKey,
    cloudName: env.cloudinaryCloudName,
    publicId,
    folder,
    resourceType,
  };
},
  async uploadBuffer(buffer, options) {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          public_id: options.publicId,
          folder: options.folder,
          resource_type: options.resourceType ?? "auto",
        },
        (error, result) => {
          if (error || !result) {
            reject(error ?? new Error("Cloudinary upload failed"));
            return;
          }

          resolve({
            provider: "cloudinary",
            publicId: result.public_id,
            secureUrl: result.secure_url,
            resourceType: result.resource_type,
            format: result.format,
            bytes: result.bytes,
          });
        },
      );

      uploadStream.end(buffer);
    });
  },
  async downloadFile(publicId, resourceType = "image") {
  const format =
    resourceType === "raw"
      ? publicId.split(".").pop() ?? "bin"
      : undefined;

  const downloadUrl = cloudinary.utils.private_download_url(
    publicId,
    format ?? "bin",
    {
      resource_type: resourceType,
      type: "upload",
      attachment: false,
    },
  );

  const response = await fetch(downloadUrl);

  if (!response.ok) {
    throw new Error(
      `Cloudinary download failed: ${response.status} ${response.statusText}`,
    );
  }

  const arrayBuffer = await response.arrayBuffer();

  return Buffer.from(arrayBuffer);
},

  async deleteFile(publicId, resourceType = "image") {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
    });
  },
};

export { cloudinaryStorage };