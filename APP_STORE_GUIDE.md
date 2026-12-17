# 光語記帳 Pro（Money Tracker Pro）— 執行與 Apple App Store 付費上架指南

本專案採用 **React Native + Expo SDK 52 + TypeScript + expo-sqlite**，專為 **iOS App Store 一次買斷制（Paid App）** 與 Android Google Play 設計。

---

## 一、在 MacBook Air 上啟動與實機測試

打開 macOS 終端機（Terminal），切到對應的 `money-tracker` 資料夾：

```bash
cd /path/to/money-tracker
npm install
npx expo start
```

- **在 iOS 模擬器執行**：按鍵盤 `i`（需安裝 Xcode）。
- **在實體 iPhone 測試**：先在 iPhone App Store 安裝 **Expo Go**，用相機掃描終端機 QR Code 即可直接體驗！
- **快速看圖表效果**：進入 App 首頁點擊「**載入範例資料**」（或至「設定 → 載入範例資料」），即可立刻預覽環形圖、6 個月趨勢圖與預算超支提醒。

---

## 二、上架 Apple App Store 賣錢前的必要準備

### 1. 加入 Apple Developer Program
- 費用：**US$99 / 年**（約 NT$3,200）。
- 前往 [App Store Connect](https://appstoreconnect.apple.com/) → **商務 (Business)** → 簽署 **付費 App 合約 (Paid Apps Agreement)**，填寫台灣銀行收款帳號與美國稅務表單（W-8BEN）。

### 2. 更換專屬 App Icon 與 Bundle ID
1. 準備一張 **1024 × 1024 px（無透明背景、無圓角）** 的 PNG 圖示，放到 `assets/icon.png`，並在 `app.json` 加上：
   ```json
   "icon": "./assets/icon.png"
   ```
   （如果需要我直接用內建圖片生成工具幫你產一張高質感 1024×1024 App Icon，跟我說一聲即可！）
2. 在 `app.json` 確認 `ios.bundleIdentifier`（預設 `com.johnny.moneytrackerpro`）與你在 Apple Developer 建立的 App ID 一致。

### 3. 設定 EAS Build 並一鍵打包上傳 TestFlight / App Store
```bash
npm install -g eas-cli
eas login
eas build:configure
eas build --platform ios --profile production
eas submit --platform ios --profile production
```
- `eas build` 會在 Expo 雲端編譯正式版 `.ipa`（不佔本機空間，也不需手動處理憑證）。
- `eas submit` 會自動上傳到 **App Store Connect → TestFlight**。

---

## 三、App Store Connect 付費設定與審核通過秘訣

1. **定價與供應狀況 (Pricing and Availability)**：
   - 選擇 **NT$90** 或 **NT$150**（一次買斷，Apple 抽成小型企業方案為 **15%**，標準為 30%；建議申請 **App Store Small Business Program** 直接享 15% 優惠費率）。
2. **App 隱私權 (App Privacy)**：
   - 本 App 100% 本機 SQLite 儲存、無廣告、無追蹤、無登入，直接勾選「**否，我們不會從此 App 收集資料**」，並放一頁簡易靜態隱私權政策網址（可用 GitHub Pages 免費建立）。
3. **審核截圖 (Screenshots)**：
   - 至少準備 **iPhone 6.7" / 6.9"**（iPhone 15/16 Pro Max 模擬器直接截圖）3～5 張畫面：總覽漸層資產卡、快速記帳計算機、統計圓餅與趨勢圖、多帳戶與預算警示。
4. **審核備註 (App Review Notes)**：
   - 註明：「本 App 為離線個人記帳工具，無需登入帳號。審核人員可點擊首頁『載入範例資料』立即檢視所有統計圖表與預算提醒功能。」
