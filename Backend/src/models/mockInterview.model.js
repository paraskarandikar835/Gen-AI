const mongoose = require("mongoose");

const mockQuestionSchema = new mongoose.Schema(
    {
        question: {
            type: String,
            required: true
        },
        intention: {
            type: String,
            default: ""
        },
        candidateAnswer: {
            type: String,
            default: ""
        },
        feedback: {
            score: {
                type: Number,
                min: 0,
                max: 10,
                default: null
            },
            strengths: {
                type: [String],
                default: []
            },
            improvements: {
                type: [String],
                default: []
            },
            idealAnswer: {
                type: String,
                default: ""
            },
            nextStep: {
                type: String,
                default: ""
            }
        },
        answered: {
            type: Boolean,
            default: false
        }
    },
    {
        _id: false
    }
);

const mockInterviewSchema = new mongoose.Schema(
     {

        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },

        interviewReport: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'InterviewReport',
            required: true
        },

        questions: {
            type: [mockQuestionSchema],
            default: []
        },

        currentQuestionIndex: {
            type: Number,
            default: 0
        },

        totalScore: {
            type: Number,
            default: 0
        },

        status:{
            type: String,
            enum: ['in_progress', 'completed'],
            default: 'in_progress'
        }
     },

     {
        timestamps: true
     }
);

module.exports = mongoose.model(
    "MockInterview",
    mockInterviewSchema
);
