# 開發筆記（Traditional Chinese only — 內部維護參考，不提供翻譯）

這份文件收錄的是選擇器判斷依據、bug 根因分析、各市場實測細節這類開發過程中的技術筆記，主要給日後維護這支擴充功能的人（包含未來的自己）參考，不是使用者說明文件。使用者導向的說明請見 [README.md](README.md)（英文為主）或對應語言版本（[README.zh-TW.md](docs/readme/README.zh-TW.md)／[README.ja.md](docs/readme/README.ja.md)／[README.ko.md](docs/readme/README.ko.md)）。

## 已移除的功能：一鍵加入官網購物車

v2 曾經做過「背景依序開分頁、自動點擊官網加入購物車按鈕、連續按數量+」的自動化，但實測後會被官網導到別的商品頁、沒辦法可靠完成，使用者確認後**直接移除**，不留一個看起來能用、實際上不可靠的功能。目前清單的「拿去採購」路徑是匯出 PDF 或 Email 寄送內容，逛街或結帳時對照著手動加入官網購物車：[https://www.ikea.com.tw/zh/shoppingcart](https://www.ikea.com.tw/zh/shoppingcart)。

## 官網其實同時跑著兩套前端系統

從使用者回報的實際 HTML 才發現：ikea.com.tw 目前**新舊兩套元件系統並存**，同一個商品頁裡不同區塊可能用不同系統渲染：

- **舊系統**：jQuery + 自訂 Vue 元件（bbVue），class 長得像 `.itemBlock`／`.card-favorites`／`.itemName`。例如「最常搭配購買的商品」（Dynamic Yield 輪播）就是這套。
- **新系統**：IKEA 官方的 **Skapa 設計系統 Web Component**（`<skapa-button>`／`<skapa-price>`／`<skapa-image>` 這類自訂元素），class 長得像 `.product-carousel__item`／`.wish-list-button__container`／`.name__container`。例如「其他相關產品」這類推薦區塊已經是這套 —— 看起來是官網正在把頁面逐步遷移到新系統。

`content/site-adapter.js` 的每個選擇器現在都同時列了兩套系統的 class，兩邊都會嘗試。如果之後又遇到抓不到的區塊，很可能是官網又用了第三種版型，抓不到時 Console 會印出實際 DOM 節點，用 DevTools 展開後 Copy outerHTML 回報即可。

## 貨號改用「從網址解析」，不再依賴特定 class

商品網址結尾其實藏著貨號，例如 `.../brimnes-art-90337700` 或 `.../saltsjobaden-spr-09627460`，`-art-` 或 `-spr-` 後面那組 8 碼數字就是貨號，官網視覺上會排成 3-3-2 格式（例如 `903.377.00`）。`extractArticleNoFromUrl()` 直接從連結解析，不管新舊系統、不管找不找得到「貨號」文字的 DOM 元素都能用 —— 這比在頁面上找特定 class 穩定很多，商品清單／輪播卡片現在也能顯示貨號了（雖然官網自己不會在卡片上顯示貨號文字）。TW／HK 網址格式一樣，這招兩地通用。

## 商品名稱結尾的網站字樣會自動砍掉

單一商品頁的 `og:title`／JSON-LD 名稱常常是整頁標題那種 SEO 格式，例如「FÖRSÄLJARE - 餐具櫃, 深米黃色 木/淺米黃色, 140x46x78 厘米 | IKEA 香港及澳門」，後面那截「| IKEA 香港及澳門」（HK）或「| IKEA 線上購物」（TW）是網站字樣，不是商品名稱的一部分。`stripSiteTitleSuffix()` 用「直線符號後面接 IKEA 開頭的文字」這個規則統一砍掉，不用管兩地字樣不一樣，商品名稱本身沒有這個模式的話（多數卡片擷取到的名稱都是）完全不會被誤動。已經加進清單裡、名稱還帶著這截尾巴的舊項目，重新整理面板時也會自動清一次、寫回儲存。

全球平台（`www.ikea.com/{國家}/{語言}`）實測是用破折號、不是直線符號：og:title 長得像「BILLY bookcase white, 80x28x202 cm - IKEA UK」「BILLY Bücherregal, weiß, 80x28x202 cm - IKEA Deutschland」，`stripSiteTitleSuffix()` 已經同時支援直線／連字號／en dash／em dash 這幾種分隔符號。

## 名稱重複接兩次、以及用貨號判斷是不是同一件商品

實測抓到過 STOFTMOLN 這個商品被重複加入清單兩筆，名稱還一筆帶著重複的描述文字（例如「...24 公分，Led吸頂燈/壁燈, ...24 公分」，同一段描述接了兩次）。根因有兩個，都修了：

1. **描述文字被重複接上**：商品名稱有些來源本身就已經包含完整描述（例如 `og:title`／JSON-LD 的名稱），程式碼原本會再檢查一次「有沒有已經包含這段描述文字」才決定要不要另外接上去，但這個檢查是分大小寫的字串比對——同一段描述在名稱裡是「LED」、在獨立的描述元素裡是「Led」的話，比對會判斷成「還沒包含」，結果把同一段文字重複接了一次。改成比對前先都轉小寫，不再分大小寫誤判。
2. **判斷「是不是同一件商品」原本只看名稱字串**：因為描述文字重複接上的關係，同一件商品在兩次擷取時名稱字串可能不完全一樣，用名稱比對就會被誤判成兩件不同商品，各自加一筆進清單。改成：只要兩邊都有貨號，一律以貨號為準（`storage.js` 的 `sameProduct()`），貨號才是真正穩定的身分識別；沒有貨號可比的情況（例如卡片抓不到貨號）才退回用名稱比對，維持原本行為。這個判斷邏輯統一用在加入清單、判斷「已收藏」要不要顯示「移除收藏」按鈕、移除收藏這幾個地方。

**缺貨商品的卡片抓不到貨號**：實測發現缺貨商品（例如 STOFTMOLN 吸頂燈缺貨時）的搜尋結果卡片，官網有時候不會渲染一顆正常的 `<a href>` 商品連結，導致原本「從卡片連結網址解析貨號」這招失效，貨號欄位就是空的。`extractCardProduct()` 現在除了正常的 `<a href>`，也會多試著找 `data-href`／`data-url`／`data-link`／`data-product-url` 這幾種常見的「非 `<a>` 但用 data 屬性存連結」寫法；如果全部都找不到，Console 會印出一則警告和卡片節點，方便直接展開檢查、回報實際 HTML 結構。

**缺貨商品的 PDP 本身也抓不到名稱/貨號**：拿到真實的缺貨 PDP 原始碼後才發現根因不一樣——`isProductPage()` 原本靠「有沒有加入購物車按鈕」判斷是不是商品頁，缺貨時加入購物車按鈕整個被換成「到貨通知我」，導致誤判成「不是商品頁」，`extractProduct()` 根本沒被呼叫。同一份原始碼也帶來解法：PDP 主收藏按鈕（`.addFavorites`）本身就直接帶著 `data-item`（貨號數字）／`data-name`（品牌詞）／`data-price` 這三個屬性，不管缺不缺貨都在，比猜「這是不是商品頁」再去湊 JSON-LD/OG/DOM 可靠很多。新增 `extractProductFromButtonData()`，點擊收藏鈕時優先試這個，抓不到才退回原本三層擷取。

**`data-item` 屬性會少前導零**：實測 NATTJASMIN 床包（`.../nattjasmin-art-00442673`）才發現 `.addFavorites` 的 `data-item` 屬性存的是去掉前導 0 的數字（`"442673"`，只有 6 碼），但網址跟 JSON-LD 的 `sku` 都是完整 8 碼 `00442673`（格式化後 `004.426.73`）。原本直接驗證 `data-item` 是不是 8 碼數字，6 碼的會驗證失敗、貨號變空白（即使名稱、價格都正確抓到）。`extractProductFromButtonData()` 已改成先補零到 8 碼再驗證/格式化。

## 同時支援 ikea.com.tw 與 ikea.com.hk

用 curl 把兩地同一類商品頁的原始碼抓下來比對過（沒有真實瀏覽器可以直接操作，只能這樣驗證）：

- **商品卡片、貨號網址格式完全一樣**：`.itemBlock`／`.itemName`／`.itemFacts`／`.itemOfferPrice`／`.itemNormalPrice`，以及 `-art-`/`-spr-` 貨號網址格式，兩地實測逐字相同，同一套 webroot 平台。
- **收藏按鈕兩地不是同一顆元件**：TW 卡片版型上是 `.card-favorites`；HK 用了自己專屬的套件（`@bitbox/hongkong/wish-list-global`），元件標籤是 `<wish-list-button>`，功能比 TW 更進階（HK 可以建立多個自訂清單，不只是單一收藏）。這個元件最終會渲染成什麼 class 沒辦法用 curl 看到（要等瀏覽器執行完 JS），但把它的 JS bundle 抓下來看裡面的字串，找到跟 TW 一模一樣的 `sk-icon` class 名稱和 `accessibility.wishlist-add`／`accessibility.wishlist-remove` 標籤字串 —— 代表 HK 底層用的也是同一套 Skapa 元件。所以加了 `[a11y-label*='wishlist']` 這個「語意化」選擇器：不管外層包了什麼 class，只要底層是同一顆帶著這個無障礙標籤的 Skapa 按鈕就抓得到，兩地共用。
- **幣別**：`panel.js` 會依網域（`location.hostname`）自動切換 `NT$`／`HK$`。

**清單資料遷移**：分市場儲存上線前，所有清單資料都存在同一把 key 裡，而且都是在 TW 加的。第一次載入這個版本時，`storage.js` 會自動把舊資料原封不動搬進 TW 的清單，只搬一次，不會影響已經加到 TW 清單裡的商品。設定（收件信箱／空間分類／擴充功能開關／面板語言）維持共用一份，不分市場。

## 全球平台支援（www.ikea.com/{國家}/{語言}，約 45 個市場）

TW／HK 是 Dairy Farm 代理商自己的系統，跟 IKEA 官方直營的其他約 45 個市場（英國、德國、美國、法國、日本、澳洲…完整名單來自使用者提供的「IKEA 全球各國官網與商品頁清單」）完全是兩套不同的技術平台，選擇器需要整套重新驗證，不是改個網域設定就能沿用。這次難得有真實瀏覽器可以直接操作（`mcp__Claude_Browser__*`），親自開了英國（`/gb/en/`）、德國（`/de/de/`）、韓國（`/kr/en/`）三個市場逐一比對，確認以下這些是**逐字一致、不隨語言翻譯**的技術性命名：

- **商品頁收藏鈕**：`.pipf-favourite-button`（"pipf" = Product Info Page Frontend）。
- **卡片收藏鈕**：不是靠按鈕自己的 class 或文字（這兩者都會隨語言變，例如英國是「Save ... to shopping list」、德國是「... zum Merkzettel hinzufügen」），而是按鈕內部 SVG 用 `<use href="#plp-add_to_favourites-">` 引用的 sprite id，各市場逐字相同。因為這個 id 藏在按鈕內部、不是按鈕自己的屬性，攔截選擇器用了 CSS `:has()`：`button:has(use[href*='add_to_favourites'])`（Chrome 105+ 才支援，MV3 擴充功能的使用者理論上都是新版 Chrome，風險低）。
- **卡片本身直接帶著乾淨的 data 屬性**：卡片容器上有 `data-product-number`（貨號數字，可能帶 `s` 前綴，見下方）／`data-price`／`data-currency`（ISO 貨幣代碼，例如 GBP／EUR）／`data-product-name`（品牌詞），完全不用像 TW/HK 卡片那樣往上層層找容器、拼湊品牌詞跟描述文字，也不用解析網址反推貨號。**容器的 `data-testid` 不是只有一種寫法**：搜尋結果／一般商品列表頁是 `plp-product-card`，但商品頁下方「相關產品」這類推薦輪播（rr-pip 元件）是 `listing-product-card`——一開始只認前者，導致點推薦輪播卡片的收藏鈕會抓不到卡片容器、fallback 誤抓整頁主商品的資料，選擇器已改成 `[data-testid$='-product-card']`，兩種都收。
- **商品頁的 JSON-LD 是標準 schema.org Product**：`name`／`sku`（已經是 `002.638.50` 這種格式，不需要再轉換）都有，直接沿用既有的 `readJsonLdProduct()`／`readOpenGraphProduct()` 就能用。但 **`offers` 的形狀不只一種**：英國／德國實測是單一 `Offer`（直接有 `.price`），韓國實測是 `AggregateOffer`（本身沒有 `.price`，只有 `highPrice`／`lowPrice` 加一個巢狀 `offers` 陣列，實際價格藏在裡面）——一開始只認前者，韓國商品頁加入清單後金額會變成 0，`extractOfferPrice()` 依序試三種可能位置（單一 Offer 的 `.price` → AggregateOffer 的 `.lowPrice` → 巢狀 offers 陣列裡第一筆的 `.price`）。
- **商品網址貨號格式**：`.../billy-bookcase-white-00263850/`，結尾是「-{8碼數字}/」，沒有 TW/HK 的 `-art-`/`-spr-` 中綴。**組合／可客製商品**（對應 TW/HK 的 `-spr-` 分類，例如 BILLY/OXBERG 系列）貨號前面會多一個 `s`（`.../billy-oxberg-bookcase-with-doors-s29483639/`），韓國搜尋結果實測 22 筆裡有 14 筆是這種；`data-product-number` 屬性上也一樣帶 `s` 前綴。網址解析跟屬性解析都已改成先去掉可能的 `s` 前綴再判斷是不是 8 碼數字。
- **SEO 標題字樣用破折號**：見上方「商品名稱結尾的網站字樣會自動砍掉」章節。
- **貨幣**：`data-currency`／`offers.priceCurrency` 直接給 ISO 代碼，`panel.js` 用一個代碼對符號的對照表換算成常見符號（英鎊£、歐元€、美元$…），對照表裡沒有的市場保守顯示 ISO 代碼本身（例如「AED 」），不猜一個可能顯示錯誤的符號。金額顯示不強制四捨五入成整數，保留 `parsePriceNumber()` 解析出來的原始小數精度（例如英鎊 `£54.99` 不會被捨去成 `£55`）。
- **清單各自獨立**：`storage.js` 的 `currentMarket()` 對這個平台改成從網址路徑解析國家代碼（例如 `/gb/en/` → `GB`），每個國家有自己的清單，不會跟其他市場或 TW/HK 混在一起。

**親自點擊測試過一個重要差異**：這個平台的原生收藏鈕**不需要登入就能直接加入**（按鈕狀態立刻從「加入」變成「移除」，網址完全沒有跳轉去登入頁），跟 TW/HK「沒登入會被導去登入頁」的情況不同——攔截機制原本就是為了繞過這個登入牆而設計的。討論後決定：即使這裡不需要繞登入，還是沿用同一套「攔截點擊、改開我們自己的空間選擇彈窗」架構，讓使用者體驗跨市場一致，也能馬上用上房間分類跟金額計算這些原生功能沒有的東西。

**已知限制**：45 個市場裡只實測過英國、德國、韓國三個，其餘市場理論上是同一套平台但沒有逐一開過驗證，如果遇到選擇器不吻合的市場，麻煩用 DevTools 找到實際的 class／屬性回報。印尼（`ikea.co.id`）依使用者確認是跟 TW/HK 同一套系統。希臘 `ikea.gr`、冰島 `ikea.is`、保加利亞 `ikea.bg`、土耳其 `ikea.com.tr`、賽普勒斯 `ikea.com.cy`、波多黎各 `ikea.pr`、多明尼加 `ikea.com.do` 已加入 manifest，並以自有網域通用擷取器支援商品頁浮動加入、已知原生收藏鈕與可辨識的列表商品卡片。希臘／保加利亞／賽普勒斯的即時 HTML 受反機器人保護，列表卡片所有變體仍屬盡力支援；西班牙離島 `baleares.ikea.es`／`canarias.ikea.es` 仍未驗證。中國（`ikea.cn`）則使用另一套專用支援，見下方「新增 IKEA 中國支援」章節。

## 新增 IKEA 中國（ikea.cn）支援——第三套完全獨立的系統

使用者提供真實 PDP 網址（`https://www.ikea.cn/cn/zh/p/70429946?artType=undefined`），這次用 `mcp__Claude_Browser__*` 直接開真實頁面做 DOM 檢查（不是 curl，SPA 頁面 curl 抓不到 client-side 渲染的內容），確認這是第三套完全獨立的前端——跟 TW/HK 的 dairyfarm webroot、全球平台的 Skapa/React 都不一樣：

- **技術棧**：Vue 3（scoped style 屬性 `data-v-*`）、自己的一套設計系統（class 一律 `i-` 開頭，例如 `i-product-card`／`i-price`／`i-btn`，不是 Skapa 也不是 bbVue）、第三方腳本明顯偏中國本地生態（阿里雲 `alicdn.com`、極驗 Geetest 人機驗證、GrowingIO 埋碼）。
- **PDP 名稱**：品牌詞在 `h1.name`（例如「OFTAST 奥夫塔」），中文描述緊接在同一個 `.info` 容器裡的 `p.des`（例如「饭碗，白色，11 厘米」）——跟 TW/HK「品牌詞＋facts 分開」的模式一樣，合併方式沿用同一套邏輯。
- **PDP 貨號**：`.i-product-identifier__value`，已經是「704.299.46」這種點分隔格式，不需要再用 `formatArticleNo()` 轉換（跟全球平台的 JSON-LD `sku` 一樣）。
- **PDP 金額**：`.i-price__sr-text`（screen-reader 用的純文字版本，內容已經是完整的「¥ 3.99」字串）——但這個 class 整頁到處都是（推薦商品輪播每張卡片都有自己的價格），一定要先把範圍縮小到 `.pip-base-info`（實測確認這個容器只包含「名稱＋收藏鈕＋主商品自己的價格」三塊，不含任何推薦內容）裡面再找，不然會抓到頁面上第一個推薦商品的價格，不是主商品的價格。
- **PDP 商品照片**：`.pip-base-info` 本身不含照片，商品照片在另一個獨立的圖片輪播區塊，用 `img[alt="gallery-img"]` 定位（實測確認這是輪播裡每張商品照片共用的 `alt` 屬性）。原本直接退回抓「整頁第一張 `img`」會抓到頁首的 IKEA logo（一定比商品圖更早出現在 DOM 裡），不是商品照片，這個 bug 在正式定案前就用真實頁面測出來並修正了。
- **PDP 收藏鈕**：`.product-favorite-button` 裡的 `<button aria-label="favorite">`。**實際點擊測試過（登出狀態）**：點下去會整頁導向 `https://www.ikea.cn/cn/zh/profile/login/`——跟這個專案最初在 TW 官網要解決的問題一模一樣，直接證實攔截這顆按鈕是有意義的，不是白做工。
- **清單獨立儲存**：`storage.js` 的 `currentMarket()` 新增了一個明確的 `ikea.cn` 分支，回傳 `"CN"`。**這個分支不能省略**——`currentMarket()` 原本的寫法是「比對到已知網域才回傳對應代碼，其餘一律 fallback `"TW"`」，如果不明確加 CN 分支，中國加的商品會被誤存進使用者的台灣清單裡，兩邊資料混在一起，是這次新增市場時特別注意到、之前加全球平台/印尼時都靠明確分支才沒踩到的同一個陷阱。
- **貨幣符號／PDF logo**：`panel.js` 的 `currencyPrefixFor()` 新增 CN → `¥`（實測官網自己顯示的金額也是這個符號）；PDF 匯出的 logo 網址新增 CN 分支，指向 `https://static.web.ikea.cn/static/images/headerImages/logo.svg`（實測從頁面 header 的 `<img>` 標籤取得，不是猜的路徑，也不是複製一份官方素材塞進擴充功能裡）。

**已知限制**：這次只驗證了 PDP（單一商品頁）。搜尋結果／列表頁的卡片在登出狀態下完全沒有可攔截的收藏鈕——卡片的 top/left/right/bottom slot 在 DOM 裡都是 Vue 的 `<!--v-if-->` 空節點，這個功能可能要登入或滑鼠 hover 才會渲染出來，這次沒有驗證（也沒辦法在這個環境模擬登入狀態）。卡片本身的 `<a>` 也沒有真正的 `href`（純 client-side 路由，程式化點擊測試過沒有成功導覽），沒有可靠的方式反解卡片對應的商品網址/貨號，所以這次只做了 PDP 主收藏鈕跟商品頁的懸浮「加入採購清單」按鈕，卡片收藏鈕留待之後有使用者反應、能提供登入狀態下卡片真實 HTML 時再處理。也只驗證過一個真實商品頁（OFTAST 碗），沒有像全球平台當初驗證英國/德國/韓國三個市場那樣交叉比對第二個商品，但因為這是元件化設計系統（class 命名規律，不是逐頁手刻），單一頁面驗證的可信度比 TW/HK 那種伺服器端渲染、頁面間可能有差異的系統來得高。

## 一般商品頁也有右下角「加入採購清單」浮動按鈕了

原本這顆浮動按鈕只在 `planner.ikea.com.tw`／`planner.ikea.com.hk` 出現（因為 Planner 沒有原生愛心可以攔截）。使用者實測後反應：一般商品頁靠攔截原生愛心按鈕的方式不夠顯眼，不容易察覺這其實是連到擴充功能自己清單的入口（跟官網原生收藏功能長得一樣，點下去彈窗才知道差異）。參考了另一個類似專案（[chienchitung/room-wishlist-extension](https://github.com/chienchitung/room-wishlist-extension)，多電商版本的空間採購清單擴充功能，架構跟本專案高度相似）的作法，把同一顆浮動按鈕也用在一般商品頁：

- `content-script.js` 新增 `setupProductQuickAdd()`，跟 Planner 版的 `setupPlannerPage()` 結構完全對稱——內部的 `syncProductQuickAdd()` 判斷邏輯是「全球平台就用 `extractGlobalProduct()`、TW/HK 就用 `extractProduct()`，抓到商品就顯示按鈕」，一樣有掛載時立即檢查 + 幾次延遲重試（0.6/1.6/3.2 秒）+ **常駐 `setInterval(3000)`** + `storage.onChange` 重新同步，也一樣有節流過的診斷 log（`[IKEA 採購清單][懸浮按鈕]`）。
  - **第一版只有固定延遲重試、沒有常駐輪詢**，實測發現 TW/HK 可以但全球平台的按鈕完全不出現。根因：TW/HK 是傳統伺服器端渲染頁面，JSON-LD 幾乎在 `document_start` 就緒；全球平台是較重的 client-side React/Skapa 應用，商品資料（含 JSON-LD script 標籤）可能在頁面初始化完、甚至額外一次資料抓取完成後才插入 DOM，時間點不固定，3.2 秒的重試視窗內經常還沒渲染出來，之後就再也不會檢查第二次。改成跟 Planner 一樣的常駐 3 秒輪詢後解決，額外好處是這個平台如果用前端路由在同一頁切換不同商品，按鈕內容也會自動同步更新。
- `panel.js` 的按鈕點擊事件**不分流**，Planner 頁跟一般商品頁都開同一個表單彈窗（`openPlannerAddModal`）——原本第一版讓一般商品頁改開「選空間」輕量彈窗（`openRoomPopover`），理由是資料已經可靠、不需要像 Planner 那樣手動輸入；但使用者測試後明確要求「懸浮按鈕打開應該也是會出現表單視窗」，只是資料應該預填、不用像 Planner 那樣手動輸入——也就是「同一個表單，但預填正確資料讓使用者確認」而不是「跳過表單」。`openPlannerAddModal()` 現在依 `adapter.isPlannerPage()` 動態切換標題／說明／貨號欄位標籤文字（`quickAdd.titlePlanner` vs `quickAdd.titleProduct` 等 i18n key），表單欄位預填邏輯完全不變（`base.name`／`base.articleNo`／`base.price`／`base.room`），對一般商品頁來說預填的就是可靠資料，使用者主要是「確認後送出」而非「從頭手動填」。
- 兩個入口（原生愛心攔截走輕量的 `openRoomPopover`／浮動按鈕走完整表單 `openPlannerAddModal`）最終都走同一套 `storage.setProductRoom()`／`sameProduct()` 判斷，不會因為從哪個入口加入就出現不同的重複判斷邏輯。

**加了常駐輪詢後，全球平台的按鈕還是沒出現，追加兩個修正**：

1. **`extractOfferPrice()`／`readJsonLdProduct()` 沒有防到 image 是物件的情況，但這不是「按鈕不出現」的根因**：用真實瀏覽器直接對英國 BILLY 書櫃 PDP 跑過完整的 `extractGlobalProduct()`，確認回傳結果本身沒有拋例外、`name`／`price`／`articleNo` 都正確，只有 `image` 欄位是一整個 schema.org `ImageObject`（`{"@type":"ImageObject","contentUrl":"https://...","height":"2000px",...}`），不是純字串網址——JSON-LD 的 `image` 欄位本來就不保證是字串，這次剛好踩到。新增 `imageUrlFromJsonLd()` 統一轉成字串：字串直接用、陣列取第一個遞迴處理、物件試 `.url`／`.contentUrl`，其餘回傳 `null`（不硬湊）。這個修正是真的 bug，但因為 `extractGlobalProduct()` 沒有拋例外，理論上不會是「按鈕整個不出現」的根因，只是順手修掉。
2. **`setupProductQuickAdd()` 補上防呆**：`syncProductQuickAdd()` 本身原本沒有包 try/catch——如果第一次同步呼叫（`setupProductQuickAdd()` 函式本體的第一行）本身拋出任何未預期的例外，會直接中斷到 `setInterval()`／`storage.onChange()` 那幾行都還沒執行到，整個輪詢機制就永遠不會啟動，跟這支專案很早期就踩過一次的「診斷 log 本身拋例外，弄壞了它後面完全不相關的程式」是同一種錯誤模式（見本檔案「面板文字大小」章節的教訓）。不管理論上 `extractGlobalProduct()` 內部有多少層防呆，都不該讓任何未來可能出現的例外有能力弄壞下面的輪詢註冊——`syncProductQuickAdd()` 整個函式本體現在包一層 try/catch，例外會印警告到 Console 但不會中斷輪詢。
3. **已知限制**：這兩個修正都是根據程式邏輯推理跟真實瀏覽器對頁面資料的驗證做的，但這個開發環境沒辦法把真正的擴充功能載入瀏覽器測試（沒有 Chrome extension 側載能力），所以「懸浮按鈕在全球平台真的會出現」這件事最終還是需要使用者自己重新載入擴充功能、清除分頁快取後實測確認。如果修正後還是沒出現，麻煩打開 DevTools Console，找 `[IKEA 採購清單][懸浮按鈕]` 開頭的診斷訊息貼回來——這行訊息會直接說出是「擴充功能被關閉」「抓不到 JSON-LD」還是「發生例外」，比再猜一輪更快定位問題。

**使用者真的照做貼回了 Console log，這次才找到真正的根因**：`TypeError: adapter.extractGlobalProduct is not a function`——`extractGlobalProduct()` 這個函式本身根本沒有被加進 `site-adapter.js` 最下面 `global.__ikeaAdapter = {...}` 這個公開匯出物件裡！這支函式一直都存在、邏輯也一直是對的（前面用真實瀏覽器測過），但只有內部的 `extractGlobalFavorite()` 會在自己的檔案作用域裡直接呼叫它（不透過 `adapter.` 前綴，單純函式閉包內的直接呼叫，不受匯出物件影響），`content-script.js` 的 `setupProductQuickAdd()` 是這個專案第一次需要「不透過任何按鈕點擊、主動整頁判斷有沒有商品」，寫的時候用的是 `adapter.extractGlobalProduct()`——這個名字從來沒被加進匯出物件，導致每次輪詢都直接丟出 TypeError，被剛加的 try/catch 穩定接住、印警告、跳過、3 秒後重試，永遠沒有機會成功。**前面兩輪修正（常駐輪詢、防呆 try/catch、image bug）全部都是真的問題，但都不是「按鈕不出現」的根因**——被呼叫的函式根本不存在，不管重試幾次、資料多可靠、有沒有例外處理都不會有結果。已修正：把 `extractGlobalProduct` 加進匯出物件；另外寫了一個小工具腳本，抓出 `content-script.js`／`panel.js` 裡所有 `adapter.X(...)` 呼叫、逐一比對匯出物件的 key，確認沒有其他同類型遺漏（結果：全部比對成功，只有這一個）。

**教訓**：v25 那次「用真實瀏覽器把 `extractGlobalProduct()` 的函式本體逐字複製貼上到 Console 執行」的驗證方式，測的是「這段邏輯本身對不對」，沒有測到「這段邏輯有沒有透過正確的路徑被外部呼叫到」——測試腳本裡是直接呼叫本地定義的函式，不是透過 `window.__ikeaAdapter.extractGlobalProduct` 這個真正的呼叫路徑，所以完全沒有機會抓到這個匯出遺漏。之後任何函式間跨檔案呼叫（尤其是新加的 `adapter.X()`／`storage.X()`／`i18n.X()` 這類跨模組呼叫）都應該連匯出物件本身一起核對，不能只驗證邏輯本體。

## 面板文字大小在不同網站看起來不一致的修正

面板本身用 Shadow DOM 隔離樣式，`:host { all:initial }` 理論上已經會把面板的字體大小重設成瀏覽器預設的 16px（跟裝在哪個網站無關），不應該被官網或 Planner 各自的 CSS 影響。但為了保險，額外用 `!important` 釘死 `font-size:16px`，並關掉 `text-size-adjust`（瀏覽器有時候會依整體版面寬度自動放大/縮小文字，比較容易在版面特殊的頁面——例如 Planner 這種 WebGL 應用——被觸發）。**如果修正後兩邊的字仍然看起來不一樣大**：實測證實 Planner 面板文字確實還是比較小。真正可能的原因剩兩種、但光用肉眼看不出來是哪一種：(1) Chrome 對 `planner.ikea.com.tw` 這個網域記了不同的頁面縮放比例；(2) Planner 頁面自己的版面在某個外層元素用了 CSS `zoom`／`transform:scale()` 做響應式縮放——這種效果 Shadow DOM 擋不住，因為 zoom/transform 是繪製層級的效果，不是一般 CSS 屬性繼承，`:host` 的 `all:initial` 對它無效。面板現在會在 Console 印一行 `[IKEA 採購清單][字體診斷]`，比對兩個頁面的 `devicePixelRatio`／body 的 CSS zoom／html 的 transform 數值，才能分辨是哪一種、以及能不能用反向縮放抵銷。這個問題目前仍未定論，兩個頁面的診斷數值曾經完全相同（都無法解釋差異），有可能只是不同視窗大小造成的排版密度錯覺。

## 多語系架構

`content/i18n.js` 提供 `zh-TW`／`en`／`ja`／`ko`／`de`／`fr`／`nl`／`es`／`it`／`pl` 共 10 語言字典（後面 6 種是後來歐洲主要市場那一輪加的，見下方「新增歐洲 6 語言」章節），翻譯範圍刻意限定在「擴充功能自己畫的介面文字」（按鈕、標籤、提示訊息、PDF／Email 匯出內容）跟「12 個內建預設空間分類」（直接取自 IKEA 官網自己的空間分類，原本是 13 個，後來把「花園」併入更廣義的「戶外空間」、「書房」併入「辦公室」，見下方「預設空間分類直接參考 IKEA 官網」章節），不包含使用者真正自己輸入/儲存的資料（Email 地址、手動修改過的商品名稱、使用者自己新增的自訂空間名稱）——這些才是使用者資料，不該被擴充功能自作主張翻譯掉。

**語言判斷邏輯**（`i18n.js` 的 `detectLocale()`）：TW／HK／印尼／Planner 都給繁中；全球平台網址結構本身第二段就是使用者當下實際瀏覽的語言代碼（例如瑞士的 `/ch/de/`／`/ch/fr/`／`/ch/it/`，比利時的 `/be/nl/`／`/be/fr/`——同一國家會因為使用者選的語言不同而有不同版本），直接讀這一段、如果剛好是目前有翻譯的語言代碼就採用，比只看國家代碼猜一個固定語言更準。韓國／日本維持特別處理：不管網址語言段落實際是什麼（曾經實測看過韓國市場走 `/kr/en/`），固定分別判斷成韓文／日文，這是韓國市場使用者主要說韓文的既有決定，優先權比讀語言段落高。除了這 10 種以外，其餘約 37 個市場目前沒有個別翻譯，一律 fallback 英文。使用者可以在設定裡的「面板語言」下拉選單手動覆蓋，存進 `settings.locale`（空字串＝跟著上述自動判斷）。

**切換語言時的重繪機制**：面板的固定外殼（標籤、抽屜、各彈窗的標題/說明文字）只在 `mountPanel()` 掛載時組一次，不會因為 `state` 改變自動重繪。`panel.js` 把這段獨立成 `buildRoot()`，`refresh()` 偵測到 `settings.locale` 解析出來的語言跟目前套用的不一樣時，會呼叫 `buildRoot()` 整個重建一次外殼（只換 `.root` 底下的 DOM 節點，不會重複註冊 `storage.onChange`，也不會動到 `state`／`selectedIds` 這些模組層級狀態，所以 `activeRoom`、已勾選的項目都會維持原樣）。

**內建預設空間分類也要跟著切換語言**：第一版只翻譯了「擴充功能自己畫的介面文字」，8 個預設空間分類（客廳/臥室/書房...）維持寫死中文，使用者實測後回報這些名稱沒有跟著語言切換翻譯。根因是空間名稱的資料模型從一開始就是直接把「顯示字串」存成 `item.room`／`settings.rooms` 的實際值，不是存一個語言無關的 key，所以光是讓 UI 文字換語言不會讓已經存在的空間名稱自動換過去。解法（`i18n.js` 的 `DEFAULT_ROOMS_BY_LOCALE`／`getDefaultRooms()` + `panel.js` 的 `cleanupRoomNamesForLocale()`）：建一個「不管哪個語言、哪個 index」的反查表，只要目前存的房間名稱剛好等於任一語言的第 i 個預設分類，語言切換時就統一改名成目前語言的第 i 個版本（跟 `cleanupOtherRoomRename()` 的「其他」→「玄關」遷移是同一種模式，只是這次是雙向、依當下語言動態決定目標字串，不是單向的一次性遷移）。使用者自己手動新增、不在這份對照表裡的自訂空間名稱完全不會被這個機制動到，也不會被誤判成預設分類——代價是如果使用者剛好手動把自訂空間取名跟某個語言的預設分類一模一樣（例如中文使用者手動新增一個叫「Bedroom」的空間），語言切換時會被誤判成預設分類一併改名，這是極低機率的邊界案例，跟「其他」→「玄關」遷移原本就接受的風險屬同一類。

**改名機制上線後，使用者實測回報「切換語言後空間名稱新舊語言混在一起」**：根因不是改名邏輯本身寫錯，是競態（race condition）。`cleanupRoomNamesForLocale()` 一次語言切換裡最多會呼叫兩次獨立的寫入——`storage.setItems()`（商品清單）跟 `storage.setSettings()`（空間清單設定）——`chrome.storage.local` 的每一次 `.set()` 都會各自觸發一次 `chrome.storage.onChanged`，而 `panel.js` 用 `storage.onChange(refresh)` 監聽這個事件，原本的 `refresh()` 沒有任何「同時間只能有一份在跑」的保護，於是兩次寫入各自觸發的兩次 `refresh()` 呼叫可能會**並行**執行：都各自獨立讀一份 `items`／`settings`（可能讀到「只寫了一半」的中間狀態）、各自獨立跑一次改名判斷、各自獨立寫回——寫入順序如果跟預期不同，後完成的那次很可能是拿一份舊資料覆寫掉先完成那次已經寫好的新資料，畫面上就會看到兩種語言的空間名稱同時存在。修正：把原本的 `refresh()` 函式本體改名成 `doRefresh()`，外面包一層簡單的序列化佇列（`refresh()`）——呼叫時如果已經有一份 `doRefresh()` 正在跑，不另外啟動新的一份，只記一個「還要再跑一次」的旗標，等目前這份執行完再連續補跑一次（撈到當下最新的 storage 內容），保證任何時間點最多只有一份真正在讀寫共享狀態，不會有兩份互相踩到對方寫到一半的資料。

## 空間分類卡在舊語言、看起來重複——歷史遺留字串比對不到現在的對照表

race condition 修正上線後，使用者又回報一組新截圖：設定面板裡的空間分類混雜著「Living Room」「Balcony」「Dining Room」「Entryway」這種英文舊字串，跟「臥室」「書房」「浴室」「廚房」這些中文並列，切換面板語言也不會讓那幾個英文字串跟著變。

**根因分兩層**：
1. `buildDefaultRoomLookup()` 原本用完全比對（exact string match）建反查表，且反查表只收錄「目前」4 種語言的 13 分類清單。使用者實際儲存資料裡的「Living Room」（大寫 R）其實只是現在英文版「Living room」（小寫 r）的舊大小寫版本——純粹因為大小寫不同就完全比對不到，永遠卡住不會被改名。
2. 「Dining Room」「Entryway」則是更早、v24 之前自創的 8 分類英文翻譯遺留下來的字——這兩個分類本身在新的 13 分類裡已經整個換成不同的詞（「Dining」「Hallway」），不是單純大小寫問題，靠正規化比對也救不回來。「Balcony」（陽台的舊英文版）則是 v26 拿掉陽台分類時就已經接受的已知限制，沒有清楚對應到新分類，維持不處理。

**修正**（`panel.js` 的 `buildDefaultRoomLookup()`／`cleanupRoomNamesForLocale()`）：反查表比對前先用 `normalizeRoomKey()`（trim + toLowerCase）正規化兩邊字串，直接解決「Living Room」這類純大小寫漂移；額外加一個 `LEGACY_ROOM_ALIASES` 小對照表，把「Dining Room」「Entryway」這兩個目前唯一有實際證據出現過的舊版整詞明確映射到新 13 分類裡語意最接近的中文分類（再透過既有機制轉譯成當下語言）。「Balcony」維持不處理，繼續當一般自訂空間。

**連帶修正的第二個 bug——`restoreDefaultRooms()`／`addRoomFromInput()` 用完全比對判斷「是否已存在」**：這正是使用者說「重複」的實際成因之一——如果清單裡卡著一個大小寫/用字不同的舊字串孤兒（例如「Living Room」），`restoreDefaultRooms()`（找回預設空間）用 `state.rooms.includes(room)` 完全比對「客廳」（或當下語言版本）發現「還沒有」，就會真的把新的一份也加進去，變成兩個看起來是同一個房間的分類同時存在。兩個函式都改成用 `normalizeRoomKey()` 正規化後再比對是否已存在，從機制上避免未來任何大小寫/空白差異造成的重複新增（不只是這次已知的四個舊字串）。

**注意這個修正無法百分之百追溯所有可能出現過的歷史字串**：只處理了這次使用者截圖直接證實出現過的英文舊字串，沒有猜測日文/韓文是否也有類似的歷史孤兒（這個專案的 ja/ko 翻譯是 v24 才跟 8 分類同時加入的，使用者實際測試主要在中文/英文環境，日文/韓文孤兒字串存在的機率低，但無法完全排除）。如果之後還有類似「切換語言但某幾個分類卡住」的報告，思路一樣：確認實際卡住的字串是什麼、判斷是純大小寫問題還是整詞換過的歷史遺留，再決定要靠正規化自動救回還是加進 `LEGACY_ROOM_ALIASES`。

## 語言下拉選單移除「自動」選項

使用者反應「面板語言」設定的下拉選單裡有一個獨立的「自動（依網站語言）」選項，容易讓人搞不清楚目前實際套用的到底是哪個語言，希望改成：一開啟設定面板，下拉選單就直接顯示「系統依照目前這個國家官網判斷出來的語言」，而不是先顯示一個抽象的「自動」再讓使用者自己想值是什麼。

**修正**：`populateLocaleSelect()` 不再多塞一個 `value=""` 的自動選項，下拉選單現在只列出 `i18n.LOCALES` 裡真正的語言。`openSettings()` 開啟設定面板時，下拉選單的預選值改成 `state.settings.locale || currentLocale`——`currentLocale` 在 `doRefresh()` 裡持續跟 `i18n.resolveLocale(settings.locale)` 同步，所以使用者還沒手動選過語言時（`settings.locale` 是空字串），看到的就已經是系統依網站國別判斷出來的那個語言，不需要额外的「自動」概念。底層 `settings.locale` 空字串＝跟著自動偵測的邏輯完全沒動——使用者除非真的手動改選別的語言，不然存進去的還是空字串，之後如果換到別的國家官網，還是會自動換成那個國家對應的語言，不會因為「開過一次設定面板」就被釘死。四語言字典裡原本的 `settings.localeAuto` key 已經跟著移除（不再有任何地方參照）。

## 新增歐洲 6 語言（德/法/荷/西/義/波蘭）

使用者反應語言翻譯應該繼續擴充，涵蓋更多市場自己的官方語言，而不是只有 4 種、其餘約 40 個市場一律看英文介面。確認過範圍（先擴充歐洲人口/市場規模最大的 6 個：德文、法文、荷蘭文、西班牙文、義大利文、波蘭文，涵蓋德國/奧地利/瑞士、法國/比利時、荷蘭、西班牙、義大利、波蘭）跟翻譯品質期望（best-effort 等級即可，沒有母語人士校對，之後有母語使用者反應用字不對再逐步修正）之後動工。

**新增內容**：`i18n.js` 的 `DICTS` 新增 `de`／`fr`／`nl`／`es`／`it`／`pl` 六份完整字典（每份都是跟英文版一樣的 98 個 key，用既有的自動化 key 比對腳本確認 10 種語言彼此 key 集合完全一致、`panel.js` 裡呼叫的每個 `t("...")` key 都有定義、沒有定義了卻沒被用到的多餘 key）；`DEFAULT_ROOMS_BY_LOCALE` 也各自新增 13 分類（沿用跟英文版一樣的 index 順序，方便之後如果要修正用字，直接比對 index 對應哪個分類）；`LOCALE_NAMES` 新增這 6 種語言在自己語言裡的名稱（Deutsch／Français／Nederlands／Español／Italiano／Polski），下拉選單顯示這些名稱，不是中文或英文的語言名稱。

**`detectLocale()` 從「只看國家代碼」改成「優先看網址的語言段落」**：全球平台網址結構固定是 `/{國家代碼}/{語言代碼}/`，之前只解析第一段（國家代碼）去猜語言，新增德/法/荷語系市場後這樣不夠準——瑞士本身有 `/ch/de/`／`/ch/fr/`／`/ch/it/` 三種語言版本、比利時有 `/be/nl/`／`/be/fr/`，同一個國家代碼可能對應到不只一種官方語言。改成同時解析第二段（語言代碼），如果剛好是目前有翻譯的語言代碼就直接採用——這比猜一個固定語言準，因為直接反映使用者當下實際在看哪個語言版本的官網。韓國／日本維持原本國家代碼特別處理的最高優先權不變（見上方「多語系架構」章節）。

**沒有做的事，誠實記錄**：這 6 種語言的翻譯是專業水準的直譯（不是逐字機械翻譯，但也沒有透過真實瀏覽器逐一開德國/法國/荷蘭/西班牙/義大利/波蘭官網核對每個字段的真實用字，跟當初英文 13 分類是直接抄英國官網選單真實文字的verification水準不一樣），13 分類清單也沒有比對這幾個市場官網「依空間選購」選單的真實文字。使用者已經確認 best-effort 品質可以接受，之後如果有母語使用者具體反應某個字用得不對，比對 `en` 版本的 key/index 對應關係去修正即可，不需要整份重翻。

## 預設空間分類直接參考 IKEA 官網

原本的 8 個預設空間分類（客廳/臥室/書房/浴室/陽台/廚房/餐廳/玄關）是自己發明的，使用者要求直接參考 IKEA 官網自己「依空間選購」選單的真實分類——貼了英國站首頁那個選單的完整 HTML，逐一看過每張房間卡片的 `<span class="hnf-menu__room-label">` 文字，取出畫面上出現的 13 個分類，依原始順序：Bedroom／Living room／Kitchen／Garden／Dining／Office／Bathroom／Children's room／Gaming／Study／Laundry／Hallway／Garage。改成用這 13 個分類取代原本的 8 個，`i18n.js` 的 `DEFAULT_ROOMS_BY_LOCALE` 跟 `storage.js` 的 `DEFAULT_ROOMS` 都同步更新，四語言逐一手動翻譯（不是機器翻譯，例如 "Office" 對應到日文「オフィス」而不是意譯，"Gaming" 用「電競空間」而不是逐字翻成「遊戲」，盡量貼近該語言使用者實際會用的講法）。

**舊資料不會自動轉換**：已經存在使用者清單裡、用舊 8 分類命名的房間資料（例如「陽台」）不會被自動轉換成新的 13 分類——沒有清楚的一對一對應關係（「陽台」該對應「Garden」還是保留原樣？沒有標準答案），貿然猜測轉換風險比不轉換更高。這些舊名稱不會遺失或損壞，只是不再被 `cleanupRoomNamesForLocale()` 的反查表辨識成「內建預設分類」，語言切換時不會自動跟著翻譯，繼續當一般自訂空間使用，功能完全不受影響（商品分類、金額加總、匯出都正常）。

**後續：13 分類再改成 12 分類，「花園」正式改名成「戶外空間」，「陽台」孤兒終於有了去處，「書房」併入「辦公室」**——使用者拿 JP／KR／HK 官網真實的「依空間選購」選單 HTML 來比對（同一批 HTML 也被用來對 v28 的「Living Room／Dining Room／Entryway」孤兒字串問題提供證據），發現兩件事跟原本的 13 分類設計有落差：
1. 原本以為的「花園」分類，URL slug 其實一直都是 `/rooms/outdoor/`（跟最初 v26 從英國站擷取時記錄的「Garden (URL: outdoor)」一致），但 JP／KR／HK 三個市場官網自己對這個分類的真實顯示文字分別是「ベランダ・屋外」「베란다/야외공간」「戶外空間」——都是「陽台／戶外空間」這種更廣義的講法，不是狹義的「花園」。改成 zh-TW「戶外空間」／en「Outdoor」，日韓直接採用官網真實文字。這個改名也順便解決了 v26 一直沒處理的「陽台」／「Balcony」孤兒問題——語意上陽台本來就該併進這個更廣義的分類，見下方 `LEGACY_ROOM_ALIASES`。
2. JP 官網真實選單把「書斎」跟「ホームオフィス」合併成同一張卡片「書斎・ホームオフィス」，KR 官網選單裡也只有「홈오피스」，沒有獨立的書房/서재分類——兩個市場都佐證「書房」對使用者來說本來就是「辦公室」的一種，沒必要拆成兩個平行分類。移除獨立的「Study」分類，原本用「書房」分類的商品概念上併入「辦公室」。

**實作**：`i18n.js` 的 `DEFAULT_ROOMS_BY_LOCALE` 十種語言全部改成 12 項（原本索引 3「花園」系列改名，移除原本索引 9「書房」系列，後面的 Laundry／Hallway／Garage 依序往前遞補一位），`storage.js` 的 `DEFAULT_ROOMS` 保底常數同步更新。`panel.js` 的 `LEGACY_ROOM_ALIASES` 新增 8 個舊字串對照：「花園」／`garden`／「ガーデン」／「정원」／「陽台」／`balcony` 統一併入「戶外空間」，「書房」／`study`／「書斎」／「서재」併入「辦公室」——使用者自己實際存在 chrome.storage 裡、已經用了一年多的「書房」分類（截圖裡還真的有 1 件商品掛在這個分類下）不會變成新的孤兒或遺失，下次語言切換時會自動改名成「辦公室」對應的當下語言版本，商品也會跟著留在同一個分類裡，使用者不需要手動搬移。

## 新增簡體中文（zh-CN）——跟 zh-TW 加入 IKEA 中國支援同一輪

加入 IKEA 中國（`ikea.cn`）支援的同一輪請求裡，使用者也要求新增簡體中文語言。這不是單純把 zh-TW 的字典逐字轉繁為簡——大陸使用者慣用的說法跟台灣/香港有明顯差異（例如「設定」→「设置」、「儲存」→「保存」、「擴充功能」→「扩展程序」、「訊息」類提示詞的用字習慣也不同），逐字轉換會讀起來很怪，改成以 zh-TW 為底稿、逐條核對大陸慣用詞彙手動調整後才定案（跟六個歐洲語言一樣，屬於「專業水準翻譯」而非機器逐字翻譯，但也沒有母語人士校對，同樣是 best-effort 品質）。`DEFAULT_ROOMS_BY_LOCALE.zh-CN` 12 個分類也是同一套邏輯調整用字（例如「戶外空間」簡體版就是「户外空间」，跟繁體版意思完全一致只是簡化字）。

**`detectLocale()` 新增 `ikea.cn` → `zh-CN` 判斷，獨立於全球平台的網址語言段落判斷邏輯之外**——`ikea.cn` 不是 `www.ikea.com/{國家}/{語言}/` 底下的其中一個國家，是完全獨立的網域，判斷方式比照 TW/HK/印尼/Planner，直接用網域字串比對。特別注意不能因為概念上「都是中文」就跟 TW/HK 共用 `zh-TW`——簡體、繁體是兩種不同字集，語言字典本身也是分開的兩份（`zh-CN` 跟 `zh-TW` 各自 98 個 key），這裡如果誤判成同一種語言，畫面上會顯示錯誤的字集。

**驗證**：既有的自動化 key 比對腳本延伸到 11 種語言（原本 10 種），確認 `zh-CN` 跟其他 10 種語言的 98 個 key 完全一致、`DEFAULT_ROOMS_BY_LOCALE.zh-CN` 剛好 12 項、`LOCALE_NAMES`／`DICTS` 的語言代碼集合互相吻合。README 也從原本只有 4 語言（en/zh-TW/ja/ko）擴充到全部 11 種語言版本，各語言版本的「支援的網站」章節同步加上 `ikea.cn` 的說明跟已知限制。

## 面板語言設定已經會依所在網站正確判斷，手動選擇會覆蓋自動判斷

使用者確認：TW／HK／印尼／Planner 這幾個網站是不是也會依照「面板語言」設定切換顯示，而不是永遠固定顯示繁中。檢查 `resolveLocale(preferred)` 的實作——`preferred`（也就是 `settings.locale`，使用者在下拉選單手動選過並存檔的值）永遠排在第一個判斷式，只有在使用者從沒手動選過（空字串）時才會落到 `detectLocale()`，而 `detectLocale()` 把 TW／HK／印尼／Planner 固定判斷成繁中的邏輯只在這個 fallback 分支裡。也就是說，這個行為其實在最初做 `resolveLocale()` 那一輪（v24）就已經是這樣設計的，這次確認之後沒有發現需要修正的地方——使用者只要在設定裡手動選一個語言並存檔，TW／HK／印尼／Planner 也會照樣顯示那個語言，只有完全沒手動選過（維持自動）時才會固定顯示繁中（因為這幾個網站本身就是中文介面）。

## 切換分頁後改語言設定完全沒反應——擴充功能重新載入但分頁沒重新整理

使用者實測回報：切換瀏覽器分頁之後想改「面板語言」設定，畫面完全沒反應，DevTools Console 貼出來的訊息裡唯一跟這個擴充功能有關的一行是 `storage.js:93 Uncaught (in promise)`（後面沒有訊息內容，出現了兩次）——對照 `storage.js` 當時的行號，指向 `getSettings()` 內部 `chrome.storage.local.get(SETTINGS_KEY).then(...)` 這一行。

**根因**：擴充功能在 `chrome://extensions` 被重新載入過（這個專案這幾輪改一次測一次的節奏下非常容易發生），但使用者當時測試中的那個分頁沒有跟著重新整理。這種狀態下，那個分頁的 JS context 已經跟被換掉的新版擴充功能徹底斷開，分頁裡任何一次 `chrome.storage` 呼叫都會直接丟出／回傳一個「Extension context invalidated」的錯誤，沒有任何辦法在那個分頁的 JS 裡恢復，只能重新整理分頁——這是 Chrome 擴充功能開發時的常見情況，不是這次新增的 bug，只是這個專案在此之前從沒踩過、也從沒特別處理過。

`saveSettings()`（點「儲存」存語言設定）→ `storage.setSettings()` → `storage.getSettings()` 這條呼叫鏈完全沒有任何 `.catch()`，一路往上都沒人接住這個 rejection，最後變成一個沒有處理的 Promise rejection，`saveSettings()` 提早中斷、設定彈窗不會關閉、也不會跳出任何 toast——使用者看到的就是「點了儲存，畫面什麼都沒發生」，跟語言完全沒關係，語言切換的邏輯本身沒有問題。

**修正想法**：`chrome.storage` 呼叫散布在 `storage.js`／`content-script.js`／`panel.js` 三個檔案裡，call site 太多，沒辦法每一個都個別包 try/catch。改用一個模組層級只註冊一次的全域 `window.addEventListener("unhandledrejection", ...)` 監聽器（加在 `panel.js`）統一攔截：檢查 rejection 的錯誤訊息是不是吻合 `/extension context invalidated/i`，是的話 `event.preventDefault()`（不讓它繼續印成一行看不出所以然的 Console 錯誤）並用 `toast()` 明確告訴使用者「擴充功能剛更新過，請重新整理頁面後再試一次」（新增 `toast.extensionReloaded` i18n key，11 種語言都加了）；不是這個特定錯誤的其他 rejection 完全不動它，繼續照原本行為印在 Console，不讓這個安全網變成把所有錯誤都吃掉、不留痕跡的黑洞。

`toast()` 本身是純 DOM 操作（在 Shadow DOM 裡插入一個提示元素），不需要呼叫任何 `chrome.*` API，所以即使在 context 已經失效的狀態下依然能正常顯示——這正是這個修正能生效的前提，如果 `toast()` 本身也依賴 `chrome.*` API，這個安全網就沒有意義了。額外加了一個防呆：如果面板連 `mountPanel()` 都還沒跑完（`els` 還是 `undefined`）就先踩到這個狀態，沒有 UI 可以顯示 toast，安靜放棄即可，不需要再丟出新的例外。

**已知限制**：這個修正只能把「什麼都沒發生」的困惑感，改善成「一個明確告訴你要重新整理頁面的提示」，沒辦法讓當下這次操作真的成功——extension context 失效之後，唯一的解法本來就是重新整理分頁，擴充功能自己的程式碼沒有任何辦法讓已經斷開的 context 復原。

## 面板底部有非官方工具聲明

擴充功能面板跟匯出的 PDF 最下面都加了一行小字（「本工具為非官方小幫手，與 IKEA 官方無關」），避免使用者誤以為這是 IKEA 官方提供的功能。

## 已知限制 ⚠️

1. **HK 的收藏按鈕選擇器可信度比 TW 低**：`[a11y-label*='wishlist']` 是從 HK 的 JS bundle 字串反推出來的，不是直接看過即時渲染結果，如果攔截沒反應，請在 ikea.com.hk 的商品頁用 DevTools 找到收藏按鈕的真實 class／attribute，更新 `content/site-adapter.js` 的 `cardFavoriteButton`／`pdpFavoriteButton`。
2. **PDP（單一商品頁）主要收藏按鈕的選擇器還沒有 100% 驗證**：`.wish-list-button__container` 是從「其他相關產品」卡片上實測到的新系統收藏鈕 class，PDP 本身主要的收藏鈕很可能是同一套元件，已經加進 `DOM_SELECTORS.pdpFavoriteButton`，但沒有直接看過 PDP 主體的即時渲染結果來確認。舊系統的 `.addFavorites`／`.removeFavorites` 也留著當備援。如果在單一商品頁點擊還是沒反應，請按 F12 開 DevTools 找到真正的 class 更新這裡。
3. Email 寄送沒有串接任何第三方服務（不需要 API 金鑰），是用 `mailto:` 開啟你電腦上的郵件軟體並帶入清單文字。若需要 PDF，請另外按「匯出 PDF」自行附加。若之後想要全自動寄送含附件的信，可以再加上 EmailJS 或自架後端。
4. **IKEA Planner 設計組合沒有自動抓金額／零件清單**：只有設計編號和設計名稱是可靠拿到的，總金額需要自己手動填。
5. **從備份還原只認得這個擴充功能自己匯出的 PDF**：備份文字是特定格式（`IKEAWISHLIST_BACKUP_V1:` 開頭的 Base64），貼別的文字進去會顯示「找不到備份標記」，不會嘗試用 AI 或模糊比對硬猜。
6. **面板文字大小在 Planner 頁偶爾看起來偏小**：見上方「面板文字大小在不同網站看起來不一致的修正」章節，根因尚未 100% 確定。
7. **全球平台只驗證過英國／德國／韓國三個市場**：其餘約 40 個市場理論上共用同一套系統，但選擇器、JSON-LD 結構、貨號格式都可能有更多這三個市場沒踩到的變體（韓國就踩到了兩個：AggregateOffer 和 `s` 前綴貨號），遇到問題請用 DevTools 回報實際 HTML。
8. **`ikea.cn` 只驗證了 PDP、卡片收藏鈕還沒支援**：登出狀態下搜尋結果／列表頁卡片沒有可攔截的收藏鈕（可能要登入或滑鼠 hover 才會渲染出來），見「新增 IKEA 中國支援」章節。

## 準備上架 Chrome Web Store：版本號改成 1.0.0，`name`／`short_name` 改成英文

之前所有版本（v1～v31）都是 `0.x.x` 的開發階段編號，`manifest.json` 的 `name`（「IKEA 採購清單小幫手」）／`short_name`（「IKEA清單」）也一直維持中文——v24 那一輪使用者只要求「介紹」（`description` 欄位）改英文，當時刻意留著 `name`／`short_name` 不動，理由是使用者的原始要求範圍就只限定在「介紹」二字，不是整套重新命名。

這次使用者明確要求要送 Chrome Web Store 上架，同時要求：(1) 版本號改成「正式版」的編號、(2) 「商品名稱」（`name` 欄位）也改成英文——這是對 v24 那個決定的明確覆蓋，不是新的模糊指令，所以這次直接照辦，不再維持原本的中文品牌名稱。改動：

- `version`: `0.5.1` → `1.0.0`（開發階段的 `0.x.x` 系列到這裡告一段落，`1.0.0` 代表第一個要公開上架的正式版本）。
- `name`: 「IKEA 採購清單小幫手」→ `IKEA Shopping List Helper`（跟 `README.md` 的標題逐字一致，維持專案內部命名一致）。
- `short_name`: 「IKEA清單」→ `IKEA Wishlist`（跟這個專案資料夾本身的名稱 `ikea-wishlist-extension` 呼應）。
- `action.default_title`（工具列圖示 hover 提示文字）: 「開啟 IKEA 採購清單」→ `Open IKEA Shopping List`——這個欄位使用者沒有明確點名，但既然其他欄位都英文化了，留一句孤立的中文提示字會不一致，一併改掉；面板本身的所有其他 UI 文字仍然是 `i18n.js` 的 11 語言系統管理，不受這次調整影響（這裡只動 `manifest.json` 裡幾個寫死、不受 i18n 系統管理的欄位）。

**打包產出**：`ikea-wishlist-extension-webstore-package/` 是跟這個 git repo **分開的**一份乾淨拷貝，只包含 Chrome Web Store 實際會執行到的檔案（`manifest.json`／`background/`／`content/`／`icons/`），不含 `README*.md`／`DEVELOPMENT.md` 這些工程文件——`DEVELOPMENT.md` 尤其不該放進上架包，裡面是內部除錯過程的繁體中文筆記，不是給一般使用者或 Google 審核看的內容。裡面的 `ikea-wishlist-extension-v1.0.0.zip` 是 `manifest.json` 直接放在 zip 根目錄（不是包在子資料夾裡）——這是 Chrome Web Store Developer Dashboard 上傳按鈕要求的結構，包錯結構會直接被拒絕。**這個打包資料夾是一次性產出，不是持續維護的東西**——之後任何程式碼改動，都要記得同步更新這裡的拷貝再重新壓縮，不會自動跟著主專案的修改同步。

## 所有輸出一律移除 IKEA 官方 logo 標誌

使用者明確要求：不管是 PDF 匯出還是之後新增的任何頁面/資訊，一律不能出現 IKEA 官方的 logo 標誌圖像。這個專案從 v9 開始，PDF 右上角一直放著一顆直接連到官網自己 host 的 IKEA logo SVG（依市場動態組不同網域路徑：TW／HK／ID 用 webroot 路徑、CN 用自己的靜態網域、全球平台用共用路徑），連不到的話還有一個用官方藍/黃配色模仿 logo 觀感的純文字色塊 fallback。這兩種呈現方式都算是「IKEA 商標圖像」，這次一併拿掉：`panel.js` 的 `buildPrintableDocument()` 移除了整段 `logoUrl` 判斷邏輯（`logoMarket`／`if (logoMarket === "HK") ...` 那一整塊）、`<img class="logo-img">` 與 `<div class="logo-fallback">` 兩個元素、以及對應的 `.logo-img`／`.logo-fallback` CSS 規則，PDF 文件頭現在只剩純文字標題，不放任何形式的商標圖像。「IKEA」這個字本身（例如清單標題「IKEA 採購清單」、免責聲明裡提到「與 IKEA 官方無關」）維持使用文字提及——這是描述性的具名使用（nominative use），跟展示對方的視覺商標是兩回事，不在這次移除的範圍內。

## 新增行銷網站（`docs/`）：套用面板視覺語言、獨立隱私權頁面、11 語言切換

使用者要求做一個介紹擴充功功能的 landing page，套用面板本身的顏色/字體，隱私權政策要另開一頁，並且比照擴充功能支援的語言數量提供切換。新增 `docs/` 資料夾（選這個資料夾名稱是因為 GitHub Pages 原生支援直接把某個分支的 `/docs` 子目錄設成發布來源，不需要另外開分支），是一個完全獨立於擴充功能本體的靜態網站，不會被打包進 Chrome Web Store 上傳的 zip 裡：

- **`docs/assets/style.css`**：色彩/圓角/陰影/字體全部從 `content/panel.js` 的 `PANEL_CSS` 常數逐字複製（IKEA 藍 `#0058A3`、黃 `#FFDB00`、膠囊按鈕 `border-radius:999px`、`Noto IKEA Latin/Noto Sans/Noto Sans TC/Noto Sans SC/Roboto/Open Sans` 字體堆疊、深色模式 `prefers-color-scheme` 對應色票），確保行銷頁面跟實際面板長得像同一個產品的兩個畫面，不是另外設計的包裝頁。頁面本身的版面（導覽列、hero、功能卡片、頁尾）是新設計，但視覺 token 完全共用。
- **`docs/assets/i18n.js`**：獨立於 `content/i18n.js` 之外的另一份翻譯字典（這個網站是公開網頁，不在擴充功能的 content script context 裡，沒辦法用 `chrome.storage`），但語言代碼跟涵蓋範圍逐一對齊擴充功能面板支援的 11 種（`zh-TW`／`zh-CN`／`en`／`ja`／`ko`／`de`／`fr`／`nl`／`es`／`it`／`pl`），共 75 個 key（landing page copy + 隱私權政策全文），語言選單顯示各語言自己語言裡的名稱（跟面板設定的語言下拉選單同一個邏輯）。**語言判斷邏輯**（`detectLocale()`）刻意跟 `content/i18n.js` 不一樣：這個網站不在任何 IKEA 網域上，沒有「依網址判斷市場」這件事可用，改成優先讀 `localStorage`（記住使用者上次手動選過的語言）、其次讀瀏覽器的 `navigator.language`，最後 fallback 英文——用瀏覽器語言猜一個合理預設，是公開行銷網站的標準做法，跟面板「依 IKEA 網站網域判斷」是不同情境下的合理選擇，不是兩邊沒對齊。
- **`docs/index.html`**（首頁）／**`docs/privacy.html`**（隱私權政策，獨立頁面，使用者明確要求「另開分頁撰寫」）：兩個檔案都用 `data-i18n="key"` 屬性標記可翻譯內容，`docs/assets/main.js` 在頁面載入時掃描這些屬性套用翻譯（跟 `content/panel.js` 的 `t()` 呼叫模式概念一致，只是這裡是掃描 DOM 屬性而不是逐一呼叫函式）。語言選擇存進 `localStorage`（`ikeaLandingLocale`），所以在首頁切成某個語言後點連結去隱私權頁面，語言會延續，不會重置成瀏覽器預設——已經實際用 `mcp__Claude_Browser__*` 開一個本機靜態伺服器測試過這個行為，包含切換語言即時生效、換頁後語言持續、手機版寬度版面收合都正常。
- **首頁內容**：hero 區塊用 CSS 純畫出一個模仿真實面板外觀的裝飾性卡片（房間篩選 chip、商品列、總金額列，用跟真正面板一樣的 token 畫，但裡面的文字是英文佔位符，不隨語言切換——這是行銷頁面常見做法，裝飾性 mockup 通常不需要每個語言都重畫一次，作法上等同一般網站的「產品截圖固定用一種語言」慣例），下面接「怎麼使用」三步驟、九宮格功能介紹、支援網站清單、CTA 區塊、頁尾。頁尾跟原本擴充功能面板一樣附上「非官方、與 IKEA 官方無關」的免責聲明。
- **隱私權頁面內容**：把 `PRIVACY.md`（v32 那一輪寫的英文版）逐段翻成全部 11 種語言，架構跟原文一致（摘要／儲存哪些資料／如何存取 IKEA 網站／Email 功能／PDF 匯出／兒童隱私／政策變更／聯絡方式）。
- **本機預覽用的 launch.json**：在專案上層目錄新增 `.claude/launch.json`，設定一個 `ikea-landing-site` 設定檔跑 `python -m http.server --directory ikea-wishlist-extension/docs`，方便之後要再檢視這個網站時直接用 `preview_start` 啟動，不用每次手動重打指令。

**沒有做的事，誠實記錄**：`hero.ctaPrimary`／`cta.primary`（「取得擴充功能」按鈕）目前連到的是 GitHub repository 網址，不是 Chrome Web Store 上架後的正式連結——因為送審當下擴充功能還沒正式發布，Web Store 網址（`https://chromewebstore.google.com/detail/{extension-id}`）在正式上架前根本不存在，硬編一個假連結比留著連去 GitHub 更誤導人。**等擴充功能真的上架後，記得回來把這幾個按鈕的 `href` 換成真正的 Chrome Web Store 連結**（`docs/index.html` 裡搜尋 `github.com/chienchitung/ikea-wishlist-extension`）。這個網站目前也還沒真的部署到任何地方——需要使用者自己到 GitHub repo 設定啟用 GitHub Pages（Settings → Pages → 選 `main` 分支的 `/docs` 目錄）才會有一個真正公開的網址，屆時 `PRIVACY.md`／`WEBSTORE_LISTING.md` 裡原本規劃指到 GitHub 直接渲染 `.md` 檔的隱私權政策連結，也可以換成這個更美觀的 `privacy.html` 頁面。

## 行銷網站移除所有 GitHub「查看原始碼」按鈕與字樣，footer 免責聲明簡化

使用者這次要求兩件事：(1) footer 那句免責聲明拿掉「，未經其認可或授權。」這半句，只留「與 Inter IKEA Systems B.V. 官方沒有任何關係。」；(2) 整個網站移除所有「在 GitHub 上查看原始碼」的按鈕跟相關字樣，版面要跟著重新調整，11 種語言都要同步更新。

**範圍判斷**：footer 免責聲明的調整明確只講「footer」，`privacy.html` 開頭的 `privacy.intro` 雖然是同一句話的另一個出現位置，但使用者沒有提到它，維持原樣不動——這兩個地方雖然文字相似，但這次的指示範圍就是 footer，不是「全站所有出現過這句話的地方」。GitHub 相關字樣的移除也做了範圍判斷：`nav.github`（導覽列連結）、`hero.ctaSecondary`／`cta.secondary`（「在 GitHub 上查看原始碼」次要按鈕）、`footer.github`（頁尾連結）這幾個明確以「查看原始碼」為目的的按鈕/連結整個拿掉；但 `privacy.html` 的「聯絡方式」章節（`privacy.contact.*`）雖然也連到同一個 GitHub repo，語意上是「有問題到這裡開 issue」的聯絡管道，不是「來看原始碼」的行銷連結，兩者目的不同，這次保留沒有動——如果使用者其實也想拿掉這個，之後可以再說。順便把 `hero.finePrint` 裡的「開放原始碼」／"Open source" 字樣也一併拿掉（跟「原始碼」字樣同一類，雖然使用者沒有點名這個 key，但既然主旨是移除所有原始碼相關的宣傳文字，同一句話裡留著這個字眼會不一致）。

**版面調整**：移除按鈕後，`hero` 區的 CTA 按鈕列跟 CTA band 都從兩顆按鈕變成一顆，`nav-links`／`footer-links` 都從兩個連結變成一個——沒有另外加新的版面邏輯，flex 容器本來就會自動因應子元素數量收攏，不需要額外 CSS。

**實作**：`docs/index.html`／`docs/privacy.html` 移除對應的 `<a>` 標籤；`docs/assets/i18n.js` 十一個語言的字典各自刪掉 `nav.github`／`hero.ctaSecondary`／`cta.secondary`／`footer.github` 四個 key（75 個 key 降到 71 個），並且逐語言改寫 `footer.disclaimer`（拿掉「未經其認可或授權」對應的那半句）跟 `hero.finePrint`（拿掉「開放原始碼」對應的字樣）。

**除錯過程值得記錄的插曲**：改完之後用 `preview_start` 重新整理原本測試用的 port 8765 網站，畫面死活還是顯示舊文字（GitHub 按鈕還在、免責聲明還是舊的）——用 PowerShell 直接讀磁碟上的 `i18n.js` 檔案內容確認過，檔案本身完全正確（`Select-String` 找不到 `nav.github`、找不到舊的免責聲明字串），用 `fetch(..., {cache:'no-store'})` 繞過瀏覽器快取也還是拿到舊內容，把 preview server 完全停掉、確認 port 上沒有殘留的 python 行程（`Get-Process python`／`netstat` 都乾淨）、重開一個全新的 server 還是一樣。最後把 `.claude/launch.json` 的 port 從 8765 換成一個全新的 8912，問題直接消失——研判是這個環境的 preview 代理層本身有一層跟 port 綁定、不受檔案異動或伺服器重啟影響的快取，不是專案程式碼或伺服器本身的問題。**之後如果再遇到「明明檔案改了、伺服器也重開了，畫面還是顯示舊內容」這種情況，直接換一個新的 port 號重試，比繼續在原本的 port 上重新整理/清快取更快解決。**

## 行銷網站移除「支援的網站」badge 區塊

使用者選取了首頁 features 區塊下方的 `.site-badges`（台灣／香港／IKEA.com／印尼／中國大陸／IKEA Planner 這排 badge pill），要求整段刪除。連同其上層的整個 `<section class="sites-band" id="sites">`（含標題「支援的網站」跟副標「涵蓋約 45 個國家，持續增加中。」）一起拿掉，而不是只挖空 badge、留一個沒有內容的標題區塊——只刪 badge 會留下一段看起來壞掉的空白標題，不符合這個專案一貫「不留死內容」的處理方式。

**實作**：`docs/index.html` 刪除整個 `sites-band` section；`docs/assets/i18n.js` 十一個語言字典各自刪掉 `sites.title`／`sites.lead`／`sites.badge.tw`／`sites.badge.hk`／`sites.badge.global`／`sites.badge.id`／`sites.badge.cn`／`sites.badge.planner` 共 8 個 key（71 個降到 63 個）；`docs/assets/style.css` 移除對應的 `.sites-band`／`.site-badges`／`.site-badge` 規則。用既有的 Python regex 稽核腳本確認 11 個語言 key 數一致（各 63 個）、`sites.*` 完全清空、大括號/括號平衡沒破壞，再用 `preview_start`（port 8912）即時載入頁面文字確認畫面上 features 區塊之後直接接到 CTA band，沒有殘留空白區塊。

## 行銷網站搬到獨立資料夾，不再放在擴充功能資料夾裡

使用者要求把行銷網站的檔案搬到另外新建的資料夾，不要放在 `ikea-wishlist-extension/` 裡面。原本 `docs/` 資料夾選這個名字是因為 GitHub Pages 原生支援把某個分支的 `/docs` 子目錄設成發布來源（見上面 v33 的筆記），但這個網站本來就是「完全獨立於擴充功能本體、不會被打包進上傳 zip」的東西，搬到同一層目錄下的獨立資料夾在邏輯上更乾淨，也符合使用者這次的明確指示。

**實作**：把 `ikea-wishlist-extension/docs/` 整個搬到與 `ikea-wishlist-extension/` 同一層的新資料夾 `ikea-wishlist-landing-site/`，內容原封不動（`index.html`／`privacy.html`／`assets/{style.css,i18n.js,main.js}`），只是不再是 `docs/` 子目錄、而是資料夾自己的根目錄。因為 `docs/` 從來沒有被 git 加進 `ikea-wishlist-extension` 這個 repo 過（一直是 untracked），搬動不影響任何 git 歷史。同步更新上層目錄的 `.claude/launch.json`，把 `ikea-landing-site` 設定檔的 `--directory` 從 `ikea-wishlist-extension/docs` 改成 `ikea-wishlist-landing-site`。

**連帶影響**：`WEBSTORE_LISTING.md` 原本假設「push 這個 repo 後在 Settings → Pages 選 `/docs` 目錄」就能發布網站，現在網站不在這個 repo 裡了，這個路徑不再成立——已經改寫成「網站現在是獨立資料夾，之後可以自己另外開一個 repo 用 GitHub Pages 從根目錄發布，或用任何靜態網站託管服務」，沒有替使用者決定要用哪一種，因為這是他還沒做的決定。

**驗證**：用 `preview_start`（`.claude/launch.json` 更新後的路徑）重新啟動網站伺服器，確認首頁跟隱私權頁面都正常載入、沒有 404，`get_page_text` 內容跟搬移前一致。

## 加上 MIT LICENSE

使用者確認要用 MIT license（討論過 Apache 2.0／GPL 的差異後選定）。新增 `LICENSE`（標準 MIT 條文，著作權人用 GitHub 帳號 `chienchitung`，年份 2026），並在條文最後額外加一段聲明：這份授權只涵蓋這個專案自己的原始碼，不授予任何 IKEA 商標／logo 的使用權——避免有人誤以為拿到 MIT 授權就等於拿到使用「IKEA」名稱或商標的許可。同步在 `README.md`（英文版）加一個簡短的 License 小節連到 `LICENSE`，其餘 11 個語言版本的 README 這次沒有跟著加，因為授權條文本身不分語言、只需要一個入口連結，範圍限定在使用者這次明確要求的「加 license」。

## webstore-package/ 搬回擴充功能資料夾內、docs/ 改用途存放 Web Store 上架圖片素材

使用者要求把原本獨立在外層的 `ikea-wishlist-extension-webstore-package/`（v32 為了打包上傳 Chrome Web Store 而建立的乾淨副本，之前刻意放在 repo 外面，理由已經在 v32 筆記說明過）搬回 `ikea-wishlist-extension/` 裡面，並且新增一個 `docs/` 資料夾來存放 Web Store 需要的截圖／宣傳圖塊素材——`docs` 這個名字先前被行銷網站用掉（v33），[[ikea-wishlist-extension]] v36 已經把網站搬到 `ikea-wishlist-landing-site/`，所以 `docs` 現在是空的，可以重新拿來用在別的用途。

**`webstore-package/` 搬移**：把 `ikea-wishlist-extension-webstore-package/ikea-wishlist-extension/`（内層那個多餘的同名資料夾）攤平搬進來，變成 `ikea-wishlist-extension/webstore-package/`，內容包含乾淨副本的 `manifest.json`／`background/`／`content/`／`icons/`，以及已經打包好的 `ikea-wishlist-extension-v1.0.0.zip`。搬移後重新用 Python `zipfile` 驗證過 zip 沒有損壞、內部結構仍然是 `manifest.json` 在 zip 根目錄（Chrome Web Store 上傳的硬性要求）。同步更新 `WEBSTORE_LISTING.md` 的上傳路徑（`webstore-package/ikea-wishlist-extension-v1.0.0.zip`）。

**`docs/` 改存 Web Store 上架圖片素材**：使用者貼了 Chrome Web Store 主控台實際的三個圖片上傳欄位規格（螢幕截圖、小型宣傳圖塊、跑馬燈宣傳圖塊），要求想一下怎麼整理。因為三種素材尺寸／長寬比都不一樣（截圖 1280×800 或 640×400、小圖塊 440×280、跑馬燈圖塊 1400×560），且都不能有 alpha 透明層，用檔名容易搞混，所以拆成三個對應子資料夾而不是全部丟在同一層：`docs/screenshots/`、`docs/small-promo-tile/`、`docs/marquee-promo-tile/`，並寫了 `docs/README.md` 記錄每個資料夾的規格、檔名慣例（`screenshot-1.png`…`screenshot-5.png` 這種帶數字／尺寸的命名）、以及「這些截圖必須在真實瀏覽器操作擴充功能時手動擷取，不是能用程式產生的素材」這件事——延續 v32 筆記已經講過的立場，這次只是把資料夾骨架先搭好。三個子資料夾目前都是空的，還沒放任何圖片進去。

**連帶更新**：`WEBSTORE_LISTING.md` 第 4 節「Assets you still need to prepare yourself」改成指向新的 `docs/` 三個子資料夾路徑，並補上原本沒寫進去的跑馬燈宣傳圖塊規格。

## 檔案結構

```
ikea-wishlist-extension/
├── manifest.json
├── LICENSE                 MIT
├── icons/                  品牌色圖示（IKEA 藍底 + 黃色愛心）
├── background/
│   └── service-worker.js   工具列圖示點擊 -> 切換面板開關
├── content/
│   ├── site-adapter.js     讀商品資料／官網按鈕選擇器（選擇器與可信度標註集中在這裡）
│   ├── i18n.js              多語系字典（zh-TW/zh-CN/en/ja/ko/de/fr/nl/es/it/pl）
│   ├── storage.js          chrome.storage.local 資料層
│   ├── panel.js             側邊面板 UI（Shadow DOM，官網真實視覺 token）
│   └── content-script.js    掛載面板、攔截官網收藏按鈕、訊息轉發
├── webstore-package/       Chrome Web Store 上傳用的乾淨副本 + 已打包的 zip
│   ├── manifest.json
│   ├── background/
│   ├── content/
│   ├── icons/
│   └── ikea-wishlist-extension-v1.0.0.zip
└── docs/                   Web Store 上架圖片素材（screenshots/small-promo-tile/marquee-promo-tile，目前都是空的）
    ├── README.md            尺寸/格式規格 + 檔名慣例
    ├── screenshots/
    ├── small-promo-tile/
    └── marquee-promo-tile/

ikea-wishlist-landing-site/  行銷網站（獨立資料夾，跟 ikea-wishlist-extension/ 同一層，不是它的子目錄，也不是它 git repo 的一部分）
├── index.html               首頁
├── privacy.html             隱私權政策（獨立頁面）
└── assets/
    ├── style.css             視覺 token 逐字取自 ikea-wishlist-extension/content/panel.js 的 PANEL_CSS
    ├── i18n.js               網站自己的翻譯字典（11 語言，跟面板語言代碼對齊但邏輯獨立）
    └── main.js               語言選單掛載、套用翻譯
```
