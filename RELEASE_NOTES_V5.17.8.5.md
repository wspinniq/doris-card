# V5.17.8.5｜日文占卜情境與解讀辭庫完整初譯（預覽版）

## 翻譯成果

使用上一版 V5.17.8.4 的 3,648 筆既有譯文，**新增 2,783 筆**日文逐條初譯，覆蓋剩餘的 11 個占卜情境，每個情境 253 筆。至此，**占卜辭庫 6,431 / 6,431 筆均有日文文字（100% 資源覆蓋）**。

新增情境：創業／獨立計畫（venture）、財務總覽（money）、收支管理（budget）、收入機會（income）、資產規劃（assets）、經濟安全（security）、自我探索（self）、情緒覺察（emotion）、自我價值（values）、人生方向（direction）、生活平衡（balance）。

每個情境涵蓋 `secret50`、`contextual46Arc`、`guide38Bank`、`contextual45Body`、`contextual48Titles`、`contextual48Openings`、`habit49Variants`、`whisper44Bank`，維持原來的多情境獨立性、固定 ID、原始陣列路徑及結構。

## 程式整合

- 更新 `locales/ja/reading.json`，新增 2,783 筆日文葉節點且不覆寫先前 3,648 筆。
- `src/content-boot.js` 的占卜辭庫覆蓋資訊更新為 `translated:6431,total:6431`。
- 網站、開發者模式備援及 PWA 快取版本更新至 **V5.17.8.5**。
- 保留卡牌 ID、遊戲邏輯、既有玩家資料與中英文辭庫不變。

## QA 檢驗與限制

- 原版 6,431 筆繁中原文與主母稿一一相符：**PASS**。
- 舊版 3,648 筆日文譯文逐筆保留：**PASS**。
- 新增 2,783 筆 ID 對應正確，沒有覆寫與缺漏：**PASS**。
- 全部 6,431 筆動態變數與字串分隔符符合原文：**PASS**。
- JSON 可解析、JS 語法檢查、日文／繁中切換及英文回退單元測試：**PASS**。
- PWA 快取版本與必要檔案清單：**靜態 PASS**。
- **未完成**：日語母語者逐句審校、實機瀏覽器交互流程、iPhone Safari／PWA 離線更新驗收。

**翻譯完整 ≠ 正式日文品質驗收完成**：全部新增譯文是 AI 日文初譯，某些專業用語、情境語氣仍需日文母語者檢查。另依先前日文化進度，**貓咪信件正文仍有約 736 封未翻譯**，因此本版僅宣告「占卜辭庫」100% 初譯完成，並非整個 APP 日文化 100%。

## 檔案

- 完整專案：`Norwegian_Cat_Oracle_V5.17.8.5_JA_Reading_Complete_Preview.zip`
- 新增對照：`V5.17.8.5_占卜日文翻譯_新增2783筆.jsonl`
- 全量日文對照：`V5.17.8.5_占卜日文翻譯_累計6431筆.jsonl`
- 日文 JSON：`locales/ja/reading.json`
- 自動檢查結果：`V5.17.8.5_日文占卜辭庫_覆蓋率與QA.json`

部署到 GitHub Pages 時，須將完整專案 ZIP 內 `doris-main/` 的**內容**放在 GitHub 專案根目錄，不可只上傳 ZIP 或單獨覆蓋 `index.html`。
