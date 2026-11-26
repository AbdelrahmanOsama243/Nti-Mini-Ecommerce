const mongoose = require('mongoose');

const maincategorySchema = new mongoose.Schema({
        name: {
            type: String,
            required: true,
            trim: true,
            unique: true,
            maxlength: 80,
        },
        subcategories: [
            {
                type: Schema.Types.ObjectId,
                ref: "SubCategory",
            },
        ],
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
module.exports = mongoose.model('Maincategory', maincategorySchema);