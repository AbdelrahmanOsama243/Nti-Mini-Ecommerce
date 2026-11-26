const mongoose = require('mongoose')

const cartProductsSchema = new mongoose.Schema(
    {
        product: {
            type: Schema.Types.ObjectId,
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
    },
    {
        _id: false,
    }
);

const cartSchema = new mongoose.Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    products: {
        type: [cartProductSchema],
        default: [],
    },
    Totalprice: {
        type: Number,
        default: 0,
        min: 0,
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

cartSchema.pre("validate", function () {
    this.Totalprice = this.products.reduce(
        (total, item) => total + item.quantity * item.price,
        0
    );
});
cartSchema.index({ userId: 1, isDeleted: 1, deletedAt: 1 });
module.exports = mongoose.model('Cart', cartSchema)