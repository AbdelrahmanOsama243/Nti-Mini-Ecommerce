const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
        validate: {
            validator: Number.isInteger,
            message: "Rating must be a whole number from 1 to 5.",
        },
    },
    comment: {
        type: String,
        required: true,
        trim: true,
        maxlength: 1000,
    },
    isVisible: {
        type: Boolean,
        default: true,
    },
    isDeleted: {
        type: Boolean,
        default: false,
    },
    deletedAt: {
        type: Date,
        default: null,
    },
},
    {
        timestamps: true,
    });

module.exports = mongoose.model('Review', reviewSchema);