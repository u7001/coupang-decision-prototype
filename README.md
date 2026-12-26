# 從商品搜尋到購買決策
**Product Discovery & Decision Support｜獨立產品設計概念提案**

意圖導向的商品探索 × 情境式決策輔助

**Josh Lo｜Product Designer** · Mobile-first · V0.8.4

[操作公開 Demo](https://demo.joshlo.fyi/) ｜ [作品集](https://joshlo.fyi/) ｜ [3 分鐘操作指南](docs/07-demo-guide.md)

使用者能找到商品，不代表知道該買哪一款。本案以台灣酷澎（Coupang）的貓砂手機購物情境為例，探索如何將需求相關的決策資訊提前到搜尋結果，並透過比較摘要協助使用者自主選擇。

> 本案為獨立概念設計，非酷澎官方產品或正式電商服務。原型使用 12 款商品資料快照及規則模擬 AI 互動；價格、優惠與評價非即時資訊。

## 問題與目標

目標使用者：有明確需求、尚未決定品牌的貓飼主。

以自身購物經驗、日常交流、2026-12-17 酷澎 App 操作與公開產品資料為探索依據，發現使用者不只要找到商品，還需自行整理品質、評論與不同包裝規格的價格。

| 觀察 | 可能的痛點 | 設計機會 |
| --- | --- | --- |
| 不同搜尋需求的商品資訊結構相近 | 需翻找相關品質資訊 | 依搜尋意圖呈現特性與依據 |
| 組合包規格與優惠資格不同 | 需自己算單包、單位價格 | 主動呈現適用價格、規格與優惠資格 |
| 評價涵蓋品質、配送、包裝 | 星等不等於在意的品質 | 標示商品宣稱、資料類型與未知資訊 |

這些是探索性觀察及設計假設，非正式使用者訪談或全平台功能稽核。[完整問題定義](docs/01-problem-framing.md)

## 核心體驗

| 品質搜尋 | 價格搜尋 | 情境式比較 |
| :---: | :---: | :---: |
| <img src="docs/screenshots/03-search-result.png" width="220" alt="品質需求搜尋結果"> | <img src="docs/screenshots/05-price-card.png" width="220" alt="價格需求搜尋結果"> | <img src="docs/screenshots/10-decision-summary.png" width="220" alt="情境式商品差異摘要"> |
| 直接看需求相關的商品宣稱 | 不必先打開詳情，即可看到每包均價與適用條件 | 理解單次支出、每公斤成本及品質資料限制 |

[查看全部 12 張操作截圖](docs/screenshots/README.md) · 來源：2026-12-26 公開 Demo，截圖程式基準 [7b967dd](https://github.com/u7001/coupang-decision-prototype/commit/7b967dd8d6b8b82f6cd033bd5287b41ed1429c43)（同日後續移除外部商品頁連結，原圖保留）。

## 關鍵設計決策

- **保留單一搜尋框：** 延續原本購物心智模型，不新增獨立 AI 聊天室或多輪問答。
- **以最新查詢為準：** 新搜尋就是新任務；同一搜尋內的詳情往返保留狀態。
- **依意圖調整資訊層級：** 品質需求呈現相關商品宣稱，價格需求呈現適用的均價、規格及優惠資格。
- **保留使用者決策權：** 手動選取商品比較，情境摘要說明相對取捨，不推薦無依據的最佳商品。

[設計策略與取捨](docs/02-design-decisions.md) ｜ [最終設計收斂](docs/04-design-iterations.md)

## 驗證成果

同一 V0.8.4 原型、固定商品與任務腳本，對照一般搜尋和意圖搜尋：

| 取得資訊的任務 | 一般搜尋 | 意圖搜尋 |
| --- | ---: | ---: |
| 低粉塵與凝結力相關商品資訊 | 4 次操作 | 1 次操作 |
| 每包均價＋優惠資格 | 4 次操作 | 1 次操作 |
| 完整商品比較 | 4 次操作 | 4 次操作 |
| 商品取捨資訊 | 4 次操作 | 4 次操作 |

2026-12-26 最新程式基準 [ccbf6ef](https://github.com/u7001/coupang-decision-prototype/commit/ccbf6ef3074d56206d727b8a59c058c1ce9567c0)：回歸測試 **48/48**、受控情境 **8/8**，以現有測試腳本重新執行確認。

同版本固定腳本，每次送出、選取、開啟比較各計一次，不計打字、閱讀或滑動。4→1 說明資訊在指定流程更早出現，不代表真人時間或信心改善；兩條路徑皆使用相同差異摘要，4→4 也不能證明摘要有效。尚無正式真人測試或轉換率資料。

[驗證方式、重現與結果](docs/05-validation.md) ｜ [限制與後續計畫](docs/06-limitations.md)

## 我的角色與 AI 協作

我主導問題定義、研究查證、互動策略、設計決策、原型審查及驗收。ChatGPT 協助探索與批判性檢視，Figma 的 AI 工具協助早期原型，Codex／開發代理協助 Web 原型實作與測試。GitHub 保存實作規格、版本及測試依據，Notion 保存內部設計決策。

[AI 協作：四個代表性案例、提示詞與反思](docs/03-ai-workflow.md) ｜ [協作及驗收規範 AGENTS.md](AGENTS.md)

## 專案文件

| 文件 | 重點 |
| --- | --- |
| [01 問題定義](docs/01-problem-framing.md) | 使用者、研究證據與假設 |
| [02 設計決策](docs/02-design-decisions.md) | 使用者流程、設計取捨及邊界 |
| [03 AI 協作](docs/03-ai-workflow.md) | 人與 AI 的分工、代表性 Prompt |
| [04 設計收斂](docs/04-design-iterations.md) | 最終方案與關鍵改進 |
| [05 設計驗證](docs/05-validation.md) | 操作數對照、回歸與重現 |
| [06 研究限制](docs/06-limitations.md) | 尚未證實的成效與後續規劃 |
| [07 Demo 指南](docs/07-demo-guide.md) | 實際操作與備用情境 |
| [版本更新紀錄](CHANGELOG.md) | 版本、提交及歷史證據 |
| [原型截圖](docs/screenshots/README.md) | 12 張公開版操作原圖 |

## 本機運行與技術

目前 main 為 V0.8.4。既有靜態輸出可直接使用，不需 API Key、不需啟動後端或先安裝 npm 套件。

```sh
git clone https://github.com/u7001/coupang-decision-prototype.git
cd coupang-decision-prototype
python3 -m http.server 8078 --bind 127.0.0.1 --directory dist
```

開啟 http://127.0.0.1:8078/，建議瀏覽器使用 390px 手機寬度。Windows 若使用 Python 啟動器，可將 python3 改為 python 或 py。

- HTML、CSS、原生 JavaScript：商品快照、意圖規則與購物互動。
- Storefront UI、React、Tailwind、esbuild：已打包的部分 UI 元件及樣式；如需重建，依 package.json 的 scripts 操作。
- Noto Sans TC：本地字型及其 OFL 授權文件。
- Cloudflare Workers：公開 Demo 靜態部署，與作品集主站分開。

```text
.
├── README.md
├── AGENTS.md       # 現行設計規格與 AI 協作要求
├── CHANGELOG.md    # 版本紀錄
├── docs/          # 個案文件、歷史規格與操作截圖
├── dist/          # 靜態 Demo（頁面、商品資料、互動、資產）
├── src/           # UI 元件與樣式來源
├── tests/         # 回歸與受控情境腳本
└── wrangler.jsonc # 現有靜態部署設定
```

商品名稱及圖片用於研究與概念展示，其權利歸原權利人所有；無官方合作或背書聲明。
