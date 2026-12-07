# 挪威貓貓直覺神諭卡｜V5.17.7 INDEX 文字資源獨立化

## 發布定位

以 V5.17.6 完整專案為基礎進行「文字資源外部化」的第一個實作版本。保留 63 張卡牌的 ID、玩法、牌陣與抽牌權重，不更改既有信箱、成就、心情罐頭、本機備份及資料庫的 schema。僅針對原本嵌入 INDEX 的大量資料字庫與執行順序作必要調整。

## 已完成

1. `index.html` 由約 932 KB 降至約 142 KB。原本單一大型內嵌遊戲 Script 已移至 `src/game.js`；其他原本獨立的內嵌 Script 原樣移至 `src/backup-panel.js`、`src/notify.js`、`src/mailbox.js`、`src/stars.js`。此次**未按功能重寫原有遊戲引擎**，JS 模組化屬後續工作。
2. `data/cards.json` 保存 63 張牌不需翻譯的 ID／分類／速度／標籤等屬性；`locales/zh-TW/cards.json` 保存 63 張牌的中文牌名、場景、牌義、警示、指引、關鍵字等文字。英文 `locales/en/cards.json` 保持既有結構。
3. 原本直接寫在 INDEX 裡的 20 個大型占卜／情境文字字庫，移至 `locales/zh-TW/reading.json`；包含 22 種情境對應的主題辭庫。卡牌與資料陣列在啟動時重新組合，保留既有邏輯和順序。
4. 主題、分類、牌位、人物性格等顯示用標籤整理到 `locales/zh-TW/labels.json`；英文主題分類與說明集中至 `locales/en/labels.json`。
5. 原有可編輯 `ui_text.json` **保留原路徑、原結構與 9527 編輯流程**；其內建預設辭庫移到 `locales/zh-TW/ui_defaults.json`。此檔刻意與可編輯檔分開，避免修改 `ui_text.json` 時不小心把驗證基準一起改掉。
6. 原本 `i18n.js` 的英文字面對照表搬到 `locales/en/common.json`，繁中對照於 `locales/zh-TW/common.json`；信箱 19 組去重後的雙語介面字串移到 `locales/{locale}/mailbox_ui.json`。
7. 共用備份介面的中文預設文案移到 `locales/zh-TW/backup.json`；24 筆成就原文仍以既有 `achievements.json` 為權威來源，移除原本 INDEX 重複內嵌的完整成就 JSON 備援。
8. `src/content-boot.js` 以非同步載入必要 JSON，進行 ID 與欄位驗證後依既有順序載入 Script；必要檔案缺失時顯示錯誤提示，**不以空資料進入遊戲**。
9. 同步更新 `index.html`、`sw.js` 快取名稱、安裝頁、開發者控制台及相關語系版本標示為 `V5.17.7`。PWA 核心清單納入所有必要的新 JS／JSON。
10. 新增 `dev/qa_content.py`，可進行語系 Key、字庫完整性、JavaScript 語法、63 張卡、24 項成就、766 個英文信件翻譯、PWA 預快取檢查。

## 必須留意的相容性事項

- **請整份部署，不可只覆蓋 index.html。** 新版啟動需讀取 `data/`、`src/`、`locales/` 中的 JSON／JS；檔名大小寫需與 ZIP 完全一致。
- **不能直接雙擊 `index.html` 以 `file://` 開啟。** 拆出外部 JSON 後，應使用 GitHub Pages 或本機 HTTP 伺服器預覽。這與原本內嵌內容的 V5.17.6 不同。
- 此版優先外移大型卡牌、解讀辭庫、UI 預設、標籤與信箱短語。少數在 `src/game.js`、`src/mailbox.js`、`src/stars.js`、音效啟動程式中與運算、提示、例外路徑混合的字串**尚未全面改成 JSON**；這些剩餘顯示文字需在後續小版逐一標記為穩定 Key，不宜在本版用全域字串取代冒險更動核心邏輯。
- `ui_text.json` 仍是 9527 文字編輯器的編輯／匯出格式；`ui_defaults.json` 為只讀預設與驗證基準，不應隨一般文案編輯一起改動。
- 這版尚未改動本機 IndexedDB、既有備份格式、卡牌 ID 或發信時間／寄送邏輯。

## 測試

- `python dev/qa_content.py`：靜態 QA 全數通過。
- Chromium 執行環境（以本機 HTML + 本地資源模擬，不連真實網站）：首頁、繁中與英文切換、63 張卡牌、設定、圖鑑、抽牌頁、三張牌結果、9527 畫面版本均可呈現，未見 JavaScript uncaught error。
- 尚未通過**真實部署**的 Safari iPhone、Android Chrome、IndexedDB 完整寫入／匯入、Service Worker 升級及離線使用驗證。模擬環境不允許 IndexedDB，不能以該測試宣稱信箱與成就儲存已實機通過。

## 部署與更新

1. 先在 GitHub 儲存 V5.17.6 的原始版本，以便緊急回退。
2. 將本 ZIP 中 `doris-main/` 內的檔案**完整同步**到目前 GitHub Pages 專案根目錄；不要多嵌套一層資料夾。
3. 在線上先用無痕視窗開啟，確認首頁、抽牌、設定、信箱及 9527 版本為 V5.17.7。
4. 已安裝 PWA 的設備先連網開啟一次、關閉後重新開啟，檢查新 Service Worker 已取代舊版本，再做離線測試。
5. 開放給既有玩家前，請實機測試舊版備份匯入與信箱歷史紀錄是否保持正確。
