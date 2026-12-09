# V5.17.8.16 開發者操作說明

1. `python dev/create_asset_map_v517816.py`：素材檔案變動後，產生 `src/asset-map.js`。
2. `python dev/qa_asset_map_v517816.py`：驗證圖片大小寫、副檔名及離線資源路徑。
3. `python dev/qa_mobile_suite_v517816.py --skip-browsers`：靜態、Node、SW、語系防呆。
4. `python dev/qa_locale_browser_v517816.py`：英日韓畫面中文殘留。
5. `python dev/qa_mobile_loading_v517816.py`：四語按需載入、抽牌、模擬手機、失敗回退。

GitHub Actions 會分成三步執行上述測試，避免單一長時間測試因環境超時產生假陰性。

`window.CatLoading.state()` 可查看啟動進度、離線包進度以及啟動至可互動的時間（ms）。
`window.__catI18n.info()` 可查看載入語系。
`window.__catReadingLocale.info()` 可查看讀取辭庫載入情況。
`window.__catCardPreloader.info()` 可查看圖片預載佇列。

注意：離線包百分比是成功／失敗檔案項目數，不代表實際下載容量；瀏覽器原生安裝進度沒有 Web API 可讀取。
