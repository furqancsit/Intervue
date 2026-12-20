
import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";

const MyResume = () => {
  const { resumeId } = useParams();

  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchResumeAnalysis = async () => {
    try {
      setLoading(true);
      setError("");

      const { data } = await axios.get(
        `/api/v1/resume/analysis/${resumeId}`,
        {
          withCredentials: true,
        }
      );

      if (data.success) {
        setResume(data.data);
      } else {
        setError(data.message || "Failed to fetch resume");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Something went wrong while fetching resume analysis"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResumeAnalysis();
  }, [resumeId]);

  const getStatusStyle = (status) => {
    const styles = {
      pending: "bg-yellow-100 text-yellow-700",
      processing: "bg-blue-100 text-blue-700",
      completed: "bg-green-100 text-green-700",
      failed: "bg-red-100 text-red-700",
    };

    return styles[status] || "bg-gray-100 text-gray-700";
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-4 text-gray-600">
            Loading resume analysis...
          </p>
        </div>
      </div>
    );
  }

  if (error || !resume) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white p-8 rounded-2xl shadow-sm text-center max-w-md w-full">
          <div className="text-5xl mb-4">📄</div>
          <h2 className="text-xl font-bold text-gray-800">
            Resume Not Found
          </h2>
          <p className="text-gray-500 mt-2">{error}</p>
          <button
            onClick={fetchResumeAnalysis}
            className="mt-6 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-10">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <Link
              to="/dashboard"
              className="text-sm text-blue-600 hover:underline"
            >
              ← Back to Dashboard
            </Link>

            <h1 className="text-3xl font-bold text-gray-900 mt-3">
              Resume Analysis
            </h1>

            <p className="text-gray-500 mt-1">
              Review your resume insights and professional profile.
            </p>
          </div>

          <span
            className={`px-4 py-2 rounded-full text-sm font-semibold capitalize w-fit ${getStatusStyle(
              resume.analysisStatus
            )}`}
          >
            ● {resume.analysisStatus}
          </span>
        </div>

        {/* Resume Overview */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-sm text-gray-500">
                Resume File
              </p>

              <h2 className="text-xl font-bold text-gray-800 mt-1">
                📄 {resume.fileName}
              </h2>

              <p className="text-sm text-gray-400 mt-2">
                Uploaded:{" "}
                {new Date(resume.createdAt).toLocaleDateString()}
              </p>
            </div>

            {resume.fileUrl && (
              <a
                href={resume.fileUrl}
                target="_blank"
                rel="noreferrer"
                className="bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 text-center"
              >
                View Resume ↗
              </a>
            )}
          </div>
        </div>

        {/* Status Message */}
        {resume.analysisStatus !== "completed" && (
          <div className="bg-white border border-gray-200 rounded-xl p-5 mb-6">
            <h3 className="font-semibold text-gray-800 capitalize">
              Analysis {resume.analysisStatus}
            </h3>
            <p className="text-gray-500 text-sm mt-1">
              {resume.analysisStatus === "pending" &&
                "Your resume is waiting to be analyzed."}

              {resume.analysisStatus === "processing" &&
                "Your resume is currently being analyzed. Please check again shortly."}

              {resume.analysisStatus === "failed" &&
                "Resume analysis failed. Please try uploading your resume again."}
            </p>

            <button
              onClick={fetchResumeAnalysis}
              className="mt-3 text-blue-600 text-sm font-semibold hover:underline"
            >
              Refresh Analysis
            </button>
          </div>
        )}

        {/* Professional Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div className="text-3xl mb-3">🎯</div>
            <p className="text-sm text-gray-500">
              Suggested Job Role
            </p>
            <h2 className="text-2xl font-bold text-gray-900 mt-2">
              {resume.suggestedRole || "Not available"}
            </h2>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div className="text-3xl mb-3">💼</div>
            <p className="text-sm text-gray-500">
              Experience Level
            </p>
            <h2 className="text-2xl font-bold text-gray-900 mt-2 capitalize">
              {resume.experienceLevel || "Not available"}
            </h2>
          </div>

        </div>

        {/* Skills */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-bold text-gray-900">
              Technical Skills
            </h2>
            <span className="text-sm text-gray-500">
              {resume.skills?.length || 0} Skills
            </span>
          </div>

          {resume.skills?.length > 0 ? (
            <div className="flex flex-wrap gap-3">
              {resume.skills.map((skill, index) => (
                <span
                  key={`${skill}-${index}`}
                  className="px-4 py-2 bg-blue-50 text-blue-700 border border-blue-100 rounded-lg text-sm font-medium"
                >
                  {skill}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-gray-400">
              No skills found.
            </p>
          )}
        </div>

        {/* Experience */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">
            Work Experience
          </h2>

          {resume.experience?.length > 0 ? (
            <div className="space-y-6">
              {resume.experience.map((exp, index) => (
                <div
                  key={index}
                  className="border-l-4 border-blue-500 pl-5 py-1"
                >
                  <h3 className="text-lg font-bold text-gray-800">
                    {exp.position || "Position not specified"}
                  </h3>

                  <p className="text-blue-600 font-medium mt-1">
                    {exp.company || "Company not specified"}
                  </p>

                  <p className="text-sm text-gray-400 mt-1">
                    {exp.duration}
                  </p>

                  <p className="text-gray-600 mt-3 leading-relaxed whitespace-pre-line">
                    {exp.description || "No description available."}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400">
              No experience information found.
            </p>
          )}
        </div>

        {/* Projects */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">
            Projects
          </h2>

          {resume.projects?.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {resume.projects.map((project, index) => (
                <div
                  key={index}
                  className="border border-gray-100 rounded-xl p-5 hover:shadow-md transition"
                >
                  <h3 className="text-lg font-bold text-gray-800">
                    {project.name || "Untitled Project"}
                  </h3>

                  <p className="text-gray-500 text-sm mt-3 leading-relaxed">
                    {project.description}
                  </p>

                  <div className="flex flex-wrap gap-2 mt-4">
                    {project.technologies?.map((tech, i) => (
                      <span
                        key={i}
                        className="bg-purple-50 text-purple-700 px-3 py-1 rounded-md text-xs font-medium"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400">
              No projects found.
            </p>
          )}
        </div>

        {/* Extracted Text */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            Extracted Resume Text
          </h2>

          <div className="bg-gray-50 border border-gray-100 rounded-xl p-5 max-h-96 overflow-y-auto">
            <p className="text-sm text-gray-600 whitespace-pre-wrap leading-7">
              {resume.extractedText || "No extracted text available."}
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};

export default MyResume;
