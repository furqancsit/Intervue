import User from "../models/user.model.js";

const checkResumeAnalysisLimit = async (userId) => {
  const user = await User.findById(userId).select(
    "plan resumeAnalysisUsed"
  );

  if (!user) {
    return {
      allowed: false,
      status: 404,
      message: "User not found",
    };
  }

  const limit = user.plan === "free" ? 1 : 10;

  if (user.resumeAnalysisUsed >= limit) {
    return {
      allowed: false,
      status: 403,
      code: "RESUME_ANALYSIS_LIMIT_REACHED",
      message: "You have reached your resume analysis limit.",
    };
  }

  return {
    allowed: true,
    limit,
    used: user.resumeAnalysisUsed,
  };
};

export default checkResumeAnalysisLimit