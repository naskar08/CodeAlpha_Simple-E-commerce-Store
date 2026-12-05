
const express = require("express");
const router = express.Router();

const Order = require("../models/Order");
const Product = require("../models/Product");

const {
    verifyToken,
    verifyAdmin
} = require("../middleware/authMiddleware");

// ===============================
// PLACE NEW ORDER API (LOGIN REQUIRED)
// ===============================

router.post("/place", verifyToken, async (req, res) => {
    try {
        const {
            customerName,
            address,
            products,
            paymentMethod
        } = req.body;

        if (
            !customerName ||
            !address ||
            !Array.isArray(products) ||
            products.length === 0
        ) {
            return res.status(400).json({
                message: "All order details are required"
            });
        }

        const allowedMethods = [
            "UPI",
            "Card",
            "Cash on Delivery"
        ];

        if (!allowedMethods.includes(paymentMethod)) {
            return res.status(400).json({
                message: "Invalid payment method"
            });
        }

        let totalAmount = 0;
        const orderProducts = [];

        for (const item of products) {
            const product = await Product.findById(item.productId);

            if (!product) {
                return res.status(404).json({
                    message: "Product not found"
                });
            }

            if (!Number.isInteger(item.quantity) || item.quantity < 1) {
                return res.status(400).json({
                    message: "Invalid product quantity"
                });
            }

            if (product.stock < item.quantity) {
                return res.status(400).json({
                    message: `Insufficient stock for ${product.name}`
                });
            }

            totalAmount += product.price * item.quantity;

            orderProducts.push({
                productId: product._id,
                name: product.name,
                price: product.price,
                quantity: item.quantity
            });
        }

        const orderStatus =
            paymentMethod === "Cash on Delivery"
                ? "Pending"
                : "Paid";

        const newOrder = new Order({
            user: req.user._id,
            customerName,
            email: req.user.email,
            address,
            products: orderProducts,
            totalAmount,
            status: orderStatus
        });

        await newOrder.save();

        for (const item of orderProducts) {
            await Product.findByIdAndUpdate(
                item.productId,
                { $inc: { stock: -item.quantity } }
            );
        }

        res.status(201).json({
            message: "Order placed successfully!",
            order: newOrder
        });

    } catch (error) {
        res.status(500).json({
            message: "Order failed",
            error: error.message
        });
    }
});

// ===============================
// GET ALL ORDERS API (ADMIN ONLY)
// ===============================

router.get("/", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const orders = await Order.find()
            .sort({ createdAt: -1 });

        res.status(200).json(orders);

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch orders",
            error: error.message
        });
    }
});

// ===============================
// GET MY ORDERS API (CUSTOMER)
// ===============================

router.get("/my-orders", verifyToken, async (req, res) => {
    try {
        const orders = await Order.find({
            user: req.user._id
        }).sort({
            createdAt: -1
        });

        res.status(200).json(orders);

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch your orders",
            error: error.message
        });
    }
});

// UPDATE ORDER STATUS (ADMIN ONLY)

router.put("/update-status/:id", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { status } = req.body;

        const allowedStatuses = [
            "Pending",
            "Shipped",
            "Delivered",
            "Cancelled"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid order status"
            });
        }

        const order = await Order.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        );

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        res.json({
            message: "Order status updated!",
            order
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});


module.exports = router;
