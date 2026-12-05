
const API_URL = "http://localhost:5000/api";

// =====================================
// COMMON HELPER FUNCTIONS
// =====================================

function getToken() {
    return localStorage.getItem("token");
}

function getUser() {
    try {
        return JSON.parse(localStorage.getItem("user")) || null;
    } catch {
        return null;
    }
}

function getAuthHeaders() {
    return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${getToken()}`
    };
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}


// =====================================
// CART FUNCTIONS
// =====================================

function getCart() {
    return JSON.parse(localStorage.getItem("cart")) || [];
}

function saveCart(cart) {
    localStorage.setItem("cart", JSON.stringify(cart));
    updateCartCount();
}

function updateCartCount() {
    const cart = getCart();

    const count = cart.reduce(
        (total, item) => total + item.quantity,
        0
    );

    document.querySelectorAll('a[href="cart.html"]').forEach(link => {
        link.textContent = `Cart 🛒 (${count})`;
    });
}

function addToCart(productId) {
    const cart = getCart();

    const existingItem = cart.find(
        item => item.productId === productId
    );

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            productId,
            quantity: 1
        });
    }

    saveCart(cart);
    alert("Product added to cart successfully!");
}

function removeFromCart(productId) {
    const updatedCart = getCart().filter(
        item => item.productId !== productId
    );

    saveCart(updatedCart);
    location.reload();
}


// =====================================
// PRODUCT LOADING, SEARCH AND FILTER
// =====================================

let selectedCategory = "All";
let allProducts = [];
let searchTerm = "";

const productContainer =
    document.getElementById("productContainer");

const searchInput =
    document.getElementById("searchInput");

const clearSearch =
    document.getElementById("clearSearch");

async function loadProducts() {
    if (!productContainer) return;

    productContainer.innerHTML = "<p>Loading products...</p>";

    try {
        const response = await fetch(`${API_URL}/products`);

        if (!response.ok) {
            throw new Error("Could not fetch products");
        }

        allProducts = await response.json();
        displayProducts();

    } catch (error) {
        productContainer.innerHTML =
            "<p>Unable to load products. Please try again.</p>";

        console.error("Product Loading Error:", error);
    }
}

function displayProducts() {
    if (!productContainer) return;

    const filteredProducts = allProducts.filter(product => {
        const category = (product.category || "").toLowerCase();
        const name = (product.name || "").toLowerCase();

        const matchesCategory =
            selectedCategory === "All" ||
            category === selectedCategory.toLowerCase();

        const matchesSearch = name.includes(searchTerm);

        return matchesCategory && matchesSearch;
    });

    productContainer.innerHTML = "";

    if (filteredProducts.length === 0) {
        productContainer.innerHTML =
            "<p>No products found. Try another search or category.</p>";
        return;
    }

    filteredProducts.forEach(product => {
        const productCard = document.createElement("div");
        productCard.className = "product-card";

        const image = document.createElement("img");
        image.src = product.image ||
            "https://placehold.co/400x300?text=Product";
        image.alt = product.name || "Product";

        image.onerror = function () {
            this.src = "https://placehold.co/400x300?text=Product";
        };

        const name = document.createElement("h3");
        name.textContent = product.name || "Unnamed Product";

        const price = document.createElement("p");
        price.textContent = `₹${product.price}`;

        const description = document.createElement("p");
        description.textContent = product.description || "";

        const stock = document.createElement("p");
        stock.textContent = `Stock: ${product.stock}`;

        const detailsButton = document.createElement("button");
        detailsButton.type = "button";
        detailsButton.textContent = "View Details";

        detailsButton.addEventListener("click", function () {
            window.location.href =
                `product-details.html?id=${encodeURIComponent(product._id)}`;
        });

        const addButton = document.createElement("button");
        addButton.type = "button";
        addButton.textContent = "Add to Cart";
        addButton.disabled = product.stock <= 0;

        addButton.addEventListener("click", function () {
            addToCart(product._id);
        });

        productCard.append(
            image,
            name,
            price,
            description,
            stock,
            detailsButton,
            addButton
        );

        productContainer.appendChild(productCard);
    });
}

// Search
if (searchInput) {
    searchInput.addEventListener("input", function () {
        searchTerm = this.value.trim().toLowerCase();
        displayProducts();
    });
}

// Clear Search
if (clearSearch) {
    clearSearch.addEventListener("click", function () {
        if (searchInput) {
            searchInput.value = "";
        }

        searchTerm = "";
        displayProducts();
    });
}

// Category Filter
const filterButtons = document.querySelectorAll(".filter-btn");

filterButtons.forEach(button => {
    button.addEventListener("click", function () {
        selectedCategory = this.dataset.category || "All";

        filterButtons.forEach(btn => {
            btn.classList.remove("active");
        });

        this.classList.add("active");
        displayProducts();
    });
});

if (productContainer) {
    loadProducts();
}


// =====================================
// CART DISPLAY
// =====================================

document.addEventListener("DOMContentLoaded", function () {

    updateCartCount();

    const cartContainer = document.getElementById("cartItems");
    const totalElement = document.getElementById("cartTotal");

    if (!cartContainer) return;

    async function displayCart() {
        cartContainer.innerHTML = "<p>Loading cart...</p>";

        const cart = getCart();

        if (cart.length === 0) {
            cartContainer.innerHTML = "<p>Your cart is empty!</p>";

            if (totalElement) {
                totalElement.textContent = "Total: ₹0";
            }

            return;
        }

        try {
            const response = await fetch(`${API_URL}/products`);

            if (!response.ok) {
                throw new Error("Unable to fetch products");
            }

            const products = await response.json();

            let total = 0;
            let displayedItems = 0;

            cartContainer.innerHTML = "";

            cart.forEach(item => {
                const product = products.find(
                    p => p._id === item.productId
                );

                if (!product) return;

                displayedItems++;

                const subtotal = product.price * item.quantity;
                total += subtotal;

                const itemDiv = document.createElement("div");
                itemDiv.className = "product-card";

                const title = document.createElement("h3");
                title.textContent = product.name;

                const price = document.createElement("p");
                price.textContent = `Price: ₹${product.price}`;

                const quantity = document.createElement("p");
                quantity.textContent = `Quantity: ${item.quantity}`;

                const subtotalText = document.createElement("p");
                subtotalText.textContent = `Subtotal: ₹${subtotal}`;

                const removeButton = document.createElement("button");
                removeButton.textContent = "Remove";
                removeButton.type = "button";

                removeButton.addEventListener("click", function () {
                    removeFromCart(item.productId);
                });

                itemDiv.append(
                    title,
                    price,
                    quantity,
                    subtotalText,
                    removeButton
                );

                cartContainer.appendChild(itemDiv);
            });

            if (displayedItems === 0) {
                cartContainer.innerHTML = "<p>Your cart is empty!</p>";
            }

            if (totalElement) {
                totalElement.textContent = `Total: ₹${total}`;
            }

        } catch (error) {
            cartContainer.innerHTML =
                "<p>Unable to load cart. Please try again.</p>";

            console.error("Cart Loading Error:", error);
        }
    }

    displayCart();
});


// =====================================
// USER LOGIN
// =====================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const message = document.getElementById("loginMessage");

        message.textContent = "Logging in...";
        message.style.color = "blue";

        try {
            const response = await fetch(`${API_URL}/users/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok) {
                message.textContent = data.message || "Login failed!";
                message.style.color = "red";
                return;
            }

            localStorage.setItem("token", data.token);
            localStorage.setItem("user", JSON.stringify(data.user));

            message.textContent = "Login Successful!";
            message.style.color = "green";

            alert("Welcome to ShopEase, " + data.user.name + "!");

            if (data.user.role === "admin") {
                window.location.href = "admin.html";
            } else {
                window.location.href = "index.html";
            }

        } catch (error) {
            message.textContent = "Server connection failed!";
            message.style.color = "red";

            console.error("Login Error:", error);
        }
    });
}


// =====================================
// USER REGISTRATION
// =====================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const message = document.getElementById("registerMessage");

        try {
            const response = await fetch(`${API_URL}/users/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ name, email, password })
            });

            const data = await response.json();

            if (response.ok) {
                message.textContent = "Registration Successful!";
                message.style.color = "green";

                alert("Registration Successful!");
                window.location.href = "login.html";

            } else {
                message.textContent = data.message;
                message.style.color = "red";
            }

        } catch (error) {
            message.textContent = "Server connection failed!";
            message.style.color = "red";
        }
    });
}



// =====================================
// CHECKOUT AND PAYMENT METHOD
// =====================================

// =====================================
// CHECKOUT AND PAYMENT METHOD
// =====================================

const checkoutForm = document.getElementById("checkoutForm");

if (checkoutForm) {
    const checkoutTotal = document.getElementById("checkoutTotal");
    const checkoutMessage = document.getElementById("checkoutMessage");

    async function loadCheckoutTotal() {
        const cart = getCart();

        if (cart.length === 0) {
            checkoutTotal.textContent = "Your cart is empty!";
            return;
        }

        try {
            const response = await fetch(`${API_URL}/products`);

            if (!response.ok) {
                throw new Error("Unable to fetch products");
            }

            const products = await response.json();

            let total = 0;

            cart.forEach(item => {
                const product = products.find(
                    p => p._id === item.productId
                );

                if (product) {
                    total += product.price * item.quantity;
                }
            });

            checkoutTotal.textContent = `Total: ₹${total}`;

        } catch (error) {
            checkoutTotal.textContent = "Unable to calculate total.";
            console.error(error);
        }
    }

    loadCheckoutTotal();

    checkoutForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const token = getToken();
        const user = getUser();

        // CHECK LOGIN
        if (!token || !user) {
            alert("Please login before placing your order.");
            window.location.href = "login.html";
            return;
        }

        const customerName =
            document.getElementById("customerName").value.trim();

        const address =
            document.getElementById("address").value.trim();

        const selectedPayment = document.querySelector(
            'input[name="paymentMethod"]:checked'
        );

        const cart = getCart();

        if (cart.length === 0) {
            checkoutMessage.textContent = "Your cart is empty!";
            checkoutMessage.style.color = "red";
            return;
        }

        if (!selectedPayment) {
            checkoutMessage.textContent =
                "Please select a payment method.";

            checkoutMessage.style.color = "red";
            return;
        }

        const paymentMethod = selectedPayment.value;

        const orderProducts = cart.map(item => ({
            productId: item.productId,
            quantity: item.quantity
        }));

        try {
            const response = await fetch(`${API_URL}/orders/place`, {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },

                body: JSON.stringify({
                    customerName,
                    address,
                    paymentMethod,
                    products: orderProducts
                })
            });

            const data = await response.json();

            if (response.ok) {
                localStorage.removeItem("cart");
                updateCartCount();

                checkoutMessage.textContent =
                    "Order placed successfully!";

                checkoutMessage.style.color = "green";

                alert("Thank you! Your order has been placed.");

                window.location.href = "orders.html";

            } else {
                checkoutMessage.textContent =
                    data.message || "Order failed.";

                checkoutMessage.style.color = "red";
            }

        } catch (error) {
            checkoutMessage.textContent =
                "Server connection failed!";

            checkoutMessage.style.color = "red";
            console.error(error);
        }
    });
}

// =====================================
// CUSTOMER ORDER HISTORY
// =====================================

// =====================================
// CUSTOMER ORDER HISTORY
// =====================================

const ordersContainer =
    document.getElementById("ordersContainer");

if (ordersContainer) {
    async function loadOrders() {
        const user = getUser();
        const token = getToken();

        if (!user || !token) {
            ordersContainer.innerHTML =
                '<p>Please <a href="login.html">login</a> to view your orders.</p>';
            return;
        }

        try {
            const endpoint = user.role === "admin"
                ? `${API_URL}/orders`
                : `${API_URL}/orders/my-orders`;

            const response = await fetch(endpoint, {
                headers: getAuthHeaders()
            });

            const orders = await response.json();

            if (!response.ok) {
                throw new Error(orders.message || "Unable to fetch orders");
            }

            ordersContainer.innerHTML = "";

            if (orders.length === 0) {
                ordersContainer.innerHTML = "<p>No orders found.</p>";
                return;
            }

            orders.forEach(order => {
                const card = document.createElement("div");
                card.className = "product-card";

                card.innerHTML = `
                    <h3>Order ID: ${escapeHTML(order._id)}</h3>
                    <p>Customer: ${escapeHTML(order.customerName)}</p>
                    <p>Order Date: ${new Date(order.createdAt).toLocaleString("en-IN")}</p>
                    <p>Status: ${escapeHTML(order.status)}</p>
                    <h3>Total: ₹${order.totalAmount}</h3>
                    <h4>Products:</h4>
                `;

                order.products.forEach(item => {
                    const p = document.createElement("p");
                    p.textContent =
                        `${item.name} × ${item.quantity} - ₹${item.price * item.quantity}`;
                    card.appendChild(p);
                });

                ordersContainer.appendChild(card);
            });

        } catch (error) {
            ordersContainer.innerHTML =
                "<p>Unable to load orders. Please try again.</p>";
            console.error(error);
        }
    }

    loadOrders();
}


// =====================================
// ADMIN DASHBOARD SECURITY
// =====================================

const adminProductForm =
    document.getElementById("adminProductForm");

const adminOrdersContainer =
    document.getElementById("adminOrders");

const adminProductsContainer =
    document.getElementById("adminProducts");

let editingProductId = null;

async function checkAdminAccess() {
    if (!adminProductForm && !adminOrdersContainer &&
        !adminProductsContainer) {
        return true;
    }

    const token = getToken();

    if (!token) {
        alert("Please login as Admin first!");
        window.location.href = "login.html";
        return false;
    }

    try {
        const response = await fetch(`${API_URL}/users/profile`, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.user || data.user.role !== "admin") {
            alert("Access denied! Admin only.");
            window.location.href = "index.html";
            return false;
        }

        return true;

    } catch (error) {
        alert("Unable to verify Admin access.");
        window.location.href = "login.html";
        return false;
    }
}


// =====================================
// ADMIN: LOAD PRODUCTS
// =====================================

async function loadAdminProducts() {
    if (!adminProductsContainer) return;

    adminProductsContainer.innerHTML = "<p>Loading products...</p>";

    try {
        const response = await fetch(`${API_URL}/products`);
        const products = await response.json();

        if (!response.ok) {
            throw new Error("Unable to load products");
        }

        adminProductsContainer.innerHTML = "";

        if (products.length === 0) {
            adminProductsContainer.innerHTML =
                "<p>No products available.</p>";
            return;
        }

        products.forEach(product => {
            const card = document.createElement("div");
            card.className = "product-card";

            const name = document.createElement("h3");
            name.textContent = product.name;

            const price = document.createElement("p");
            price.textContent = `Price: ₹${product.price}`;

            const category = document.createElement("p");
            category.textContent = `Category: ${product.category}`;

            const stock = document.createElement("p");
            stock.textContent = `Stock: ${product.stock}`;

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "Edit";

            editButton.addEventListener("click", function () {
                editProduct(product);
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", function () {
                deleteProduct(product._id);
            });

            card.append(
                name,
                price,
                category,
                stock,
                editButton,
                deleteButton
            );

            adminProductsContainer.appendChild(card);
        });

    } catch (error) {
        adminProductsContainer.innerHTML =
            "<p>Unable to load products.</p>";

        console.error("Admin Product Error:", error);
    }
}


// =====================================
// ADMIN: ADD / UPDATE PRODUCT
// =====================================

if (adminProductForm) {
    adminProductForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const message =
            document.getElementById("adminProductMessage");

        const productData = {
            name: document.getElementById("productName").value.trim(),
            description: document.getElementById("productDescription").value.trim(),
            price: Number(document.getElementById("productPrice").value),
            category: document.getElementById("productCategory").value,
            image: document.getElementById("productImage").value.trim(),
            stock: Number(document.getElementById("productStock").value)
        };

        try {
            const url = editingProductId
                ? `${API_URL}/products/update/${editingProductId}`
                : `${API_URL}/products/add`;

            const method = editingProductId ? "PUT" : "POST";

            const response = await fetch(url, {
                method,
                headers: getAuthHeaders(),
                body: JSON.stringify(productData)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Product operation failed");
            }

            message.textContent = data.message;
            message.style.color = "green";

            alert(data.message);

            cancelProductEdit();
            loadAdminProducts();

        } catch (error) {
            message.textContent = error.message;
            message.style.color = "red";
        }
    });
}


// =====================================
// ADMIN: EDIT PRODUCT
// =====================================

function editProduct(product) {
    editingProductId = product._id;

    document.getElementById("productName").value = product.name || "";
    document.getElementById("productDescription").value =
        product.description || "";
    document.getElementById("productPrice").value = product.price || "";
    document.getElementById("productCategory").value =
        product.category || "";
    document.getElementById("productImage").value = product.image || "";
    document.getElementById("productStock").value = product.stock ?? 0;

    document.getElementById("productFormTitle").textContent =
        "Update Product";

    document.getElementById("productSubmitButton").textContent =
        "Save Update";

    document.getElementById("cancelEditButton").style.display =
        "inline-block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


// =====================================
// ADMIN: CANCEL EDIT
// =====================================

function cancelProductEdit() {
    editingProductId = null;

    if (adminProductForm) {
        adminProductForm.reset();
    }

    const title = document.getElementById("productFormTitle");
    const submitButton = document.getElementById("productSubmitButton");
    const cancelButton = document.getElementById("cancelEditButton");
    const message = document.getElementById("adminProductMessage");

    if (title) title.textContent = "Add New Product";
    if (submitButton) submitButton.textContent = "Add Product";
    if (cancelButton) cancelButton.style.display = "none";

    if (message) message.textContent = "";
}

const cancelEditButton =
    document.getElementById("cancelEditButton");

if (cancelEditButton) {
    cancelEditButton.addEventListener("click", cancelProductEdit);
}


// =====================================
// ADMIN: DELETE PRODUCT
// =====================================

async function deleteProduct(productId) {
    const confirmed = confirm(
        "Are you sure you want to delete this product?"
    );

    if (!confirmed) return;

    try {
        const response = await fetch(
            `${API_URL}/products/delete/${productId}`,
            {
                method: "DELETE",
                headers: getAuthHeaders()
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Delete failed");
        }

        alert(data.message);
        loadAdminProducts();

    } catch (error) {
        alert(error.message);
        console.error("Delete Product Error:", error);
    }
}


// =====================================
// ADMIN: LOAD ALL ORDERS
// =====================================

// =====================================
// ADMIN: LOAD ALL ORDERS + UPDATE STATUS
// =====================================

async function loadAdminOrders() {
    if (!adminOrdersContainer) return;

    adminOrdersContainer.innerHTML = "<p>Loading orders...</p>";

    try {
        const response = await fetch(`${API_URL}/orders`, {
            headers: getAuthHeaders()
        });

        const orders = await response.json();

        if (!response.ok) {
            throw new Error(orders.message || "Unable to load orders");
        }

        adminOrdersContainer.innerHTML = "";

        if (orders.length === 0) {
            adminOrdersContainer.innerHTML = "<p>No orders found.</p>";
            return;
        }

        orders.forEach(order => {
            const card = document.createElement("div");
            card.className = "product-card";

            card.innerHTML = `
                <h3>Order ID: ${escapeHTML(order._id)}</h3>
                <p>Customer: ${escapeHTML(order.customerName)}</p>
                <p>Email: ${escapeHTML(order.email)}</p>
                <p>Address: ${escapeHTML(order.address)}</p>
                <p>Total: ₹${order.totalAmount}</p>
                <p>Current Status: <strong>${escapeHTML(order.status)}</strong></p>
                <p>Order Date: ${new Date(order.createdAt).toLocaleString("en-IN")}</p>
            `;

            order.products.forEach(item => {
                const product = document.createElement("p");
                product.textContent =
                    `${item.name} × ${item.quantity} - ₹${item.price * item.quantity}`;
                card.appendChild(product);
            });

            const select = document.createElement("select");

            ["Pending", "Shipped", "Delivered", "Cancelled"].forEach(status => {
                const option = document.createElement("option");
                option.value = status;
                option.textContent = status;
                select.appendChild(option);
            });

            select.value = order.status;

            const updateButton = document.createElement("button");
            updateButton.textContent = "Update Status";

            updateButton.addEventListener("click", async () => {
                try {
                    const updateResponse = await fetch(
                        `${API_URL}/orders/update-status/${order._id}`,
                        {
                            method: "PUT",
                            headers: {
                                ...getAuthHeaders(),
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify({
                                status: select.value
                            })
                        }
                    );

                    const result = await updateResponse.json();

                    if (!updateResponse.ok) {
                        throw new Error(result.message || "Update failed");
                    }

                    alert("Order status updated successfully!");
                    loadAdminOrders();

                } catch (error) {
                    alert(error.message);
                }
            });

            card.appendChild(select);
            card.appendChild(updateButton);
            adminOrdersContainer.appendChild(card);
        });

    } catch (error) {
        adminOrdersContainer.innerHTML =
            "<p>Unable to load orders.</p>";
        console.error(error);
    }
}


// =====================================
// START ADMIN DASHBOARD
// =====================================

if (
    adminProductForm ||
    adminOrdersContainer ||
    adminProductsContainer
) {
    checkAdminAccess().then(isAdmin => {
        if (isAdmin) {
            loadAdminProducts();
            loadAdminOrders();
        }
    });
}


// =====================================
// USER PROFILE AND LOGOUT
// =====================================

const profileContainer =
    document.getElementById("profileContainer");

if (profileContainer) {
    async function loadUserProfile() {
        const token = getToken();

        if (!token) {
            alert("Please login first!");
            window.location.href = "login.html";
            return;
        }

        try {
            const response = await fetch(`${API_URL}/users/profile`, {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                localStorage.removeItem("token");
                localStorage.removeItem("user");

                alert("Session expired. Please login again.");
                window.location.href = "login.html";
                return;
            }

            const user = data.user;

            profileContainer.innerHTML = `
                <h2>Welcome, ${escapeHTML(user.name)}! 👋</h2>
                <p><strong>Name:</strong> ${escapeHTML(user.name)}</p>
                <p><strong>Email:</strong> ${escapeHTML(user.email)}</p>
                <p><strong>Role:</strong> ${escapeHTML(user.role)}</p>
                <button type="button" id="logoutButton">Logout</button>
            `;

            document.getElementById("logoutButton")
                .addEventListener("click", function () {
                    const confirmLogout = confirm(
                        "Are you sure you want to logout?"
                    );

                    if (confirmLogout) {
                        localStorage.removeItem("token");
                        localStorage.removeItem("user");

                        alert("Logged out successfully!");
                        window.location.href = "login.html";
                    }
                });

        } catch (error) {
            profileContainer.innerHTML =
                "<p>Unable to load profile. Please try again.</p>";

            console.error("Profile Error:", error);
        }
    }

    loadUserProfile();
}


// =====================================
// UPDATE CART COUNT ON PAGE LOAD
// =====================================

updateCartCount();
// SHOW ADMIN SECTIONS
function showAdminSection(sectionId) {
    const productSection = document.getElementById("productSection");
    const orderSection = document.getElementById("orderSection");

    if (productSection) {
        productSection.style.display = "none";
    }

    if (orderSection) {
        orderSection.style.display = "none";
    }

    const selectedSection = document.getElementById(sectionId);

    if (selectedSection) {
        selectedSection.style.display = "block";
        selectedSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}