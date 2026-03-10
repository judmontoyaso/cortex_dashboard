import { S3Client } from "@aws-sdk/client-s3";

export const s3 = new S3Client({
  region: process.env.SUPABASE_S3_REGION || "us-east-1",
  endpoint: process.env.SUPABASE_S3_ENDPOINT!,
  credentials: {
    accessKeyId: process.env.SUPABASE_S3_ACCESS_KEY!,
    secretAccessKey: process.env.SUPABASE_S3_SECRET_KEY!,
  },
  forcePathStyle: true,
});

export const BUCKET = process.env.SUPABASE_BUCKET || "jada_filestorage";
export const PUBLIC_URL = process.env.SUPABASE_PUBLIC_URL || "";
