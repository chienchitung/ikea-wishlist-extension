/**
 * storage.js
 *
 * 以 chrome.storage.local 存放收藏清單與設定，完全不需要登入 IKEA 帳號，
 * 只跟這個瀏覽器 profile 綁定。資料結構：
 *   items:    [{ id, name, price, qty, room, articleNo, url, image, addedAt }]
 *   settings: { defaultEmail, rooms: string[], extensionEnabled: boolean, locale: string }
 *
 * 各市場清單各自獨立：items 存在依市場命名的 key（例如 ikeaWishlist_items_TW／_HK／
 * _GB／_DE），在某個市場加的商品不會出現在別的市場清單裡。TW／HK 用網域字串判斷，
 * 全球平台（www.ikea.com/{國家}/{語言}，見 currentMarket()）用網址路徑的國家代碼判斷。
 * 設定（收件信箱／空間分類／擴充功能開關）維持共用一份，不分市場。
 */
(function (global) {
  "use strict";

  const SETTINGS_KEY = "ikeaWishlist_settings";
  const LEGACY_ITEMS_KEY = "ikeaWishlist_items"; // 分市場之前的舊 key，只用來做一次性搬移
  const MIGRATED_FLAG_KEY = "ikeaWishlist_migratedToMarketKeys";

  // 直接取自 IKEA 官網自己「依空間選購」選單的 12 個房間分類（順序、詳細說明見 i18n.js
  // 的 DEFAULT_ROOMS_BY_LOCALE 註解），跟 i18n.js 的 zh-TW 陣列保持逐字一致，這裡只是
  // 在還沒讀到 settings.locale（例如全新安裝、還沒跑過 panel.js 的語言判斷）之前的
  // 保底預設值——panel.js 的 cleanupRoomNamesForLocale() 會在第一次 refresh() 時
  // 依實際語言把這份預設值轉成正確語言版本。
  const DEFAULT_ROOMS = ["臥室", "客廳", "廚房", "戶外空間", "餐廳", "辦公室", "浴室", "兒童房", "電競空間", "洗衣間", "玄關", "車庫"];

  /**
   * 決定目前這頁屬於哪個市場，清單資料依市場分開存，不同市場的清單不會混在一起。
   * TW／HK／Planner 沿用原本用網域字串比對的判斷（不動，避免影響既有使用者資料）。
   * 全球平台（www.ikea.com/{國家}/{語言}）沒有各自的網域，改從網址路徑抓開頭那組
   * 兩碼國家代碼（例如 /gb/en/ → GB、/de/de/ → DE），45 個市場各自存各自的清單。
   * 自有網域市場也必須各自有獨立代碼；否則會落到最下面的 fallback「TW」，把不同幣別
   * 的商品誤存進台灣清單。這些代碼與 panel.js 的幣別表保持一致。
   */
  function currentMarket() {
    const host = location.hostname;
    if (host === "www.ikea.com") {
      const match = location.pathname.match(/^\/([a-z]{2})\//i);
      return match ? match[1].toUpperCase() : "GLOBAL";
    }
    if (host.includes("ikea.com.hk")) return "HK";
    if (host.includes("ikea.co.id")) return "ID";
    if (host.includes("ikea.cn")) return "CN";
    if (host.endsWith("ikea.pr")) return "PR";
    if (host.endsWith("ikea.com.do")) return "DO";
    if (host.endsWith("ikea.gr")) return "GR";
    if (host.endsWith("ikea.is")) return "IS";
    if (host.endsWith("ikea.bg")) return "BG";
    if (host.endsWith("ikea.com.tr")) return "TR";
    if (host.endsWith("ikea.com.cy")) return "CY";
    return "TW";
  }

  function itemsKey() {
    return `ikeaWishlist_items_${currentMarket()}`;
  }

  function uid() {
    return "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function isGenericProductName(name) {
    const normalized = String(name || "")
      .normalize("NFKC")
      .trim()
      .toLocaleLowerCase("tr-TR");
    return normalized === "ürün bilgileri" || normalized === "product information" || normalized === "product details";
  }

  /**
   * 分市場儲存上線前，所有測試資料都存在單一共用的 LEGACY_ITEMS_KEY 裡，而且都是在
   * TW 加的。只搬一次：把舊資料原封不動搬進 TW 的新 key，搬完做記號，之後不會再搬
   * （不然使用者在 TW 清空清單後，舊資料又會被誤判成「還沒搬」而重新冒出來）。
   */
  async function migrateLegacyItemsOnce() {
    const flagResult = await chrome.storage.local.get(MIGRATED_FLAG_KEY);
    if (flagResult[MIGRATED_FLAG_KEY]) return;

    const legacyResult = await chrome.storage.local.get(LEGACY_ITEMS_KEY);
    const legacyItems = legacyResult[LEGACY_ITEMS_KEY];
    if (Array.isArray(legacyItems) && legacyItems.length) {
      const twKey = "ikeaWishlist_items_TW";
      const twResult = await chrome.storage.local.get(twKey);
      if (!Array.isArray(twResult[twKey]) || twResult[twKey].length === 0) {
        await chrome.storage.local.set({ [twKey]: legacyItems });
      }
    }
    await chrome.storage.local.set({ [MIGRATED_FLAG_KEY]: true });
    await chrome.storage.local.remove(LEGACY_ITEMS_KEY);
  }
  const migrationDone = migrateLegacyItemsOnce();

  async function getItems() {
    await migrationDone;
    const key = itemsKey();
    const r = await chrome.storage.local.get(key);
    return r[key] || [];
  }

  async function setItems(items) {
    await migrationDone;
    return chrome.storage.local.set({ [itemsKey()]: items });
  }

  function getSettings() {
    return chrome.storage.local.get(SETTINGS_KEY).then((r) => {
      const s = r[SETTINGS_KEY] || {};
      return {
        defaultEmail: s.defaultEmail || "",
        rooms: Array.isArray(s.rooms) && s.rooms.length ? s.rooms : DEFAULT_ROOMS.slice(),
        extensionEnabled: s.extensionEnabled !== false,
        // 空字串／缺少＝跟著網站語言自動判斷（見 i18n.js 的 detectLocale()），
        // 使用者在設定裡手動選了語言才會是明確的語言代碼（例如 "en"）。
        locale: s.locale || ""
      };
    });
  }

  function setSettings(patch) {
    return getSettings().then((current) => {
      const next = Object.assign({}, current, patch);
      return chrome.storage.local.set({ [SETTINGS_KEY]: next }).then(() => next);
    });
  }

  async function addItem(product, room) {
    const items = await getItems();
    const existing = items.find((i) => sameProduct(i, product) && i.room === room);
    if (existing) {
      existing.qty += 1;
      if (isGenericProductName(existing.name) && !isGenericProductName(product.name)) existing.name = product.name;
      // 舊版擷取失敗時可能已經存成 0；修正站點擷取後再次加入同一商品，原本只會增加數量，
      // 0 會永遠留著，讓人誤以為修正沒有生效。只有舊值不是正數、這次確實抓到正數時才補回，
      // 不覆蓋使用者已經手動修改過的有效價格。
      const extractedPrice = Number(product.price);
      if (!(Number(existing.price) > 0) && Number.isFinite(extractedPrice) && extractedPrice > 0) {
        existing.price = extractedPrice;
      }
      if (!existing.articleNo && product.articleNo) existing.articleNo = product.articleNo;
      if (!existing.url && product.url) existing.url = product.url;
      if (!existing.image && product.image) existing.image = product.image;
    } else {
      items.push({
        id: uid(),
        name: product.name,
        price: product.price || 0,
        qty: 1,
        room: room,
        articleNo: product.articleNo || "",
        url: product.url || "",
        image: product.image || "",
        addedAt: Date.now()
      });
    }
    await setItems(items);
    return items;
  }

  async function removeItem(id) {
    const items = (await getItems()).filter((i) => i.id !== id);
    await setItems(items);
    return items;
  }

  /** 批次刪除，一次讀寫而不是逐筆呼叫 removeItem，供「刪除已選取」使用 */
  async function removeItems(ids) {
    const idSet = new Set(ids);
    const items = (await getItems()).filter((i) => !idSet.has(i.id));
    await setItems(items);
    return items;
  }

  async function updateItem(id, patch) {
    const items = await getItems();
    const item = items.find((i) => i.id === id);
    if (item) Object.assign(item, patch);
    await setItems(items);
    return items;
  }

  /**
   * 兩邊都有貨號的話，用貨號判斷是不是同一件商品最準——名稱是從頁面文字組出來的，
   * 同一件商品在商品頁 vs. 卡片/輪播抓到的字串可能不完全一樣（例如英文字大小寫、
   * 描述文字有沒有重複接上），純比對名稱字串會誤判成兩件不同商品重複加入清單。
   * 沒有貨號可比（例如卡片抓不到、或還沒判斷出來）才退回用名稱比對。
   */
  function sameProduct(item, product) {
    if (item.articleNo && product.articleNo) return item.articleNo === product.articleNo;
    return item.name === product.name;
  }

  /**
   * 搬移到新空間時先移除舊項目、保留原本數量，避免同一商品在兩個空間各出現一筆。
   */
  async function setProductRoom(product, room) {
    const items = await getItems();
    const existingIdx = items.findIndex((i) => sameProduct(i, product));
    const prevQty = existingIdx >= 0 ? items[existingIdx].qty : 1;
    if (existingIdx >= 0) items.splice(existingIdx, 1);
    items.push({
      id: uid(),
      name: product.name,
      price: product.price || 0,
      qty: prevQty,
      room: room,
      articleNo: product.articleNo || "",
      url: product.url || "",
      image: product.image || "",
      addedAt: Date.now()
    });
    await setItems(items);
    return items;
  }

  async function findRoomByName(name) {
    const items = await getItems();
    const found = items.find((i) => i.name === name);
    return found ? found.room : null;
  }

  async function hasProduct(name) {
    const items = await getItems();
    return items.some((i) => i.name === name);
  }

  async function removeProduct(product) {
    const items = (await getItems()).filter((i) => !sameProduct(i, product));
    await setItems(items);
    return items;
  }

  /**
   * 批次匯入（從備份還原用）：不管匯入項目原本帶什麼 id，一律指派新的，避免跟
   * 現有清單裡的項目 id 撞在一起；一次寫入，不逐筆呼叫 addItem。
   */
  async function importItems(itemsToImport) {
    const items = await getItems();
    itemsToImport.forEach((imp) => {
      items.push({
        id: uid(),
        name: imp.name,
        price: imp.price || 0,
        qty: imp.qty || 1,
        room: imp.room || DEFAULT_ROOMS[DEFAULT_ROOMS.length - 1],
        articleNo: imp.articleNo || "",
        url: imp.url || "",
        image: imp.image || "",
        addedAt: Date.now()
      });
    });
    await setItems(items);
    return items;
  }

  function onChange(callback) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      if (changes[itemsKey()] || changes[SETTINGS_KEY]) callback();
    });
  }

  global.__ikeaStorage = {
    DEFAULT_ROOMS,
    currentMarket,
    getItems,
    setItems,
    getSettings,
    setSettings,
    addItem,
    removeItem,
    removeItems,
    updateItem,
    setProductRoom,
    findRoomByName,
    hasProduct,
    removeProduct,
    sameProduct,
    importItems,
    isGenericProductName,
    onChange
  };
})(window);
