
const express = require("express");
const router = express.Router();

const Product = require("../models/Product");

// ADMIN SECURITY MIDDLEWARE
const {
    verifyToken,
    verifyAdmin
} = require("../middleware/authMiddleware");

// ===============================
// ADD NEW PRODUCT API (ADMIN ONLY)
// ===============================

router.post("/add", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const {
            name,
            description,
            price,
            category,
            image,
            stock
        } = req.body;

        const newProduct = new Product({
            name,
            description,
            price,
            category,
            image,
            stock
        });

        await newProduct.save();

        res.status(201).json({
            message: "Product added successfully!",
            product: newProduct
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to add product",
            error: error.message
        });
    }
});

// ===============================
// GET ALL PRODUCTS API (PUBLIC)
// ===============================

router.get("/", async (req, res) => {
    try {
        const products = await Product.find();

        res.status(200).json(products);

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch products",
            error: error.message
        });
    }
});

// ===============================
// UPDATE PRODUCT API (ADMIN ONLY)
// ===============================

router.put("/update/:id", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const updatedProduct = await Product.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedProduct) {
            return res.status(404).json({
                message: "Product not found!"
            });
        }

        res.status(200).json({
            message: "Product updated successfully!",
            product: updatedProduct
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to update product",
            error: error.message
        });
    }
});

// ===============================
// DELETE PRODUCT API (ADMIN ONLY)
// ===============================

router.delete("/delete/:id", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const deletedProduct = await Product.findByIdAndDelete(
            req.params.id
        );

        if (!deletedProduct) {
            return res.status(404).json({
                message: "Product not found!"
            });
        }

        res.status(200).json({
            message: "Product deleted successfully!"
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to delete product",
            error: error.message
        });
    }
});

module.exports = router;
