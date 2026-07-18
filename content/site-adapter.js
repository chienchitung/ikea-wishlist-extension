/**
 * site-adapter.js
 *
 * 這支檔案集中管理「如何從 ikea.com.tw／ikea.com.hk 頁面讀資料 / 操作按鈕」的邏輯。
 * 下面的選擇器是實際下載／使用者回報的原始碼比對出來的，可信度標註在註解中：
 *   [實測] 有從真實 HTML 找到對應的 class／元素
 *   [推論] 只從 CSS／JS bundle 內容反推使用位置，沒看過實際頁面即時渲染結果，建議用 DevTools 再核對一次
 *
 * 重要背景：官網目前同時存在「兩套」前端元件系統，選擇器分兩組並列，firstMatch() 兩組都會試：
 *   1. 舊系統：jQuery + 自訂 Vue 元件（bbVue），class 像 .itemBlock／.card-favorites／.itemName
 *   2. 新系統：IKEA 官方的 Skapa 設計系統 Web Component（<skapa-button>／<skapa-price>／
 *      <skapa-image> 這類自訂元素），class 像 .product-carousel__item／.wish-list-button__container
 * 從使用者回報＋實際 HTML 來看，例如「其他相關產品」這類推薦商品區塊已經改用新系統，
 * 但「最常搭配購買的商品」（Dynamic Yield 輪播）還是舊系統 —— 同一個頁面上兩套並存。
 * 收藏功能沒登入會被導去登入頁（原始碼裡 redirectToLogin('add_to_favorite') 是寫死的，
 * 新系統的 <skapa-button a11y-label="accessibility.wishlist-remove"> 推測行為一致）。
 * 這支擴充功能用「攔截」而非「額外加按鈕」：在原生愛心按鈕上攔截點擊事件，阻止它導去登入頁，
 * 改叫我們自己不需要登入的空間選擇彈窗，使用者永遠只看到「一顆」愛心。
 *
 * TW／HK 兩地共用：卡片模板（.itemBlock／.itemName／.itemFacts／.itemOfferPrice／
 * .itemNormalPrice）跟品號網址格式（-art-/-spr- + 8碼數字）兩地實測完全一樣，是同一套
 * webroot 平台。但「收藏」按鈕本身兩地不同元件：TW 卡片用 .card-favorites，HK 用一個
 * 獨立套件（@bitbox/hongkong/wish-list-global，比 TW 多了「可建立多個清單」的功能）
 * 叫 <wish-list-button>。這支元件最後會渲染成什麼 class 沒辦法用 curl 看到（要等
 * client-side JS 執行完），但把它的 JS bundle 抓下來看裡面的字串，確認它跟 TW 一樣是用
 * Skapa 元件蓋的（bundle 裡找得到一樣的 'sk-icon' class 名稱、一樣的
 * accessibility.wishlist-add/remove 標籤字串），所以額外加了 [a11y-label*='wishlist']
 * 這個「語意化」選擇器 —— 不管兩地各自包了什麼樣的外層 class，只要底層都是同一顆
 * Skapa 按鈕、帶著同樣的無障礙標籤，這個屬性選擇器就抓得到。.inFavList 則是兩地都在原始碼
 * 裡看過的收藏鈕狀態 class（TW 在 buttons.css、HK 在 PDP 主收藏鈕的即時模板）。
 */
(function (global) {
  "use strict";

  const DOM_SELECTORS = {
    // ---- 商品清單卡片：舊系統（.itemBlock）+ 新系統（Skapa Web Component）並列 ----
    // 找不到卡片容器時（例如又是另一種沒見過的版型），findCardContainer() 會往上层層比對。
    cardRoot: [
      ".card.itemBlock",
      ".itemBlock",
      ".product.product-carousel__item",
      ".product-carousel__item",
      "[class*='product-card']",
      ".product-list-item"
    ], // [前四項實測；後兩項為自有網域市場的保底容器]
    // [a11y-label*='wishlist'] 是跨 TW/HK 通用的語意化選擇器（見檔頭說明）；.inFavList
    // 是兩地原始碼都出現過的收藏鈕狀態 class；wish-list-button 是 HK 專屬的 Vue 元件標籤本身，
    // 保底用（元件最終渲染結果不明，直接抓元件標籤至少能定位到按鈕大概位置）。
    // button:has(use[href*='add_to_favourites']) 是全球平台（www.ikea.com/{國家}/{語言}）
    // 卡片上的收藏鈕：按鈕本身的 class（plp-btn plp-btn--small plp-btn--icon-tertiary）跟
    // aria-label 文字（例如英國「Save ... to shopping list」、德國「... zum Merkzettel
    // hinzufügen」）兩地完全不同，唯一不隨語言變的是按鈕內部 SVG 用 <use> 引用的 sprite id
    // 「add_to_favourites」，在英國／德國兩個實測過的市場上逐字一致，見檔案最下面全球平台
    // 章節的完整說明。
    cardFavoriteButton: [
      ".card-favorites",
      ".wish-list-button__container",
      "[a11y-label*='wishlist']",
      ".inFavList",
      "wish-list-button",
      "button:has(use[href*='add_to_favourites'])",
      ".wc-addFavorites",
      ".wc-removeFavorites",
      "[data-action='favorites']",
      ".favourite-button-container",
      ".btn-favorite.addtofavorite",
      ".wishlist-button",
      ".add-to-wishlist",
      ".addToWishlist",
      "button[class*='wishlist' i]",
      "button[class*='favourite' i]",
      "button[class*='favorite' i]",
      "button[aria-label*='wishlist' i]"
    ], // [.card-favorites/.wish-list-button__container 實測(TW)，button:has(...) 實測(全球平台 UK/DE)，其餘見上方說明]
    cardName: [".itemName h6", ".itemTitle", ".itemName", ".name__container h2", ".product-name", ".product-title"], // [前四項實測；後兩項為自有網域市場]
    cardNameFallback: ["[class*='itemName']", "[class*='item-name']", "[class*='productName']", "[class*='product-name']", "h2", "h3", "h4", "h5", "h6"], // [推論]
    // 卡片上「GLOSTAD」（品牌詞）跟「雙人座沙發，Knisa 藍色」（中文描述）是兩個分開的
    // 元素，中文描述在這裡（舊系統 .itemFacts / 新系統 .facts），擷取時會接在品牌詞後面。
    cardFacts: [".itemDetails .itemFacts", ".itemFacts", ".product__description .facts", ".typography-label-m.typography-regular.facts", "[class*='facts']"], // [實測]
    cardLink: ["a.itemName", "a.d-block.w-100", ".name__container a.link", "a.product-image__container"], // [實測]
    cardImage: ["img"], // [實測；舊系統圖片可能用 lazySizes 延遲載入，見 imageUrlOf()]
    // 價格選擇器刻意不用 [class*='itemPrice'] 這種寬鬆寫法 —— 實測發現它會連
    // .itemPriceBox 這個「外層容器」都選到，裡面同時包著現在價、單位（例如「/44公尺」）
    // 跟劃線的舊價格，三組數字的文字被一起讀出來，再交給 parsePriceNumber 就串成一個
    // 完全錯誤的天文數字（例如 $69/44公尺、之前價格$79 被讀成 694479）。新系統同理，
    // <skapa-price> 也可能同時有現價跟劃線舊價，所以特別限定在 .unit-price__container
    // 裡面那個 <skapa-price>，不要抓到 .price-addons 裡的劃線舊價。
    cardOfferPrice: [".itemOfferPrice", ".itemLowerPrice", ".unit-price__container skapa-price"], // [實測]
    cardNormalPrice: [".itemNormalPrice"], // [實測]
    cardPriceFallback: [
      "[class*='OfferPrice']",
      "[class*='LowerPrice']",
      "[class*='NormalPrice']",
      "[class*='sale-price' i]",
      "[class*='special-price' i]",
      "skapa-price",
      "[itemprop='price']",
      ".product-price",
      ".price-box .price",
      ".price",
      "[class*='current-price']"
    ], // [前四項推論；後兩項為自有網域市場]

    // ---- 單一商品頁（PDP）----
    // .addFavorites 現在確認是真的：使用者回報「缺貨商品抓不到名稱/貨號」時貼出的實際 PDP
    // 原始碼裡看到了完整結構 <button class="addFavorites inFavList" data-action="favorites"
    // data-item="29618209" data-name="RISBYN/HAVSDJUP" data-price="739" ...>，不只 class
    // 得到驗證，還發現按鈕本身直接帶著 data-item／data-name／data-price 這三個屬性 ——
    // 這組資料不管商品缺不缺貨都在，比猜「這是不是商品頁」再去湊 JSON-LD/OG/DOM 可靠很多，
    // 見下面的 extractProductFromButtonData()。.wish-list-button__container 是從「其他相關
    // 產品」卡片上實測到的新系統收藏鈕，PDP 主要的收藏鈕很可能是同一套元件，一併加進來。
    // .pipf-favourite-button 是全球平台（www.ikea.com/{國家}/{語言}）商品頁的收藏鈕，
    // 用真實瀏覽器分別開了英國／德國兩個市場的商品頁實測確認，class 名稱逐字相同（"pipf"
    // 是 Product Info Page Frontend 的縮寫，跟卡片列表頁 "plp" 前綴是不同套元件）。
    // .product-favorite-button button 是 IKEA 中國（ikea.cn）PDP 的收藏鈕，用真實瀏覽器
    // 實測確認、且點擊測試過登出狀態下會被導去登入頁，見檔案最下面 IKEA 中國章節的說明。
    pdpFavoriteButton: [
      ".addFavorites",
      ".removeFavorites",
      ".wish-list-button__container",
      "[a11y-label*='wishlist']",
      ".inFavList",
      "wish-list-button",
      ".pipf-favourite-button",
      ".product-favorite-button button",
      ".wc-addFavorites",
      ".wc-removeFavorites",
      "[data-action='favorites']",
      ".favourite-button-container",
      ".btn-favorite.addtofavorite.productdetail",
      ".wishlist-button",
      ".add-to-wishlist",
      ".addToWishlist",
      "button[class*='wishlist' i]",
      "button[class*='favourite' i]",
      "button[class*='favorite' i]",
      "button[aria-label*='wishlist' i]"
    ], // [.addFavorites/.removeFavorites 實測，.wish-list-button__container 實測（來自卡片，PDP本身未直接驗證），.pipf-favourite-button 實測(全球平台 UK/DE)，.product-favorite-button button 實測(ikea.cn)，其餘見檔頭 TW/HK 共用選擇器說明]
    productTitle: [
      ".product-detail-information-box h1",
      "h1[data-testid='product-title']",
      "h1.product-title",
      "h1.itemTitle",
      ".product-detail h1",
      "main h1",
      "h1"
    ],
    // 商品名稱在頁面上常常只有品牌詞本身（例如「GULLVALLA」），完整描述（例如「三人座沙發，
    // Silkeryd 灰綠色」）是另一個獨立的元素 —— 借用卡片版型上實測到的 .itemFacts / .facts
    // class 猜測 PDP 用的也是同一套，抓到的話會接在品牌詞後面組成完整名稱，見 extractProduct()。
    productFacts: [".itemDetails .itemFacts", ".itemFacts", ".typography-label-m.typography-regular.facts", "[class*='facts']"], // [推論，PDP 未實測]
    price: [
      "[data-testid='product-price']",
      ".itemOfferPrice",
      ".itemLowerPrice",
      ".itemNormalPrice",
      ".unit-price__container skapa-price",
      "skapa-price",
      ".product-price-box",
      ".product-price",
      ".price-box .price",
      "[itemprop='price']",
      "meta[itemprop='price']",
      "[class*='current-price']"
    ],
    articleNumber: [
      "[data-testid='product-article-number']",
      ".product-article-number",
      "[data-article-number]",
      ".wc_product_identifier",
      ".product_identifier_js",
      ".product-identifier-value",
      ".product-detail-information-box .product-code"
    ],
    productImage: ["[data-testid='product-image'] img", ".product-image img", "#react-product-gallery img", ".product-gallery img"],

    // 只用來判斷「這是不是單一商品頁」，不會被拿去自動點擊（一鍵加入購物車功能已移除，
    // 詳見 README「已移除的功能」）
    addToCartTrigger: [
      "#add-to-cart-button-pill",
      ".addToCartText:not(.d-none)",
      ".shopping-cart-icon.addToCartText",
      ".product-detail-information-box .product-addtobasket"
    ] // [實測]
  };

  function firstMatch(selectors, root) {
    root = root || document;
    for (const sel of selectors) {
      try {
        const el = root.querySelector(sel);
        if (el) return el;
      } catch (e) {
        /* 忽略無效選擇器 */
      }
    }
    return null;
  }

  function textOf(el) {
    return el ? el.textContent.trim().replace(/\s+/g, " ") : "";
  }

  /**
   * 只取文字裡第一組金額，同時處理逗號／句點兩種小數與千分位格式：
   *   4.299₺ -> 4299、€59,99 -> 59.99、1,299.99 -> 1299.99、1.299,99 -> 1299.99。
   * IKEA 售價最多兩位小數，因此單一分隔符後有三位數時視為千分位；一或兩位視為小數。
   * 這個規則也避免把 "$69 / 44 公尺" 裡的單位數字或劃線舊價一起串進金額。
   */
  function parsePriceNumber(str) {
    if (!str) return null;
    const match = String(str).match(/\d(?:[\d\s.,]*\d)?/);
    if (!match) return null;
    let token = match[0].replace(/\s/g, "");
    const commaCount = (token.match(/,/g) || []).length;
    const dotCount = (token.match(/\./g) || []).length;

    if (commaCount && dotCount) {
      const decimalSeparator = token.lastIndexOf(",") > token.lastIndexOf(".") ? "," : ".";
      const thousandsSeparator = decimalSeparator === "," ? "." : ",";
      const decimalDigits = token.length - token.lastIndexOf(decimalSeparator) - 1;
      token = token.split(thousandsSeparator).join("");
      token = decimalDigits <= 2 ? token.replace(decimalSeparator, ".") : token.split(decimalSeparator).join("");
    } else if (commaCount || dotCount) {
      const separator = commaCount ? "," : ".";
      const parts = token.split(separator);
      const decimalDigits = parts[parts.length - 1].length;
      if (decimalDigits <= 2) {
        const decimalPart = parts.pop();
        token = `${parts.join("")}.${decimalPart}`;
      } else {
        token = parts.join("");
      }
    }

    const n = parseFloat(token);
    return isNaN(n) ? null : n;
  }

  function firstPositivePrice(values) {
    for (const value of values) {
      const price = typeof value === "number" ? value : parsePriceNumber(value);
      if (Number.isFinite(price) && price > 0) return price;
    }
    return null;
  }

  /**
   * 不同自有網域會把價格放在文字、data-*、microdata content 或自訂元件 value 裡。
   * 逐一讀取候選元素，不能只讀第一個 [data-price]：尺寸選項也可能帶 data-price，而值是
   * 加價差，不是卡片售價；因此先依「現價／優惠價」語意選擇器，再用一般 data-price 保底。
   */
  function priceFromElement(el) {
    if (!el) return null;
    const attributes = [
      "data-current-price",
      "data-sale-price",
      "data-sales-price",
      "data-offer-price",
      "data-product-price",
      "data-price",
      "content",
      "value"
    ];
    const values = attributes.map((name) => el.getAttribute?.(name));
    values.push(textOf(el));
    return firstPositivePrice(values);
  }

  function priceFromRoot(root, selectors) {
    if (!root) return null;
    // root 通常是整張卡片；它的完整文字可能先出現尺寸（例如 80x28x202），不能直接把
    // 第一組數字當價格。只有 root 自己明確帶價格 data/content/value 時才直接採用。
    const directPrice = firstPositivePrice([
      root.getAttribute?.("data-current-price"),
      root.getAttribute?.("data-sale-price"),
      root.getAttribute?.("data-sales-price"),
      root.getAttribute?.("data-offer-price"),
      root.getAttribute?.("data-product-price"),
      root.getAttribute?.("data-price"),
      root.getAttribute?.("content"),
      root.getAttribute?.("value")
    ]);
    if (directPrice) return directPrice;
    for (const selector of selectors || []) {
      let elements = [];
      try {
        elements = Array.from(root.querySelectorAll(selector));
      } catch (e) {
        /* 忽略無效選擇器 */
      }
      for (const el of elements) {
        const price = priceFromElement(el);
        if (price) return price;
      }
    }
    return null;
  }

  /** lazySizes 延遲載入圖片時，真正的圖片網址在 data-src，src 只是佔位圖 */
  function imageUrlOf(imgEl) {
    if (!imgEl) return "";
    return imgEl.getAttribute("data-src") || imgEl.getAttribute("data-srcset") || imgEl.getAttribute("src") || "";
  }

  /**
   * 貨號其實就藏在商品網址結尾：.../brimnes-art-90337700、.../saltsjobaden-spr-09627460
   * 這種 "-art-{8碼數字}" 或 "-spr-{8碼數字}" 的格式，不管是舊系統還是新系統的卡片、
   * 甚至完全找不到任何「貨號」DOM 元素時都能用，比在頁面上找特定 class 穩定很多。
   * 官網貨號視覺上是 3-3-2 分組加句點（例如 606.227.94），這裡照這個格式組回去。
   */
  function formatArticleNo(digits) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 8)}`;
  }

  function normalizeArticleNo(value) {
    if (!value) return "";
    const text = String(value).trim();
    if (/^\d{3}\.\d{3}\.\d{2}$/.test(text)) return text;
    const digits = text.replace(/\D/g, "");
    return /^\d{8}$/.test(digits) ? formatArticleNo(digits) : text;
  }

  function extractArticleNoFromUrl(url) {
    if (!url) return "";
    const match = url.match(/-(?:art|spr)-(\d{8})(?:[/?#]|$)/);
    if (!match) return "";
    return formatArticleNo(match[1]);
  }

  /**
   * 自有網域市場另有 /products/{slug}/{8碼}/、/p{8碼}、-{8碼} 等網址格式。
   * 先保留 TW/HK/PR/DO/IS 的 -art-/-spr- 精準規則，再依序嘗試其餘格式。
   */
  function extractArticleNoFromIndependentUrl(url) {
    const webrootArticleNo = extractArticleNoFromUrl(url);
    if (webrootArticleNo) return webrootArticleNo;
    if (!url) return "";
    const match = String(url).match(/(?:\/p|\/|[-_])([sS]?\d{8})(?:[/?#]|$)/);
    if (!match) return "";
    return formatArticleNo(match[1].replace(/^[sS]/, ""));
  }

  /**
   * og:title／JSON-LD 的名稱常常是整頁 <title> 那種 SEO 格式：「商品名稱 | IKEA 線上購物」
   * （TW）、「商品名稱 | IKEA 香港及澳門」（HK）。商品名稱本身不會真的含有直線符號「|」，
   * 抓到這個模式（直線後面接 IKEA 開頭的文字）就整段砍掉 —— 不用管兩地字樣不一樣，也不用
   * 猜以後會不會冒出第三種市場字樣，反正规则是「| IKEA ...」就一律視為網站字樣，不是商品名稱
   * 的一部分。沒有這個模式的名稱（多數卡片擷取到的名稱）原封不動，不會被誤砍。
   *
   * 全球平台（www.ikea.com/{國家}/{語言}）實測是用破折號、不是直線符號：og:title 長得像
   * 「BILLY bookcase white, 80x28x202 cm  - IKEA UK」「BILLY Bücherregal, weiß, 80x28x202 cm
   * - IKEA Deutschland」，英國、德國兩個語言完全不同的市場都驗證過同一種「 - IKEA {國家}」
   * 格式。分隔符號改成同時比對直線／連字號／en dash／em dash，商品名稱本身不會剛好在結尾
   * 用這些符號接一段以 IKEA 開頭的文字，不會誤砍到真正的商品名稱。
   */
  function stripSiteTitleSuffix(name) {
    if (!name) return name;
    return name.replace(/\s*[-–—|]\s*IKEA[^-–—|]*$/i, "").trim();
  }

  /**
   * 部分商品頁在真正商品資料完成渲染前，會先出現「商品資訊」這種區塊標題。它不是商品名；
   * 若先把這個暫時文字交給浮動加入按鈕，使用者就會把通用標題存進清單。
   */
  function isGenericProductName(name) {
    const normalized = String(name || "")
      .normalize("NFKC")
      .trim()
      .toLocaleLowerCase("tr-TR");
    return normalized === "ürün bilgileri" || normalized === "product information" || normalized === "product details";
  }

  function cleanProductNameSpacing(name) {
    return String(name || "")
      .replace(/\s+([,;:])/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
  }

  // ---------------------------------------------------------------------
  // 商品清單卡片（PLP / 首頁輪播 / 搜尋結果）
  // ---------------------------------------------------------------------

  /**
   * 先試實測過的 .card.itemBlock／.itemBlock；找不到時（例如搜尋結果頁、「常搭配購買」
   * 這類推薦商品輪播，可能用了不同的 Vue 元件、不同的 class 名稱，甚至巢狀層數更深），
   * 改成從愛心按鈕往上逐層找，找到第一個「同時包含商品名稱與價格」的共同祖先容器。
   * 層數上限拉到 20 層，因為輪播元件常常比一般卡片多包好幾層 slide/track 容器。
   */
  function findCardContainer(favoriteButtonEl) {
    const known = favoriteButtonEl.closest(DOM_SELECTORS.cardRoot.join(","));
    if (known) return known;

    let el = favoriteButtonEl.parentElement;
    for (let i = 0; i < 20 && el && el !== document.body; i++) {
      const hasName = firstMatch(DOM_SELECTORS.cardName, el) || firstMatch(DOM_SELECTORS.cardNameFallback, el);
      const hasPrice =
        firstMatch(DOM_SELECTORS.cardOfferPrice, el) ||
        firstMatch(DOM_SELECTORS.cardNormalPrice, el) ||
        firstMatch(DOM_SELECTORS.cardPriceFallback, el);
      if (hasName && hasPrice) return el;
      el = el.parentElement;
    }
    return null;
  }

  function extractCardProduct(favoriteButtonEl) {
    const card = findCardContainer(favoriteButtonEl);
    if (!card) {
      // 除錯用：在 DevTools Console 裡這行會印出一個可以展開/檢查的真實 DOM 節點，
      // 遇到抓不到的版型時，把這個節點展開、右鍵「Copy > Copy outerHTML」回報，
      // 比純文字描述更快定位問題。
      console.warn("[IKEA 採購清單] 往上找了 20 層都找不到同時包含名稱與價格的容器，按鈕元素：", favoriteButtonEl);
      return null;
    }
    const nameEl = firstMatch(DOM_SELECTORS.cardName, card) || firstMatch(DOM_SELECTORS.cardNameFallback, card);
    const linkEl = firstMatch(DOM_SELECTORS.cardLink, card) || nameEl?.closest?.("a") || card.querySelector("a[href]");
    const imgEl = firstMatch(DOM_SELECTORS.cardImage, card);
    const offerEl = firstMatch(DOM_SELECTORS.cardOfferPrice, card) || firstMatch(DOM_SELECTORS.cardPriceFallback, card);
    const normalEl = firstMatch(DOM_SELECTORS.cardNormalPrice, card);
    let name = stripSiteTitleSuffix(textOf(nameEl));
    if (!name) {
      console.warn("[IKEA 採購清單] 找到容器了，但抓不到商品名稱文字，容器節點：", card);
      return null;
    }
    // 品牌詞（GLOSTAD）跟中文描述（雙人座沙發，Knisa 藍色）在卡片上是兩個分開的元素，
    // 只存品牌詞的話清單裡會看不出是什麼商品 —— 找得到描述就接在後面組成完整名稱。
    const facts = textOf(firstMatch(DOM_SELECTORS.cardFacts, card));
    // 「已經包含」的比對要不分大小寫：官網自己的名稱字串跟卡片上獨立的 facts 元素，
    // 同一段描述有時候大小寫會不一樣（例如 "LED" vs "Led"），純字串 includes() 判斷
    // 不出來，會把同一段描述重複接兩次（STOFTMOLN 這個商品就是這樣被使用者抓到的）。
    if (facts && !name.toLowerCase().includes(facts.toLowerCase())) name = `${name}，${facts}`;

    const price = parsePriceNumber(textOf(offerEl)) || parsePriceNumber(textOf(normalEl)) || 0;
    // 缺貨商品的卡片，官網有時候不會渲染一顆正常的 <a href> 連結（點卡片本身沒有可點的
    // 商品頁連結），這種情況下 linkEl 會是 null，也找不到 -art-/-spr- 網址可以解析貨號。
    // 除了正常的 <a href>，也試著找常見的「非 <a> 但用 data 屬性存連結」的寫法（JS 路由
    // 卡片常見的做法），儘量多一個機會拿到貨號。
    let url = linkEl ? linkEl.getAttribute("href") || "" : "";
    if (!url) {
      const dataLinkEl = card.querySelector("[data-href],[data-url],[data-link],[data-product-url]");
      if (dataLinkEl) {
        url =
          dataLinkEl.getAttribute("data-href") ||
          dataLinkEl.getAttribute("data-url") ||
          dataLinkEl.getAttribute("data-link") ||
          dataLinkEl.getAttribute("data-product-url") ||
          "";
      }
    }
    if (url && !/^https?:\/\//.test(url)) url = new URL(url, location.origin).href;
    const finalUrl = url || location.href;
    // 商品清單／輪播卡片上不會顯示貨號文字，但網址裡藏著，見 extractArticleNoFromUrl()
    const articleNo = extractArticleNoFromUrl(finalUrl);
    if (!articleNo) {
      // 除錯用：貨號抓不到最常見的原因是這張卡片根本沒有可用的商品連結（例如缺貨商品），
      // 印出卡片節點方便直接在 DevTools 展開檢查，比純文字描述更快定位問題。
      console.warn("[IKEA 採購清單] 抓到名稱/價格，但這張卡片沒有找到含貨號格式的連結，貨號會是空的。卡片節點：", card, "目前找到的網址：", finalUrl);
    }
    return { name, price, image: imageUrlOf(imgEl), articleNo, url: finalUrl };
  }

  // ---------------------------------------------------------------------
  // 單一商品頁（PDP）：JSON-LD -> Open Graph -> DOM 三層備援
  // ---------------------------------------------------------------------

  /**
   * 大多數市場的 offers 是單一 Offer（或 Offer 陣列），直接有 .price；但用真實瀏覽器開
   * 韓國商品頁實測發現，同一顆商品的 JSON-LD 用的是 AggregateOffer（一個賣場，但結構套了
   * "聚合" 格式：本身沒有 .price，只有 highPrice/lowPrice 兩個範圍欄位，加一個巢狀的
   * offers 陣列，實際的 Offer.price 藏在裡面），原本直接讀 offers.price 會是 undefined，
   * 整顆商品加入清單後金額顯示 0。依序試三種可能位置：單一 Offer 的 .price（英國/德國
   * 這種一般格式）→ AggregateOffer 的 .lowPrice（跟卡片上顯示的價格一致）→ 巢狀 offers
   * 陣列裡第一筆 Offer 的 .price（保底）。
   */
  function extractOfferPrice(offersNode) {
    if (offersNode === undefined || offersNode === null) return null;
    if (typeof offersNode !== "object") return firstPositivePrice([offersNode]);
    if (Array.isArray(offersNode)) {
      for (const offer of offersNode) {
        const price = extractOfferPrice(offer);
        if (price) return price;
      }
      return null;
    }

    const directPrice = firstPositivePrice([
      offersNode.price,
      offersNode.lowPrice,
      offersNode.currentPrice,
      offersNode.salePrice,
      offersNode.priceValue,
      offersNode.value,
      offersNode.minPrice,
      offersNode.highPrice
    ]);
    if (directPrice) return directPrice;

    for (const nested of [offersNode.priceSpecification, offersNode.offers]) {
      const price = extractOfferPrice(nested);
      if (price) return price;
    }
    return null;
  }

  /**
   * JSON-LD 的 image 欄位不保證是純字串網址：實測英國 PDP（BILLY 書櫃）發現這裡是一個
   * schema.org ImageObject（{"@type":"ImageObject","contentUrl":"https://...","height":
   * "2000px","width":"2000px"}），不是字串。原本 `node.image || null` 沒有防到這個形狀，
   * 會把整個物件塞進 product.image，後續存進 chrome.storage.local 雖然不會壞（結構化
   * 複製沒問題），但拿去當 <img src> 用一定是錯的。這裡統一轉成字串網址：本身是字串
   * 就直接用，是陣列就取第一個再遞迴處理，是物件就試 .url／.contentUrl 這兩個
   * ImageObject 常見欄位，其餘情況一律回傳 null（不硬湊一個可能是錯的字串）。
   */
  function imageUrlFromJsonLd(image) {
    if (!image) return null;
    if (typeof image === "string") return image;
    if (Array.isArray(image)) return imageUrlFromJsonLd(image[0]);
    if (typeof image === "object") return image.url || image.contentUrl || null;
    return null;
  }

  function readJsonLdProduct() {
    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    for (const script of scripts) {
      try {
        const data = JSON.parse(script.textContent);
        const candidates = Array.isArray(data) ? data : [data, ...(data["@graph"] || [])];
        for (const node of candidates) {
          if (!node) continue;
          const type = node["@type"];
          const isProduct = type === "Product" || (Array.isArray(type) && type.includes("Product"));
          if (!isProduct) continue;
          return {
            name: node.name || null,
            image: imageUrlFromJsonLd(node.image),
            price: extractOfferPrice(node.offers),
            articleNo: normalizeArticleNo(node.sku || node.mpn || "") || null
          };
        }
      } catch (e) {
        /* 忽略解析失敗的 JSON-LD 區塊 */
      }
    }
    return null;
  }

  function readOpenGraphProduct() {
    const get = (name) => {
      const el = document.querySelector(`meta[property='${name}']`) || document.querySelector(`meta[name='${name}']`);
      return el ? el.getAttribute("content") : null;
    };
    const title = get("og:title");
    const image = get("og:image");
    const price = get("product:price:amount") || get("og:price:amount");
    if (!title && !image && !price) return null;
    return { name: title, image, price: parsePriceNumber(price), articleNo: null };
  }

  function readDomProduct() {
    const nameEl = firstMatch(DOM_SELECTORS.productTitle);
    const priceEl = firstMatch(DOM_SELECTORS.price);
    const articleEl = firstMatch(DOM_SELECTORS.articleNumber);
    const imgEl = firstMatch(DOM_SELECTORS.productImage);
    return {
      name: textOf(nameEl) || null,
      image: imgEl ? imageUrlOf(imgEl) : null,
      price:
        priceFromElement(priceEl) ||
        priceFromRoot(document, [
          "meta[itemprop='price']",
          "meta[property='product:price:amount']",
          "[itemprop='price']",
          "[data-testid='product-price']",
          ".product-price-box .price",
          ".product-price"
        ]),
      articleNo: normalizeArticleNo(textOf(articleEl)) || null
    };
  }

  /**
   * 缺貨商品的 PDP 有兩個地方會失效：(1) JSON-LD 的 Product/價格資訊常常缺貨時就不生成，
   * (2) isProductPage() 原本用「有沒有加入購物車按鈕」判斷是不是商品頁，缺貨時加入購物車
   * 按鈕會整個被換成「到貨通知我」（.notifyStock），導致 isProductPage() 誤判成「不是
   * 商品頁」，連 extractProduct() 都不會被呼叫，直接掉進卡片擷取邏輯（找不到卡片容器，
   * 整個抓取失敗）。但 .addFavorites 收藏按鈕本身──不管缺不缺貨都在──直接帶著
   * data-item（貨號數字，未格式化）／data-name（品牌詞，例如 "RISBYN/HAVSDJUP"）／
   * data-price（純數字價格）這三個屬性，缺貨時 data-price 可能是最後一次還在賣時的價格
   * （非即時），但貨號和名稱不受影響。這條路徑直接讀被點擊的按鈕本身，完全不需要猜「這是
   * 不是商品頁」，也不管缺不缺貨，比原本 JSON-LD/OG/DOM 三層擷取更可靠，優先試這個。
   *
   * 實測 NATTJASMIN 床包（.../nattjasmin-art-00442673）才發現：data-item 這個屬性本身
   * 存的是「去掉前導 0」的數字（"442673"，只有 6 碼），但網址跟 JSON-LD 的 sku 都是
   * 完整 8 碼「00442673」（格式化後 004.426.73）。原本直接驗證 itemId 是不是 8 碼數字，
   * 6 碼的 itemId 驗證失敗，貨號整個變空白——即使名稱、價格都正確抓到。因為這條路徑
   * 優先於 extractProduct() 的網址貨號備援，貨號沒有機會用別的方式救回來。改成先補零到
   * 8 碼再驗證/格式化，跟 JSON-LD sku 的實際值一致。
   */
  function extractProductFromButtonData(btn) {
    const itemId = btn.getAttribute("data-item");
    if (!itemId) return null;
    let name = stripSiteTitleSuffix(btn.getAttribute("data-name") || "");
    if (!name) return null;
    const facts = textOf(firstMatch(DOM_SELECTORS.productFacts));
    if (facts && !name.toLowerCase().includes(facts.toLowerCase())) name = `${name}，${facts}`;
    const price = parsePriceNumber(btn.getAttribute("data-price")) || 0;
    const paddedItemId = itemId.replace(/\D/g, "").padStart(8, "0");
    const articleNo = /^\d{8}$/.test(paddedItemId) ? formatArticleNo(paddedItemId) : "";
    const imgEl = firstMatch(DOM_SELECTORS.productImage);
    return { name, image: imgEl ? imageUrlOf(imgEl) : "", price, articleNo, url: location.href.split("?")[0] };
  }

  function extractProduct() {
    const sources = [readJsonLdProduct(), readOpenGraphProduct(), readDomProduct()].filter(Boolean);
    const merged = { name: null, image: null, price: null, articleNo: null };
    for (const key of Object.keys(merged)) {
      if (key === "price") {
        // 某些站點會保留一個值為 0 的 JSON-LD/OG 價格，但畫面 DOM 已經有正確售價。
        // 0 代表無效備援值，不應阻止後面的正數來源被採用。
        merged.price = firstPositivePrice(sources.map((src) => src.price));
        continue;
      }
      for (const src of sources) {
        if (src[key] !== null && src[key] !== undefined && src[key] !== "") {
          merged[key] = src[key];
          break;
        }
      }
    }
    if (!merged.name) return null;

    // og:title／JSON-LD 名稱常常帶「| IKEA 線上購物」「| IKEA 香港及澳門」這種網站字樣，
    // 先砍掉再做後面的描述合併判斷，不然合併判斷可能會被那段字樣干擾。
    let name = cleanProductNameSpacing(stripSiteTitleSuffix(merged.name));

    // 土耳其 PDP 的可見商品標題位於 .product-detail-information-box h1，例如：
    // 「BILLY kitaplık, beyaz, 80x28x202 cm」。同頁另有一個 .product-title 區塊，其文字
    // 是「Ürün Bilgileri」（商品資訊）；SPA 載入時序不同時，後者可能比 JSON-LD 更早出現。
    // 只在土耳其站用明確的商品資訊容器覆蓋名稱，並拒收通用區塊標題。
    if (location.hostname.endsWith("ikea.com.tr")) {
      const turkishVisibleName = cleanProductNameSpacing(textOf(document.querySelector(".product-detail-information-box h1")));
      if (turkishVisibleName && !isGenericProductName(turkishVisibleName)) name = turkishVisibleName;
    }

    if (isGenericProductName(name)) {
      const domName = cleanProductNameSpacing(textOf(firstMatch(DOM_SELECTORS.productTitle)));
      if (domName && !isGenericProductName(domName)) name = domName;
    }
    // 真正名稱還沒渲染完成時先回傳 null，讓既有的每 3 秒輪詢稍後重試；不要把通用標題
    // 當成一個看似有效的商品，否則使用者來得及在下一次輪詢前把錯誤資料存進清單。
    if (!name || isGenericProductName(name)) return null;

    // 不管名稱是從哪個來源抓到的，如果頁面上另外找得到描述文字（例如「三人座沙發，
    // Silkeryd 灰綠色」），就接在後面組成完整名稱，避免清單裡只顯示光禿禿的品牌詞。
    const facts = textOf(firstMatch(DOM_SELECTORS.productFacts));
    // 同一段描述文字在 og:title/JSON-LD 名稱裡跟獨立的 facts 元素裡，大小寫可能不一致
    // （例如 "LED" vs "Led"），比對要不分大小寫，不然會誤判成「還沒包含」重複接兩次。
    if (facts && !name.toLowerCase().includes(facts.toLowerCase())) name = `${name}，${facts}`;

    const pageUrl = location.href.split("?")[0];
    // JSON-LD 的 sku／頁面上的貨號元素都可能抓不到或改版失效，網址裡的 -art-/-spr- 編號
    // 是最後一道防線，見 extractArticleNoFromUrl()
    return {
      name,
      image: merged.image || "",
      price: merged.price || 0,
      articleNo: normalizeArticleNo(merged.articleNo) || extractArticleNoFromIndependentUrl(pageUrl),
      url: pageUrl
    };
  }

  const INDEPENDENT_MARKET_HOSTS = ["ikea.pr", "ikea.com.do", "ikea.gr", "ikea.is", "ikea.bg", "ikea.com.tr", "ikea.com.cy"];

  const INDEPENDENT_CARD_ROOT_SELECTORS = [
    ...DOM_SELECTORS.cardRoot,
    ".card.px-0.border-0",
    ".productBox",
    ".product-card",
    ".product-item",
    "[data-product-id]",
    "[data-product-number]"
  ];

  function isIndependentMarketPage() {
    const host = location.hostname;
    return INDEPENDENT_MARKET_HOSTS.some((domain) => host === domain || host.endsWith(`.${domain}`));
  }

  function isIndependentProductPath(url) {
    if (!isIndependentMarketPage()) return false;
    const parsed = new URL(url || location.href, location.href);
    const path = parsed.pathname;
    if (/(?:^|\/)pd\//i.test(path) && /-(?:art|spr)-\d{8}(?:\/|$)/i.test(path)) return true;
    if (/-(?:art|spr)-\d{8}(?:\/|$)/i.test(path)) return true;
    if (/\/products?\/.*\/\d{8}\/?$/i.test(path)) return true;
    if (/\/p\d{8}\/?$/i.test(path)) return true;
    // 土耳其正式商品網址不是只有短網址 /p00263850，也常用
    // /urun/billy-beyaz-...-00263850。先前漏掉 /urun/，導致主收藏鈕被當成推薦卡片處理。
    if (/\/urun\/.*-\d{8}\/?$/i.test(path)) return true;
    if (/\/product\/.*-\d{8}\/?$/i.test(path)) return true;
    return false;
  }

  function isProductPage() {
    if (readJsonLdProduct()) return true;
    if (firstMatch(DOM_SELECTORS.addToCartTrigger)) return true;
    if (isIndependentProductPath()) {
      const og = readOpenGraphProduct();
      if (og && og.name) return true;
      if (firstMatch(DOM_SELECTORS.productTitle)) return true;
    }
    return false;
  }

  function independentArticleDigitsFromButton(btn) {
    const raw =
      btn.getAttribute("data-product-number") ||
      btn.getAttribute("data-product-id") ||
      btn.getAttribute("data-code") ||
      btn.getAttribute("data-item") ||
      btn.getAttribute("data-sku") ||
      "";
    const digits = String(raw).replace(/\D/g, "");
    return digits && digits.length <= 8 ? digits.padStart(8, "0") : "";
  }

  function independentArticleDigitsFromUrl(url) {
    return extractArticleNoFromIndependentUrl(url).replace(/\D/g, "");
  }

  function independentProductLink(root, targetDigits) {
    const links = Array.from(root.querySelectorAll("a[href]"));
    if (targetDigits) {
      return links.find((link) => independentArticleDigitsFromUrl(link.getAttribute("href") || "") === targetDigits) || null;
    }
    const productLinks = links.filter((link) => independentArticleDigitsFromUrl(link.getAttribute("href") || ""));
    const uniqueArticles = new Set(productLinks.map((link) => independentArticleDigitsFromUrl(link.getAttribute("href") || "")));
    return uniqueArticles.size === 1 ? productLinks[0] : null;
  }

  function isIndependentPdpButton(btn) {
    if (!isIndependentProductPath(location.href)) return false;
    const pageDigits = independentArticleDigitsFromUrl(location.href);
    const buttonDigits = independentArticleDigitsFromButton(btn);
    if (pageDigits && buttonDigits) return pageDigits === buttonDigits;
    return btn.matches("[data-is-pip='true'],.productdetail,.auto_pip_favorite,.ecom_atf");
  }

  function findIndependentCardContainer(favoriteButtonEl) {
    const targetDigits = independentArticleDigitsFromButton(favoriteButtonEl);
    const known = favoriteButtonEl.closest(INDEPENDENT_CARD_ROOT_SELECTORS.join(","));
    if (known && independentProductLink(known, targetDigits)) return known;

    let el = favoriteButtonEl.parentElement;
    for (let i = 0; i < 16 && el && el !== document.body; i++) {
      if (independentProductLink(el, targetDigits)) return el;
      el = el.parentElement;
    }
    return null;
  }

  /**
   * 自有網域市場的卡片版型不完全相同，但都能從「最近的商品容器 + 含貨號的連結」取得
   * 穩定識別資料；名稱、價格與圖片則依 data 屬性、語意 class、標題／圖片 alt 逐層備援。
   */
  function extractIndependentCardProduct(favoriteButtonEl) {
    const card = findIndependentCardContainer(favoriteButtonEl);
    if (!card) return null;

    const targetDigits = independentArticleDigitsFromButton(favoriteButtonEl);
    const linkEl = independentProductLink(card, targetDigits);
    let url = linkEl ? linkEl.getAttribute("href") || "" : "";
    if (url && !/^https?:\/\//i.test(url)) url = new URL(url, location.origin).href;
    const finalUrl = url || location.href;

    const nameEl = firstMatch(DOM_SELECTORS.cardName, card) || firstMatch(DOM_SELECTORS.cardNameFallback, card);
    const imgEl = firstMatch(DOM_SELECTORS.cardImage, card);
    let name = stripSiteTitleSuffix(
      card.getAttribute("data-product-name") ||
        card.getAttribute("data-name") ||
        favoriteButtonEl.getAttribute("data-title") ||
        textOf(nameEl) ||
        (imgEl ? imgEl.getAttribute("alt") || "" : "")
    );
    if (!name) return null;
    const facts = textOf(firstMatch(DOM_SELECTORS.cardFacts, card));
    if (facts && !name.toLowerCase().includes(facts.toLowerCase())) name = `${name}, ${facts}`;

    const price =
      priceFromRoot(favoriteButtonEl, []) ||
      priceFromRoot(card, [
        ...DOM_SELECTORS.cardOfferPrice,
        ...DOM_SELECTORS.cardNormalPrice,
        ...DOM_SELECTORS.cardPriceFallback,
        "meta[itemprop='price']",
        "[data-current-price]",
        "[data-sale-price]",
        "[data-product-price]",
        "[data-price]"
      ]) ||
      0;
    const rawArticleNo =
      card.getAttribute("data-product-number") ||
      card.getAttribute("data-product-id") ||
      favoriteButtonEl.getAttribute("data-code") ||
      favoriteButtonEl.getAttribute("data-item") ||
      "";
    const articleNo = normalizeArticleNo(rawArticleNo) || extractArticleNoFromIndependentUrl(finalUrl);
    return { name, price, image: imageUrlOf(imgEl), articleNo, url: finalUrl };
  }

  function extractIndependentFavorite(btn) {
    if (isIndependentPdpButton(btn)) return extractProduct();
    const cardProduct = extractIndependentCardProduct(btn);
    if (cardProduct) return cardProduct;
    return isProductPage() ? extractProduct() : null;
  }

  // ---------------------------------------------------------------------
  // 全球平台（www.ikea.com/{國家}/{語言}，涵蓋約 45 個市場，跟 TW/HK 是完全不同的系統）
  // ---------------------------------------------------------------------
  //
  // 用真實瀏覽器分別開了英國（/gb/en/）跟德國（/de/de/）兩個語言完全不同的市場實測，
  // 確認這套系統的 class 名稱／data 屬性／JSON-LD 結構在不同語言市場上逐字一致（技術性
  // 命名不會隨介面語言翻譯），跟 TW/HK 那套 dairyfarm webroot 平台完全是兩回事：
  //   - 商品頁收藏鈕：.pipf-favourite-button（"pipf" = Product Info Page Frontend）
  //   - 卡片收藏鈕：藏在按鈕內部的 SVG <use href="#plp-add_to_favourites-">，按鈕本身的
  //     class／aria-label 文字反而會隨語言變動，不能拿來當選擇器（"plp" = Product List Page）
  //   - 卡片容器：data-testid 有不只一種寫法，搜尋結果／一般列表頁是 plp-product-card，
  //     PDP 頁下方「相關產品」這類推薦輪播（rr-pip 元件）是 listing-product-card，用
  //     [data-testid$='-product-card'] 兩種都收，本身直接帶 data-product-number／
  //     data-price／data-currency／data-product-name 這幾個乾淨的屬性，不用像 TW/HK
  //     卡片那樣往上層層找容器、猜品牌詞跟描述文字合併
  //   - 商品頁的 JSON-LD Product 結構標準：name／sku（已經是 002.638.50 這種格式，不需要
  //     再用 formatArticleNo 轉換）／offers，沿用既有的 readJsonLdProduct()／
  //     readOpenGraphProduct() 就能用；但 offers 的形狀不只一種——英國/德國實測是單一
  //     Offer（直接有 .price），韓國實測是 AggregateOffer（沒有 .price，只有 highPrice/
  //     lowPrice + 巢狀 offers 陣列），extractOfferPrice() 依序試三種可能位置
  //   - 網址貨號格式是「-{8碼數字}/」結尾，跟 TW/HK 的 "-art-"/"-spr-" 中綴不一樣；組合／
  //     可客製商品（對應 TW/HK 的 "-spr-" 分類）貨號前面會多一個 "s"（.../billy-oxberg-
  //     bookcase-with-doors-s29483639/），韓國搜尋結果實測 22 筆裡有 14 筆是這種，
  //     data-product-number 屬性上也一樣帶 "s" 前綴，兩處都要先去掉 "s" 再驗證/格式化
  //   - 親自點擊測試過：沒登入也能直接加入收藏（按鈕狀態立刻從「加入」變成「移除」，
  //     網址完全沒有跳轉去登入頁），跟 TW/HK 需要繞過登入導轉的情況不同。但為了讓使用者
  //     體驗跨市場一致（攔截後開我們自己的空間選擇彈窗，可以馬上分類/計價），還是採用
  //     同一套攔截架構，不因為「這裡不需要繞登入」就改變行為。
  //   - 已知限制：45 個市場裡只實測過英國、德國、韓國三個，其餘市場理論上是同一套平台但
  //     沒有逐一開過驗證。印尼（ikea.co.id）依使用者確認跟 TW/HK 是同一套系統。希臘、冰島、
  //     保加利亞、土耳其、賽普勒斯、波多黎各、多明尼加已改走下方「自有網域市場」的通用
  //     商品頁／卡片備援；西班牙離島站仍未驗證，也尚未加入 manifest。

  function isGlobalPlatformPage() {
    return location.hostname === "www.ikea.com";
  }

  /**
   * 全球平台的商品網址結尾是「-{8碼數字}/」，例如 .../billy-bookcase-white-00263850/，
   * 沒有 TW/HK 的 "-art-"/"-spr-" 中綴。組合／可客製商品（例如韓國搜尋結果裡 BILLY/OXBERG
   * 系列，實測 22 筆結果裡有 14 筆是這種）貨號前面會多一個 "s"（.../billy-oxberg-bookcase-
   * with-doors-s29483639/），對應 TW/HK 那套的 "-spr-" 分類，這裡一併允許可有可無的 s 前綴。
   */
  function extractArticleNoFromGlobalUrl(url) {
    if (!url) return "";
    const match = url.match(/-[sS]?(\d{8})\/?(?:[?#]|$)/);
    if (!match) return "";
    return formatArticleNo(match[1]);
  }

  /**
   * 卡片容器的 data-testid 不是只有一種：搜尋結果／一般商品列表頁是 plp-product-card，
   * 但商品頁下方「相關產品」這類推薦輪播（rr-pip 元件）用的是 listing-product-card ——
   * 用真實瀏覽器實測英國 PDP 的推薦輪播才發現這個差異，原本寫死比對 plp-product-card
   * 會直接抓不到卡片容器，導致點推薦卡片的收藏鈕時 fallback 去讀「整個 PDP 頁面自己的
   * JSON-LD」，加入的是頁面主商品而不是卡片上真正要收藏的那個商品。兩種容器的 data 屬性
   * 命名完全一樣（data-product-number／data-price／data-product-name），只有 testid
   * 尾巴的字不同，改用 [data-testid$='-product-card'] 涵蓋任何「XXX-product-card」命名。
   *
   * 品牌詞（data-product-name，例如 "BILLY"）跟描述文字（[class*='price-module__
   * description']，例如 "Bookcase, white, 80x28x202 cm"）還是分開兩個來源，一樣要合併
   * 才看得出是什麼商品。
   */
  function extractGlobalCardProduct(favoriteButtonEl) {
    const card = favoriteButtonEl.closest("[data-testid$='-product-card']");
    if (!card) return null;
    let name = stripSiteTitleSuffix(card.getAttribute("data-product-name") || "");
    if (!name) {
      console.warn("[IKEA 採購清單] 全球平台卡片抓不到品牌詞（data-product-name），卡片節點：", card);
      return null;
    }
    const facts = textOf(card.querySelector("[class*='price-module__description']"));
    if (facts && !name.toLowerCase().includes(facts.toLowerCase())) name = `${name}, ${facts}`;

    const linkEl = card.querySelector("a[href*='/p/']");
    let url = linkEl ? linkEl.getAttribute("href") || "" : "";
    if (url && !/^https?:\/\//.test(url)) url = new URL(url, location.origin).href;
    const finalUrl = url || location.href;

    // data-product-number 跟網址一樣可能帶 "s" 前綴（組合／可客製商品），先去掉再驗證是不是
    // 8 碼數字，兩邊用同一套判斷邏輯，見 extractArticleNoFromGlobalUrl() 的註解。
    const rawArticleNo = (card.getAttribute("data-product-number") || "").replace(/^[sS]/, "");
    const articleNo = /^\d{8}$/.test(rawArticleNo) ? formatArticleNo(rawArticleNo) : extractArticleNoFromGlobalUrl(finalUrl);
    const price = parsePriceNumber(card.getAttribute("data-price")) || 0;
    const imgEl = card.querySelector("img");
    return { name, price, image: imgEl ? imageUrlOf(imgEl) : "", articleNo, url: finalUrl };
  }

  /**
   * 商品頁沿用既有的 readJsonLdProduct()／readOpenGraphProduct()——全球平台的 JSON-LD
   * 結構本身就是標準 schema.org Product，sku 已經是格式化好的貨號（例如 002.638.50），
   * 不需要再用 formatArticleNo 轉換；抓不到 sku 時才退回用網址反解。
   */
  function extractGlobalProduct() {
    const sources = [readJsonLdProduct(), readOpenGraphProduct()].filter(Boolean);
    const merged = { name: null, image: null, price: null, articleNo: null };
    for (const key of Object.keys(merged)) {
      if (key === "price") {
        merged.price = firstPositivePrice(sources.map((src) => src.price));
        continue;
      }
      for (const src of sources) {
        if (src[key] !== null && src[key] !== undefined && src[key] !== "") {
          merged[key] = src[key];
          break;
        }
      }
    }
    if (!merged.name) return null;
    const pageUrl = location.href.split("?")[0];
    return {
      name: stripSiteTitleSuffix(merged.name),
      image: merged.image || "",
      price: merged.price || 0,
      articleNo: merged.articleNo || extractArticleNoFromGlobalUrl(pageUrl),
      url: pageUrl
    };
  }

  /** 點擊到的是商品頁本身的收藏鈕（.pipf-favourite-button）就整頁擷取，否則當卡片處理。 */
  function extractGlobalFavorite(btn) {
    if (btn.matches(".pipf-favourite-button")) return extractGlobalProduct();
    return extractGlobalCardProduct(btn) || extractGlobalProduct();
  }

  // ---------------------------------------------------------------------
  // IKEA Planner（planner.ikea.com.tw／.hk，設計組合，例如 BILLY 系統櫃規劃）
  // ---------------------------------------------------------------------
  //
  // 這是完全不同的重量級 3D 應用（下載主程式檔案確認是用 Babylon.js WebGL 引擎蓋的），
  // 跟主站不是同一套系統，畫面主要靠 WebGL 畫，不是一般 DOM，也沒有找到可靠的原生
  // 「加入收藏」按鈕可以攔截。反查過它的 JS bundle：
  //   - 找到一個內部的 dexf API，可以用設計代碼換回完整零件清單（品號＋數量），
  //     但那組 API 需要一組寫死在程式碼裡的私有 API key，沒有真實瀏覽器可以驗證
  //     呼叫方式會不會被擋、金鑰會不會過期，所以沒有直接串接。
  //   - 確認 document.title 會被這個 app 動態更新（用類似 react-helmet 的機制），
  //     比亂猜 DOM 選擇器可靠，所以名稱優先用它。
  // 金額沒辦法自動抓，固定回傳 0，讓使用者加入清單後自己點金額手動輸入
  // （面板的金額欄位支援點擊編輯）。

  function isPlannerPage() {
    return location.hostname.includes("planner.ikea.com");
  }

  /**
   * 從實際拿到的 Planner 頁面 HTML 才發現：畫面上方 header（`[data-testid="header-total-price"]`）
   * 和「設計總覽」摘要畫面（`[data-testid="summary-page"]`）都帶著一個 data-shoppingitems／
   * data-summary-shoppingitems attribute，內容是這個設計目前包含的品項 JSON，例如：
   * `[{"id":"00477356","type":"ART","quantity":2},{"id":"80477338","type":"ART","quantity":1}]`。
   * 這兩顆 div 本身是一般的 React 渲染 light DOM（不是包在 Web Component 的 shadow root
   * 裡面），可以直接 querySelector 讀到，不需要理解 Babylon.js 場景或呼叫任何 API。
   * 用來把品項數量算進去，讓加入清單的名稱看得出這個設計包含幾件商品，不是只顯示一顆
   * 沒有內容的「設計組合」。單一品項的價格/名稱仍然拿不到，這裡只算得出總件數。
   */
  function countPlannerParts() {
    const el = document.querySelector("[data-shoppingitems], [data-summary-shoppingitems]");
    if (!el) return null;
    const raw = el.getAttribute("data-shoppingitems") || el.getAttribute("data-summary-shoppingitems");
    if (!raw) return null;
    try {
      const items = JSON.parse(raw);
      if (!Array.isArray(items) || items.length === 0) return null;
      return items.reduce((sum, it) => sum + (Number(it && it.quantity) || 1), 0);
    } catch (e) {
      return null;
    }
  }

  /**
   * 設計代碼在網址 hash 裡：.../?vpcSource=clipboard#/vpc/32GQ6TK → 32GQ6TK。
   * 存起來的 url 就是目前完整網址（含 hash），清單裡點名稱會直接導覽回這個設計。
   *
   * 實測發現「設計總覽」畫面的 hash 是 `#/summary`，完全沒有 `/vpc/{代碼}`（用 email
   * 連結直接開啟設計總覽時尤其明顯，從頭到尾都不會經過帶 vpc 代碼的 3D 編輯畫面）——
   * 這種情況不再直接放棄，改成只要畫面上還找得到 data-shoppingitems（見
   * countPlannerParts()）就當作「有效」，貨號欄位留空（不是編造一個假代碼，避免不同
   * 設計互相被誤判成同一件商品）。已知限制：這種情況下商品連結只會連回這個總覽頁，
   * 不是特定設計的深連結。只有網址跟畫面上都完全找不到任何線索時才真的判定放棄。
   */
  function extractPlannerDesign() {
    const match = location.hash.match(/\/vpc\/([A-Z0-9]+)/i);
    const vpcCode = match ? match[1].toUpperCase() : "";
    const partsCount = countPlannerParts();
    if (!vpcCode && !partsCount) return null;

    let name = stripSiteTitleSuffix(document.title || "");
    // document.title 剛載入時可能還是預設的 app 名稱，還沒被換成跟這個設計相關的標題，
    // 這種情況退回用網址路徑裡的產品線代號（例如 /addon-app/storageone/billy/ 裡的
    // billy）組一個看得出來是哪個設計的名稱。
    const looksGeneric = !name || /planner|storageone|addon-app/i.test(name);
    if (looksGeneric) {
      const productLineMatch = location.pathname.match(/\/addon-app\/[^/]+\/([^/]+)\//i);
      const productLine = productLineMatch ? productLineMatch[1].toUpperCase() : "IKEA";
      name = `${productLine} 設計組合`;
    }
    if (partsCount) name += `（共 ${partsCount} 件商品）`;

    return { name, price: 0, image: "", articleNo: vpcCode, url: location.href };
  }

  // ---------------------------------------------------------------------
  // IKEA 中國（ikea.cn，商品頁例如 https://www.ikea.cn/cn/zh/p/{slug}-{8碼數字}/）
  // ---------------------------------------------------------------------
  //
  // 用 mcp__Claude_Browser__* 對真實 PDP／搜尋結果頁做過 DOM 檢查：這是第三套完全獨立的
  // 前端，跟 TW/HK 的 dairyfarm webroot、全球平台（www.ikea.com）的 Skapa/React 都不一樣
  // （Vue 3，scoped style 屬性 data-v-*，class 一律 "i-" 開頭，例如 i-product-card／
  // i-price／i-btn，看起來是另外開發的一套設計系統）：
  //   - PDP 名稱：品牌詞在 h1.name（例如「OFTAST 奥夫塔」），中文描述緊接在同一個 .info
  //     容器裡的 p.des（例如「饭碗，白色，11 厘米」）——跟 TW/HK「品牌詞+facts 分開」
  //     的模式一樣，一樣合併成一個字串。
  //   - PDP 貨號：.i-product-identifier__value，已經是「704.299.46」這種點分隔格式，
  //     不需要再用 formatArticleNo 轉換（跟全球平台的 JSON-LD sku 一樣）。
  //   - PDP 金額：.i-price__sr-text（screen-reader 用的純文字版本，內容已經是完整的
  //     「¥ 3.99」字串）——但這個 class 整頁到處都是（推薦商品輪播每張卡片都有），一定要
  //     先把範圍縮小到 .pip-base-info（只包含名稱＋收藏鈕＋主商品自己的價格，不含任何
  //     推薦內容）裡面再找，不然會抓到頁面上第一個推薦商品的價格，不是主商品的價格。
  //   - PDP 收藏鈕：.product-favorite-button 裡的 <button aria-label="favorite">。實際
  //     點擊測試過（登出狀態）：點下去會整頁導向 https://www.ikea.cn/cn/zh/profile/login/，
  //     跟這個專案最初在 TW 官網要解決的問題一模一樣，確認攔截這顆按鈕是有意義的。
  //   - 已知限制：只驗證過 PDP。登出狀態下搜尋結果／列表頁卡片沒有可攔截的收藏鈕——卡片
  //     的 top/left/right/bottom slot 在 DOM 裡都是 Vue 的 <!--v-if--> 空節點，這個功能
  //     可能要登入或滑鼠 hover 才會渲染出來，這次沒有驗證。先只做 PDP 主收藏鈕跟商品頁的
  //     懸浮「加入採購清單」按鈕，卡片收藏鈕留待之後有使用者反應、能提供登入狀態下卡片
  //     真實 HTML 時再處理。

  function isCNPlatformPage() {
    return location.hostname === "www.ikea.cn";
  }

  /** 商品頁網址結尾是「-{8碼數字}/」，例如 .../oftast-ao-fu-ta-fan-wan-bai-se-70429946/。 */
  function extractArticleNoFromCNUrl(url) {
    if (!url) return "";
    const match = url.match(/-(\d{8})\/?(?:[?#]|$)/);
    if (!match) return "";
    return formatArticleNo(match[1]);
  }

  /**
   * .pip-base-info 這個容器只包含「名稱＋收藏鈕＋主商品自己的價格」，不含任何推薦/相關
   * 商品內容，範圍夠窄可以直接在裡面找第一個符合的元素，不用再往上一路比對特定祖先。
   */
  function extractCNProduct() {
    const scope = document.querySelector(".pip-base-info") || document.body;
    const nameEl = scope.querySelector("h1.name");
    if (!nameEl) return null;
    let name = textOf(nameEl);
    const facts = textOf(scope.querySelector("p.des"));
    if (facts && !name.toLowerCase().includes(facts.toLowerCase())) name = `${name}，${facts}`;

    const priceText = textOf(scope.querySelector(".i-price__sr-text"));
    const price = parsePriceNumber(priceText) || 0;

    // 貨號元素理論上整頁只會有一個（商品自己的規格區塊），不用另外縮小範圍；
    // 真的找不到就退回用網址反解，跟其他市場的擷取邏輯一致。
    const idEl = document.querySelector(".i-product-identifier__value");
    const pageUrl = location.href.split("?")[0];
    const articleNo = idEl ? textOf(idEl) : extractArticleNoFromCNUrl(pageUrl);

    // .pip-base-info 本身不含商品照片（只有名稱/收藏鈕/價格），商品照片在另一個獨立的
    // 圖片輪播區塊，用 img[alt="gallery-img"] 定位——實測確認這是輪播裡每一張商品照片
    // 共用的 alt 屬性，第一張就是預設顯示的主圖。如果直接退回抓「整頁第一張 img」，
    // 會抓到頁首 IKEA logo（一定比商品圖更早出現在 DOM 裡），不是商品照片。
    const imgEl = document.querySelector('img[alt="gallery-img"]');
    return { name, price, image: imgEl ? imageUrlOf(imgEl) : "", articleNo, url: pageUrl };
  }

  /** 點擊到的一定是 PDP 主收藏鈕（見上方已知限制：卡片收藏鈕這次沒有驗證到）。 */
  function extractCNFavorite() {
    return extractCNProduct();
  }

  global.__ikeaAdapter = {
    extractProduct,
    extractProductFromButtonData,
    extractCardProduct,
    isProductPage,
    isIndependentMarketPage,
    extractIndependentFavorite,
    isGlobalPlatformPage,
    // extractGlobalProduct 本身（不透過收藏按鈕、直接整頁擷取）先前只有 extractGlobalFavorite()
    // 內部會呼叫，沒有被加進這個公開匯出物件——content-script.js 的 setupProductQuickAdd()
    // 需要在「沒有點擊任何按鈕」的情況下主動判斷目前頁面有沒有商品資料（一般商品頁的懸浮
    // 按鈕輪詢），直接呼叫的是 adapter.extractGlobalProduct()，但這個名字當時沒有匯出，
    // 導致全球平台每次輪詢都丟出 TypeError: adapter.extractGlobalProduct is not a function
    // ——這才是懸浮按鈕在全球平台完全不出現的真正原因，之前幾輪的輪詢機制/防呆都只是
    // 讓這個例外被穩定地攔截跟重試，沒有解決呼叫的函式根本不存在這件事。
    extractGlobalProduct,
    extractGlobalFavorite,
    isPlannerPage,
    extractPlannerDesign,
    countPlannerParts,
    isCNPlatformPage,
    extractCNProduct,
    extractCNFavorite,
    DOM_SELECTORS
  };
})(window);
