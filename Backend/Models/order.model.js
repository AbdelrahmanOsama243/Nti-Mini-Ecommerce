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
    idempotencyKey: {
        type: String,
        select: false,
    },
    checkoutCartId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Cart",
        select: false,
    },
    checkoutCartRevision: {
        type: Number,
        select: false,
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
    shippingAddressSnapshot: {
        type: String,
        trim: true,
        maxlength: 500,
    },
    phoneNumber: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "PhoneNumber",
        required: true,
    },
    phoneNumberSnapshot: {
        type: String,
        trim: true,
        maxlength: 20,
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
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index(
    { userId: 1, idempotencyKey: 1 },
    {
        unique: true,
        partialFilterExpression: { idempotencyKey: { $type: "string" } },
        name: "unique_order_idempotency_per_user",
    }
);
orderSchema.index(
    { checkoutCartId: 1, checkoutCartRevision: 1 },
    {
        unique: true,
        partialFilterExpression: {
            checkoutCartId: { $type: "objectId" },
            checkoutCartRevision: { $type: "number" },
        },
        name: "unique_order_per_cart_revision",
    }
);
module.exports = mongoose.model('Order', orderSchema);