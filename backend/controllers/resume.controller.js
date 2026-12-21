import { analyzeResume } from "../services/resumeAnalysis.service.js";
import checkResumeAnalysisLimit from "../config/checkResumeAnalysisLimit.js";
import Resume from "../models/resume.model.js";
export const analyzeResumeController = async (req, res) => {
  try {
    const { resumeId } = req.params;

    const resume = await Resume.findOne({
      _id: resumeId,
      user: req.userId,
    });

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: "Resume not found",
      });
    }

    if (!resume.extractedText?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Resume text is not available",
      });
    }

    // Check resume analysis limit
const limitCheck = await checkResumeAnalysisLimit(req.userId);

if (!limitCheck.allowed) {
  return res.status(limitCheck.status).json({
    success: false,
    code: limitCheck.code,
    message: limitCheck.message,
  });
}

// Atomically reserve one analysis credit
const limit = limitCheck.limit;

const updatedUser = await User.findOneAndUpdate(
  {
    _id: req.userId,
    resumeAnalysisUsed: { $lt: limit },
  },
  {
    $inc: {
      resumeAnalysisUsed: 1,
    },
  },
  {
    new: true,
  }
);

if (!updatedUser) {
  return res.status(403).json({
    success: false,
    code: "RESUME_ANALYSIS_LIMIT_REACHED",
    message: "You have reached your resume analysis limit.",
  });
}

    // NEW CHECK
    if (resume.analysisStatus === "completed") {
      return res.status(200).json({
        success: true,
        message: "Resume already analyzed",
        data: resume,
      });
    }

    const claimedResume = await Resume.findOneAndUpdate(
      {
        _id: resumeId,
        user: req.userId,
        analysisStatus: { $nin: ["completed", "processing"] },
      },
      {
        $set: {
          analysisStatus: "processing",
        },
      },
      {
        new: true,
      },
    );

    // If another request already claimed or completed it
    if (!claimedResume) {
      const latestResume = await Resume.findOne({
        _id: resumeId,
        user: req.userId,
      });

      if (!latestResume) {
        return res.status(404).json({
          success: false,
          message: "Resume not found",
        });
      }

      return res.status(200).json({
        success: true,
        message:
          latestResume.analysisStatus === "completed"
            ? "Resume already analyzed"
            : "Resume analysis is already processing",
        data: latestResume,
      });
    }

    try {
      // Run AI analysis only once
      const analysis = await analyzeResume(claimedResume.extractedText);

      // Save analysis result
      const updatedResume = await Resume.findOneAndUpdate(
        {
          _id: resumeId,
          user: req.userId,
          analysisStatus: "processing",
        },
        {
          $set: {
            skills: analysis.skills,
            experience: analysis.experience,
            projects: analysis.projects,
            suggestedRole: analysis.suggestedRole,
            experienceLevel: analysis.experienceLevel,
            analysisStatus: "completed",
          },
        },
        {
          new: true,
          runValidators: true,
        },
      );

      if (!updatedResume) {
        throw new Error("Resume update failed");
      }

      return res.status(200).json({
        success: true,
        message: "Resume analyzed successfully",
        data: updatedResume,
      });
    } catch (error) {
      // Reset status if AI analysis fails
      await Resume.findOneAndUpdate(
        {
          _id: resumeId,
          user: req.userId,
          analysisStatus: "processing",
        },
        {
          $set: {
            analysisStatus: "pending",
          },
        },
      );

      throw error;
    }
  } catch (error) {
    console.error("Resume analysis error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to analyze resume",
    });
  }
};

export const getResumeAnalysisController = async (req, res) => {
  try {
    const { resumeId } = req.params;

    const resume = await Resume.findOne({
      _id: resumeId,
      user: req.userId,
    });

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: "Resume not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: resume,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch resume analysis",
    });
  }
};
