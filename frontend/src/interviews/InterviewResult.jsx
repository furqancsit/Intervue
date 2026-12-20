import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import interviewApi from "./api/InterviewApi";
const InterviewResult = () => {
  const { id, sessionId } = useParams();

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();

    const fetchResult = async () => {
      try {
        const response = await interviewApi.getResult(id, sessionId, {
          signal: controller.signal,
        });

        console.log("FULL RESULT:", response);
        console.log("QUESTIONS:", response.data.question);
        setResult(response.data);
      } catch (err) {
        if (err.name !== "CanceledError") {
          setError("Failed to load interview results");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchResult();

    return () => controller.abort();
  }, [id, sessionId]);
  if (loading) return <p>Loading results...</p>;

  if (error) return <p>{error}</p>;

  if (!result?.evaluation) {
    return <p>Evaluation not found.</p>;
  }

  const evaluation = result.evaluation;
 return (
    <div className="min-h-screen mx-auto max-w-6xl px-5 lg:px-8 bg-blend-color text-white p-6">

      {/* Overall Evaluation */}
      <div className="bg-gray-950 border border-gray-800 p-6 rounded-xl mb-8">

        <h2 className="text-2xl font-medium text-amber-300 mb-4">
          Interview Results
        </h2>

        <p className="text-3xl font-bold text-green-400">
          {evaluation.overallScore}/100
        </p>

        <p className="text-lg mt-2">
          Performance: {evaluation.performance}
        </p>

        <p className="text-gray-400 mt-4">
          {evaluation.summary}
        </p>

        <h3 className="text-green-400 font-semibold mt-5">
          Overall Strengths
        </h3>

        {evaluation.strengths?.length > 0 ? (
          evaluation.strengths.map((item, i) => (
            <p key={i} className="mt-2 text-gray-300">
              • {item}
            </p>
          ))
        ) : (
          <p className="text-gray-500 mt-2">
            No strengths recorded.
          </p>
        )}

        <h3 className="text-amber-400 font-semibold mt-5">
          Overall Improvements
        </h3>

        {evaluation.improvements?.map((item, i) => (
          <p key={i} className="mt-2 text-gray-300">
            • {item}
          </p>
        ))}
      </div>

      {/* Questions and Feedback */}
      <h2 className="text-2xl font-medium text-amber-300 mb-5 px-2">
        Interview Questions & Feedback
      </h2>

      {result.question?.map((item, index) => {

        const userAnswer = result.answer?.find(
          (ans) =>
            String(ans.questionId) === String(item._id)
        );

        const feedback = evaluation.questionFeedback?.find(
          (feedback) =>
            String(feedback.questionId) === String(item._id)
        );

        return (
          <div
            key={item._id || index}
            className="bg-gray-950 border border-gray-800 p-5 rounded-xl mb-5"
          >
            <h3 className="font-semibold text-lg">
              Question {item.order || index + 1}
            </h3>

            <p className="text-white mt-3">
              {item.text}
            </p>

            <p className="text-gray-400 mt-5 font-semibold">
              Your Answer
            </p>

            <p className="text-gray-300 mt-2 whitespace-pre-wrap">
              {userAnswer?.answerText || "Not answered"}
            </p>

            {feedback ? (
              <>
                <p className="text-amber-300 mt-5 font-semibold">
                  Score: {feedback.score}/5
                </p>
                <p className="text-gray-400 mt-2">
                  {feedback.feedback}
                </p>

                <h4 className="text-green-400 mt-4 font-semibold">
                  Strengths
                </h4>

                {feedback.strengths?.length > 0 ? (
                  feedback.strengths.map((strength, i) => (
                    <p key={i} className="text-gray-300 mt-1">
                      • {strength}
                    </p>
                  ))
                ) : (
                  <p className="text-gray-500 mt-1">
                    No strengths recorded.
                  </p>
                )}

                <h4 className="text-amber-400 mt-4 font-semibold">
                  Improvements
                </h4>

                {feedback.improvements?.length > 0 ? (
                  feedback.improvements.map((improvement, i) => (
                    <p key={i} className="text-gray-300 mt-1">
                      • {improvement}
                    </p>
                  ))
                ) : (
                  <p className="text-gray-500 mt-1">
                    No improvements recorded.
                  </p>
                )}
              </>
            ) : (
              <p className="text-gray-500 mt-4">
                No AI feedback available for this question.
              </p>
            )}
          </div>
        );
      })}

    </div>
  );
};

export default InterviewResult;
