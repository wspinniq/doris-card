# V5.17.8.15｜多國語系自動化防呆與全站 QA

## 一鍵檢查

在完整專案根目錄執行：

```bash
python -m pip install playwright
python -m playwright install chromium
python dev/qa_locale_suite_v517815.py
```

需要 Node.js（測試回歸及 JS 語法），也需要 Python 3.10+。任何檢查失敗，指令會以非零狀態碼結束。報告儲存在 `dev/qa_locale_*_v517815.json`。

## 1. 語系鍵名與資源防呆

`dev/qa_locale_keys_v517815.py` 會檢查：
- 繁中 363 個 UI 穩定 ID 都在英文、日文、韓文存在；預留的合法空值特例有明確記錄。
- 每個 `locales/legacy_ui_map.json` 的舊文案鍵都指向有效的穩定 ID，並且與各語系 `ui.json` 的值相同（含隨機陣列）。
- `src/game.js` 直接呼叫 `ui58Text/ui58H/ui58Pattern` 的字面鍵均已註冊。
- `system/common/mailbox_ui/install` 的鍵值、卡牌 63 張、信件 766 封均存在；英、韓 UI/系統文案不可混入中文字元。
- 新增直接寫在 `game.js` HTML 片段裡的中文，若未透過 `common.json` 翻譯，將無法通過。原先僅開發者 9527 模式的既有字串列於 `dev/locale_literal_allowlist_v517815.json`；不得任意擴充。

**新增介面文字的正確流程**：先在繁中穩定 ID（及必要的 `legacy_ui_map.json` 舊鍵）註冊，再同步 `en/ja/ko` 對應文字與參數。不要僅在 JS 中新增中文，也不要只增加一個語系。

`dev/qa_locale_guard_selftest_v517815.py` 故意在暫存副本製造「日文 UI 缺鍵、韓文少 stable ID、韓文殘留中文、未註冊新鍵、硬寫中文」五種錯誤；五種都必須確實被阻擋。

## 2. 英／日／韓畫面中文殘留掃描

`dev/qa_locale_browser_v517815.py` 會在 Chromium 真正執行玩家介面後掃描**可見文字節點**，而不只看翻譯 JSON。
- 英、韓：任何不應出現的漢字都判為待查。
- 日：由於日文本身有漢字，使用繁中原始語句比對，並排除日文正式翻譯中本就合法相同的漢字用語；**不把日文漢字誤判成中文**。
- 排除玩家自行填寫的內容、隱藏模板和 `<script>`。
- 攔截實際 `uiValue` 回退，以便發現「星光紀念冊」一類漏接語系鍵名。

## 3. 實際點擊操作檢查

三種語言均需走過：首頁 → 功能選單 → 偏好設定 → 貓咪信箱（含收信彈窗）→ 星光紀念冊 → 單張抽牌及解讀；同時檢查 320／390px 橫向溢出和未捕捉 JS 錯誤。

**範圍限制**：本機 QA 以 Chromium 對本機來源模擬真實渲染與點擊。由於沙箱禁止直接網頁導覽，沒有完成真正 HTTPS 發布、IndexedDB 寫入成功、iPhone Safari/PWA 版本升級驗收；CI 啟用後亦需在真實 GitHub Pages 網址再抽查。

## GitHub Actions

將 `.github/workflows/locale-qa.yml` 連同其餘檔案上傳到 GitHub repository，並在 **Actions** 啟用工作流程。每次與程式／語系相關的 push、Pull Request，或手動執行時，都會執行上述完整 QA。**此工作流程只在 GitHub 端啟用後才會自動執行**；單純把 ZIP 上傳到其他位置不會觸發。
