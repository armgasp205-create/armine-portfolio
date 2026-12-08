document.addEventListener("DOMContentLoaded", async function () {
    const escapeHtml=value=>String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));

    // =========================
    // PRODUCTS
    // =========================

    const products = [
        {
            id: 1,
            name: "Nova Headphones",
            description: "Wireless headphones with clear sound.",
            price: 89,
            category: "tech",
            icon: "🎧"
        },
        {
            id: 2,
            name: "Smart Watch X",
            description: "Modern smartwatch for everyday use.",
            price: 129,
            category: "tech",
            icon: "⌚"
        },
        {
            id: 3,
            name: "Urban Backpack",
            description: "Minimal backpack for work and travel.",
            price: 64,
            category: "fashion",
            icon: "🎒"
        },
        {
            id: 4,
            name: "Classic Sneakers",
            description: "Comfortable sneakers with a clean design.",
            price: 95,
            category: "fashion",
            icon: "👟"
        },
        {
            id: 5,
            name: "Minimal Glasses",
            description: "Simple and stylish everyday glasses.",
            price: 42,
            category: "accessories",
            icon: "🕶️"
        },
        {
            id: 6,
            name: "Desk Lamp Pro",
            description: "Modern lamp for your workspace.",
            price: 58,
            category: "accessories",
            icon: "💡"
        }
    ];


    // =========================
    // VARIABLES
    // =========================

    const cloudBackend=Boolean(window.PortfolioCloud?.enabled);
    const localBackend = cloudBackend || Boolean(document.querySelector('meta[name="portfolio-backend"]'));
    let cloudProductsUnavailable = false;
    if(localBackend) {
        try {
            const response=cloudBackend ? {ok:true,json:()=>window.PortfolioCloud.request("products")} : await fetch("/api/products",{signal:AbortSignal.timeout(10000)});
            if(!response.ok)throw new Error();
            const data=await response.json();products.splice(0,products.length,...data.products);
        } catch {
            if (cloudBackend) {
                // GitHub Pages can serve the built-in demo catalog when the cloud API is unavailable.
                cloudProductsUnavailable = true;
            } else {
                document.querySelector("#products-grid").textContent="Ապրանքները սերվերից բեռնել չհաջողվեց։ Թարմացրու էջը։";
                return;
            }
        }
    }
    let checkoutKey=null;
    let checkoutPending=false;
    let cart = Frontend.normalizeCart(Frontend.storage.json("armineShopCart", []), products);

    let currentCategory = "all";


    // =========================
    // ELEMENTS
    // =========================

    const productsGrid =
        document.getElementById("products-grid");

    const cartButton =
        document.getElementById("cart-button");

    const cartPanel =
        document.getElementById("cart-panel");

    const cartOverlay =
        document.getElementById("cart-overlay");

    const closeCartButton =
        document.getElementById("close-cart");

    const cartItems =
        document.getElementById("cart-items");

    const cartCount =
        document.getElementById("cart-count");

    const cartTotal =
        document.getElementById("cart-total");

    const checkoutButton =
        document.getElementById("checkout-button");

    const toast =
        document.getElementById("toast");

    const searchInput =
        document.getElementById("search-input");


    // =========================
    // RENDER PRODUCTS
    // =========================

    const resetFilters = document.getElementById("reset-product-filters");
    const productSort = document.getElementById("product-sort");

    const favoritesOnly = document.getElementById("favorites-only");
    const favoritesCount = document.getElementById("favorites-count");
    const favoritesKey = "armineShopFavorites";
    const storedFavorites = Frontend.storage.json(favoritesKey, []);
    const favoriteIds = new Set(Array.isArray(storedFavorites) ? storedFavorites.filter(Number.isSafeInteger) : []);

    function renderProducts(
        category = currentCategory,
        searchText = ""
    ) {

        if (!productsGrid) return;

        currentCategory = category;
        const count = products.filter(product => favoriteIds.has(product.id)).length;
        const countLabel = "(" + count + ")";
        if (favoritesCount.textContent !== countLabel) favoritesCount.textContent = countLabel;

        const search =
            searchText.trim().toLowerCase();


        const filteredProducts = products.filter(
            function (product) {

                const matchesCategory =
                    category === "all" ||
                    product.category === category;


                const matchesSearch =
                    product.name
                        .toLowerCase()
                        .includes(search) ||

                    product.description
                        .toLowerCase()
                        .includes(search) ||

                    product.category
                        .toLowerCase()
                        .includes(search);


                return (
                    matchesCategory &&
                    matchesSearch &&
                    (!favoritesOnly.checked || favoriteIds.has(product.id))
                );
            }
        );


        const sort = productSort.value;
        resetFilters.hidden = !search && category === "all" && sort === "default" && !favoritesOnly.checked;
        if (sort === "price-asc") filteredProducts.sort((a,b) => a.price-b.price);
        if (sort === "price-desc") filteredProducts.sort((a,b) => b.price-a.price);
        if (sort === "name") filteredProducts.sort((a,b) => a.name.localeCompare(b.name));
        document.getElementById("product-results-count").textContent = `${filteredProducts.length} ապրանք`;
        // No results

        if (filteredProducts.length === 0) {

            productsGrid.innerHTML = `
                <div class="no-results">

                    <div class="no-results-icon">
                        🔎
                    </div>

                    <h3>
                        ${favoritesOnly.checked ? "Համապատասխան ընտրյալ չկա" : "Ապրանք չի գտնվել"}
                    </h3>

                    <p>
                        ${favoritesOnly.checked ? "Փոխիր ֆիլտրերը կամ ավելացրու ապրանք ընտրյալներում։" : "Փորձիր ուրիշ անուն կամ կատեգորիա գրել։"}
                    </p>

                </div>
            `;

            return;
        }


        // Products

        productsGrid.innerHTML =
            filteredProducts.map(
                function (product) {

                    const isFavorite = favoriteIds.has(product.id);
                    return `
                        <article class="product-card">

                            <div class="product-image">
                                <button type="button" class="favorite-button" data-favorite-id="${product.id}" aria-pressed="${isFavorite}" aria-label="Ընտրյալ · ${escapeHtml(product.name)}"><span aria-hidden="true">${isFavorite ? "♥" : "♡"}</span></button>
                                <span class="product-icon">
                                    ${escapeHtml(product.icon)}
                                </span>
                            </div>


                            <div class="product-info">

                                <span class="product-category">
                                    ${escapeHtml(product.category)}
                                </span>

                                <h3><button type="button" class="product-title-button" data-detail-id="${product.id}">${escapeHtml(product.name)}</button></h3>

                                <p>
                                    ${escapeHtml(product.description)}
                                </p>


                                <div class="product-bottom">

                                    <strong class="price">
                                        $${product.price.toFixed(2)}
                                    </strong>

                                    <button
                                        type="button"
                                        class="add-button"
                                        onclick="addToCart(${product.id})"
                                    >
                                        Ավելացնել
                                    </button>

                                </div>

                            </div>

                        </article>
                    `;
                }
            ).join("");
    }


    // =========================
    // FILTER PRODUCTS
    // =========================

    function filterProducts(
        category,
        button
    ) {

        currentCategory = category;


        document
            .querySelectorAll(".filter[data-category]")
            .forEach(function (btn) {

                btn.classList.remove("active");

            });


        if (button) {
            button.classList.add("active");
        }


        renderProducts(
            category,
            searchInput
                ? searchInput.value
                : ""
        );
    }


    productSort.addEventListener("change", () => renderProducts(currentCategory, searchInput?.value || ""));
    favoritesOnly.addEventListener("change", () => renderProducts(currentCategory, searchInput.value));
    productsGrid.addEventListener("click", event => {
        const button = event.target.closest("[data-favorite-id]");
        if (!button) return;
        const id = Number(button.dataset.favoriteId);
        toggleFavorite(id);

        renderProducts(currentCategory, searchInput.value);
        const nextButton = productsGrid.querySelector('[data-favorite-id="' + id + '"]') ??
            productsGrid.querySelector("[data-favorite-id]") ?? favoritesOnly;
        nextButton.focus();
    });
    function toggleFavorite(id) {
        if (!favoriteIds.delete(id)) favoriteIds.add(id);
        Frontend.storage.setItem(favoritesKey, JSON.stringify([...favoriteIds]));
    }

    const details = document.getElementById("product-details");
    const detailsFavorite = document.getElementById("detail-favorite");
    const detailsStatus = document.getElementById("detail-status");
    let selectedProductId;
    productsGrid.addEventListener("click", event => {
        const trigger = event.target.closest("[data-detail-id]");
        if (!trigger) return;
        const product = products.find(item => item.id === Number(trigger.dataset.detailId));
        if (!product) return;
        selectedProductId = product.id;
        document.getElementById("detail-name").textContent = product.name;
        document.getElementById("detail-icon").textContent = product.icon;
        document.getElementById("detail-description").textContent = product.description;
        document.getElementById("detail-price").textContent = "$" + product.price.toFixed(2);
        detailsFavorite.setAttribute("aria-pressed", String(favoriteIds.has(product.id)));
        detailsStatus.textContent = "";
        details.showModal();
    });
    detailsFavorite.addEventListener("click", () => {
        toggleFavorite(selectedProductId);
        detailsFavorite.setAttribute("aria-pressed", String(favoriteIds.has(selectedProductId)));
        renderProducts(currentCategory, searchInput.value);
    });
    document.getElementById("detail-add").addEventListener("click", () => {
        if (checkoutPending) return;
        addToCart(selectedProductId);
        detailsStatus.textContent = "Ապրանքն ավելացվել է զամբյուղում։";
    });
    details.addEventListener("close", () => {
        const trigger = productsGrid.querySelector('[data-detail-id="' + selectedProductId + '"]');
        (trigger ?? favoritesOnly).focus();
    });

    resetFilters.addEventListener("click", () => {
        searchInput.value = "";
        productSort.value = "default";
        favoritesOnly.checked = false;
        filterProducts("all", document.querySelector('.filter[data-category="all"]'));
        searchInput.focus();
    });
    // Make filter available to HTML

    window.filterProducts =
        filterProducts;


    // =========================
    // ADD TO CART
    // =========================

    function addToCart(productId) {
        if(checkoutPending)return;

        const product =
            products.find(function (item) {
                return item.id === productId;
            });


        if (!product) return;


        const existingItem =
            cart.find(function (item) {
                return item.id === productId;
            });


        if (existingItem) {

            existingItem.quantity += 1;

        } else {

            cart.push({
                id: product.id,
                name: product.name,
                price: product.price,
                icon: product.icon,
                quantity: 1
            });

        }


        saveCart();

        renderCart();

        showToast(
            `${product.name} ավելացվեց զամբյուղում 🛒`
        );
    }


    window.addToCart = addToCart;


    // =========================
    // REMOVE FROM CART
    // =========================

    function removeFromCart(productId) {
        if(checkoutPending)return;

        cart =
            cart.filter(function (item) {
                return item.id !== productId;
            });


        saveCart();

        renderCart();

        showToast("Ապրանքը հեռացվեց զամբյուղից");
    }


    window.removeFromCart =
        removeFromCart;


    // =========================
    // CHANGE QUANTITY
    // =========================

    function changeQuantity(
        productId,
        change
    ) {
        if(checkoutPending)return;

        const item =
            cart.find(function (product) {
                return product.id === productId;
            });


        if (!item) return;


        item.quantity += change;


        if (item.quantity <= 0) {

            removeFromCart(productId);

            return;
        }


        saveCart();

        renderCart();
    }


    window.changeQuantity =
        changeQuantity;


    // =========================
    // RENDER CART
    // =========================

    function renderCart() {

        if (!cartItems) return;


        // Empty cart

        if (cart.length === 0) {

            cartItems.innerHTML = `
                <div class="empty-cart">

                    <div class="empty-cart-icon">
                        🛒
                    </div>

                    <h3>
                        Զամբյուղը դատարկ է
                    </h3>

                    <p>
                        Ավելացրու որևէ ապրանք՝ սկսելու համար։
                    </p>

                </div>
            `;

        } else {

            cartItems.innerHTML =
                cart.map(function (item) {

                    return `
                        <div class="cart-item">

                            <div class="cart-item-icon">
                                ${escapeHtml(item.icon)}
                            </div>


                            <div class="cart-item-info">

                                <h3>
                                    ${escapeHtml(item.name)}
                                </h3>

                                <strong>
                                    $${item.price.toFixed(2)}
                                </strong>


                                <div class="quantity-controls">

                                    <button
                                        type="button"
                                        onclick="changeQuantity(${item.id}, -1)"
                                    >
                                        −
                                    </button>

                                    <span>
                                        ${item.quantity}
                                    </span>

                                    <button
                                        type="button"
                                        onclick="changeQuantity(${item.id}, 1)"
                                    >
                                        +
                                    </button>

                                </div>

                            </div>


                            <button
                                type="button"
                                class="remove-item"
                                onclick="removeFromCart(${item.id})"
                            >
                                ×
                            </button>

                        </div>
                    `;

                }).join("");
        }


        // Count

        const totalQuantity =
            cart.reduce(
                function (sum, item) {
                    return sum + item.quantity;
                },
                0
            );


        if (cartCount) {
            cartCount.textContent =
                totalQuantity;
        }


        // Total price

        const totalPrice =
            cart.reduce(
                function (sum, item) {

                    return (
                        sum +
                        item.price *
                        item.quantity
                    );

                },
                0
            );


        if (cartTotal) {

            cartTotal.textContent =
                totalPrice.toFixed(2);

        }
    }


    // =========================
    // SAVE CART
    // =========================

    function saveCart() {
        checkoutKey=null;

        Frontend.storage.setItem(
            "armineShopCart",
            JSON.stringify(cart)
        );
    }


    // =========================
    // OPEN CART
    // =========================

    function openCart() {

        if (cartPanel) {
            cartPanel.classList.add("open");
        }

        if (cartOverlay) {
            cartOverlay.classList.add("open");
        }

        document.body.classList.add(
            "cart-open"
        );
    }


    // =========================
    // CLOSE CART
    // =========================

    function closeCart() {

        if (cartPanel) {
            cartPanel.classList.remove("open");
        }

        if (cartOverlay) {
            cartOverlay.classList.remove("open");
        }

        document.body.classList.remove(
            "cart-open"
        );
    }


    // =========================
    // TOAST
    // =========================

    function showToast(message) {

        if (!toast) return;


        toast.textContent = message;

        toast.classList.add("show");


        setTimeout(function () {

            toast.classList.remove("show");

        }, 2500);
    }


    // =========================
    // CHECKOUT
    // =========================

    async function checkout() {

        if (cart.length === 0) {

            showToast(
                "Զամբյուղը դատարկ է 🛒"
            );

            return;
        }


        if(localBackend) {
            if(checkoutPending)return;
            checkoutPending=true;
            checkoutButton.disabled=true;
            checkoutKey ||= crypto.randomUUID();
            try {
                const response=cloudBackend ? {ok:true,json:()=>window.PortfolioCloud.request("orders","POST",{requestKey:checkoutKey,items:cart.map(item=>({id:item.id,quantity:item.quantity}))})} : await fetch("/api/orders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({requestKey:checkoutKey,items:cart.map(item=>({id:item.id,quantity:item.quantity}))}),signal:AbortSignal.timeout(10000)});
                const data=await response.json();
                if(!response.ok)throw new Error(data.error);
                cart=[];saveCart();renderCart();closeCart();checkoutKey=null;
                showToast(`Պատվերը պահպանված է՝ ${data.order.id.slice(0,8)}։ Վճարում չի կատարվել։`);
            } catch(error) {showToast(error.message || "Պատվերը չհաջողվեց պահպանել։ Փորձիր կրկին։");}
            finally {checkoutPending=false;checkoutButton.disabled=false;}
            return;
        }
        showToast(
            "Պատվերի ձևավորումը ցուցադրական է 💜"
        );


        setTimeout(function () {

            cart = [];

            saveCart();

            renderCart();

            closeCart();

        }, 1200);
    }


    // =========================
    // SEARCH
    // =========================

    if (searchInput) {

        searchInput.addEventListener(
            "input",
            function () {

                renderProducts(
                    currentCategory,
                    this.value
                );

            }
        );
    }


    // =========================
    // FILTER BUTTONS
    // =========================

    document
        .querySelectorAll(".filter[data-category]")
        .forEach(function (button) {

            button.addEventListener(
                "click",
                function () {

                    filterProducts(
                        this.dataset.category,
                        this
                    );

                }
            );

        });


    // =========================
    // CART BUTTON
    // =========================

    if (cartButton) {

        cartButton.addEventListener(
            "click",
            openCart
        );
    }


    // =========================
    // CLOSE CART BUTTON
    // =========================

    if (closeCartButton) {

        closeCartButton.addEventListener(
            "click",
            closeCart
        );
    }


    // =========================
    // OVERLAY
    // =========================

    if (cartOverlay) {

        cartOverlay.addEventListener(
            "click",
            closeCart
        );
    }


    // =========================
    // CHECKOUT BUTTON
    // =========================

    if (checkoutButton) {

        checkoutButton.addEventListener(
            "click",
            checkout
        );
    }


    // =========================
    // ESCAPE KEY
    // =========================

    document.addEventListener(
        "keydown",
        function (event) {

            if (event.key === "Escape") {
                closeCart();
            }

        }
    );


    // =========================
    // INITIAL LOAD
    // =========================

    renderProducts();

    renderCart();

    if (cloudProductsUnavailable) {
        showToast("Սերվերը հասանելի չէ․ ցուցադրվում են ցուցադրական ապրանքները։");
    }

});
