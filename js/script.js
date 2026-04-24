/* ============================================================
   Brewed Bliss — інтерактивний клієнтський скрипт
   Покриває: синтаксис JS, цикли, керуючі оператори, об'єкти
   документа, alert/confirm/prompt, обробку подій.
   ============================================================ */

"use strict";

/* ---------- 1. Дані товарів (об'єкт-каталог) ---------- */
const PRODUCTS = {
    "black-tea":     { title: "Чорний чай",                price: 185, img: "assets/img/catalog-black.jpg",    category: "tea"    },
    "green-tea":     { title: "Зелений та трав'яний чай",  price: 210, img: "assets/img/catalog-green.jpg",    category: "tea"    },
    "matcha":        { title: "Матча",                     price: 320, img: "assets/img/catalog-matcha.jpg",   category: "tea"    },
    "arabica":       { title: "Арабіка",                   price: 245, img: "assets/img/catalog-arabica.jpg",  category: "coffee" },
    "robusta":       { title: "Робуста",                   price: 195, img: "assets/img/catalog-robusta.jpg",  category: "coffee" },
    "espresso":      { title: "Еспресо",                   price: 260, img: "assets/img/catalog-espresso.jpg", category: "coffee" }
};

/* ---------- 2. Кошик: інкапсуляція через об'єкт ---------- */
const Cart = {
    storageKey: "brewedBlissCart",

    load() {
        try {
            const raw = localStorage.getItem(this.storageKey);
            return raw ? JSON.parse(raw) : {};
        } catch (e) {
            return {};
        }
    },

    save(items) {
        localStorage.setItem(this.storageKey, JSON.stringify(items));
    },

    add(id, qty = 1) {
        const items = this.load();
        items[id] = (items[id] || 0) + qty;
        this.save(items);
        renderCartBadge();
    },

    remove(id) {
        const items = this.load();
        delete items[id];
        this.save(items);
        renderCartBadge();
    },

    clear() {
        this.save({});
        renderCartBadge();
    },

    getCount() {
        const items = this.load();
        let sum = 0;
        // for-in цикл по ключах об'єкта
        for (const id in items) {
            sum += items[id];
        }
        return sum;
    },

    getTotal() {
        const items = this.load();
        let total = 0;
        // for-of цикл по entries
        for (const [id, qty] of Object.entries(items)) {
            const product = PRODUCTS[id];
            if (product) {
                total += product.price * qty;
            }
        }
        return total;
    }
};

/* ---------- 3. Оновлення індикатора кошика в шапці ---------- */
function renderCartBadge() {
    const badges = document.querySelectorAll(".cart-badge");
    const count = Cart.getCount();
    badges.forEach((badge) => {
        badge.textContent = String(count);
        if (count > 0) {
            badge.classList.add("is-visible");
        } else {
            badge.classList.remove("is-visible");
        }
    });
}

/* ---------- 3.5 Кастомні діалоги (alert / confirm / prompt) ---------- */
const Dialog = {
    ensureRoot() {
        let root = document.getElementById("appDialogRoot");
        if (root) return root;
        root = document.createElement("div");
        root.id = "appDialogRoot";
        root.className = "app-dialog";
        root.setAttribute("aria-hidden", "true");
        root.innerHTML = `
            <div class="app-dialog-backdrop" data-dialog-cancel></div>
            <div class="app-dialog-window" role="dialog" aria-modal="true">
                <h4 class="app-dialog-title"></h4>
                <p class="app-dialog-message"></p>
                <input class="app-dialog-input" type="text">
                <div class="app-dialog-actions">
                    <button type="button" class="ghost-btn app-dialog-cancel" data-dialog-cancel>Скасувати</button>
                    <button type="button" class="primary-btn app-dialog-ok">OK</button>
                </div>
            </div>
        `;
        document.body.appendChild(root);
        return root;
    },

    open({ type, title, message, defaultValue }) {
        return new Promise((resolve) => {
            const root = this.ensureRoot();
            const titleEl = root.querySelector(".app-dialog-title");
            const msgEl = root.querySelector(".app-dialog-message");
            const inputEl = root.querySelector(".app-dialog-input");
            const okBtn = root.querySelector(".app-dialog-ok");
            const cancelBtn = root.querySelector(".app-dialog-cancel");

            titleEl.textContent = title || (type === "alert" ? "Повідомлення" : type === "confirm" ? "Підтвердження" : "Введіть значення");
            msgEl.textContent = message || "";

            if (type === "prompt") {
                inputEl.style.display = "block";
                inputEl.value = defaultValue ?? "";
            } else {
                inputEl.style.display = "none";
            }

            if (type === "alert") {
                cancelBtn.style.display = "none";
                okBtn.textContent = "OK";
            } else {
                cancelBtn.style.display = "";
                okBtn.textContent = type === "confirm" ? "Так" : "OK";
            }

            root.classList.add("is-open");
            root.setAttribute("aria-hidden", "false");
            document.body.classList.add("no-scroll");

            // Фокус
            setTimeout(() => {
                if (type === "prompt") inputEl.focus();
                else okBtn.focus();
            }, 50);

            const cleanup = () => {
                root.classList.remove("is-open");
                root.setAttribute("aria-hidden", "true");
                document.body.classList.remove("no-scroll");
                okBtn.removeEventListener("click", onOk);
                root.removeEventListener("click", onCancelDelegate);
                document.removeEventListener("keydown", onKey);
                inputEl.removeEventListener("keydown", onInputKey);
            };

            const onOk = () => {
                const value = type === "prompt" ? inputEl.value : true;
                cleanup();
                resolve(type === "alert" ? undefined : value);
            };

            const onCancel = () => {
                cleanup();
                resolve(type === "prompt" ? null : type === "confirm" ? false : undefined);
            };

            const onCancelDelegate = (e) => {
                if (e.target.dataset && e.target.dataset.dialogCancel !== undefined) {
                    onCancel();
                }
            };

            const onKey = (e) => {
                if (e.key === "Escape") onCancel();
                else if (e.key === "Enter" && type !== "prompt") onOk();
            };

            const onInputKey = (e) => {
                if (e.key === "Enter") {
                    e.preventDefault();
                    onOk();
                }
            };

            okBtn.addEventListener("click", onOk);
            root.addEventListener("click", onCancelDelegate);
            document.addEventListener("keydown", onKey);
            inputEl.addEventListener("keydown", onInputKey);
        });
    },

    alert(message, title) {
        return this.open({ type: "alert", title, message });
    },

    confirm(message, title) {
        return this.open({ type: "confirm", title, message });
    },

    prompt(message, defaultValue, title) {
        return this.open({ type: "prompt", title, message, defaultValue });
    }
};

/* ---------- 4. Модальне вікно кошика ---------- */
function ensureCartModal() {
    let modal = document.getElementById("cartModal");
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "cartModal";
    modal.className = "modal";
    modal.setAttribute("aria-hidden", "true");
    modal.innerHTML = `
        <div class="modal-backdrop" data-close></div>
        <div class="modal-window" role="dialog" aria-modal="true" aria-label="Кошик">
            <button class="modal-close" type="button" data-close aria-label="Закрити">×</button>
            <h3 class="modal-title">Ваш кошик</h3>
            <div class="cart-list" id="cartList"></div>
            <div class="cart-footer">
                <span class="cart-total" id="cartTotal">0 грн</span>
                <div class="cart-actions">
                    <button class="ghost-btn" id="clearCart" type="button">Очистити</button>
                    <button class="primary-btn" id="checkoutBtn" type="button">Оформити</button>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    // Делегування подій всередині модального вікна
    modal.addEventListener("click", async (event) => {
        const target = event.target;
        if (target.dataset && target.dataset.close !== undefined) {
            closeCartModal();
            return;
        }
        if (target.id === "clearCart") {
            const ok = await Dialog.confirm("Очистити весь кошик?", "Очищення кошика");
            if (ok) {
                Cart.clear();
                renderCartList();
            }
            return;
        }
        if (target.id === "checkoutBtn") {
            handleCheckout();
            return;
        }
        if (target.dataset && target.dataset.removeId) {
            Cart.remove(target.dataset.removeId);
            renderCartList();
            return;
        }
        if (target.dataset && target.dataset.qtyId) {
            const id = target.dataset.qtyId;
            const delta = parseInt(target.dataset.delta, 10);
            const items = Cart.load();
            const next = (items[id] || 0) + delta;
            if (next <= 0) {
                Cart.remove(id);
            } else {
                items[id] = next;
                Cart.save(items);
                renderCartBadge();
            }
            renderCartList();
        }
    });

    return modal;
}

function renderCartList() {
    const list = document.getElementById("cartList");
    const totalEl = document.getElementById("cartTotal");
    if (!list || !totalEl) return;

    const items = Cart.load();
    const ids = Object.keys(items);

    // Очищення через while-цикл (керуючі оператори)
    while (list.firstChild) {
        list.removeChild(list.firstChild);
    }

    if (ids.length === 0) {
        const empty = document.createElement("p");
        empty.className = "cart-empty";
        empty.textContent = "Кошик порожній. Додайте товари з каталогу!";
        list.appendChild(empty);
        totalEl.textContent = "0 грн";
        return;
    }

    // for-цикл для побудови DOM
    for (let i = 0; i < ids.length; i++) {
        const id = ids[i];
        const product = PRODUCTS[id];
        if (!product) continue;
        const qty = items[id];

        const row = document.createElement("div");
        row.className = "cart-item";
        row.innerHTML = `
            <img src="${product.img}" alt="${product.title}">
            <div class="cart-item-info">
                <strong>${product.title}</strong>
                <span class="cart-item-price">${product.price} грн × ${qty} = ${product.price * qty} грн</span>
            </div>
            <div class="cart-item-controls">
                <button type="button" class="qty-btn" data-qty-id="${id}" data-delta="-1" aria-label="Менше">−</button>
                <span class="qty-value">${qty}</span>
                <button type="button" class="qty-btn" data-qty-id="${id}" data-delta="1" aria-label="Більше">+</button>
                <button type="button" class="remove-btn" data-remove-id="${id}" aria-label="Видалити">×</button>
            </div>
        `;
        list.appendChild(row);
    }

    totalEl.textContent = `${Cart.getTotal()} грн`;
}

function openCartModal() {
    const modal = ensureCartModal();
    renderCartList();
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
}

function closeCartModal() {
    const modal = document.getElementById("cartModal");
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
}

/* ---------- 5. Оформлення замовлення (кастомні діалоги) ---------- */
async function handleCheckout() {
    if (Cart.getCount() === 0) {
        await Dialog.alert("Спочатку додайте щось до кошика 🙂", "Кошик порожній");
        return;
    }

    const name = await Dialog.prompt("Як до вас звертатися?", "", "Ваше ім'я");
    if (name === null) return;
    if (name.trim().length < 2) {
        await Dialog.alert("Будь ласка, введіть ім'я (мінімум 2 символи).", "Помилка");
        return;
    }

    const phone = await Dialog.prompt("Введіть номер телефону для зв'язку:", "+380", "Номер телефону");
    if (phone === null) return;
    if (!/^\+?\d{10,13}$/.test(phone.replace(/[\s\-()]/g, ""))) {
        await Dialog.alert("Номер виглядає некоректно. Перевірте, будь ласка.", "Помилка");
        return;
    }

    const total = Cart.getTotal();
    const ok = await Dialog.confirm(`${name}, підтвердити замовлення на суму ${total} грн?`, "Підтвердження");
    if (!ok) {
        await Dialog.alert("Гаразд, можете скоригувати кошик.", "Скасовано");
        return;
    }

    await Dialog.alert(`Дякуємо, ${name}! Замовлення на ${total} грн прийнято. Менеджер передзвонить на ${phone}.`, "Замовлення прийнято");
    Cart.clear();
    renderCartList();
    closeCartModal();
}

/* ---------- 7. Кнопка "вгору" ---------- */
function initScrollTop() {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "scroll-top";
    btn.setAttribute("aria-label", "Догори");
    btn.textContent = "↑";
    document.body.appendChild(btn);

    const onScroll = () => {
        if (window.scrollY > 320) {
            btn.classList.add("is-visible");
        } else {
            btn.classList.remove("is-visible");
        }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    btn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    });
    onScroll();
}

/* ---------- 8. Перемикач теми (день/ніч) ---------- */
function initThemeToggle() {
    const KEY = "brewedBlissTheme";
    const saved = localStorage.getItem(KEY);
    if (saved === "dark") {
        document.body.classList.add("theme-dark");
    }

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "theme-toggle";
    btn.setAttribute("aria-label", "Перемкнути тему");
    btn.textContent = document.body.classList.contains("theme-dark") ? "☀" : "☾";
    document.body.appendChild(btn);

    btn.addEventListener("click", () => {
        document.body.classList.toggle("theme-dark");
        const isDark = document.body.classList.contains("theme-dark");
        localStorage.setItem(KEY, isDark ? "dark" : "light");
        btn.textContent = isDark ? "☀" : "☾";
    });
}

/* ---------- 9. Поточний рік у футері та живий годинник ---------- */
function initFooterClock() {
    const footer = document.querySelector(".footer-inner");
    if (!footer) return;

    const clock = document.createElement("span");
    clock.className = "footer-clock";
    footer.appendChild(clock);

    const tick = () => {
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, "0");
        const mm = String(now.getMinutes()).padStart(2, "0");
        const ss = String(now.getSeconds()).padStart(2, "0");
        clock.textContent = `${hh}:${mm}:${ss} • © ${now.getFullYear()}`;
    };
    tick();
    setInterval(tick, 1000);
}

/* ---------- 10. Каталог: ціни, "Купити", пошук, фільтр ---------- */
function initCatalogPage() {
    if (!document.body.classList.contains("page-catalog")) return;

    const container = document.querySelector(".catalog .container");
    if (!container) return;

    /* --- Панель пошуку та фільтрів --- */
    const toolbar = document.createElement("div");
    toolbar.className = "catalog-toolbar";
    toolbar.innerHTML = `
        <input type="search" id="catalogSearch" placeholder="Пошук за назвою або описом…" aria-label="Пошук">
        <div class="filter-group" role="tablist" aria-label="Категорії">
            <button type="button" class="chip is-active" data-filter="all">Усі</button>
            <button type="button" class="chip" data-filter="tea">Чай</button>
            <button type="button" class="chip" data-filter="coffee">Кава</button>
        </div>
        <select id="catalogSort" aria-label="Сортування">
            <option value="default">За замовчуванням</option>
            <option value="price-asc">Ціна: за зростанням</option>
            <option value="price-desc">Ціна: за спаданням</option>
            <option value="title">За назвою</option>
        </select>
    `;
    container.insertBefore(toolbar, container.firstChild);

    /* --- Прив'язка карток до товарів та додавання цін/кнопок --- */
    const cardIdMap = ["black-tea", "green-tea", "matcha", "arabica", "robusta", "espresso"];
    const allCards = container.querySelectorAll(".catalog-card");

    allCards.forEach((card, index) => {
        const id = cardIdMap[index];
        const product = PRODUCTS[id];
        if (!product) return;

        card.dataset.id = id;
        card.dataset.category = product.category;
        card.dataset.price = String(product.price);
        card.dataset.title = product.title.toLowerCase();

        const priceLine = document.createElement("div");
        priceLine.className = "card-price-line";
        priceLine.innerHTML = `
            <span class="card-price">${product.price} грн</span>
            <button type="button" class="primary-btn add-btn" data-add-id="${id}">У кошик</button>
        `;
        card.appendChild(priceLine);
    });

    /* --- Подія: додати в кошик (делегування) --- */
    container.addEventListener("click", (event) => {
        const target = event.target;
        if (target.classList && target.classList.contains("add-btn")) {
            const id = target.dataset.addId;
            Cart.add(id);
            flashButton(target, "Додано ✓");
        }
    });

    /* --- Пошук + фільтр + сортування --- */
    const searchInput = document.getElementById("catalogSearch");
    const sortSelect = document.getElementById("catalogSort");
    const chips = toolbar.querySelectorAll(".chip");
    let activeFilter = "all";

    chips.forEach((chip) => {
        chip.addEventListener("click", () => {
            chips.forEach((c) => c.classList.remove("is-active"));
            chip.classList.add("is-active");
            activeFilter = chip.dataset.filter;
            applyCatalogState();
        });
    });

    searchInput.addEventListener("input", applyCatalogState);
    sortSelect.addEventListener("change", applyCatalogState);

    function applyCatalogState() {
        const term = searchInput.value.trim().toLowerCase();

        // Фільтрація: switch як приклад керуючого оператора
        let visibleCount = 0;
        allCards.forEach((card) => {
            let show = true;

            switch (activeFilter) {
                case "tea":
                    show = card.dataset.category === "tea";
                    break;
                case "coffee":
                    show = card.dataset.category === "coffee";
                    break;
                default:
                    show = true;
            }

            if (show && term.length > 0) {
                const haystack = (card.dataset.title + " " + card.textContent).toLowerCase();
                show = haystack.indexOf(term) !== -1;
            }

            card.style.display = show ? "" : "none";
            if (show) visibleCount++;
        });

        // Сортування — переставляємо DOM-елементи
        const grids = container.querySelectorAll(".catalog-grid");
        grids.forEach((grid) => {
            const cards = Array.from(grid.children);
            const sorted = cards.slice().sort((a, b) => {
                switch (sortSelect.value) {
                    case "price-asc":
                        return Number(a.dataset.price) - Number(b.dataset.price);
                    case "price-desc":
                        return Number(b.dataset.price) - Number(a.dataset.price);
                    case "title":
                        return a.dataset.title.localeCompare(b.dataset.title);
                    default:
                        return 0;
                }
            });
            sorted.forEach((card) => grid.appendChild(card));
        });

        renderCatalogStatus(visibleCount);
    }

    function renderCatalogStatus(count) {
        let status = container.querySelector(".catalog-status");
        if (!status) {
            status = document.createElement("p");
            status.className = "catalog-status";
            container.insertBefore(status, container.querySelector(".catalog-grid"));
        }
        status.textContent = count === 0
            ? "Нічого не знайдено за запитом."
            : `Показано позицій: ${count}.`;
    }

    applyCatalogState();
}

/* ---------- 11. Сторінка товару: галерея, кількість, замовлення ---------- */
function initProductPage() {
    if (!document.body.classList.contains("page-detail")) return;

    /* Перемикач головного зображення з мініатюр */
    const mainImg = document.querySelector(".detail-media > img");
    const thumbs = document.querySelectorAll(".thumbs img");

    if (mainImg && thumbs.length > 0) {
        thumbs.forEach((thumb) => {
            thumb.style.cursor = "pointer";
            thumb.addEventListener("click", () => {
                const oldSrc = mainImg.src;
                const oldAlt = mainImg.alt;
                mainImg.src = thumb.src;
                mainImg.alt = thumb.alt;
                thumb.src = oldSrc;
                thumb.alt = oldAlt;
                mainImg.classList.remove("img-fade");
                // reflow для перезапуску анімації
                void mainImg.offsetWidth;
                mainImg.classList.add("img-fade");
            });
        });
    }

    /* Лічильник кількості та кнопка "Замовити" */
    const detailContent = document.querySelector(".detail-content");
    const orderBtn = document.querySelector(".order-btn");
    if (!detailContent || !orderBtn) return;

    const productId = "black-tea";
    const product = PRODUCTS[productId];

    const qtyBlock = document.createElement("div");
    qtyBlock.className = "qty-block";
    qtyBlock.innerHTML = `
        <span class="qty-label">Кількість:</span>
        <button type="button" class="qty-btn" id="qtyMinus" aria-label="Менше">−</button>
        <span id="qtyValue" class="qty-value">1</span>
        <button type="button" class="qty-btn" id="qtyPlus" aria-label="Більше">+</button>
        <span class="qty-price">Сума: <strong id="qtyTotal">${product.price}</strong> грн</span>
    `;
    detailContent.insertBefore(qtyBlock, orderBtn);

    let qty = 1;
    const MAX = 99;
    const valEl = qtyBlock.querySelector("#qtyValue");
    const totalEl = qtyBlock.querySelector("#qtyTotal");

    const updateQtyDisplay = () => {
        valEl.textContent = String(qty);
        totalEl.textContent = String(product.price * qty);
    };

    qtyBlock.querySelector("#qtyMinus").addEventListener("click", () => {
        if (qty > 1) {
            qty--;
            updateQtyDisplay();
        }
    });
    qtyBlock.querySelector("#qtyPlus").addEventListener("click", () => {
        if (qty < MAX) {
            qty++;
            updateQtyDisplay();
        }
    });

    /* Заміна обробника кнопки "Замовити товар" */
    orderBtn.addEventListener("click", () => {
        Cart.add(productId, qty);
        flashButton(orderBtn, `Додано ${qty} шт. ✓`);
    });

    /* Форма зворотного зв'язку (відгук) */
    const reviewBlock = document.createElement("section");
    reviewBlock.className = "review-block";
    reviewBlock.innerHTML = `
        <h3>Залиште відгук</h3>
        <form id="reviewForm" class="review-form" novalidate>
            <label>
                Ім'я
                <input type="text" name="name" required minlength="2">
            </label>
            <label>
                Оцінка
                <select name="rating" required>
                    <option value="">— оберіть —</option>
                    <option value="5">★★★★★</option>
                    <option value="4">★★★★☆</option>
                    <option value="3">★★★☆☆</option>
                    <option value="2">★★☆☆☆</option>
                    <option value="1">★☆☆☆☆</option>
                </select>
            </label>
            <label class="full">
                Коментар
                <textarea name="comment" rows="3" required minlength="5"></textarea>
            </label>
            <button type="submit" class="primary-btn">Надіслати</button>
            <p class="form-message" id="reviewMsg" aria-live="polite"></p>
        </form>
        <ul class="review-list" id="reviewList"></ul>
    `;
    document.querySelector(".detail .container").appendChild(reviewBlock);

    const reviewForm = document.getElementById("reviewForm");
    const reviewList = document.getElementById("reviewList");
    const reviewMsg = document.getElementById("reviewMsg");
    const REVIEW_KEY = "brewedBlissReviews";

    const loadReviews = () => {
        try {
            return JSON.parse(localStorage.getItem(REVIEW_KEY)) || [];
        } catch (e) {
            return [];
        }
    };

    const renderReviews = () => {
        const reviews = loadReviews();
        reviewList.innerHTML = "";
        if (reviews.length === 0) {
            reviewList.innerHTML = `<li class="review-empty">Ще немає відгуків — будьте першим!</li>`;
            return;
        }
        // do…while як демонстрація конструкції
        let i = 0;
        do {
            const r = reviews[i];
            const li = document.createElement("li");
            li.className = "review-item";
            const stars = "★".repeat(r.rating) + "☆".repeat(5 - r.rating);
            li.innerHTML = `
                <div class="review-head">
                    <strong>${escapeHtml(r.name)}</strong>
                    <span class="review-stars">${stars}</span>
                </div>
                <p>${escapeHtml(r.comment)}</p>
                <small>${r.date}</small>
            `;
            reviewList.appendChild(li);
            i++;
        } while (i < reviews.length);
    };

    reviewForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const formData = new FormData(reviewForm);
        const name = String(formData.get("name") || "").trim();
        const rating = parseInt(formData.get("rating"), 10);
        const comment = String(formData.get("comment") || "").trim();

        // Валідація з різними типами перевірок
        if (name.length < 2) {
            reviewMsg.textContent = "Ім'я має містити мінімум 2 символи.";
            reviewMsg.className = "form-message is-error";
            return;
        }
        if (!rating || rating < 1 || rating > 5) {
            reviewMsg.textContent = "Будь ласка, оберіть оцінку.";
            reviewMsg.className = "form-message is-error";
            return;
        }
        if (comment.length < 5) {
            reviewMsg.textContent = "Коментар має містити мінімум 5 символів.";
            reviewMsg.className = "form-message is-error";
            return;
        }

        const reviews = loadReviews();
        reviews.unshift({
            name,
            rating,
            comment,
            date: new Date().toLocaleString("uk-UA")
        });
        localStorage.setItem(REVIEW_KEY, JSON.stringify(reviews));

        reviewMsg.textContent = "Дякуємо! Ваш відгук опубліковано.";
        reviewMsg.className = "form-message is-success";
        reviewForm.reset();
        renderReviews();
    });

    renderReviews();
}

/* ---------- 12. Головна сторінка: ротація цитат ---------- */
function initHomePage() {
    if (!document.body.classList.contains("page-home")) return;

    const heroText = document.querySelector(".hero-text");
    if (!heroText) return;

    const quotes = [
        "«Кава — це обійми у чашці.»",
        "«Чай — філософія у краплі окропу.»",
        "«Один ковток здатен змінити день.»",
        "«Спокій починається з першого ковтка.»"
    ];

    const quoteEl = document.createElement("p");
    quoteEl.className = "hero-quote";
    quoteEl.textContent = quotes[0];
    heroText.appendChild(quoteEl);

    let idx = 0;
    setInterval(() => {
        idx = (idx + 1) % quotes.length;
        quoteEl.classList.remove("is-in");
        void quoteEl.offsetWidth;
        quoteEl.textContent = quotes[idx];
        quoteEl.classList.add("is-in");
    }, 4500);

    /* Підписка на розсилку */
    const main = document.querySelector(".page-home main");
    if (main && !document.querySelector(".newsletter")) {
        const block = document.createElement("section");
        block.className = "newsletter";
        block.innerHTML = `
            <div class="container">
                <h3>Підпишіться на новини про нові сорти</h3>
                <form id="newsletterForm" class="newsletter-form" novalidate>
                    <input type="email" name="email" placeholder="your@email.com" required>
                    <button class="primary-btn" type="submit">Підписатися</button>
                </form>
                <p id="newsletterMsg" class="form-message" aria-live="polite"></p>
            </div>
        `;
        main.appendChild(block);

        const form = block.querySelector("#newsletterForm");
        const msg = block.querySelector("#newsletterMsg");

        form.addEventListener("submit", (event) => {
            event.preventDefault();
            const email = String(new FormData(form).get("email") || "").trim();
            // Перевірка email через регулярний вираз
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                msg.textContent = "Введіть, будь ласка, коректну адресу.";
                msg.className = "form-message is-error";
                return;
            }
            msg.textContent = `Готово! Ми надішлемо новини на ${email}.`;
            msg.className = "form-message is-success";
            form.reset();
        });
    }
}

/* ---------- 13. Утиліти ---------- */
function flashButton(button, text) {
    const original = button.textContent;
    button.textContent = text;
    button.classList.add("is-flash");
    setTimeout(() => {
        button.textContent = original;
        button.classList.remove("is-flash");
    }, 1100);
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function bindCartButton() {
    const cartBtn = document.querySelector(".cart");
    if (!cartBtn) return;
    cartBtn.addEventListener("click", openCartModal);
}

function bindKeyboard() {
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeCartModal();
        }
    });
}

/* ---------- 14. Точка входу ---------- */
document.addEventListener("DOMContentLoaded", () => {
    bindCartButton();
    bindKeyboard();
    renderCartBadge();
    initThemeToggle();
    initScrollTop();
    initFooterClock();
    initHomePage();
    initCatalogPage();
    initProductPage();
});
