const mongoose = require('mongoose');

const orderProductSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true,
        },
        quantity: {
            type: Number,
            required: true,
            min: 1,
            validate: {
                validator: Number.isInteger,
                message: "Quantity must be an integer.",
            },
        },
        price: {
            type: Number,
            required: true,
            min: 0,
        },
        previousPrice: {
            type: Number,
            default: null,
            min: 0,
        },
        isPriceChanged: {
            type: Boolean,
            default: false,
        },
        isChanged: {
            type: Boolean,
            default: false,
        },
    },
    {
        _id: false,
    }
);

const orderSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    },
    products: {
        type: [orderProductSchema],
        required: true,
        validate: {
            validator: (items) => items.length > 0,
            message: "An order must contain at least one product.",
        },
    },
    shippingAddress: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Address",
        required: true,
    },
    phoneNumber: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "PhoneNumber",
        required: true,
    },
    status: {
        type: String,
        enum: [
            "pending",
            "prepared",
            "shipped",
            "delivered",
            "canceled",
            "rejected",
            "refunded",
        ],
        default: "pending",
    },
    total: {
        type: Number,
        default: 0,
        min: 0,
    },
    canceledBy: {
        type: String,
        enum: ["admin", "user", null],
        default: null,
    },
    rejectedBy: {
        type: String,
        enum: ["user", null],
        default: null,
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
orderSchema.pre("validate", function () {
    this.Total = this.products.reduce(
        (total, item) => total + item.quantity * item.price,
        0
    );
});
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
module.exports = mongoose.model('Order', orderSchema);