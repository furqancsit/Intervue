


import { generateJSON } from "../services/aiService.js";

export const evaluateInterview = async ({
  role,
  questions,
  answers,
}) => {
  const result = await generateJSON({
    instructions: `
      Evaluate the candidate's interview answers for the role: ${role}.

      Score each answer from 0 to 10 based on:
      - Technical correctness
      - Relevance
      - Clarity
      - Completeness

      Match each questionFeedback.questionId to the
      corresponding actual MongoDB question _id.

      Include feedback for every question.
      If an answer is missing, assign score 0.

      Return only JSON with this structure:

      {
        "summary": "Overall assessment",
        "strengths": [],
        "improvements": [],
        "questionFeedback": [
          {
            "questionId": "MongoDB question ID",
            "score": 8,
            "feedback": "Specific assessment",
            "strengths": [],
            "improvements": []
          }
        ]
      }

      Do not calculate overallScore.
      Do not invent answers.
    `,
    input: {
      role,

      questions: questions.map((q) => ({
        questionId: String(q._id),
        text: q.text,
        type: q.type,
        topic: q.topic,
        difficulty: q.difficulty,
      })),

      answers: answers.map((a) => ({
        questionId: String(a.questionId),
        answerText: a.answerText,
      })),
    },
  });

  // Calculate overall score using individual scores
  const totalScore = result.questionFeedback.reduce(
    (total, item) => total + item.score,
    0
  );

  const maxScore = questions.length * 10;

  const overallScore =
    maxScore > 0
      ? Math.round((totalScore / maxScore) * 100)
      : 0;

  // Determine performance
  const performance =
    overallScore >= 85
      ? "Excellent"
      : overallScore >= 70
      ? "Good"
      : overallScore >= 50
      ? "Average"
      : "Needs Improvement";

  return {
    overallScore,
    performance,
    summary: result.summary,
    strengths: result.strengths,
    improvements: result.improvements,
    questionFeedback: result.questionFeedback,
    evaluatedAt: new Date(),
  };
};
