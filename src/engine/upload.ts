import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME!,
  api_key:    process.env.CLOUDINARY_API_KEY!,
  api_secret: process.env.CLOUDINARY_API_SECRET!,
});

/**
 * Upload a local MP4 file to Cloudinary and return the public URL.
 */
export async function uploadVideo(localPath: string): Promise<string> {
  const result = await cloudinary.uploader.upload(localPath, {
    resource_type: "video",
    folder: "omniward-transitions",
  });
  return result.secure_url;
}
