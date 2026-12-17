const mongoose = require('mongoose');

const subcategorySchema = new mongoose.Schema({
    maincategory: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Maincategory',
        required: true,
    },
    name: {
        type: String,
        required: true,
        trim: true,
        unique: true,
        maxlength: 80,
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
    })

module.exports = mongoose.model('SubCategory', subcategorySchema);
