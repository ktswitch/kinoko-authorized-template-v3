# KINOKO Authorized Source Template

這是一個依常見 KINOKO 插件架構重新寫作的範本，用來連接**你自己擁有、或已取得明確授權**的 JSON API。它不包含任何特定漫畫站的 HTML selector、網域繞法或未授權內容抓取邏輯。

## 架構

```text
config.json          插件入口、搜尋擴充、Processor
source_config.js     API 位址、分類、端點與快取設定
index.js/.xml        首頁分頁
subtabs.js/.xml      子分類分頁
main.js/.xml         分類列表、快取、重新整理、載入更多
search.js/.xml       搜尋、搜尋紀錄、載入更多
book.js/.xml         作品詳情、標籤、收藏、章節選擇
processor.js         把章節頁面整理成 KINOKO 圖片清單、檢查新章節
book_fetch.js        授權 API 回應 -> KINOKO 資料模型的 adapter
network.js           共用限流、429/503 重試、JSON 解析
site.js              API URL 組裝與相對網址解析
text.js              文字清理
```

畫面採「同名 JS controller + XML view」配對；與來源有關的差異集中在 `source_config.js` 和 `book_fetch.js` 的 `map*` 函式。

## 快速開始

1. 修改 `config.json` 的插件名稱。
2. 修改 `source_config.js`：
   - `baseUrl`：你的授權 API 根網址。
   - `tabs`：分類 ID 與顯示名稱。
   - `endpoints`：必要時調整 API 路徑。
3. 如果 API 欄位名稱不同，只修改 `book_fetch.js` 的 `mapCatalogItem`、`mapCatalogPage`、`mapBook`。
4. 不要把 API key 或其他秘密提交到 git；使用 KINOKO/host app 提供的 credential 機制，或由你的後端代理。

未設定 `baseUrl` 時，插件會直接提示先完成設定，不會連到範例網址抓資料。

## API 合約

### 分類列表

```http
GET /catalog?category=latest&page=1&pageSize=20
```

```json
{
  "items": [
    {
      "id": "book-1",
      "title": "作品名稱",
      "subtitle": "作者或其他副標",
      "coverUrl": "https://cdn.example.com/book-1.jpg",
      "sourceUrl": "https://example.com/books/book-1"
    }
  ],
  "hasMore": true
}
```

### 搜尋

```http
GET /search?q=關鍵字&page=1&pageSize=20
```

回應格式與分類列表相同。

### 作品詳情

```http
GET /books/book-1
```

```json
{
  "id": "book-1",
  "title": "作品名稱",
  "subtitle": "作者或其他副標",
  "summary": "作品簡介",
  "coverUrl": "https://cdn.example.com/book-1.jpg",
  "tags": ["標籤一", "標籤二"],
  "sourceUrl": "https://example.com/books/book-1",
  "downloadUrl": null,
  "chapters": [
    {
      "id": "chapter-1",
      "title": "第 1 話",
      "subtitle": "2026-01-01",
      "coverUrl": "https://cdn.example.com/book-1-chapter-1.jpg",
      "pages": [
        { "url": "https://cdn.example.com/pages/001.jpg" },
        { "url": "https://cdn.example.com/pages/002.jpg" }
      ]
    }
  ]
}
```

`coverUrl`、`sourceUrl`、`downloadUrl` 與頁面 `url` 可以是絕對網址，也可以是相對於 API 根網址的路徑。圖片若需要額外 header，可在 API 回應提供 `coverHeaders`，頁面則提供 `headers`。

## 開發檢查

需要 Node.js 18 以上：

```bash
npm test
npm run check
```

測試只驗證 adapter、URL 組裝、文字清理與 retry delay，不會連外。KINOKO 提供的 `Controller`、`Processor`、`localStorage`、`showToast` 等 host API 仍需在實際 KINOKO 環境驗證。

## 使用範圍

請只連接你有權存取與散布內容的來源，並遵守該 API 的授權、速率限制與服務條款。
