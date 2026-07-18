/**
 * panel.js
 *
 * 建立一個掛在 Shadow DOM 裡的側邊面板（不會被官網自己的 CSS 影響，也不會影響官網畫面）。
 * 視覺 token（顏色、字體、按鈕形狀）是直接從 ikea.com.tw 實際載入的 CSS 檔案
 * （buttons.css / prices.css / main-legacy.css / template_item_counter.css）量出來的，
 * 不是憑印象猜的 SKAPA 風格 —— 最明顯的差異是官網的按鈕是「膠囊形」（border-radius:10rem），
 * 不是小圓角矩形。
 *
 * 這支面板本身不畫任何「愛心」圖示：收藏的入口就是官網原生的愛心按鈕，
 * 由 content-script.js 攔截點擊後呼叫這裡的 openFavoritePopover()。
 */
(function (global) {
  "use strict";

  const storage = global.__ikeaStorage;
  const i18n = global.__ikeaI18n;
  const adapter = global.__ikeaAdapter;

  // 面板文字目前顯示的語言，開頭先用同步的網域猜測（跟 CURRENCY_PREFIX 同一個模式，
  // 不用等 chrome.storage 讀回來），refresh() 讀到 settings.locale 後才會用使用者
  // 明確選過的語言覆蓋過去，見 refresh() 內的說明。
  let currentLocale = i18n.resolveLocale(null);
  function t(key, params) {
    return i18n.translate(currentLocale, key, params);
  }

  // "全部" 這個分類原本直接拿中文字串當內部識別值（跟畫面顯示文字寫死綁在一起），
  // 多語系之後畫面顯示要跟著語言變，但內部比對值不能跟著變——不然使用者切換語言、
  // 或未來擴充語言時，任何存了「全部」這個舊字串的地方都會突然比對失敗。用一個
  // 不會跟真實空間名稱撞名的固定英文字串當內部識別值，畫面顯示另外用 t('room.all') 组。
  const ALL_ROOMS = "__ALL_ROOMS__";

  const PANEL_CSS = `
    /* all:initial 理論上已經把 font-size 重設成瀏覽器預設的 16px（跟被裝進哪個網站無關），
       這裡額外用 !important 釘死、並關掉文字自動縮放，避免某些頁面（例如 Planner 這種
       版面比較特殊的 WebGL 應用）觸發瀏覽器的自動調整文字大小，讓面板在不同網站上文字
       大小不一致。 */
    :host { all: initial; font-size:16px !important; -webkit-text-size-adjust:100%; text-size-adjust:100%; }
    .root {
      /* 以下數值取自 ikea.com.tw 的 buttons.css / prices.css / main-legacy.css */
      --ikea-blue:#0058A3; --ikea-blue-hover:#004F93; --ikea-blue-press:#003E72; --ikea-yellow:#FFDB00;
      --ink:#111111; --ink-secondary:#484848; --ink-disabled:#929292; --border-disabled:#DFDFDF;
      --surface:#FFFFFF; --surface-hover:#F5F5F5; --offer-red:#CC0008; --success:#0A8A00;
      --pill:999px; --radius-md:8px;
      --shadow-pop:0 8px 24px rgba(17,17,17,.16); --shadow-drawer:-6px 0 28px rgba(17,17,17,.16);
      --ease:cubic-bezier(.4,0,.2,1);
      font-family:"Noto IKEA Latin","Noto Sans","Noto Sans TC","Roboto","Open Sans",system-ui,sans-serif;
      font-variant-numeric: tabular-nums; color:var(--ink);
    }
    @media (prefers-color-scheme: dark) {
      .root { --surface:#1E1E1E; --surface-hover:#292929; --border-disabled:#3A3A3A; --ink:#F2F2F2; --ink-secondary:#B8B8B8; --ink-disabled:#7A7A7A;
        --ikea-blue:#4C9AE8; --ikea-blue-hover:#6BAEEF; --ikea-blue-press:#3D82CC;
        --shadow-pop:0 8px 24px rgba(0,0,0,.5); --shadow-drawer:-6px 0 32px rgba(0,0,0,.55); }
    }
    * { box-sizing:border-box; }
    button { font:inherit; }

    .tab {
      position:fixed; right:0; top:50%; transform:translateY(-50%); z-index:2147483000;
      background:var(--ikea-blue); color:#fff; border:none; cursor:pointer; padding:16px 11px;
      border-radius:12px 0 0 12px; display:flex; flex-direction:column; align-items:center;
      gap:10px; box-shadow:var(--shadow-pop); writing-mode:vertical-rl; font-size:13px; font-weight:700; letter-spacing:1px;
      transition:right .3s var(--ease), background .15s;
    }
    .tab:hover { background:var(--ikea-blue-hover); }
    .tab .badge {
      writing-mode:horizontal-tb; background:var(--ikea-yellow); color:var(--ikea-blue-press); font-weight:800;
      font-size:12px; border-radius:var(--pill); width:24px; height:24px; display:flex; align-items:center; justify-content:center;
    }
    .tab.open { right:min(430px,92vw); }

    /* IKEA Planner（設計組合頁）沒有原生按鈕可以攔截，補一顆我們自己的浮動按鈕 */
    .planner-quick-add {
      all:unset; position:fixed; right:16px; bottom:24px; z-index:2147483000;
      display:flex; align-items:center; gap:8px; background:var(--ikea-blue); color:#fff;
      border-radius:var(--pill); padding:13px 18px; cursor:pointer; font-size:13px; font-weight:700;
      box-shadow:var(--shadow-pop); transition:background .15s, transform .15s;
    }
    .planner-quick-add:hover { background:var(--ikea-blue-hover); transform:translateY(-1px); }
    .planner-quick-add:active { transform:scale(.97); }
    .planner-quick-add svg { width:18px; height:18px; flex:none; }
    /* 沒有這條的話，上面明寫的 display:flex 會蓋掉瀏覽器對 [hidden] 屬性的預設 display:none
       （author 一般規則的優先權本來就比 UA 預設樣式高，跟選擇器優先度無關）—— 結果是
       hidePlannerQuickAdd() 設了 hidden 也沒用，按鈕一直留在畫面上，看起來像個點了沒反應的
       壞按鈕，其實是因為那個時候根本沒有對應的設計資料（plannerProduct 是 null）。 */
    .planner-quick-add[hidden] { display:none; }

    .scrim {
      position:fixed; inset:0; background:rgba(17,17,17,.32); opacity:0; pointer-events:none;
      transition:opacity .3s var(--ease); z-index:2147483000;
    }
    .scrim.show { opacity:1; pointer-events:auto; }

    .drawer {
      position:fixed; top:0; right:0; bottom:0; width:min(430px,92vw); background:var(--surface);
      box-shadow:var(--shadow-drawer); transform:translateX(100%); transition:transform .3s var(--ease);
      z-index:2147483001; display:flex; flex-direction:column;
    }
    .drawer.open { transform:translateX(0); }

    .drawer-head { padding:20px 20px 14px; border-bottom:1px solid var(--border-disabled); display:flex; gap:8px; align-items:flex-start; }
    .drawer-head h2 { font-size:18px; margin:0; font-weight:700; }
    .drawer-head p { font-size:12px; color:var(--ink-secondary); margin:4px 0 0; }
    .head-actions { margin-left:auto; display:flex; gap:2px; }
    .icon-btn { all:unset; width:36px; height:36px; border-radius:var(--pill); display:flex; align-items:center; justify-content:center; color:var(--ink-secondary); cursor:pointer; }
    .icon-btn:hover { background:var(--surface-hover); color:var(--ink); }
    .icon-btn svg { width:20px; height:20px; }
    .settings-btn { all:unset; display:flex; align-items:center; gap:5px; height:32px; padding:0 12px 0 10px; border-radius:var(--pill); box-shadow:inset 0 0 0 1px var(--border-disabled); color:var(--ink-secondary); font-size:12.5px; font-weight:600; cursor:pointer; }
    .settings-btn:hover { box-shadow:inset 0 0 0 1px var(--ink-secondary); color:var(--ink); background:var(--surface-hover); }
    .settings-btn svg { width:16px; height:16px; flex:none; }

    .room-chips { display:flex; gap:8px; padding:14px 20px; overflow-x:auto; border-bottom:1px solid var(--border-disabled); }
    .chip { all:unset; flex:0 0 auto; font-size:13px; font-weight:600; padding:8px 14px; border-radius:var(--pill); box-shadow:inset 0 0 0 1px var(--border-disabled); color:var(--ink-secondary); cursor:pointer; white-space:nowrap; }
    .chip.zero { opacity:.5; }
    .chip.active { background:var(--ikea-blue); box-shadow:none; color:#fff; }

    .list-toolbar { display:flex; align-items:center; justify-content:space-between; padding:10px 20px; border-bottom:1px solid var(--border-disabled); }
    .select-all { display:flex; align-items:center; gap:7px; font-size:12.5px; font-weight:600; color:var(--ink-secondary); cursor:pointer; user-select:none; }
    .select-all input { width:16px; height:16px; accent-color:var(--ikea-blue); cursor:pointer; margin:0; }
    .bulk-delete-btn { all:unset; display:flex; align-items:center; gap:5px; font-size:12.5px; font-weight:700; color:var(--offer-red); cursor:pointer; padding:5px 9px; border-radius:6px; }
    .bulk-delete-btn:hover { background:var(--surface-hover); }
    .bulk-delete-btn svg { width:14px; height:14px; }
    .bulk-delete-btn[hidden] { display:none; }

    .item-list { flex:1; overflow-y:auto; padding:4px 20px; }
    .item-row { display:grid; grid-template-columns:auto 1fr auto; align-items:start; gap:12px; padding:16px 0; border-bottom:1px solid var(--border-disabled); }
    .item-row:last-child { border-bottom:none; }
    .item-checkbox { width:16px; height:16px; margin-top:3px; accent-color:var(--ikea-blue); cursor:pointer; }
    .item-name { display:block; font-size:13.5px; font-weight:600; line-height:1.3; color:var(--ink); text-decoration:none; }
    .item-name:hover { text-decoration:underline; color:var(--ikea-blue); }
    .item-meta { font-size:11.5px; color:var(--ink-secondary); margin-top:3px; display:flex; gap:6px; align-items:center; flex-wrap:wrap; }
    .room-tag { font-size:11px; font-weight:600; background:var(--surface-hover); border-radius:var(--pill); padding:3px 9px; color:var(--ink); cursor:pointer; }
    .qty-row { display:inline-flex; align-items:center; border-radius:var(--pill); box-shadow:0 0 0 1px var(--border-disabled); margin-top:9px; }
    .qty-btn { all:unset; width:24px; height:24px; display:flex; align-items:center; justify-content:center; cursor:pointer; text-align:center; }
    .qty-btn:hover { background:var(--surface-hover); border-radius:var(--pill); }
    .qty-val { width:24px; text-align:center; font-size:12.5px; font-weight:700; }
    .item-right { text-align:right; display:flex; flex-direction:column; align-items:flex-end; justify-content:space-between; }
    .item-price { all:unset; font-size:13px; font-weight:700; cursor:pointer; border-radius:6px; padding:2px 5px; margin:-2px -5px; }
    .item-price:hover { background:var(--surface-hover); }
    .item-price-input { width:78px; font-size:13px; font-weight:700; text-align:right; border:1px solid var(--ikea-blue); border-radius:6px; padding:3px 6px; font-family:inherit; color:var(--ink); background:var(--surface); }
    .remove-btn { all:unset; color:var(--ink-secondary); cursor:pointer; padding:4px; border-radius:var(--pill); }
    .remove-btn:hover { color:var(--offer-red); background:var(--surface-hover); }
    .remove-btn svg { width:15px; height:15px; display:block; }
    .empty-state { text-align:center; padding:40px 20px; color:var(--ink-secondary); font-size:13px; line-height:1.6; }

    .drawer-foot { border-top:1px solid var(--border-disabled); padding:18px 20px; background:var(--surface); }
    .total-row { display:flex; justify-content:space-between; align-items:baseline; margin-bottom:2px; }
    .total-label { font-size:13px; color:var(--ink-secondary); }
    .total-value { font-size:23px; font-weight:700; }
    .total-caption { font-size:11px; color:var(--ink-secondary); margin-bottom:14px; }
    .disclaimer { font-size:10.5px; color:var(--ink-secondary); text-align:center; margin-top:12px; opacity:.75; }

    .btn { all:unset; box-sizing:border-box; display:flex; align-items:center; justify-content:center; gap:8px; height:55px; padding:0 24px; border-radius:var(--pill); font-size:14px; font-weight:700; cursor:pointer; transition:transform .2s var(--ease), background .15s, box-shadow .15s; }
    .btn:active { transform:scale(.97); }
    .btn svg { width:20px; height:20px; flex:none; }
    .btn-primary { background:var(--ikea-blue); color:#fff; width:100%; margin-bottom:8px; }
    .btn-primary:hover { background:var(--ikea-blue-hover); }
    .btn-primary:active { background:var(--ikea-blue-press); }
    .btn-outline { height:44px; font-size:13px; background:var(--surface); color:var(--ink); box-shadow:inset 0 0 0 1px var(--ink-secondary); }
    .btn-outline svg { width:18px; height:18px; }
    .btn-outline:hover { box-shadow:inset 0 0 0 1px var(--ink); }
    .btn-outline:active { background:var(--surface-hover); }

    .pop { position:fixed; width:200px; background:var(--surface); border-radius:var(--radius-md); box-shadow:var(--shadow-pop); padding:8px; z-index:2147483002; display:flex; flex-direction:column; gap:2px; }
    .pop-label { font-size:11px; font-weight:600; color:var(--ink-secondary); padding:6px 8px 8px; }
    .pop button { all:unset; font-size:13px; padding:8px 9px; border-radius:6px; cursor:pointer; color:var(--ink); }
    .pop button:hover { background:var(--surface-hover); }
    .pop button.danger { color:var(--offer-red); border-top:1px solid var(--border-disabled); margin-top:4px; padding-top:10px; border-radius:0; }

    .modal-scrim { position:fixed; inset:0; background:rgba(17,17,17,.4); z-index:2147483003; display:none; align-items:center; justify-content:center; }
    .modal-scrim.show { display:flex; }
    .modal { width:460px; max-width:92vw; background:var(--surface); border-radius:var(--radius-md); padding:24px; box-shadow:var(--shadow-pop); max-height:85vh; overflow-y:auto; }
    .modal h3 { margin:0 0 4px; font-size:16px; }
    .modal p { margin:0 0 16px; font-size:12px; color:var(--ink-secondary); }
    .field { margin-bottom:12px; }
    .field label { display:block; font-size:12px; color:var(--ink-secondary); margin-bottom:4px; }
    .field input { all:unset; box-sizing:border-box; width:100%; border-radius:var(--radius-md); box-shadow:inset 0 0 0 1px var(--border-disabled); padding:9px 10px; font-size:13px; color:var(--ink); background:var(--surface); }
    .field select { all:unset; box-sizing:border-box; width:100%; border-radius:var(--radius-md); box-shadow:inset 0 0 0 1px var(--border-disabled); padding:9px 10px; font-size:13px; color:var(--ink); background:var(--surface); cursor:pointer; }
    .field input:focus { box-shadow:inset 0 0 0 2px var(--ikea-blue); }
    .field textarea { all:unset; box-sizing:border-box; display:block; width:100%; min-height:90px; border-radius:var(--radius-md); box-shadow:inset 0 0 0 1px var(--border-disabled); padding:9px 10px; font-size:12px; font-family:monospace; color:var(--ink); background:var(--surface); resize:vertical; line-height:1.5; word-break:break-all; }
    .field textarea:focus { box-shadow:inset 0 0 0 2px var(--ikea-blue); }
    .restore-list { max-height:280px; overflow-y:auto; margin:10px 0 4px; border-radius:var(--radius-md); box-shadow:inset 0 0 0 1px var(--border-disabled); }
    .restore-row { display:flex; align-items:flex-start; gap:10px; padding:10px 12px; border-bottom:1px solid var(--border-disabled); cursor:pointer; }
    .restore-row:last-child { border-bottom:none; }
    .restore-row input[type="checkbox"] { width:16px; height:16px; margin-top:2px; accent-color:var(--ikea-blue); cursor:pointer; flex:none; }
    .restore-row-name { font-size:12.5px; font-weight:600; line-height:1.4; }
    .restore-row-meta { font-size:11px; color:var(--ink-secondary); margin-top:2px; }
    .field-row { display:flex; gap:6px; }
    .field-row .btn-outline { height:40px; }
    .toggle-row { display:flex; align-items:center; justify-content:space-between; gap:12px; padding-bottom:14px; margin-bottom:14px; border-bottom:1px solid var(--border-disabled); }
    .toggle-row-title { font-size:13px; font-weight:600; color:var(--ink); }
    .toggle-row-desc { font-size:11.5px; color:var(--ink-secondary); margin-top:2px; line-height:1.5; }
    .switch { position:relative; display:inline-block; width:40px; height:22px; flex:none; }
    .switch input { position:absolute; opacity:0; width:1px; height:1px; }
    .switch-slider { position:absolute; inset:0; background:var(--border-disabled); border-radius:var(--pill); cursor:pointer; transition:background .15s; }
    .switch-slider::before { content:""; position:absolute; width:16px; height:16px; left:3px; top:3px; background:#fff; border-radius:50%; transition:transform .15s; box-shadow:0 1px 2px rgba(0,0,0,.25); }
    .switch input:checked + .switch-slider { background:var(--ikea-blue); }
    .switch input:checked + .switch-slider::before { transform:translateX(18px); }
    .switch input:focus-visible + .switch-slider { outline:2px solid var(--ikea-blue); outline-offset:2px; }
    .room-manage-head { display:flex; align-items:center; justify-content:space-between; margin-bottom:4px; }
    .room-manage-head label { margin:0; }
    .restore-link { all:unset; display:flex; align-items:center; gap:4px; font-size:11.5px; font-weight:600; color:var(--ikea-blue); cursor:pointer; }
    .restore-link:hover { text-decoration:underline; }
    .restore-link svg { width:13px; height:13px; }
    .room-manage { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px; }
    .room-manage .chip { display:flex; align-items:center; gap:4px; cursor:default; padding:6px 10px; }
    .room-manage .chip button { all:unset; cursor:pointer; color:var(--ink-secondary); }
    .room-manage .chip button:hover { color:var(--offer-red); }
    .modal-actions { display:flex; gap:8px; margin-top:16px; }
    .modal-actions .btn { height:44px; font-size:13px; }

    .toast-region { position:fixed; bottom:24px; left:50%; transform:translateX(-50%); z-index:2147483004; display:flex; flex-direction:column; gap:8px; align-items:center; }
    .toast { background:var(--ink); color:var(--surface); font-size:13px; font-weight:600; padding:11px 18px; border-radius:var(--pill); box-shadow:var(--shadow-pop); opacity:0; transform:translateY(8px); transition:opacity .2s, transform .2s; max-width:320px; text-align:center; }
    .toast.show { opacity:1; transform:translateY(0); }
    button:focus-visible { outline:2px solid var(--ikea-blue); outline-offset:2px; }
  `;

  const ICONS = {
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    // 真正的齒輪圖示（有齒狀缺口）。先前用的是太陽/日夜切換圖案（圓圈+放射線），
    // 難怪會被誤認成深色模式切換 —— 這裡換成 Feather Icons 的 settings 圖示，並在
    // 按鈕上加了文字「設定」，不是只靠圖示辨識。
    gear:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 15a3 3 0 100-6 3 3 0 000 6z"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 15h6M9 11h3"/></svg>',
    restore:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 12a9 9 0 1 1 3 6.7"/><path d="M3 17v-5h5"/></svg>',
    // 「補回預設空間」跟「從備份還原」原本共用同一顆 restore 圖示，兩顆都是藍色文字
    // 連結、又都在設定彈窗裡，使用者反應視覺上容易混淆。這裡換一顆語意不同的「＋」
    // 圖示：這個動作其實只會把被刪掉的預設空間補回來（不會動到已經加的商品或自訂
    // 空間），用「加回」的圖示比沿用同一顆「復原」圖示更準確，也跟下面的還原按鈕
    // 一眼就能分開。
    addBack: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3.5 6.5L12 13l8.5-6.5"/></svg>',
    // 路徑直接取自官網原始碼的收藏愛心（跟主站按鈕同一個形狀），只用在 IKEA Planner
    // 這種沒有原生按鈕可以攔截、需要我們自己補一顆浮動按鈕的頁面。
    heart:
      '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.336 5.52055C14.2336 3.62376 17.3096 3.62401 19.2069 5.52129C20.2067 6.52115 20.6796 7.85005 20.6259 9.15761C20.6151 12.2138 18.4184 14.8654 16.4892 16.6366C15.4926 17.5517 14.5004 18.2923 13.7593 18.8036C13.3879 19.0598 13.0771 19.2601 12.8574 19.3973C12.7475 19.466 12.6601 19.519 12.5992 19.5555C12.5687 19.5737 12.5448 19.5879 12.5279 19.5978L12.5079 19.6094L12.502 19.6129L12.5001 19.614C12.5001 19.614 12.4989 19.6147 11.9999 18.748C11.501 19.6147 11.5005 19.6144 11.5005 19.6144L11.4979 19.6129L11.4919 19.6094L11.472 19.5978C11.4551 19.5879 11.4312 19.5737 11.4007 19.5555C11.3397 19.519 11.2524 19.466 11.1425 19.3973C10.9227 19.2601 10.612 19.0598 10.2405 18.8036C9.49947 18.2923 8.50726 17.5517 7.51063 16.6366C5.58146 14.8654 3.38477 12.2139 3.37399 9.15765C3.32024 7.85008 3.79314 6.52117 4.79301 5.52129C6.69054 3.62376 9.76704 3.62376 11.6646 5.52129L11.9993 5.856L12.3353 5.52129L12.336 5.52055ZM11.9999 17.573C12.1727 17.462 12.384 17.3226 12.6236 17.1573C13.3125 16.6821 14.2267 15.9988 15.1366 15.1634C17.0157 13.4381 18.6259 11.2919 18.6259 9.13506V9.11213L18.627 9.08922C18.6626 8.31221 18.3844 7.52727 17.7926 6.9355C16.6762 5.81903 14.866 5.81902 13.7495 6.9355L13.7481 6.93689L11.9965 8.68166L10.2504 6.9355C9.13387 5.81903 7.3237 5.81903 6.20722 6.9355C5.61546 7.52727 5.33724 8.31221 5.3729 9.08922L5.37395 9.11213V9.13507C5.37395 11.2919 6.98418 13.4381 8.86325 15.1634C9.77312 15.9988 10.6874 16.6821 11.3762 17.1573C11.6159 17.3226 11.8271 17.462 11.9999 17.573Z"/></svg>'
  };

  // 全球平台（www.ikea.com/{國家}/{語言}）每個市場貨幣都不一樣，依 storage.currentMarket()
  // 判斷出的市場代碼對應到常見貨幣符號；沒對到的市場（清單裡還沒逐一驗證過貨幣符號的）
  // 保守地直接顯示 ISO 貨幣代碼加空白，不猜一個有可能顯示錯誤的符號。
  const GLOBAL_CURRENCY_BY_MARKET = {
    GB: "£", DE: "€", FR: "€", IT: "€", ES: "€", PT: "€", NL: "€", BE: "€", AT: "€",
    IE: "€", FI: "€", SK: "€", LT: "€", LV: "€", EE: "€", SI: "€", HR: "€", GR: "€", CY: "€", BG: "€",
    US: "$", PR: "$", DO: "RD$", CA: "CA$", AU: "A$", NZ: "NZ$", MX: "MX$", CL: "CLP$", CO: "COP$",
    JP: "¥", KR: "₩", IN: "₹", TH: "฿", PH: "₱", MY: "RM", SG: "S$",
    SE: "kr", NO: "kr", DK: "kr", IS: "kr", PL: "zł", CZ: "Kč", HU: "Ft", RO: "lei", TR: "₺",
    CH: "CHF", UA: "₴", IL: "₪", RS: "RSD ",
    AE: "AED ", SA: "SAR ", QA: "QAR ", KW: "KWD ", BH: "BHD ", OM: "OMR ", JO: "JOD ",
    EG: "EGP ", MA: "MAD "
  };
  function currencyPrefixFor(market) {
    if (market === "HK") return "HK$";
    if (market === "TW") return "NT$";
    if (market === "ID") return "Rp";
    if (market === "CN") return "¥"; // 實測 ikea.cn PDP 自己顯示的金額也是這個符號，見 site-adapter.js
    if (GLOBAL_CURRENCY_BY_MARKET[market]) return GLOBAL_CURRENCY_BY_MARKET[market];
    return market ? `${market} ` : "$";
  }
  const CURRENCY_PREFIX = currencyPrefixFor(storage.currentMarket());

  /**
   * 各國幣別小數位規則不一樣（歐元/英鎊/美元常見到小數兩位，日圓/韓元/新台幣/港幣
   * 通常沒有小數），原本這裡固定 Math.round() 成整數，抓到的金額只要官網原本有小數
   * （例如 £54.99），就會被無條件捨去變成 £55、£54，跟官網結帳頁對不起來。改成不主動
   * 捨去也不主動補零：抓到的數字本來有小數就照樣顯示（最多 2 位），沒有小數就不顯示
   * 小數點——完全反映 parsePriceNumber() 從官網原始資料解析出來的實際精度，不做任何
   * 四捨五入。
   */
  function fmt(n) {
    const hasDecimals = Math.abs(n % 1) > 0.001;
    return CURRENCY_PREFIX + n.toLocaleString("en-US", { minimumFractionDigits: hasDecimals ? 2 : 0, maximumFractionDigits: 2 });
  }

  /**
   * 金額輸入框（例如 Planner 手動輸入表單、單價手動修改）要邊打邊顯示千分位，type="number"
   * 原生不支援逗號，改用文字輸入框自己格式化。原本只留數字（把小數點也濾掉），歐元/英鎊
   * 這類有小數的幣別手動輸入「54.99」會被濾成「5499」再排千分位變成「5,499」，金額整個
   * 錯掉——這裡放行一個小數點，小數部分最多留 2 位（多打的直接截斷，不四捨五入，因為
   * 使用者可能還在輸入中，此時捨去中間值沒有意義）。
   */
  function formatPriceInputValue(raw) {
    const cleaned = String(raw || "").replace(/[^\d.]/g, "");
    const firstDot = cleaned.indexOf(".");
    const intPart = firstDot === -1 ? cleaned : cleaned.slice(0, firstDot);
    const decPart = firstDot === -1 ? "" : "." + cleaned.slice(firstDot + 1).replace(/\./g, "").slice(0, 2);
    if (!intPart && !decPart) return "";
    return (intPart ? Number(intPart).toLocaleString("en-US") : "0") + decPart;
  }
  function parsePriceInputValue(raw) {
    const cleaned = String(raw || "").replace(/[^\d.]/g, "");
    const n = parseFloat(cleaned);
    return isNaN(n) ? 0 : Math.max(0, n);
  }
  /** 邊打邊加千分位逗號的同時，把游標維持在使用者剛打的那個數字後面，不要每次都跳到最後面 */
  function onPriceInputFormat(e) {
    const el = e.target;
    const digitsBeforeCursor = el.value.slice(0, el.selectionStart).replace(/[^\d]/g, "").length;
    el.value = formatPriceInputValue(el.value);
    let pos = 0;
    let seen = 0;
    while (pos < el.value.length && seen < digitsBeforeCursor) {
      if (/\d/.test(el.value[pos])) seen++;
      pos++;
    }
    el.setSelectionRange(pos, pos);
  }

  let shadow, els, state;
  const selectedIds = new Set();
  // IKEA Planner 設計組合頁目前正在顯示的浮動按鈕對應商品（非 Planner 頁面時為 null）
  let plannerProduct = null;
  // 手動輸入表單目前是在「編輯」哪個既有項目（null 代表這次送出是新增，不是編輯）
  let plannerEditingItemId = null;

  /**
   * 使用者實測回報：切換分頁之後想改語言設定，畫面完全沒反應，DevTools Console 只留下
   * 一行看不出所以然的「storage.js:93 Uncaught (in promise)」。根因是「擴充功能被重新
   * 載入過（chrome://extensions 按了重新載入圖示），但這個分頁本身還沒重新整理」—— 這種
   * 狀態下這個分頁的 JS context 已經跟被換掉的新版擴充功能徹底斷開，這個分頁裡任何一個
   * chrome.storage 呼叫都會直接丟出／回傳「Extension context invalidated」，沒有任何
   * 辦法在這個分頁的 JS 裡恢復，只能重新整理分頁。開發階段（尤其這個專案改一輪測一輪的
   * 節奏）很容易發生：改完程式碼重新載入擴充功能，但某個測試中的分頁忘記跟著重新整理。
   *
   * storage.js 裡任何一個 chrome.storage 呼叫都可能踩到這個狀態，call site 太多、也
   * 分散在 storage.js／content-script.js／panel.js 三個檔案，沒辦法每一個都個別包
   * try/catch。改用一個模組層級只註冊一次的全域 unhandledrejection 監聽器統一攔截，
   * 辨識訊息是不是這個特定錯誤，是的話用 toast 明確告訴使用者「請重新整理頁面」——不是
   * 讓使用者對著一個看起來什麼事都沒發生的畫面猜是不是自己操作錯了。刻意只攔截「訊息
   * 吻合這個特定錯誤」的 rejection，其他原因的 rejection 不動它，繼續照原本的行為印在
   * Console，不要把這個安全網變成把所有錯誤都吃掉、不留痕跡的黑洞。
   */
  window.addEventListener("unhandledrejection", (event) => {
    const message = event.reason && (event.reason.message || String(event.reason));
    if (!message || !/extension context invalidated/i.test(message)) return;
    event.preventDefault();
    // 面板可能都還沒掛載完成（els 還是 undefined）就先踩到這個狀態，這裡沒有 UI
    // 可以顯示 toast，安靜放棄即可，不需要再丟出新的例外。
    if (els && els.toastRegion) toast(t("toast.extensionReloaded"));
  });

  function mountPanel() {
    if (document.getElementById("__ikea_wishlist_host__")) return;
    const host = document.createElement("div");
    host.id = "__ikea_wishlist_host__";
    document.documentElement.appendChild(host);
    shadow = host.attachShadow({ mode: "open" });

    const style = document.createElement("style");
    style.textContent = PANEL_CSS;
    shadow.appendChild(style);

    buildRoot();

    state = { items: [], rooms: i18n.getDefaultRooms(currentLocale), settings: { defaultEmail: "", rooms: [] }, activeRoom: ALL_ROOMS };

    refresh();
    storage.onChange(refresh);
    logFontSizeDiagnostic();
  }

  /**
   * 面板的固定「外殼」（標籤、抽屜、設定/還原/加入清單這幾個彈窗的標題與說明文字）
   * 只在掛載時組一次，不像清單項目那樣每次 refresh() 都重繪，所以切換語言時這些
   * 固定文字不會自動更新——refresh() 偵測到 settings.locale 實際改變時會整個
   * 重建這個外殼（見 refresh() 內的說明），這裡獨立成一個函式方便重複呼叫。
   * 重建只換掉 .root 裡的 DOM 節點本身，不動 shadow host／state／selectedIds
   * 這些模組層級的狀態，也不會重複註冊 storage.onChange（那行只在 mountPanel()
   * 呼叫一次）。
   */
  function buildRoot() {
    const old = shadow.querySelector(".root");
    if (old) old.remove();

    const root = document.createElement("div");
    root.className = "root";
    root.innerHTML = `
      <button class="tab" id="tab"><span>${t("tab.label")}</span><span class="badge" id="tabBadge">0</span></button>
      <div class="scrim" id="scrim"></div>
      <aside class="drawer" id="drawer" aria-label="${t("drawer.ariaLabel")}">
        <div class="drawer-head">
          <div>
            <h2>${t("drawer.title")}</h2>
            <p id="headSubtitle">${t("drawer.emptySubtitle")}</p>
          </div>
          <div class="head-actions">
            <button class="settings-btn" id="btnSettings" aria-label="${t("settings.btnAriaLabel")}" title="${t("settings.btnTitle")}">${ICONS.gear}<span>${t("settings.btnLabel")}</span></button>
            <button class="icon-btn" id="btnClose" aria-label="${t("close.ariaLabel")}">${ICONS.close}</button>
          </div>
        </div>
        <div class="room-chips" id="roomChips"></div>
        <div class="list-toolbar" id="listToolbar">
          <label class="select-all"><input type="checkbox" id="selectAllCheckbox">${t("toolbar.selectAll")}</label>
          <button class="bulk-delete-btn" id="btnBulkDelete" type="button" hidden>${ICONS.trash}<span id="bulkDeleteLabel"></span></button>
        </div>
        <div class="item-list" id="itemList"></div>
        <div class="drawer-foot">
          <div class="total-row"><span class="total-label" id="totalLabel">${t("totals.grand")}</span><span class="total-value" id="totalValue">${CURRENCY_PREFIX}0</span></div>
          <div class="total-caption">${t("totals.caption")}</div>
          <button class="btn btn-primary" id="btnPdf">${ICONS.pdf}${t("btn.exportPdf")}</button>
          <button class="btn btn-outline" id="btnEmail" style="width:100%">${ICONS.mail}${t("btn.emailList")}</button>
          <p class="disclaimer">${t("disclaimer")}</p>
        </div>
      </aside>
      <div class="modal-scrim" id="settingsScrim">
        <div class="modal">
          <h3>${t("settings.title")}</h3>
          <div class="field toggle-row">
            <div>
              <div class="toggle-row-title">${t("settings.enableTitle")}</div>
              <div class="toggle-row-desc">${t("settings.enableDesc")}</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="settingsEnabledToggle" checked>
              <span class="switch-slider"></span>
            </label>
          </div>
          <p>${t("settings.intro")}</p>
          <div class="field"><label>${t("settings.localeLabel")}</label><select id="settingsLocale"></select></div>
          <div class="field"><label>${t("settings.emailLabel")}</label><input type="email" id="settingsEmail" placeholder="${t("settings.emailPlaceholder")}"></div>
          <div class="field">
            <div class="room-manage-head">
              <label>${t("settings.roomsLabel")}</label>
              <button class="restore-link" id="btnRestoreRooms" type="button" title="${t("settings.restoreRoomsTitle")}">${ICONS.addBack}${t("settings.restoreRoomsBtn")}</button>
            </div>
            <div class="room-manage" id="roomManage"></div>
            <div class="field-row">
              <input type="text" id="newRoomInput" placeholder="${t("settings.newRoomPlaceholder")}">
              <button class="btn btn-outline" id="btnAddRoom" style="flex:0 0 auto;padding:0 16px;">${t("settings.addBtn")}</button>
            </div>
          </div>
          <button class="restore-link" id="btnOpenRestore" type="button" style="margin:4px 0 4px;">${ICONS.restore}${t("settings.openRestoreBackup")}</button>
          <div class="modal-actions">
            <button class="btn btn-outline" id="btnCancelSettings" style="flex:1">${t("common.cancel")}</button>
            <button class="btn btn-primary" id="btnSaveSettings" style="flex:1;height:44px;font-size:13px;margin-bottom:0">${t("common.save")}</button>
          </div>
        </div>
      </div>
      <div class="modal-scrim" id="restoreScrim">
        <div class="modal">
          <h3>${t("restore.title")}</h3>
          <div id="restoreStepPaste">
            <p>${t("restore.pasteInstructions")}</p>
            <div class="field"><textarea id="restoreTextarea" placeholder="${t("restore.textareaPlaceholder")}"></textarea></div>
            <div class="modal-actions">
              <button class="btn btn-outline" id="btnCancelRestore" style="flex:1">${t("common.cancel")}</button>
              <button class="btn btn-primary" id="btnParseRestore" style="flex:1;height:44px;font-size:13px;margin-bottom:0">${t("restore.parseBtn")}</button>
            </div>
          </div>
          <div id="restoreStepReview" hidden>
            <p id="restoreReviewSummary"></p>
            <div class="restore-list" id="restoreCheckList"></div>
            <div class="modal-actions">
              <button class="btn btn-outline" id="btnBackToPaste" style="flex:1">${t("restore.back")}</button>
              <button class="btn btn-primary" id="btnConfirmRestore" style="flex:1;height:44px;font-size:13px;margin-bottom:0">${t("restore.confirmImport")}</button>
            </div>
          </div>
        </div>
      </div>
      <div class="modal-scrim" id="plannerAddScrim">
        <div class="modal">
          <h3 id="plannerAddTitle">${t("quickAdd.titlePlanner")}</h3>
          <p id="plannerAddDesc">${t("quickAdd.descPlanner")}</p>
          <div class="field"><label>${t("quickAdd.nameLabel")}</label><input type="text" id="plannerAddName" placeholder="${t("quickAdd.namePlaceholder")}"></div>
          <div class="field"><label id="plannerAddArticleNoLabel">${t("quickAdd.articleNoLabelPlanner")}</label><input type="text" id="plannerAddArticleNo" placeholder="${t("quickAdd.articleNoPlaceholderPlanner")}"></div>
          <div class="field"><label>${t("quickAdd.priceLabel")}</label><input type="text" inputmode="numeric" id="plannerAddPrice" placeholder="0"></div>
          <div class="field"><label>${t("quickAdd.roomLabel")}</label><select id="plannerAddRoom"></select></div>
          <div class="modal-actions">
            <button class="btn btn-outline" id="btnCancelPlannerAdd" style="flex:1">${t("common.cancel")}</button>
            <button class="btn btn-primary" id="btnConfirmPlannerAdd" style="flex:1;height:44px;font-size:13px;margin-bottom:0">${t("quickAdd.addToList")}</button>
          </div>
        </div>
      </div>
      <div class="toast-region" id="toastRegion"></div>
      <button class="planner-quick-add" id="plannerQuickAdd" type="button" hidden>${ICONS.heart}<span id="plannerQuickAddLabel">${t("quickAdd.floatingLabelAdd")}</span></button>
    `;
    shadow.appendChild(root);

    els = {
      tab: shadow.getElementById("tab"),
      tabBadge: shadow.getElementById("tabBadge"),
      scrim: shadow.getElementById("scrim"),
      drawer: shadow.getElementById("drawer"),
      headSubtitle: shadow.getElementById("headSubtitle"),
      roomChips: shadow.getElementById("roomChips"),
      itemList: shadow.getElementById("itemList"),
      totalLabel: shadow.getElementById("totalLabel"),
      totalValue: shadow.getElementById("totalValue"),
      toastRegion: shadow.getElementById("toastRegion"),
      settingsScrim: shadow.getElementById("settingsScrim"),
      settingsEmail: shadow.getElementById("settingsEmail"),
      settingsEnabledToggle: shadow.getElementById("settingsEnabledToggle"),
      settingsLocale: shadow.getElementById("settingsLocale"),
      roomManage: shadow.getElementById("roomManage"),
      newRoomInput: shadow.getElementById("newRoomInput"),
      selectAllCheckbox: shadow.getElementById("selectAllCheckbox"),
      btnBulkDelete: shadow.getElementById("btnBulkDelete"),
      bulkDeleteLabel: shadow.getElementById("bulkDeleteLabel"),
      restoreScrim: shadow.getElementById("restoreScrim"),
      restoreStepPaste: shadow.getElementById("restoreStepPaste"),
      restoreStepReview: shadow.getElementById("restoreStepReview"),
      restoreTextarea: shadow.getElementById("restoreTextarea"),
      restoreReviewSummary: shadow.getElementById("restoreReviewSummary"),
      restoreCheckList: shadow.getElementById("restoreCheckList"),
      plannerQuickAdd: shadow.getElementById("plannerQuickAdd"),
      plannerQuickAddLabel: shadow.getElementById("plannerQuickAddLabel"),
      plannerAddScrim: shadow.getElementById("plannerAddScrim"),
      plannerAddTitle: shadow.getElementById("plannerAddTitle"),
      plannerAddDesc: shadow.getElementById("plannerAddDesc"),
      plannerAddName: shadow.getElementById("plannerAddName"),
      plannerAddArticleNoLabel: shadow.getElementById("plannerAddArticleNoLabel"),
      plannerAddArticleNo: shadow.getElementById("plannerAddArticleNo"),
      plannerAddPrice: shadow.getElementById("plannerAddPrice"),
      plannerAddRoom: shadow.getElementById("plannerAddRoom"),
      btnConfirmPlannerAdd: shadow.getElementById("btnConfirmPlannerAdd")
    };

    populateLocaleSelect();
    wireEvents();
  }

  /**
   * 設定彈窗的語言下拉選單：不再放一個獨立的「自動」選項讓使用者選——使用者反應這樣
   * 反而讓人搞不清楚目前實際套用的是哪個語言。改成下拉選單只列出 i18n.js 支援的每一種
   * 真正語言，預設選到哪一個由 openSettings() 決定：如果使用者還沒手動選過
  * （settings.locale 是空字串），就先選到「依目前這個國家官網判斷出來的語言」
   * （currentLocale），使用者一眼就能看到系統幫他判斷的是哪個語言，也可以直接在同一份
   * 清單裡改選別的語言，不用先切到「自動」再切回別的。
   */
  function populateLocaleSelect() {
    els.settingsLocale.innerHTML = i18n.LOCALES.map(
      (code) => `<option value="${code}">${escapeHtml(i18n.LOCALE_NAMES[code])}</option>`
    ).join("");
  }

  /**
   * :host{all:initial; font-size:16px!important} 理論上應該讓面板文字大小完全跟裝在哪個
   * 網站無關，但使用者實測發現 Planner 頁面看起來還是比官網小，代表問題不在我們自己的
   * CSS（那部分已經釘死了）。真正可能的原因分成兩種、但只能用肉眼看不出來是哪一種：
   *   1. Chrome 對這個網域記了不同的頁面縮放比例（縮放會讓 devicePixelRatio 跟著變，
   *      JS 讀得到）——這種情況連 Planner 頁面自己的文字也會一起縮小，不是我們能修的。
   *   2. Planner 頁面自己的版面在某個外層元素用了 CSS zoom／transform:scale() 做響應式
   *      縮放——這種效果 Shadow DOM 擋不住（zoom/transform 是繪製層級的效果，不是一般
   *      CSS 屬性繼承，:host 的 all:initial 對它無效），如果是這個原因，可以用反向縮放
   *      去抵銷，但需要先知道實際縮放比例才能不用猜的。
   * 印出這行診斷，比對兩個頁面的 devicePixelRatio／body zoom／html transform 數值，
   * 就能直接分辨是哪一種、要怎麼修，不用再猜第三次。
   */
  function logFontSizeDiagnostic() {
    // mount() 在 document_start 就會跑，這時候 <html> 已經存在但 <body> 常常還沒解析出來，
    // getComputedStyle(document.body) 傳 null 進去會直接丟出例外——先前沒防到這點，導致
    // 這個診斷 log 本身把整個 mountPanel() 中斷在這裡，afterMount() 後面「判斷是不是
    // Planner 頁面、要不要顯示浮動按鈕」那段就沒機會執行，浮動按鈕因此整個不見了。
    // 診斷用的程式碼不應該有能力弄壞正式功能，這裡補上 try/catch 加 null 檢查雙重防呆。
    try {
      const h2 = shadow.querySelector(".drawer-head h2");
      console.log("[IKEA 採購清單][字體診斷]", {
        網址: location.hostname,
        面板h2實際computed字體: h2 ? getComputedStyle(h2).fontSize : "(找不到元素)",
        devicePixelRatio: window.devicePixelRatio,
        body的CSSzoom: document.body ? getComputedStyle(document.body).zoom || "(無)" : "(body 尚未載入)",
        html的transform: getComputedStyle(document.documentElement).transform
      });
    } catch (e) {
      console.warn("[IKEA 採購清單] 字體診斷本身出錯（不影響面板功能）：", e);
    }
  }

  function wireEvents() {
    els.tab.addEventListener("click", openDrawer);
    els.scrim.addEventListener("click", closeDrawer);
    // 這顆浮動按鈕現在不是只有 Planner 在用：一般商品頁（TW/HK、全球平台）現在也會靠
    // content-script.js 呼叫 showPlannerQuickAdd() 顯示同一顆按鈕，當作官網原生愛心
    // 之外「更顯眼、確定是我們自己清單」的第二個入口。兩種情境都開同一個表單彈窗
    // （openPlannerAddModal），差別只在表單裡的標題／說明／貨號欄位標籤文字，以及
    // 預填的資料可信度：Planner 的資料是猜的（見 extractPlannerDesign() 的說明），
    // 一般商品頁的資料已經跟原生愛心按鈕共用同一套可靠的擷取邏輯（extractProduct()／
    // extractGlobalProduct()）。即使資料可靠，還是先讓使用者看一眼再確認送出，比
    // 直接默默加入更保險——這個專案裡商品擷取邏輯出過不少次邊界案例的錯，見
    // DEVELOPMENT.md。
    els.plannerQuickAdd.addEventListener("click", () => {
      if (!plannerProduct) {
        toast(t("quickAdd.noDataToast"));
        return;
      }
      openPlannerAddModal(plannerProduct);
    });
    els.plannerAddScrim.addEventListener("click", (e) => {
      if (e.target === els.plannerAddScrim) closePlannerAddModal();
    });
    els.plannerAddPrice.addEventListener("input", onPriceInputFormat);
    shadow.getElementById("btnCancelPlannerAdd").addEventListener("click", closePlannerAddModal);
    shadow.getElementById("btnConfirmPlannerAdd").addEventListener("click", confirmPlannerAdd);
    shadow.getElementById("btnClose").addEventListener("click", closeDrawer);
    shadow.getElementById("btnPdf").addEventListener("click", onExportPdf);
    shadow.getElementById("btnEmail").addEventListener("click", onEmailList);
    els.selectAllCheckbox.addEventListener("change", onToggleSelectAll);
    els.btnBulkDelete.addEventListener("click", onBulkDelete);

    shadow.getElementById("btnSettings").addEventListener("click", openSettings);
    shadow.getElementById("btnCancelSettings").addEventListener("click", closeSettings);
    shadow.getElementById("btnSaveSettings").addEventListener("click", saveSettings);
    shadow.getElementById("btnAddRoom").addEventListener("click", addRoomFromInput);
    shadow.getElementById("btnRestoreRooms").addEventListener("click", restoreDefaultRooms);
    els.newRoomInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") addRoomFromInput();
    });
    els.settingsScrim.addEventListener("click", (e) => {
      if (e.target === els.settingsScrim) closeSettings();
    });

    shadow.getElementById("btnOpenRestore").addEventListener("click", () => {
      closeSettings();
      openRestoreModal();
    });
    shadow.getElementById("btnCancelRestore").addEventListener("click", closeRestoreModal);
    shadow.getElementById("btnParseRestore").addEventListener("click", parseRestoreText);
    shadow.getElementById("btnBackToPaste").addEventListener("click", () => showRestoreStep("paste"));
    shadow.getElementById("btnConfirmRestore").addEventListener("click", confirmRestore);
    els.restoreScrim.addEventListener("click", (e) => {
      if (e.target === els.restoreScrim) closeRestoreModal();
    });
  }

  function openDrawer() {
    els.drawer.classList.add("open");
    els.scrim.classList.add("show");
    els.tab.classList.add("open");
  }
  function closeDrawer() {
    els.drawer.classList.remove("open");
    els.scrim.classList.remove("show");
    els.tab.classList.remove("open");
  }

  // 修好擷取邏輯之前加進來的舊項目，名稱可能還留著「| IKEA 線上購物」這類網站字樣尾巴，
  // 這裡順手清一次、一次寫回（不要逐筆呼叫 updateItem，那樣每筆都會各自觸發一次
  // storage.onChange → refresh()，多此一舉）。清過一次之後這個 regex 就不會再命中了。
  const SITE_SUFFIX_RE = /\s*\|\s*IKEA[^|]*$/i;
  async function cleanupLegacyNames(items) {
    let changed = false;
    items.forEach((item) => {
      if (SITE_SUFFIX_RE.test(item.name)) {
        item.name = item.name.replace(SITE_SUFFIX_RE, "").trim();
        changed = true;
      }
    });
    if (changed) await storage.setItems(items);
    return items;
  }

  /**
   * 內建空間分類把「其他」改成「玄關」，但這個名字已經寫進舊使用者存好的設定跟商品
   * 資料裡，光改 DEFAULT_ROOMS 這個常數不會回頭去改已經存在的資料——這裡跟
   * cleanupLegacyNames() 一樣，第一次載入時順便檢查、改好就一次寫回去，之後就不會
   * 再找到「其他」了，不需要額外的一次性遷移旗標。
   */
  async function cleanupOtherRoomRename(items, settings) {
    let itemsChanged = false;
    items.forEach((item) => {
      if (item.room === "其他") {
        item.room = "玄關";
        itemsChanged = true;
      }
    });
    if (itemsChanged) await storage.setItems(items);

    if (Array.isArray(settings.rooms) && settings.rooms.includes("其他")) {
      settings = await storage.setSettings({ rooms: settings.rooms.map((r) => (r === "其他" ? "玄關" : r)) });
    }
    return settings;
  }

  /**
   * 12 個內建預設空間分類（見 i18n.js 的 DEFAULT_ROOMS_BY_LOCALE）目前的資料模型是直接把「顯示字串」存成
   * item.room／settings.rooms 的實際值，不是存一個語言無關的 key——切換面板語言後，
   * 如果不主動把「已經存在、被識別為內建預設分類」的房間名稱改名成新語言的版本，
   * 畫面上的空間分類就會卡在建立當下的語言，不會跟著切換（使用者實測回報的問題）。
   * 建一個「不管哪個語言、哪個 index」的反查表：只要目前存的名字剛好等於任一語言的
   * 第 i 個預設分類，就統一改名成目前語言的第 i 個版本。使用者自己手動新增、不在這份
   * 對照表裡的自訂空間名稱完全不會被這個機制動到，也不會被誤判成預設分類。
   */
  function normalizeRoomKey(name) {
    return String(name).trim().toLowerCase();
  }

  /**
   * 已經證實會出現在使用者實際資料裡、但已經不在目前 10 種語言 12 分類清單裡的舊版
   * 空間名稱，統一在這裡救回來（對應到現在分類清單裡語意最接近的那一個，index 一律
   * 用 zh-TW 版本的字串去查，實際套用時會轉成當下語言的版本，跟 buildDefaultRoomLookup()
   * 下面的邏輯共用）：
   *   - Living Room／Dining Room／Entryway：v24 以前自創的 8 分類，翻成英文後的舊版本。
   *     「Living Room」單純是大小寫問題，靠 rename() 的大小寫正規化比對就能自動接上，
   *     不需要在這裡特別列；「Dining Room」／「Entryway」整個詞已經換成「Dining」／
   *     「Hallway」，正規化救不了，所以列在這裡。
   *   - 花園／Garden／ガーデン／정원：這幾個是「花園」分類改名成「戶外空間」之前的舊字串
   *     （見 i18n.js 的 DEFAULT_ROOMS_BY_LOCALE 說明），統一併進新的「戶外空間」分類。
   *   - 陽台／Balcony：v26 拿掉陽台分類時因為沒有清楚對應到哪個新分類，一直沒有處理、
   *     維持當一般自訂空間。這次「花園」改名成語意更廣的「戶外空間」之後有了合理的
   *     去處，這裡一併救回來，不用再讓使用者自己手動處理這個從 v26 就存在的孤兒分類。
   *   - 書房／Study／書斎／서재：這幾個是「書房」分類併入「辦公室」之前的舊字串，統一
   *     併進「辦公室」分類（見 i18n.js 同一段說明——JP／KR 官網自己的真實選單都是把
   *     這兩個分類合併成一個，不是兩個獨立分類）。
   */
  const LEGACY_ROOM_ALIASES = {
    "dining room": "餐廳",
    entryway: "玄關",
    "花園": "戶外空間",
    garden: "戶外空間",
    "ガーデン": "戶外空間",
    "정원": "戶外空間",
    "陽台": "戶外空間",
    balcony: "戶外空間",
    "書房": "辦公室",
    study: "辦公室",
    "書斎": "辦公室",
    "서재": "辦公室"
  };

  function buildDefaultRoomLookup() {
    const lookup = new Map();
    i18n.LOCALES.forEach((locale) => {
      i18n.getDefaultRooms(locale).forEach((name, idx) => lookup.set(normalizeRoomKey(name), idx));
    });
    const zhTWRooms = i18n.getDefaultRooms("zh-TW");
    Object.keys(LEGACY_ROOM_ALIASES).forEach((legacyKey) => {
      const idx = zhTWRooms.indexOf(LEGACY_ROOM_ALIASES[legacyKey]);
      if (idx !== -1 && !lookup.has(legacyKey)) lookup.set(legacyKey, idx);
    });
    return lookup;
  }

  async function cleanupRoomNamesForLocale(items, settings, locale) {
    const lookup = buildDefaultRoomLookup();
    const targetRooms = i18n.getDefaultRooms(locale);
    const rename = (name) => {
      const idx = lookup.get(normalizeRoomKey(name));
      return idx === undefined ? name : targetRooms[idx];
    };

    let itemsChanged = false;
    items.forEach((item) => {
      const renamed = rename(item.room);
      if (renamed !== item.room) {
        item.room = renamed;
        itemsChanged = true;
      }
    });
    if (itemsChanged) await storage.setItems(items);

    if (Array.isArray(settings.rooms)) {
      const renamedRooms = settings.rooms.map(rename);
      const roomsChanged = renamedRooms.some((r, i) => r !== settings.rooms[i]);
      if (roomsChanged) settings = await storage.setSettings({ rooms: renamedRooms });
    }
    if (state.activeRoom !== ALL_ROOMS) state.activeRoom = rename(state.activeRoom);
    return { items, settings };
  }

  /**
   * refresh() 可能被同時觸發好幾次：cleanupRoomNamesForLocale() 切換語言時會連續呼叫
   * storage.setItems()／storage.setSettings() 兩次，各自觸發一次 chrome.storage.onChanged
   * → storage.onChange(refresh) → 又呼叫一次 refresh()；如果沒有防護，這些呼叫會同時
   * 並行執行，各自獨立讀一份 items/settings、各自獨立跑一次改名邏輯、各自獨立寫回——
   * 寫入順序如果跟預期不同，後寫入的那次可能是讀到「只改了一半」的舊資料寫回去，使用者
   * 實測回報過空間名稱切換語言後變成新舊語言混在一起，根因就是這種競態，不是改名邏輯
   * 本身寫錯。這裡用一個簡單的「同時間只允許一個真正在跑」佇列：呼叫時如果已經有一個
   * refresh 在執行，不另外啟動新的一份，只記一個「還要再跑一次」的旗標，等目前這份
   * 執行完再連續補跑一次（撈到當下最新的 storage 內容），不會有兩份同時讀寫同一批資料。
   */
  let refreshInFlight = null;
  let refreshQueuedAgain = false;
  function refresh() {
    if (refreshInFlight) {
      refreshQueuedAgain = true;
      return refreshInFlight;
    }
    refreshInFlight = (async () => {
      do {
        refreshQueuedAgain = false;
        await doRefresh();
      } while (refreshQueuedAgain);
      refreshInFlight = null;
    })();
    return refreshInFlight;
  }

  async function doRefresh() {
    let [items, settings] = await Promise.all([storage.getItems(), storage.getSettings()]);
    items = await cleanupLegacyNames(items);
    settings = await cleanupOtherRoomRename(items, settings);

    // 使用者在設定裡明確選過的語言（settings.locale）跟目前套用的語言不一樣時，代表
    // 剛存了新的語言偏好——面板的固定外殼（buildRoot()）只在掛載時組一次，不會自動
    // 跟著 state 改變重繪，這裡整個重建一次外殼套用新語言。重建只換 .root 底下的
    // DOM，不會重複註冊 storage.onChange（那行只在 mountPanel() 呼叫一次），也不會
    // 動到 state/selectedIds 這些模組層級狀態，所以 activeRoom、已勾選的項目都會
    // 維持原樣，只有畫面文字語言改變。
    const resolvedLocale = i18n.resolveLocale(settings.locale);
    if (resolvedLocale !== currentLocale) {
      currentLocale = resolvedLocale;
      buildRoot();
    }
    ({ items, settings } = await cleanupRoomNamesForLocale(items, settings, currentLocale));

    state.items = items;
    state.settings = settings;
    state.rooms = settings.rooms;
    if (state.activeRoom !== ALL_ROOMS && !state.rooms.includes(state.activeRoom)) state.activeRoom = ALL_ROOMS;
    // 商品可能已經被移除（例如在別的分頁刪除），選取狀態要跟著清掉，不然刪除已選取
    // 會想刪一個早就不存在的 id
    const validIds = new Set(state.items.map((i) => i.id));
    selectedIds.forEach((id) => {
      if (!validIds.has(id)) selectedIds.delete(id);
    });
    renderChips();
    renderList();
    renderTotals();
    updateToolbar();
    // 擴充功能關閉時把浮動標籤藏起來（回到跟官網一模一樣的畫面），但面板本身
    // 還是可以用工具列圖示強制打開 —— 不然關掉之後就沒有入口可以再打開設定了。
    els.tab.style.display = state.settings.extensionEnabled === false ? "none" : "";
    // 清單內容變了（例如剛把 Planner 商品加進去），順便把浮動按鈕上的文字同步一下
    if (plannerProduct) updatePlannerQuickAddLabel();
  }

  /**
   * 判斷目前這個設計是不是已經在清單裡，優先看 plannerEditingItemId（存/改過一次後就
   * 記住的那筆項目 id，可靠、不受名稱異動影響）；只有從來沒存過（id 是 null）才退回用
   * sameProduct() 拿目前擷取到的資料去比對。不能只靠 sameProduct(plannerProduct)——
   * 如果這個設計沒有設計編號（例如 #/summary 畫面），比對只能靠名稱，使用者一旦透過
   * 表單改了名稱，plannerProduct 裡還是舊的自動擷取名稱，會誤判成「還沒加入」。
   */
  function updatePlannerQuickAddLabel() {
    const inList =
      (plannerEditingItemId && state.items.some((i) => i.id === plannerEditingItemId)) ||
      state.items.some((i) => storage.sameProduct(i, plannerProduct));
    els.plannerQuickAddLabel.textContent = inList ? t("quickAdd.floatingLabelAdded") : t("quickAdd.floatingLabelAdd");
  }

  /**
   * 這個表單彈窗現在兩種情境共用：Planner 抓到的名稱／金額都只是最佳猜測（金額固定 0，
   * 名稱可能是通用字樣），需要使用者自己確認/修改；一般商品頁（TW/HK、全球平台）的資料
   * 已經跟原生愛心按鈕共用同一套可靠的擷取邏輯，預填的內容通常是對的，但還是先讓使用者
   * 看一眼再確認送出，比直接默默加入更保險。文案（標題／說明／貨號欄位標籤）依
   * adapter.isPlannerPage() 動態切換，不能寫死成 Planner 專屬的字樣。
   */
  function openPlannerAddModal(product) {
    // 優先用已經記住的項目 id 找既有項目（見 updatePlannerQuickAddLabel 的說明），
    // 找不到才退回用 sameProduct 比對目前擷取到的資料。記住是在編輯哪一筆既有項目，
    // 送出時才能直接改這筆資料本身，而不是刪掉重新加一筆新的（id/加入時間都會變）。
    const existingById = plannerEditingItemId ? state.items.find((i) => i.id === plannerEditingItemId) : null;
    const existing = existingById || state.items.find((i) => storage.sameProduct(i, product));
    plannerEditingItemId = existing ? existing.id : null;
    const onPlanner = adapter.isPlannerPage();
    let base = existing || product;
    // 舊版可能已經把土耳其頁面的「Ürün Bilgileri」（商品資訊）存成名稱。一般商品頁重新
    // 擷取到正確名稱後，表單應以新名稱修復這種已知通用字樣；其他使用者自行修改的名稱
    // 仍優先保留，不會被自動覆蓋。按下儲存後沿用既有 id，直接更新原項目。
    if (
      !onPlanner &&
      existing &&
      storage.isGenericProductName(existing.name) &&
      product.name &&
      !storage.isGenericProductName(product.name)
    ) {
      base = {
        ...existing,
        name: product.name,
        price: Number(product.price) > 0 ? product.price : existing.price,
        articleNo: product.articleNo || existing.articleNo,
        url: product.url || existing.url,
        image: product.image || existing.image
      };
    }

    els.plannerAddTitle.textContent = onPlanner ? t("quickAdd.titlePlanner") : t("quickAdd.titleProduct");
    els.plannerAddDesc.textContent = onPlanner ? t("quickAdd.descPlanner") : t("quickAdd.descProduct");
    els.plannerAddArticleNoLabel.textContent = onPlanner ? t("quickAdd.articleNoLabelPlanner") : t("quickAdd.articleNoLabelProduct");
    els.plannerAddArticleNo.placeholder = onPlanner ? t("quickAdd.articleNoPlaceholderPlanner") : "";

    els.plannerAddName.value = base.name || "";
    els.plannerAddArticleNo.value = base.articleNo || "";
    els.plannerAddPrice.value = base.price ? formatPriceInputValue(String(base.price)) : "";
    els.plannerAddRoom.innerHTML = state.rooms.map((r) => `<option value="${escapeHtml(r)}">${escapeHtml(r)}</option>`).join("");
    els.plannerAddRoom.value = base.room && state.rooms.includes(base.room) ? base.room : state.rooms[0];
    els.btnConfirmPlannerAdd.textContent = plannerEditingItemId ? t("quickAdd.saveToList") : t("quickAdd.addToList");
    els.plannerAddScrim.classList.add("show");
  }

  function closePlannerAddModal() {
    els.plannerAddScrim.classList.remove("show");
  }

  async function confirmPlannerAdd() {
    const name = els.plannerAddName.value.trim();
    if (!name) {
      toast(t("toast.nameRequired"));
      return;
    }
    const room = els.plannerAddRoom.value || state.rooms[0];
    const price = parsePriceInputValue(els.plannerAddPrice.value);
    const articleNo = els.plannerAddArticleNo.value.trim();
    const url = (plannerProduct && plannerProduct.url) || location.href;
    let savedId;
    if (plannerEditingItemId && state.items.some((i) => i.id === plannerEditingItemId)) {
      // 是在改既有項目：直接改這筆資料本身（保留原本的 id／加入時間／數量），
      // 不透過「先移除、再當新商品加入」那條路徑。
      await storage.updateItem(plannerEditingItemId, { name, price, articleNo, room, url });
      savedId = plannerEditingItemId;
      toast(t("toast.updatedRoom", { room }));
    } else {
      const items = await storage.setProductRoom({ name, price, articleNo, url, image: "" }, room);
      savedId = items[items.length - 1].id;
      toast(t("toast.addedToRoom", { room }));
    }
    // 記住剛存的是哪一筆、資料長怎樣：下一次自動擷取（可能還是通用字樣）跑進來時，
    // 浮動按鈕文字不會被打回「加入清單」，見 updatePlannerQuickAddLabel() 的說明。
    plannerEditingItemId = savedId;
    plannerProduct = { name, price, articleNo, url, image: (plannerProduct && plannerProduct.image) || "" };
    closePlannerAddModal();
    updatePlannerQuickAddLabel();
  }

  /**
   * IKEA Planner（設計組合頁）沒有原生的收藏愛心可以攔截，靠 content-script.js
   * 每隔幾秒重新判斷目前網址／標題解析出設計資料後呼叫這裡，顯示一顆浮動按鈕。
   * 點擊後開的是手動輸入表單（openPlannerAddModal），不直接把自動抓到的資料加進去。
   *
   * 這裡會每幾秒被重新呼叫一次（輪詢），如果偵測到設計編號跟上一次不一樣，代表使用者
   * 切去看了另一個設計，這時候才把 plannerEditingItemId 清掉——不然使用者剛存好
   * 設計 A、還沒等到下一次輪詢就切去看設計 B，畫面會誤把設計 A 存的那筆項目當成
   * 設計 B 已經存過。兩邊都沒有設計編號（例如 #/summary 畫面）時沒辦法判斷是不是換了
   * 設計，保守起見當作沒換，避免無謂清空剛建立的追蹤。
   */
  function showPlannerQuickAdd(product) {
    const isDifferentDesign =
      plannerProduct && plannerProduct.articleNo && product.articleNo && product.articleNo !== plannerProduct.articleNo;
    if (isDifferentDesign) plannerEditingItemId = null;
    plannerProduct = product;
    if (!els.plannerQuickAdd) return;
    updatePlannerQuickAddLabel();
    els.plannerQuickAdd.hidden = false;
  }

  function hidePlannerQuickAdd() {
    plannerProduct = null;
    plannerEditingItemId = null;
    if (els.plannerQuickAdd) els.plannerQuickAdd.hidden = true;
    closePop();
  }

  function roomCount(room) {
    return room === ALL_ROOMS ? state.items.length : state.items.filter((i) => i.room === room).length;
  }
  function roomTotal(room) {
    const list = room === ALL_ROOMS ? state.items : state.items.filter((i) => i.room === room);
    return list.reduce((s, i) => s + i.price * i.qty, 0);
  }

  function renderChips() {
    const rooms = [ALL_ROOMS, ...state.rooms];
    els.roomChips.innerHTML = "";
    rooms.forEach((room) => {
      const c = roomCount(room);
      const roomLabel = room === ALL_ROOMS ? t("room.all") : room;
      const chip = document.createElement("button");
      chip.className = "chip" + (room === state.activeRoom ? " active" : "") + (c === 0 ? " zero" : "");
      chip.textContent = t("chip.roomCount", { room: roomLabel, count: c });
      chip.addEventListener("click", () => {
        state.activeRoom = room;
        renderChips();
        renderList();
        renderTotals();
        updateToolbar();
      });
      els.roomChips.appendChild(chip);
    });
  }

  function renderList() {
    const list = state.activeRoom === ALL_ROOMS ? state.items : state.items.filter((i) => i.room === state.activeRoom);
    els.itemList.innerHTML = "";
    if (list.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = state.activeRoom === ALL_ROOMS ? t("empty.allRooms") : t("empty.room", { room: state.activeRoom });
      els.itemList.appendChild(empty);
      return;
    }
    list.forEach((item) => {
      const row = document.createElement("div");
      row.className = "item-row";
      row.innerHTML = `
        <input type="checkbox" class="item-checkbox" data-id="${item.id}" ${selectedIds.has(item.id) ? "checked" : ""} aria-label="${escapeHtml(t("item.selectAriaLabel", { name: item.name }))}">
        <div class="item-info">
          ${item.url ? `<a class="item-name" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.name)}</a>` : `<div class="item-name">${escapeHtml(item.name)}</div>`}
          <div class="item-meta">
            ${item.articleNo && item.articleNo !== "—" ? `<span>${escapeHtml(t("item.articleNoPrefix", { code: item.articleNo }))}</span>` : ""}
            <span class="room-tag" data-id="${item.id}">${escapeHtml(item.room)} ▾</span>
          </div>
          <div class="qty-row" data-id="${item.id}">
            <button class="qty-btn" data-act="dec">−</button>
            <span class="qty-val">${item.qty}</span>
            <button class="qty-btn" data-act="inc">+</button>
          </div>
        </div>
        <div class="item-right">
          <button class="remove-btn" data-id="${item.id}">${ICONS.trash}</button>
          <button class="item-price" type="button" data-id="${item.id}" title="${t("item.priceEditTitle")}">${fmt(item.price * item.qty)}</button>
        </div>
      `;
      els.itemList.appendChild(row);
    });

    els.itemList.querySelectorAll(".item-checkbox").forEach((cb) => {
      cb.addEventListener("change", () => {
        const id = cb.getAttribute("data-id");
        if (cb.checked) selectedIds.add(id);
        else selectedIds.delete(id);
        updateToolbar();
      });
    });
    els.itemList.querySelectorAll(".qty-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.closest(".qty-row").getAttribute("data-id");
        const item = state.items.find((i) => i.id === id);
        if (!item) return;
        item.qty = btn.getAttribute("data-act") === "inc" ? item.qty + 1 : Math.max(1, item.qty - 1);
        await storage.updateItem(id, { qty: item.qty });
      });
    });
    els.itemList.querySelectorAll(".remove-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        selectedIds.delete(btn.getAttribute("data-id"));
        await storage.removeItem(btn.getAttribute("data-id"));
        toast(t("toast.itemRemoved"));
      });
    });
    els.itemList.querySelectorAll(".room-tag").forEach((tag) => {
      tag.addEventListener("click", (e) => {
        e.stopPropagation();
        openRoomPopover(tag, { itemId: tag.getAttribute("data-id") });
      });
    });
    els.itemList.querySelectorAll(".item-price").forEach((priceBtn) => {
      priceBtn.addEventListener("click", () => startEditPrice(priceBtn));
    });
  }

  /**
   * 單價可以直接點擊修改，主要是給 IKEA Planner 設計組合用的：那類商品沒有單一
   * 官網售價可以爬（3D 組合、規格因人而異），加入清單時單價一律預設 0，需要使用者
   * 自己看設計頁的估價後手動填進來；一般商品當然也可以用同一個入口修正金額。
   */
  function startEditPrice(priceBtn) {
    const id = priceBtn.getAttribute("data-id");
    const item = state.items.find((i) => i.id === id);
    if (!item) return;
    const input = document.createElement("input");
    input.type = "number";
    input.className = "item-price-input";
    input.min = "0";
    // 0.01 而不是 1：歐元/英鎊這類有小數的幣別，手動修正單價時也要能輸入小數，
    // 不要被 step="1" 的瀏覽器原生驗證擋掉或悄悄捨去小數，見 fmt() 的說明。
    input.step = "0.01";
    input.value = item.price || "";
    input.placeholder = t("item.priceInputPlaceholder");
    priceBtn.replaceWith(input);
    input.focus();
    input.select();
    let committed = false;
    const commit = async () => {
      if (committed) return;
      committed = true;
      const val = Math.max(0, Number(input.value) || 0);
      await storage.updateItem(id, { price: val });
    };
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") input.blur();
      else if (e.key === "Escape") {
        committed = true;
        renderList();
      }
    });
    input.addEventListener("blur", commit);
  }

  function renderTotals() {
    const total = roomTotal(state.activeRoom);
    els.totalLabel.textContent = state.activeRoom === ALL_ROOMS ? t("totals.grand") : t("totals.roomSubtotal", { room: state.activeRoom });
    els.totalValue.textContent = fmt(total);
    els.headSubtitle.textContent =
      state.items.length === 0 ? t("drawer.emptySubtitle") : t("drawer.subtitleWithItems", { count: state.items.length, total: fmt(roomTotal(ALL_ROOMS)) });
    els.tabBadge.textContent = String(state.items.length);
  }

  // ---- 複選 / 全選 / 刪除已選取 ----
  function visibleItems() {
    return state.activeRoom === ALL_ROOMS ? state.items : state.items.filter((i) => i.room === state.activeRoom);
  }
  /** 全選 checkbox 只操作「目前篩選出來看得到」的項目，跨空間刪除清單裡累積選取的其他項目不受影響 */
  function updateToolbar() {
    const visible = visibleItems();
    const visibleSelectedCount = visible.filter((i) => selectedIds.has(i.id)).length;
    els.selectAllCheckbox.checked = visible.length > 0 && visibleSelectedCount === visible.length;
    els.selectAllCheckbox.indeterminate = visibleSelectedCount > 0 && visibleSelectedCount < visible.length;
    els.bulkDeleteLabel.textContent = t("toolbar.bulkDelete", { count: selectedIds.size });
    els.btnBulkDelete.hidden = selectedIds.size === 0;
  }
  function onToggleSelectAll() {
    const visible = visibleItems();
    if (els.selectAllCheckbox.checked) {
      visible.forEach((i) => selectedIds.add(i.id));
    } else {
      visible.forEach((i) => selectedIds.delete(i.id));
    }
    renderList();
    updateToolbar();
  }
  async function onBulkDelete() {
    if (selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    selectedIds.clear();
    await storage.removeItems(ids);
    toast(t("toast.bulkDeleted", { count: ids.length }));
  }

  // ---- room popover：用於官網愛心按鈕攔截後 / 清單項目的空間標籤 ----
  let activePop = null;
  function closePop() {
    if (activePop) {
      activePop.remove();
      activePop = null;
      document.removeEventListener("click", onDocClickClosePop, true);
    }
  }
  function onDocClickClosePop(e) {
    if (activePop && !activePop.contains(e.target)) closePop();
  }

  function openRoomPopover(anchorEl, opts) {
    closePop();
    const rect = anchorEl.getBoundingClientRect();
    const pop = document.createElement("div");
    pop.className = "pop";
    let top = rect.bottom + 6;
    if (top + 280 > window.innerHeight) top = rect.top - 8 - 260;
    pop.style.top = Math.max(8, top) + "px";
    pop.style.left = Math.min(window.innerWidth - 208, Math.max(8, rect.left - 150)) + "px";

    const label = document.createElement("div");
    label.className = "pop-label";
    label.textContent = t("popover.chooseRoom");
    pop.appendChild(label);

    state.rooms.forEach((room) => {
      const b = document.createElement("button");
      b.textContent = room;
      b.addEventListener("click", async () => {
        if (opts.product) {
          await storage.setProductRoom(opts.product, room);
          toast(t("toast.addedToRoom", { room }));
        } else if (opts.itemId) {
          await storage.updateItem(opts.itemId, { room });
        }
        closePop();
      });
      pop.appendChild(b);
    });

    if (opts.product && state.items.some((i) => storage.sameProduct(i, opts.product))) {
      const removeBtn = document.createElement("button");
      removeBtn.className = "danger";
      removeBtn.textContent = t("popover.removeFavorite");
      removeBtn.addEventListener("click", async () => {
        await storage.removeProduct(opts.product);
        toast(t("toast.favoriteRemoved"));
        closePop();
      });
      pop.appendChild(removeBtn);
    }

    shadow.querySelector(".root").appendChild(pop);
    activePop = pop;
    setTimeout(() => document.addEventListener("click", onDocClickClosePop, true), 0);
  }

  // ---- settings ----
  function renderRoomManage() {
    els.roomManage.innerHTML = "";
    state.rooms.forEach((room) => {
      const count = roomCount(room);
      const chip = document.createElement("span");
      chip.className = "chip";
      chip.innerHTML = `${room} (${count})`;
      if (count === 0) {
        const del = document.createElement("button");
        del.textContent = "✕";
        del.title = t("item.removeRoomTitle");
        del.addEventListener("click", async () => {
          state.rooms = state.rooms.filter((r) => r !== room);
          renderRoomManage();
        });
        chip.appendChild(del);
      }
      els.roomManage.appendChild(chip);
    });
  }
  function openSettings() {
    els.settingsEmail.value = state.settings.defaultEmail || "";
    els.settingsEnabledToggle.checked = state.settings.extensionEnabled !== false;
    // settings.locale 是空字串代表使用者還沒手動選過，currentLocale 這時候已經是
    // 依網站國別判斷出來的語言（doRefresh() 裡持續同步），直接拿來當下拉選單的
    // 預選值，不需要另外一個「自動」選項。
    els.settingsLocale.value = state.settings.locale || currentLocale;
    renderRoomManage();
    els.settingsScrim.classList.add("show");
  }
  function closeSettings() {
    els.settingsScrim.classList.remove("show");
  }
  function addRoomFromInput() {
    const name = els.newRoomInput.value.trim();
    if (!name) return;
    const key = normalizeRoomKey(name);
    if (!state.rooms.some((r) => normalizeRoomKey(r) === key)) state.rooms.push(name);
    els.newRoomInput.value = "";
    renderRoomManage();
  }
  /**
   * 只會把目前空間清單裡缺少的預設空間補回來，不會刪除任何自訂空間或動到商品。
   * 用 normalizeRoomKey 比對「是否已存在」，不是單純的字串相等——如果直接用
   * state.rooms.includes(room)，一旦清單裡卡著一個大小寫/用字不同的舊資料孤兒
   * （例如「Living Room」而不是現在的「Living room」），這裡會誤判成「還沒有」而
   * 把新的一份也加進去，變成兩個看起來重複的空間分類。這正是使用者這次回報「空間
   * 分類重複」的實際成因之一：卡住不會被 cleanupRoomNamesForLocale() 辨識出來的舊
   * 名稱，被這裡的 restoreDefaultRooms() 誤判成缺少而重複加入。
   */
  function restoreDefaultRooms() {
    const existingKeys = new Set(state.rooms.map(normalizeRoomKey));
    i18n.getDefaultRooms(currentLocale).forEach((room) => {
      const key = normalizeRoomKey(room);
      if (!existingKeys.has(key)) {
        state.rooms.push(room);
        existingKeys.add(key);
      }
    });
    renderRoomManage();
    toast(t("toast.roomsRestored"));
  }
  async function saveSettings() {
    await storage.setSettings({
      defaultEmail: els.settingsEmail.value.trim(),
      rooms: state.rooms,
      extensionEnabled: els.settingsEnabledToggle.checked,
      locale: els.settingsLocale.value
    });
    closeSettings();
    toast(els.settingsEnabledToggle.checked ? t("toast.settingsSaved") : t("toast.extensionPaused"));
  }

  // ---- 備份與還原：PDF 匯出時把清單編碼成一段純 ASCII 文字嵌進去，清單被誤刪的話，
  // 從 PDF 裡把那段文字複製回來貼在這裡就能救回。用 base64 而不是直接放中文，是因為
  // 瀏覽器印出 PDF 時，中文很可能是用內嵌字型的字符索引畫出來的，不一定能被可靠地
  // 複製回原本的文字；base64 全部是 ASCII，PDF 文字圖層對這種內容的還原一向可靠。
  const BACKUP_MARKER = "IKEAWISHLIST_BACKUP_V1:";

  function toBase64Utf8(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    bytes.forEach((b) => (binary += String.fromCharCode(b)));
    return btoa(binary);
  }
  function fromBase64Utf8(b64) {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function buildBackupText() {
    const payload = {
      v: 1,
      market: storage.currentMarket(),
      exportedAt: Date.now(),
      items: state.items.map((i) => ({
        name: i.name,
        price: i.price,
        qty: i.qty,
        room: i.room,
        articleNo: i.articleNo,
        url: i.url,
        image: i.image
      }))
    };
    return BACKUP_MARKER + toBase64Utf8(JSON.stringify(payload));
  }

  let restoreParsedItems = [];

  function openRestoreModal() {
    els.restoreTextarea.value = "";
    showRestoreStep("paste");
    els.restoreScrim.classList.add("show");
  }
  function closeRestoreModal() {
    els.restoreScrim.classList.remove("show");
  }
  function showRestoreStep(step) {
    els.restoreStepPaste.hidden = step !== "paste";
    els.restoreStepReview.hidden = step !== "review";
  }

  function parseRestoreText() {
    const raw = els.restoreTextarea.value;
    const idx = raw.indexOf(BACKUP_MARKER);
    if (idx === -1) {
      toast(t("toast.backupMarkerNotFound"));
      return;
    }
    // PDF 裡這段文字通常會換行顯示，從 PDF 複製出來時可能夾帶換行/空白，
    // base64 本身不會有空白字元，直接全部拿掉最安全。
    const b64 = raw.slice(idx + BACKUP_MARKER.length).replace(/\s+/g, "");
    let payload;
    try {
      payload = JSON.parse(fromBase64Utf8(b64));
    } catch (e) {
      toast(t("toast.backupCorrupted"));
      return;
    }
    if (!payload || !Array.isArray(payload.items) || payload.items.length === 0) {
      toast(t("toast.backupEmpty"));
      return;
    }
    restoreParsedItems = payload.items;
    renderRestoreReview();
    showRestoreStep("review");
  }

  function renderRestoreReview() {
    els.restoreReviewSummary.textContent = t("restore.reviewSummary", { count: restoreParsedItems.length });
    els.restoreCheckList.innerHTML = "";
    restoreParsedItems.forEach((item, idx) => {
      const row = document.createElement("label");
      row.className = "restore-row";
      row.innerHTML = `
        <input type="checkbox" checked data-idx="${idx}">
        <span>
          <div class="restore-row-name">${escapeHtml(item.name)}</div>
          <div class="restore-row-meta">${escapeHtml(item.room || i18n.getDefaultRooms(currentLocale)[i18n.getDefaultRooms(currentLocale).length - 1])}・${fmt(item.price || 0)} x${item.qty || 1}</div>
        </span>
      `;
      els.restoreCheckList.appendChild(row);
    });
  }

  async function confirmRestore() {
    const checked = Array.from(els.restoreCheckList.querySelectorAll("input[type='checkbox']:checked")).map(
      (cb) => restoreParsedItems[Number(cb.getAttribute("data-idx"))]
    );
    if (checked.length === 0) {
      toast(t("toast.nothingSelected"));
      return;
    }
    await storage.importItems(checked);
    closeRestoreModal();
    toast(t("toast.imported", { count: checked.length }));
  }

  // ---- actions: PDF / Email ----
  function buildPrintableDocument() {
    const now = new Date().toLocaleString(currentLocale);
    let body = "";
    state.rooms
      .filter((r) => roomCount(r) > 0)
      .forEach((room) => {
        const list = state.items.filter((i) => i.room === room);
        body += `<h2>${escapeHtml(room)}　<small>${escapeHtml(t("pdf.roomSubtotalSmall", { amount: fmt(roomTotal(room)) }))}</small></h2><table>
          <thead><tr><th>${t("pdf.thProduct")}</th><th>${t("pdf.thArticleNo")}</th><th>${t("pdf.thUnitPrice")}</th><th>${t("pdf.thQty")}</th><th>${t("pdf.thSubtotal")}</th></tr></thead><tbody>`;
        list.forEach((i) => {
          body += `<tr><td>${escapeHtml(i.name)}</td><td>${escapeHtml(i.articleNo || "-")}</td><td>${fmt(i.price)}</td><td>${i.qty}</td><td>${fmt(i.price * i.qty)}</td></tr>`;
        });
        body += `</tbody></table>`;
      });
    // 使用者明確要求：所有輸出/資訊一律不能出現 IKEA 官方 logo 標誌（不管是直接連到官網
    // 自己 host 的 logo 檔案，還是用品牌色模仿 logo 觀感的純文字色塊 fallback）——這支擴充
    // 功能本來就是非官方小工具，PDF 文件頭只留文字標題，不放任何形式的 IKEA 商標圖像。
    return `<!doctype html><html lang="${currentLocale}"><head><meta charset="utf-8"><title>${escapeHtml(t("pdf.docTitle"))}</title>
      <style>
        body{font-family:-apple-system,"Microsoft JhengHei",sans-serif;color:#111;padding:32px;max-width:720px;margin:0 auto;}
        h1{color:#0058A3;margin:0;font-size:22px;}
        .meta{color:#68707A;font-size:13px;margin:6px 0 24px;}
        h2{font-size:15px;border-bottom:2px solid #0058A3;padding-bottom:6px;margin-top:28px;}
        h2 small{color:#68707A;font-weight:400;font-size:12px;float:right;}
        /* 每個空間各自產生一個獨立的 <table>，原本沒有固定欄寬時，瀏覽器的 auto table-layout
           會依「每一個 table 自己的內容」各自算欄寬——某個空間剛好都是短商品名稱、另一個
           空間有很長的商品名稱，兩個 table 的「商品」欄寬度就會不一樣，肉眼看起來像是不同
           空間的表頭沒對齊。改成 table-layout:fixed + 統一的百分比欄寬，讓文件裡所有表格
           不管內容長短都用同一組欄寬，商品名稱欄位改成允許換行（原本沒有换行規則的話，
           固定欄寬反而會讓長名稱被切斷或溢出）。 */
        table{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px;table-layout:fixed;}
        th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #DEE1E4;overflow-wrap:break-word;}
        th:nth-child(1),td:nth-child(1){width:38%;}
        th:nth-child(2),td:nth-child(2){width:20%;}
        th:nth-child(3),td:nth-child(3){width:16%;}
        th:nth-child(4),td:nth-child(4){width:10%;}
        th:nth-child(5),td:nth-child(5){width:16%;}
        th{color:#68707A;font-weight:600;}
        .grand{margin-top:24px;text-align:right;font-size:18px;font-weight:800;color:#0058A3;}
        .backup-block{margin-top:32px;padding-top:14px;border-top:1px dashed #DEE1E4;}
        .backup-label{font-size:10px;color:#68707A;margin-bottom:4px;}
        .backup-text{font-size:8px;font-family:"Courier New",monospace;color:#AAAAAA;word-break:break-all;line-height:1.6;}
        .footer-note{margin-top:16px;font-size:10.5px;color:#929292;text-align:center;}
        @media print{ body{padding:0;} }
      </style></head><body>
      <div class="doc-header">
        <h1>${escapeHtml(t("pdf.docTitle"))}</h1>
      </div>
      <div class="meta">${escapeHtml(t("pdf.generatedAt", { time: now }))}</div>
      ${body}
      <div class="grand">${escapeHtml(t("pdf.grandTotal", { amount: fmt(roomTotal(ALL_ROOMS)) }))}</div>
      <div class="backup-block">
        <div class="backup-label">${escapeHtml(t("pdf.backupLabel"))}</div>
        <div class="backup-text">${escapeHtml(buildBackupText())}</div>
      </div>
      <div class="footer-note">${escapeHtml(t("pdf.footerNote"))}</div>
      </body></html>`;
  }

  function onExportPdf() {
    if (state.items.length === 0) {
      toast(t("toast.listEmpty"));
      return;
    }
    // 注意：不能加 noopener —— 加了之後 window.open() 一定回傳 null（規格就是這樣設計的，
    // 用來阻斷新視窗拿到 opener 參照），但我們後面需要 w.document.write()/w.print()，
    // 一定要拿到真正的視窗參照，所以這裡不能用 noopener。
    const w = window.open("", "_blank", "width=800,height=900");
    if (!w) {
      toast(t("toast.popupBlocked"));
      return;
    }
    w.document.write(buildPrintableDocument());
    w.document.close();
    w.focus();
    setTimeout(() => {
      try {
        w.print();
      } catch (e) {
        /* 使用者可自行在新分頁按 Ctrl+P 另存為 PDF */
      }
    }, 350);
    toast(t("toast.printOpened"));
  }

  function onEmailList() {
    if (state.items.length === 0) {
      toast(t("toast.listEmpty"));
      return;
    }
    // 刻意不連動呼叫 onExportPdf()：兩個按鈕各自獨立，只做自己說的那件事，
    // 需要 PDF 附件的話請另外按「匯出 PDF」。
    const lines = [];
    state.rooms
      .filter((r) => roomCount(r) > 0)
      .forEach((room) => {
        lines.push(t("email.roomLine", { room, amount: fmt(roomTotal(room)) }));
        state.items
          .filter((i) => i.room === room)
          .forEach((i) => lines.push(`・${i.name} x${i.qty}　${fmt(i.price * i.qty)}`));
      });
    lines.push("", t("pdf.grandTotal", { amount: fmt(roomTotal(ALL_ROOMS)) }));
    let body = lines.join("\n");
    if (body.length > 1500) body = body.slice(0, 1500) + "\n" + t("email.truncateNote");
    const to = state.settings.defaultEmail || "";
    const mailto = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(t("pdf.docTitle"))}&body=${encodeURIComponent(body)}`;
    const a = document.createElement("a");
    a.href = mailto;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast(t("toast.emailOpened"));
  }

  function toast(msg) {
    const toastEl = document.createElement("div");
    toastEl.className = "toast";
    toastEl.textContent = msg;
    els.toastRegion.appendChild(toastEl);
    requestAnimationFrame(() => toastEl.classList.add("show"));
    setTimeout(() => {
      toastEl.classList.remove("show");
      setTimeout(() => toastEl.remove(), 220);
    }, 2600);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // ---- 供 content-script.js 呼叫的公開 API ----
  global.__ikeaPanel = {
    mount: mountPanel,
    toggle: () => (els.drawer.classList.contains("open") ? closeDrawer() : openDrawer()),
    open: openDrawer,
    /**
     * 官網原生愛心按鈕被攔截點擊後呼叫這裡：在按鈕旁邊開一個「選空間」彈窗，
     * product = { name, price, image, articleNo, url }
     */
    openFavoritePopover: (anchorEl, product) => {
      openRoomPopover(anchorEl, { product });
    },
    /** 攔截到點擊，但抓不到商品名稱/價格時呼叫這裡，讓使用者至少知道發生了什麼事 */
    notifyExtractionFailed: () => toast(t("toast.extractionFailed")),
    /** IKEA Planner 設計組合頁：顯示/隱藏浮動的「加入採購清單」按鈕 */
    showPlannerQuickAdd,
    hidePlannerQuickAdd
  };
})(window);
