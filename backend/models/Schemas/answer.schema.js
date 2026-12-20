import mongoose, { Schema } from "mongoose";

const answerSchema = new mongoose.Schema(
  {
    questionId: {
      type: Schema.Types.ObjectId,
      required: true,
    },

    answerText: {
      type: String,
      default: "",
    },

    durationSeconds: {
      type: Number,
      min: 0,
      default: 0,
    },

    answeredAt: {
      type: Date,
      default: null,
    },
    answerMode: {
      type: String,
      enum: ["text", "voice"],
      default: "text",
    },
  },
  { _id: false },
);

export default answerSchema;
