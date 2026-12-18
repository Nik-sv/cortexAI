import { S3Client } from "@aws-sdk/client-s3";
import path from "path";

const isPlaceholder = (val) => !val || /^add\b/i.test(val.trim());

export const isS3Configured = () =>
    !isPlaceholder(process.env.AWS_ACCESS_KEY_ID) &&
    !isPlaceholder(process.env.AWS_SECRET_KEY) &&
    !isPlaceholder(process.env.AWS_BUCKET_NAME);

export const LOCAL_UPLOADS_DIR = path.join(process.cwd(), "uploads");

export const s3 = new S3Client({
    region: process.env.AWS_REGION,
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
        secretAccessKey: process.env.AWS_SECRET_KEY || ""
    }
});