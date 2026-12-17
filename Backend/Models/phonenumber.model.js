const mongoose = require('mongoose')

const phonenumberSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
    },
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

phonenumberSchema.index(
    { userId: 1 },
    {
        unique: true,
        partialFilterExpression: { userId: { $exists: true }, isDefault: true, isDeleted: false },
        name: 'unique_active_default_phone_per_user',
    }
)
phonenumberSchema.index(
    { userId: 1, number: 1 },
    {
        unique: true,
        partialFilterExpression: { userId: { $exists: true }, isDeleted: false },
        name: 'unique_active_phone_per_user',
    }
)

module.exports = mongoose.model('PhoneNumber', phonenumberSchema)