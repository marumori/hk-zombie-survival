# 末日香港 — Hong Kong Outbreak Simulator

一款純前端、繁體中文、香港城市背景的 Roguelite 生存模擬遊戲。

## 功能

- 三位隨機香港角色供玩家選擇；年齡、職業、地區、居所、能力與技能標籤會影響開局。
- 五種爆發時段、三種難度。
- 首 24 小時行動制與 Day 2–90 長期生存制。
- 生命、體力、精神、感染風險、食水、糧食、醫療及五金物資管理。
- 事件抉擇、搜刮、移動、廣播、鄰里互助。
- 香港十八區抽象風險地圖。
- 據點改裝、每日重心、1×/2×/4× 快轉。
- 90 日結局、生存履歷、圖鑑紀錄及跨局物資遺產。
- LocalStorage 本機存檔；不設帳戶、不上傳玩家資料。

## 本機執行

直接以瀏覽器開啟 `index.html` 即可。亦可使用任何靜態伺服器：

```bash
python3 -m http.server 8080
```

然後開啟 `http://localhost:8080`。

## GitHub → Cloudflare Pages 部署

### 1. 建立 GitHub Repository

將本專案全部檔案推送至 GitHub repository 根目錄。

### 2. 建立 Cloudflare Pages 專案

在 Cloudflare Dashboard：
1. Workers & Pages → Create → Pages → Connect to Git。
2. 選擇此 GitHub repository。
3. Framework preset 選 `None`。
4. Build command 留空。
5. Build output directory 設為 `/`。
6. 儲存並部署。

本專案是純靜態網站，不需要 Node.js build。

### 3. GitHub Actions 自動部署（可選）

如希望使用 GitHub Actions 執行部署：
1. 在 Cloudflare 建立 API Token，權限需包括 Cloudflare Pages: Edit。
2. 在 GitHub repository → Settings → Secrets and variables → Actions，新增：
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
   - `CLOUDFLARE_PROJECT_NAME`（Cloudflare Pages project name）
3. 推送至 `main` branch，或在 Actions 手動執行 `Deploy to Cloudflare Pages`。

Workflow 位於 `.github/workflows/deploy.yml`。

> Git 整合部署與 GitHub Actions 部署二選一即可，避免同一 commit 重複部署。

## `.dev` 網域

Cloudflare Pages 預設會提供 `your-project.pages.dev`。如要使用自訂 `.dev` 網域：
1. 先註冊你擁有的 `.dev` 網域。
2. Cloudflare Dashboard → Workers & Pages → Pages project → Custom domains。
3. 加入該網域並按 Cloudflare 指示完成 DNS 設定及 SSL 啟用。

`.dev` 是正式網域後綴，不能單靠程式碼自動取得；需要先擁有該網域並在 Cloudflare 綁定。

## 專案結構

```text
.
├── index.html
├── styles.css
├── data.js
├── game.js
├── assets/
│   └── favicon.svg
└── .github/
    └── workflows/
        └── deploy.yml
```

## 資料與安全說明

- 遊戲無後端、無資料庫、無第三方追蹤程式。
- 玩家存檔只存在本機瀏覽器 LocalStorage；清除瀏覽器網站資料會刪除存檔。
- 香港十八區風險、角色分佈及事件權重目前屬遊戲平衡用抽象參數，並非即時或逐項核實的政府統計資料。
- 地圖為示意介面，不是導航工具；不提供封閉設施進入或破拆的現實操作指引。
- Google Fonts 為可選字體來源；如需完全離線，可移除 `styles.css` 的 `@import`。
