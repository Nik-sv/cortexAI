import { PutObjectCommand } from "@aws-sdk/client-s3"
import fs from "fs/promises"
import path from "path"
import { isS3Configured, LOCAL_UPLOADS_DIR, s3 } from "../config/s3.js"

export const uploadToS3=async (filename,buffer,contentType)=>{
 const safeName = path.basename(filename)
 if (!isS3Configured()) {
  await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true })
  await fs.writeFile(path.join(LOCAL_UPLOADS_DIR, safeName), buffer)
  return safeName
 }

 await s3.send(
    new PutObjectCommand({
        Bucket:process.env.AWS_BUCKET_NAME,
        Body:buffer,
        Key:filename,
        ContentType:contentType
    })

 )

 return filename
}