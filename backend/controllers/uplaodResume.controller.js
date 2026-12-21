import fs from "fs/promises";
import path from "path";
import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";
import { uploadToCloudinary } from "../services/uploadToCloudinary.js";
import Resume from "../models/resume.model.js";
import User from "../models/user.model.js";
const checkInterviewLimit = async (userId) => {
  const user = await User.findById(userId).select(
    "plan freeInterviewUsed monthlyInterviewUsage",
  );

  if (!user) {
    return {
      allowed: false,
      status: 404,
      message: "User not found",
    };
  }

  if (user.plan === "free") {
    if (user.freeInterviewUsed) {
      return {
        allowed: false,
        status: 403,
        code: "INTERVIEW_LIMIT_REACHED",
        message: "You have already used your free interview.",
      };
    }

    return { allowed: true };
  }

  if (user.plan === "paid") {
    if (user.monthlyInterviewUsage >= 5) {
      return {
        allowed: false,
        status: 403,
        code: "INTERVIEW_LIMIT_REACHED",
        error: "Monthly interview limit reached.",
      };
    }

    return { allowed: true };
  }

  return {
    allowed: false,
    status: 400,
    message: "Invalid user plan",
  };
};

export const uploadResumeController = async (req, res) => {
  let uploadedPublicId;

  try {
    // 1. Check interview limit
    const limitCheck = await checkInterviewLimit(req.userId);

    if (!limitCheck.allowed) {
      return res.status(limitCheck.status).json({
        success: false,
        code: limitCheck.code,
        message: limitCheck.message,
      });
    }

    // 2. Check uploaded file
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a resume",
      });
    }
 
    // 3. Get file Buffer
    const buffer = req.file.buffer;

    // 4. Detect extension
    const extension = path.extname(req.file.originalname).toLowerCase();

    let extractedText = "";

    // 5. PDF extraction
    if (extension === ".pdf") {
      const parser = new PDFParse({
        data: buffer,
      });

      try {
        const pdfData = await parser.getText();
        extractedText = pdfData.text || "";
      } finally {
        await parser.destroy();
      }
    }

    // 6. DOCX extraction
    else if (extension === ".docx") {
      const result = await mammoth.extractRawText({
        buffer,
      });

      extractedText = result.value || "";
    } else {
      return res.status(400).json({
        success: false,
        message: "Only PDF and DOCX files are allowed",
      });
    }

    // 7. Validate extracted text
    if (typeof extractedText !== "string" || !extractedText.trim()) {
      return res.status(400).json({
        success: false,
        message: "Could not extract text from resume",
      });
    }

    // 8. Upload original file to Cloudinary
    const uploadResult = await uploadToCloudinary(
      buffer,
      req.file.originalname,
    );

    uploadedPublicId = uploadResult.public_id;

    // 9. Save resume information in MongoDB
    const resume = await Resume.create({
      user: req.userId,
      fileName: req.file.originalname,
      fileUrl: uploadResult.secure_url,
      publicId: uploadResult.public_id,
      extractedText,
    });


    // 10. Send response
    return res.status(201).json({
      success: true,
      message: "Resume uploaded successfully",
      resume: {
        _id: resume._id,
        fileName: resume.fileName,
        fileUrl: resume.fileUrl,
        createdAt: resume.createdAt,
      },
    });
  } catch (error) {
    console.error("Resume upload error:", error);

    // Clean up Cloudinary file if database saving failed
    if (uploadedPublicId) {
      try {
        await cloudinary.uploader.destroy(uploadedPublicId, {
          resource_type: "raw",
        });
      } catch (cleanupError) {
        console.error("Cloudinary cleanup failed:", cleanupError);
      }
    }

    return res.status(500).json({
      success: false,
      message: "Failed to upload resume",
    });
  }
};
