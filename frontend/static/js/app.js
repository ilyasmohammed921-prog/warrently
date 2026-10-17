/* =========================================================
   WARRENTLY APPLICATION
   Frontend Demo
   ========================================================= */

"use strict";


/* =========================================================
   CONFIGURATION
   ========================================================= */

const STORAGE_KEY = "warrently_products_v2";

const EXPIRING_DAYS = 90;

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const MAX_DOCUMENT_SIZE = 10 * 1024 * 1024;


/* =========================================================
   APPLICATION STATE
   ========================================================= */

let products = [];

let currentSearch = "";

let currentFilter = "all";

let selectedImage = null;

let selectedDocument = null;

let toastTimer = null;


/* =========================================================
   DOM ELEMENTS
   ========================================================= */

const sidebar =
    document.getElementById("sidebar");

const mobileMenu =
    document.getElementById("mobileMenu");

const mobileOverlay =
    document.getElementById("mobileOverlay");

const searchInput =
    document.getElementById("searchInput");

const statusFilter =
    document.getElementById("statusFilter");

const productGrid =
    document.getElementById("productGrid");

const emptyState =
    document.getElementById("emptyState");

const totalProducts =
    document.getElementById("totalProducts");

const activeWarranties =
    document.getElementById("activeWarranties");

const expiringWarranties =
    document.getElementById("expiringWarranties");

const totalDocuments =
    document.getElementById("totalDocuments");

const productCount =
    document.getElementById("productCount");

const expiringCount =
    document.getElementById("expiringCount");

const reminderList =
    document.getElementById("reminderList");

const pageTitle =
    document.getElementById("pageTitle");


/* MODAL */

const productModal =
    document.getElementById("productModal");

const addProductBtn =
    document.getElementById("addProductBtn");

const heroAddBtn =
    document.getElementById("heroAddBtn");

const emptyAddBtn =
    document.getElementById("emptyAddBtn");

const closeModal =
    document.getElementById("closeModal");

const cancelModal =
    document.getElementById("cancelModal");

const productForm =
    document.getElementById("productForm");


/* FORM */

const productName =
    document.getElementById("productName");

const brand =
    document.getElementById("brand");

const model =
    document.getElementById("model");

const serialNumber =
    document.getElementById("serialNumber");

const retailer =
    document.getElementById("retailer");

const purchaseDate =
    document.getElementById("purchaseDate");

const expiryDate =
    document.getElementById("expiryDate");

const price =
    document.getElementById("price");

const productImage =
    document.getElementById("productImage");

const documentFile =
    document.getElementById("documentFile");

const imagePreview =
    document.getElementById("imagePreview");

const documentName =
    document.getElementById("documentName");


/* TOAST */

const toast =
    document.getElementById("toast");

const toastTitle =
    document.getElementById("toastTitle");

const toastMessage =
    document.getElementById("toastMessage");


/* =========================================================
   INITIAL SAMPLE DATA
   ========================================================= */

const sampleProducts = [

    {
        id: "WR-001",
        name: "MacBook Air M3",
        brand: "Apple",
        model: "MacBook Air M3",
        serial: "C02XYZ123",
        retailer: "Amazon",
        purchaseDate: "2026-01-15",
        expiryDate: "2027-01-15",
        price: 99900,
        image: "",
        document: "apple-invoice.pdf"
    },

    {
        id: "WR-002",
        name: "Galaxy S25",
        brand: "Samsung",
        model: "Galaxy S25",
        serial: "SM-S931B",
        retailer: "Samsung Store",
        purchaseDate: "2026-02-10",
        expiryDate: "2027-02-10",
        price: 79999,
        image: "",
        document: "samsung-invoice.pdf"
    },

    {
        id: "WR-003",
        name: "LG Smart AC",
        brand: "LG",
        model: "1.5T AI Dual Inverter",
        serial: "LGAC123456",
        retailer: "Croma",
        purchaseDate: "2025-07-12",
        expiryDate: "2026-11-12",
        price: 45999,
        image: "",
        document: "lg-warranty.pdf"
    }

];


/* =========================================================
   INITIALIZATION
   ========================================================= */

document.addEventListener(
    "DOMContentLoaded",
    initialize
);


function initialize() {

    loadProducts();

    setupEvents();

    setDefaultPurchaseDate();

    renderApplication();

}


/* =========================================================
   STORAGE
   ========================================================= */

async function loadProducts() {
    try {
        const response = await fetch("/demo-api/products");

        if (!response.ok) {
            throw new Error("Unable to load products");
        }

        const savedProducts = await response.json();

        products = await Promise.all(savedProducts.map(async product => {
            if (product.image_key) {
                try {
                    const imageResponse = await fetch(
                        `/demo-api/products/image-url?key=${encodeURIComponent(product.image_key)}`
                    );

                    if (imageResponse.ok) {
                        const data = await imageResponse.json();
                        product.image = data.image_url;
                    }
                } catch (error) {
                    console.error("Unable to load product image:", product.name);
                }
            }

            return product;
        }));

        renderApplication();
    } catch (error) {
        console.error("Unable to load products from API:", error);

        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            products = saved ? JSON.parse(saved) : [...sampleProducts];
        } catch (_) {
            products = [...sampleProducts];
        }

        renderApplication();
    }
}


/* =========================================================
   EVENTS
   ========================================================= */

function setupEvents() {


    /* OPEN MODAL */

    addProductBtn.addEventListener(
        "click",
        openModal
    );

    heroAddBtn.addEventListener(
        "click",
        openModal
    );

    emptyAddBtn.addEventListener(
        "click",
        openModal
    );


    /* CLOSE MODAL */

    closeModal.addEventListener(
        "click",
        closeProductModal
    );

    cancelModal.addEventListener(
        "click",
        closeProductModal
    );


    productModal.addEventListener(
        "click",
        function(event) {

            if (
                event.target ===
                productModal
            ) {

                closeProductModal();

            }

        }
    );


    /* FORM */

    productForm.addEventListener(
        "submit",
        handleProductSubmit
    );


    /* SEARCH */

    searchInput.addEventListener(
        "input",
        function(event) {

            currentSearch =
                event.target.value
                    .toLowerCase()
                    .trim();

            renderProducts();

        }
    );


    /* FILTER */

    statusFilter.addEventListener(
        "change",
        function(event) {

            currentFilter =
                event.target.value;

            renderProducts();

        }
    );


    /* IMAGE */

    productImage.addEventListener(
        "change",
        handleImageUpload
    );


    /* DOCUMENT */

    documentFile.addEventListener(
        "change",
        handleDocumentUpload
    );


    /* MOBILE */

    mobileMenu.addEventListener(
        "click",
        toggleSidebar
    );

    mobileOverlay.addEventListener(
        "click",
        closeSidebar
    );


    /* NAVIGATION */

    document
        .querySelectorAll(".nav-item")
        .forEach(item => {

            item.addEventListener(
                "click",
                function() {

                    document
                        .querySelectorAll(
                            ".nav-item"
                        )
                        .forEach(nav =>
                            nav.classList.remove(
                                "active"
                            )
                        );

                    this.classList.add(
                        "active"
                    );

                    const section =
                        this.dataset.section;

                    updatePageTitle(
                        section
                    );

                    if (
                        window.innerWidth <=
                        850
                    ) {

                        closeSidebar();

                    }

                }
            );

        });


    /* ESCAPE */

    document.addEventListener(
        "keydown",
        function(event) {

            if (
                event.key === "Escape"
            ) {

                closeProductModal();

            }

        }
    );

}


/* =========================================================
   MODAL
   ========================================================= */

function openModal() {

    productModal.classList.add(
        "show"
    );

    setTimeout(
        () => productName.focus(),
        100
    );

}


function closeProductModal() {

    productModal.classList.remove(
        "show"
    );

    productForm.reset();

    selectedImage = null;

    selectedDocument = null;

    resetUploadAreas();

    setDefaultPurchaseDate();

}


/* =========================================================
   DEFAULT DATE
   ========================================================= */

function setDefaultPurchaseDate() {

    if (!purchaseDate.value) {

        purchaseDate.value =
            new Date()
                .toISOString()
                .split("T")[0];

    }

}


/* =========================================================
   IMAGE UPLOAD
   ========================================================= */

function handleImageUpload(event) {

    const file =
        event.target.files[0];

    if (!file) return;


    if (!file.type.startsWith("image/")) {

        showToast(
            "Invalid file",
            "Please select an image file.",
            "error"
        );

        productImage.value = "";

        return;
    }


    if (
        file.size >
        MAX_IMAGE_SIZE
    ) {

        showToast(
            "File too large",
            "Product image must be below 5 MB.",
            "error"
        );

        productImage.value = "";

        return;
    }


    const reader =
        new FileReader();


    reader.onload =
        function(e) {

            selectedImage =
                e.target.result;

            imagePreview.innerHTML =
                `
                    <img
                        src="${selectedImage}"
                        alt="Product preview"
                    >
                `;

        };


    reader.readAsDataURL(file);

}


/* =========================================================
   DOCUMENT UPLOAD
   ========================================================= */

function handleDocumentUpload(event) {

    const file =
        event.target.files[0];

    if (!file) return;


    if (
        file.size >
        MAX_DOCUMENT_SIZE
    ) {

        showToast(
            "File too large",
            "Document must be below 10 MB.",
            "error"
        );

        documentFile.value = "";

        return;
    }


    selectedDocument =
        file.name;

    documentName.textContent =
        file.name;

}


/* =========================================================
   RESET UPLOADS
   ========================================================= */

function resetUploadAreas() {

    imagePreview.innerHTML =
        `
            <span>＋</span>
            <p>Upload product image</p>
            <small>
                JPG, PNG up to 5 MB
            </small>
        `;

    documentName.textContent =
        "Upload document";

}


/* =========================================================
   ADD PRODUCT
   ========================================================= */

function handleProductSubmit(event) {

    event.preventDefault();


    const purchase =
        new Date(
            purchaseDate.value
        );

    const expiry =
        new Date(
            expiryDate.value
        );


    if (
        expiry <= purchase
    ) {

        showToast(
            "Invalid warranty",
            "Expiry date must be after purchase date.",
            "error"
        );

        return;
    }


    const newProduct = {

        id:
            "WR-" +
            Date.now(),

        name:
            productName.value.trim(),

        brand:
            brand.value.trim(),

        model:
            model.value.trim(),

        serial:
            serialNumber.value.trim(),

        retailer:
            retailer.value.trim(),

        purchaseDate:
            purchaseDate.value,

        expiryDate:
            expiryDate.value,

        price:
            Number(price.value || 0),

        image:
            selectedImage || "",

        document:
            selectedDocument || ""

    };


    products.unshift(
        newProduct
    );

    saveProducts();

    closeProductModal();

    renderApplication();


    showToast(
        "Product added",
        `${newProduct.name} was added successfully.`
    );

}


/* =========================================================
   RENDER APPLICATION
   ========================================================= */

function renderApplication() {

    renderProducts();

    renderStats();

    renderReminders();

    updateProductCount();

}


/* =========================================================
   RENDER PRODUCTS
   ========================================================= */

function renderProducts() {

    let filtered =
        [...products];


    /* SEARCH */

    if (currentSearch) {

        filtered =
            filtered.filter(product => {

                const text =
                    `
                        ${product.name}
                        ${product.brand}
                        ${product.model}
                        ${product.serial}
                        ${product.retailer}
                    `
                    .toLowerCase();

                return text.includes(
                    currentSearch
                );

            });

    }


    /* STATUS FILTER */

    if (
        currentFilter !==
        "all"
    ) {

        filtered =
            filtered.filter(
                product =>
                    getWarrantyStatus(
                        product.expiryDate
                    ) === currentFilter
            );

    }


    /* EMPTY */

    if (!filtered.length) {

        productGrid.innerHTML = "";

        emptyState.classList.add(
            "show"
        );

        return;

    }


    emptyState.classList.remove(
        "show"
    );


    productGrid.innerHTML =
        filtered
            .map(
                createProductCard
            )
            .join("");


    addProductCardEvents();

}


/* =========================================================
   PRODUCT CARD
   ========================================================= */

function createProductCard(product) {

    const status =
        getWarrantyStatus(
            product.expiryDate
        );

    const days =
        getDaysRemaining(
            product.expiryDate
        );


    let statusText = "";

    if (status === "active") {

        statusText =
            `${days} days left`;

    } else if (
        status === "warning"
    ) {

        statusText =
            days > 0
                ? `${days} days left`
                : "Expires today";

    } else {

        statusText =
            `Expired ${Math.abs(days)} days ago`;

    }


    const image =
        product.image
            ?
            `
                <img
                    src="${product.image}"
                    alt="${escapeHtml(product.name)}"
                >
            `
            :
            `
                <div class="product-placeholder">
                    ▣
                </div>
            `;


    return `

        <article
            class="product-card"
            data-id="${product.id}"
        >

            <div class="product-image">

                ${image}

                <span
                    class="
                        status-badge
                        status-${status}
                    "
                >
                    ${statusText}
                </span>

            </div>


            <div class="product-content">

                <h3>
                    ${escapeHtml(
                        product.name
                    )}
                </h3>

                <p class="product-brand">

                    ${escapeHtml(
                        product.brand ||
                        "Brand not specified"
                    )}

                    ${
                        product.model
                            ? " • " +
                              escapeHtml(
                                  product.model
                              )
                            : ""
                    }

                </p>


                <div class="product-info">

                    <div>

                        <span>
                            Warranty Until
                        </span>

                        <strong>
                            ${formatDate(
                                product.expiryDate
                            )}
                        </strong>

                    </div>


                    <div>

                        <span>
                            Serial Number
                        </span>

                        <strong>
                            ${
                                product.serial
                                    ? escapeHtml(
                                        product.serial
                                      )
                                    : "Not added"
                            }
                        </strong>

                    </div>

                </div>


                <div class="product-actions">

                    <button
                        class="product-action details-btn"
                        data-id="${product.id}"
                    >
                        View Details
                    </button>

                    <button
                        class="
                            product-action
                            delete
                            delete-btn
                        "
                        data-id="${product.id}"
                    >
                        Delete
                    </button>

                </div>

            </div>

        </article>

    `;

}


/* =========================================================
   CARD EVENTS
   ========================================================= */

function addProductCardEvents() {

    document
        .querySelectorAll(".delete-btn")
        .forEach(button => {

            button.addEventListener(
                "click",
                function() {

                    deleteProduct(
                        this.dataset.id
                    );

                }
            );

        });


    document
        .querySelectorAll(".details-btn")
        .forEach(button => {

            button.addEventListener(
                "click",
                function() {

                    showProductDetails(
                        this.dataset.id
                    );

                }
            );

        });

}


/* =========================================================
   DELETE
   ========================================================= */

function deleteProduct(id) {

    const product =
        products.find(
            item =>
                item.id === id
        );

    if (!product) return;


    const confirmed =
        confirm(
            `Delete "${product.name}" from Warrently?`
        );


    if (!confirmed) return;


    products =
        products.filter(
            item =>
                item.id !== id
        );


    saveProducts();

    renderApplication();


    showToast(
        "Product deleted",
        `${product.name} was removed.`
    );

}


/* =========================================================
   PRODUCT DETAILS
   ========================================================= */

function showProductDetails(id) {

    const product =
        products.find(
            item =>
                item.id === id
        );

    if (!product) return;


    const days =
        getDaysRemaining(
            product.expiryDate
        );


    alert(
        `
Product: ${product.name}

Brand: ${product.brand || "Not added"}

Model: ${product.model || "Not added"}

Serial Number: ${product.serial || "Not added"}

Retailer: ${product.retailer || "Not added"}

Purchase Date: ${formatDate(product.purchaseDate)}

Warranty Expiry: ${formatDate(product.expiryDate)}

Days Remaining: ${days}

Price: ${formatCurrency(product.price)}

Document:
${product.document || "No document uploaded"}
        `
    );

}


/* =========================================================
   STATISTICS
   ========================================================= */

function renderStats() {

    const active =
        products.filter(
            product =>
                getWarrantyStatus(
                    product.expiryDate
                ) === "active"
        ).length;


    const warning =
        products.filter(
            product =>
                getWarrantyStatus(
                    product.expiryDate
                ) === "warning"
        ).length;


    const documents =
        products.filter(
            product =>
                product.document
        ).length;


    totalProducts.textContent =
        products.length;

    activeWarranties.textContent =
        active;

    expiringWarranties.textContent =
        warning;

    expiringCount.textContent =
        warning;

    totalDocuments.textContent =
        documents;

}


/* =========================================================
   PRODUCT COUNT
   ========================================================= */

function updateProductCount() {

    productCount.textContent =
        products.length;

}


/* =========================================================
   REMINDERS
   ========================================================= */

function renderReminders() {

    const upcoming =
        products
            .map(product => {

                return {

                    ...product,

                    days:
                        getDaysRemaining(
                            product.expiryDate
                        )

                };

            })
            .filter(
                product =>
                    product.days <=
                    EXPIRING_DAYS
            )
            .sort(
                (a, b) =>
                    a.days - b.days
            )
            .slice(0, 6);


    if (!upcoming.length) {

        reminderList.innerHTML =
            `
                <div class="reminder-card">

                    <strong>
                        All warranties are looking good
                    </strong>

                    <p>
                        No warranties require
                        attention right now.
                    </p>

                </div>
            `;

        return;

    }


    reminderList.innerHTML =
        upcoming
            .map(product => {

                const danger =
                    product.days < 0;

                const text =
                    danger
                        ?
                        `Expired ${Math.abs(product.days)} days ago`
                        :
                        product.days === 0
                            ?
                            "Expires today"
                            :
                            `Expires in ${product.days} days`;


                return `

                    <div
                        class="
                            reminder-card
                            ${
                                danger
                                    ? "danger"
                                    : "warning"
                            }
                        "
                    >

                        <strong>
                            ${escapeHtml(
                                product.name
                            )}
                        </strong>

                        <p>
                            ${text}
                            •
                            ${formatDate(
                                product.expiryDate
                            )}
                        </p>

                    </div>

                `;

            })
            .join("");

}


/* =========================================================
   WARRANTY STATUS
   ========================================================= */

function getWarrantyStatus(date) {

    const days =
        getDaysRemaining(date);


    if (days < 0) {

        return "expired";

    }


    if (
        days <=
        EXPIRING_DAYS
    ) {

        return "warning";

    }


    return "active";

}


/* =========================================================
   DAYS REMAINING
   ========================================================= */

function getDaysRemaining(date) {

    const today =
        new Date();

    today.setHours(
        0,
        0,
        0,
        0
    );


    const expiry =
        new Date(date);

    expiry.setHours(
        0,
        0,
        0,
        0
    );


    const difference =
        expiry.getTime() -
        today.getTime();


    return Math.ceil(
        difference /
        (1000 * 60 * 60 * 24)
    );

}


/* =========================================================
   FORMAT DATE
   ========================================================= */

function formatDate(date) {

    if (!date) {
        return "Not available";
    }


    return new Date(
        date
    ).toLocaleDateString(
        "en-IN",
        {
            day: "2-digit",
            month: "short",
            year: "numeric"
        }
    );

}


/* =========================================================
   FORMAT CURRENCY
   ========================================================= */

function formatCurrency(amount) {

    if (!amount) {
        return "Not added";
    }


    return new Intl.NumberFormat(
        "en-IN",
        {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0
        }
    ).format(amount);

}


/* =========================================================
   ESCAPE HTML
   ========================================================= */

function escapeHtml(value) {

    return String(value)
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );

}


/* =========================================================
   TOAST
   ========================================================= */

function showToast(
    title,
    message,
    type = "success"
) {

    toastTitle.textContent =
        title;

    toastMessage.textContent =
        message;


    const icon =
        document.getElementById(
            "toastIcon"
        );


    if (type === "error") {

        icon.textContent = "!";

        icon.style.color =
            "#E88787";

    } else {

        icon.textContent = "✓";

        icon.style.color =
            "#70C6A4";

    }


    toast.classList.add(
        "show"
    );


    clearTimeout(
        toastTimer
    );


    toastTimer =
        setTimeout(
            () => {

                toast.classList.remove(
                    "show"
                );

            },
            3500
        );

}


/* =========================================================
   MOBILE SIDEBAR
   ========================================================= */

function toggleSidebar() {

    sidebar.classList.toggle(
        "open"
    );

    mobileOverlay.classList.toggle(
        "show"
    );

}


function closeSidebar() {

    sidebar.classList.remove(
        "open"
    );

    mobileOverlay.classList.remove(
        "show"
    );

}


/* =========================================================
   PAGE TITLE
   ========================================================= */

function updatePageTitle(
    section
) {

    const titles = {

        dashboard:
            "Dashboard",

        products:
            "My Products",

        expiring:
            "Expiring Soon",

        documents:
            "Documents"

    };


    pageTitle.textContent =
        titles[section] ||
        "Dashboard";

}


/* =========================================================
   KEYBOARD SHORTCUT
   ========================================================= */

document.addEventListener(
    "keydown",
    function(event) {

        if (
            (event.ctrlKey ||
             event.metaKey) &&
            event.key.toLowerCase() === "k"
        ) {

            event.preventDefault();

            searchInput.focus();

        }

    }
);


/* =========================================================
   DEBUG ACCESS
   ========================================================= */

window.Warrently = {

    getProducts() {

        return products;

    },

    clearProducts() {

        localStorage.removeItem(
            STORAGE_KEY
        );

        location.reload();

    },

    addProduct(product) {

        products.unshift(product);

        saveProducts();

        renderApplication();

    }

};


console.log(
    "Warrently UI initialized successfully."
);



/* =========================================================
   SAVE PRODUCTS — LOCAL STORAGE + S3 BACKEND
   ========================================================= */

async function saveProducts() {
    // Keep a local backup in the browser
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(products)
    );

    try {
        const response = await fetch("/api/products", {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(products)
        });

        if (!response.ok) {
            throw new Error(
                `HTTP ${response.status}: Failed to save products`
            );
        }

        console.log("Products saved successfully to S3.");

        return true;

    } catch (error) {
        console.error(
            "Failed to save products to the backend:",
            error
        );

        showToast(
            "Save failed",
            "Products could not be saved to S3. Please try again.",
            "error"
        );

        return false;
    }
}

