# 光語記帳 Pro (Money Tracker Pro)

[![License: MIT](https://img.shields.io/badge/License-MIT-indigo.svg)](./LICENSE)
[![Expo SDK](https://img.shields.io/badge/Expo-SDK%2052-000020.svg)](https://expo.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6.svg)](https://www.typescriptlang.org/)

一套以**隱私優先、完全離線本機儲存**為核心設計的跨平台個人記帳 App，使用 **React Native + Expo + TypeScript + SQLite** 開發，支援 iOS 與 Android。

A privacy-first, offline-first personal finance & expense tracker built with **React Native, Expo (SDK 52), TypeScript, and SQLite** for iOS and Android.

---

## 核心功能 (Key Features)

- **快速記帳與內建計算機鍵盤**：支援支出、收入、帳戶間轉帳三合一輸入，內建加減算式計算（例如 `150+80`）與原生觸覺回饋（`expo-haptics`）。
- **多帳戶即時連動管理**：支援現金、銀行帳戶、信用卡、電子支付，所有帳戶餘額由交易紀錄與轉帳即時動態計算，避免帳目漂移。
- **互動式視覺報表（純 SVG 自繪）**：
  - 本月支出分類環形圖（Donut Chart）與佔比排行
  - 近 6 個月收支趨勢雙柱狀圖（Grouped Bar Chart）
  - 本月儲蓄率與日均支出 KPI 卡片
- **每月預算與超支提醒**：支援設定每月總預算與各支出分類上限，達 80% 顯示警告、超支立即於首頁橫幅與進度條紅燈提醒。
- **固定帳單自動記帳**：可設定每月 1～28 日固定支出或收入（如房租、訂閱服務、薪資），到期開啟 App 自動入帳，亦支援暫停與手動立即入帳。
- **Face ID / Touch ID 生物辨識隱私鎖**：整合 `expo-local-authentication`，開啟 App 或從背景切回時自動鎖定，支援裝置密碼備援。
- **資料主權與備份匯出**：
  - 匯出 **UTF-8 BOM CSV**（Excel 直接開啟繁體中文不亂碼）
  - 完整 **JSON 備份與還原**（含帳戶、分類、交易、預算與固定帳單）
- **雙主題外觀**：內建深色霓虹模式（Dark Obsidian）與純淨亮白模式（Light Pearl）。

---

## 技術架構 (Tech Stack)

| 項目 | 技術選型 |
| --- | --- |
| 框架與路由 | React Native 0.76 · Expo SDK 52 · Expo Router v4 |
| 語言 | TypeScript (Strict Mode) |
| 本機資料庫 | `expo-sqlite` v15（完全離線、零外部伺服器） |
| 圖表與視覺 | `react-native-svg` · `expo-linear-gradient` · `@expo/vector-icons` |
| 系統整合 | `expo-local-authentication` · `expo-haptics` · `expo-file-system` · `expo-sharing` · `expo-document-picker` |

---

## 專案目錄結構 (Project Structure)

```text
.
├── app/
│   ├── _layout.tsx                # 根路由、主題與生物辨識鎖覆蓋層
│   └── (tabs)/
│       ├── _layout.tsx            # 底部五分頁導覽列與懸浮快速記帳鈕
│       ├── index.tsx              # 總覽（淨資產、本月收支、預算警示、近期交易）
│       ├── transactions.tsx       # 收支明細（搜尋、類型/帳戶篩選、日期分組）
│       ├── analytics.tsx          # 統計報表（儲蓄率、分類環形圖、6 個月趨勢圖）
│       ├── accounts.tsx           # 多帳戶、每月預算與固定帳單管理
│       └── settings.tsx           # 主題切換、Face ID 鎖、自訂分類、CSV/JSON 匯出備份
├── src/
│   ├── components/                # DonutChart、MonthlyTrendChart、QuickAddModal、BiometricLockOverlay
│   ├── context/AppContext.tsx     # 全域狀態、背景自動上鎖與固定帳單排程觸發
│   ├── db/database.ts             # SQLite Schema、CRUD、儀表板聚合與備份還原
│   ├── utils/format.ts            # 幣別格式化、月份運算與安全算式計算
│   ├── theme.ts                   # 深淺色主題與色彩定義
│   └── types.ts                   # TypeScript 型別定義
├── assets/icon.png                # 1024×1024 App Store 圖示
├── app.json                       # Expo 與 iOS/Android 設定
├── eas.json                       # EAS Build / Submit 設定範本
└── APP_STORE_GUIDE.md             # iOS 建置與 App Store 上架指南
```

---

## 快速開始 (Getting Started)

### 環境需求
- Node.js 18+ 與 npm
- （選配）Xcode（於 macOS 執行 iOS 模擬器）或手機安裝 **Expo Go**

### 安裝與啟動

```bash
npm install
npx expo start
```

- 按 `i` 啟動 iOS 模擬器，或使用 iPhone 掃描終端機 QR Code 透過 Expo Go 預覽。
- 首次進入 App 可點擊首頁「**載入範例資料**」快速體驗圖表與預算警示。

### 型別檢查

```bash
npm run typecheck
```

---

## 隱私與安全 (Privacy)

- 所有帳務資料 100% 儲存於使用者裝置本機 SQLite 資料庫。
- 不需要註冊帳號、不包含廣告 SDK、不收集或上傳任何個人財務資料。

---

## 授權條款 (License)

本專案採用 [MIT License](./LICENSE) 授權。
