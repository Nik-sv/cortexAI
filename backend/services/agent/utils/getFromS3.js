import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { isS3Configured, s3 } from "../config/s3.js";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import path from "path";

export const getFromS3=async (filename,expiresIn=600)=>{
  if (!isS3Configured()) {
    const gatewayUrl = (process.env.GATEWAY_URL || "http://localhost:8000").replace(/\/$/, "");
    return `${gatewayUrl}/api/files/${encodeURIComponent(path.basename(filename))}`;
  }

  return await getSignedUrl(
    s3,
    new GetObjectCommand({
        Bucket:process.env.AWS_BUCKET_NAME,
        Key:filename
    }
    ),
    {expiresIn}
  )
}