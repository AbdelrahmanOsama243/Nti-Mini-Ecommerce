const Mongoose = require('mongoose');
const addressSchema = new mongoose.Schema({
    // userId: {
    //     type: Schema.Types.ObjectId,
    //     ref: "User",
    //     required: true,
    //     index: true,
    // },
    address: {
        type: String,
        required: true,
        trim: true,
        maxlength: 500,
    },
    isDefault: {
        type: Boolean,
        default: false,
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
module.exports = mongoose.model('Address')