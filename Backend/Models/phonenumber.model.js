const mongoose = require('mongoose')

const phonenumberSchema = new mongoose.Schema({
    // userId: {
    //     type: Schema.Types.ObjectId,
    //     ref: "User",
    //     required: true,
    //     index: true,
    // },
    number: {
        type: String,
        required: true,
        trim: true,
        maxlength: 20,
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
    })

module.exports = mongoose.model('PhoneNumber', phonenumberSchema)