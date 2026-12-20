import path from "path";
import crypto from "crypto";
import cloudinary from "../config/cloudinary.js";

export const uploadToCloudinary = (buffer, originalname) => {
  return new Promise((resolve, reject) => {

    const extension = path
      .extname(originalname)
      .toLowerCase();

    const uniqueName =
      `${Date.now()}-${crypto.randomUUID()}${extension}`;

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "resumes",
        resource_type: "raw",
        public_id: uniqueName,
      },

      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve(result);
      }
    );

    stream.end(buffer);
  });
};