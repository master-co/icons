# Filled 01：具名實心狀態，不開整庫 solid 樣式 · 2026-12-22

Alpha 決策寫的是「solid 要等母型穩定」。這一輪重新評估，結論是：**現在就做，但只做具名的 `-filled` 狀態圖稿，不開整庫的 solid 樣式軸**。第一批 10 顆：play、pause、stop、skip-back、skip-forward、record、heart、star、bookmark 的 `-filled` 版，以及新的 outline `record`。審稿圖版見 [filled-01](review/filled-01/index.html)。

為什麼現在做：

- 這批母型已穩定。play、pause、stop、skip 自 ui-v1 後沒有再改形；heart、star、bookmark 經過 Craft 01–05 已定案。實心版是從母型推導出來的，母型不改，實心版就不會漂移。
- 有真實的消費端需求。Master UI 的 Player、waveform、video hero、card、transcript 與 AI chat 的停止鈕，都在 outline 根元素加 `fill="currentColor"` 自己填實，約 110 處。這種做法有四個可見缺陷：半透明 currentColor 下填色與描邊內半圈重疊兩次上色，出現較深的內框（見[半透明圖版](review/filled-01/translucent.png)）；根元素的 fill 也會填到開放路徑，例如音量聲波會變成弦月；CSS 改 `stroke-width` 會改變實心外形；圖示庫沒有對應名稱，消費端的 icons lock 無法驗證這是哪一顆實心圖。

為什麼不開整庫 solid 軸：多數圖示的實心版必須重新設計內部訊號（遮擋淨空、內孔、部件分離），不能只把輪廓填滿；約 1,000 名稱 × 9 變體再翻倍，逐顆審稿的門檻守不住。只有少數圖示支援的 `variant` 選項，會在其他圖示上丟錯或悄悄退回 outline，對 API 更糟。如果日後真的要做整庫 solid，已命名的 `-filled` 圖稿可以直接當成那一軸的資料。

| 決策 | 原因 | 代價／回頭條件 |
| --- | --- | --- |
| 名稱用 `<outline>-filled`，例如 `play-filled`、`PlayFilledIcon`、`svg/24/soft/play-filled.svg` | 狀態形容詞，與 `-off`、`-check` 並列；個別 export 可 tree-shake | 每顆實心版都是一個公開名稱，只能新增不能改名 |
| 不用 `-fill` | 與填色工具（油漆桶、填滿色彩）語意相撞 | — |
| 不用 `-solid` | 本庫的 solid 已指線型（stroke-style 的實線） | — |
| 不用與 `rounded` 並列的 `solid` 資料夾 | 那一層是角型軸；實心圖仍需 sharp／soft／rounded，放進角型槽會失去角型，`corner` 選項也會失去意義 | — |
| catalog 以 `styleOf` 指向 outline，概念數不變 | 與品牌 `-outline` 同一個機制；搜尋與分類跟著 outline | 每個 `-filled` 必須有 outline 本名；沒有本名就不新增實心版 |
| 實心面 = outline 在同一角型、同一線寬的實際描邊外緣 | 切換狀態時外形不跳動；外緣與 outline 逐點一致 | 實心版的視覺密度必然高於 outline，這是狀態差異本身 |
| 開放描邊保留原線寬（skip 的停止桿） | 與 outline 同重；`strokeWidth` 仍有意義 | 停止桿在實心三角旁看起來較細，屬刻意保留 |
| 單一填色、`stroke="none"` | 半透明色不疊色，CSS 線寬不改外形 | — |
| `record` 新增為 outline 概念 | 與 stop 對 square 的關係相同：媒體控制的尺度，在各格線取 circle 與 square 的比例（12/11、15/14、18/17） | outline record 主要是實心版的本名；單獨使用時與 circle 只差尺度 |

三種格線的畫法：16 格 stroke 1，實心外緣比中心線外擴 0.5；20 格 1.25，外擴 0.625；24 格 1.5，外擴 0.75。soft／rounded 的圓角半徑 = 母型圓角 + 半線寬（例如 24 soft 的 stop 是 1.5 + 0.75 = 2.25）；凹角（bookmark 的缺口）半徑 = 母型半徑 − 半線寬；sharp 保留斜接尖角（miter limit 3）。自訂 `strokeWidth` 時，實心外緣依所選線寬重算，範圍與 outline 相同。pause 兩桿的間隙由 outline 的墨線間距決定：16 為 1.67、20 為 2.08、24 為 2.5。`tests/filled.test.mjs` 在三尺寸、三角型與每個支援線寬，確認實心面與 outline 描邊外緣相差不到 0.01 單位，且沒有重疊上色。

來源限制：本輪沒有下載新的對照檔。每顆以 repository 內已固定 commit 的 Tabler 與 Lucide 同概念 outline 對照（record 用 circle 與 stop），在 manifest 標為 structural／structure／family，不宣稱同語意實心對照。實心規則由本庫自己的 outline 外緣推導，heart-filled 與 star-filled 沿用 heart、star 的 Hugeicons 研究重繪聲明。

# Layers 01：Lucide 式薄片構造

只重畫 layers：修正頂層圓角退縮，補齊下層短弧，維持三層可見寬度。審查偏差及 skill v0.5.1 的改進見 [本輪紀錄](layers-01.md)。其餘279顆包含前輪四顆淨空試作均保留。

# Clearance 01：外輪廓等距淨空試作

先精修 phone-off、mail-x、file-lock、folder-lock 四顆供使用者檢視。裁切依前景實際墨線或封閉物體剪影外擴，切口不得以圓端帽侵入淨空；未碰撞符號與必要結構連接不強切。全庫280項完成構造篩查，其餘圖稿保留，待辦不自動標記通過。詳細距離、真實前稿、實作取捨及限制見 [試作紀錄](clearance-01.md)。

# Craft 02：獨立全庫複審

依使用者明確要求啟動一位子代理，重新逐顆檢視280顆。追加修正highlighter寬平筆尖與phone-off母型端部曲線；其餘278顆保留，包含先前獲肯定的五顆。語意工作端、狀態母型工藝及避免過度套用成功案例的教訓寫入skill。[第二輪紀錄](craft-02.md)。

# Craft 01 · 2026-11-16

本輪逐項重新審查280顆，精修14顆、保留266顆。使用者後續指定Tabler式縮排行長關係、Lucide式擴音器／握手曲面，以及票券撕線平切端帽，均納入。[詳細決策](craft-01.md)。以下保留歷史輪次紀錄，歷史端帽／不變規則以本輪授權精修為準。

> 最新批次：依 productivity-scope.json 新增60顆，既有220顆完整定義不變。總計280名稱／182基本概念；規劃見 productivity-01-plan.md，逐顆判斷見 review/productivity-01/decisions.json。新增file-archive虛線齒軌；保留記憶體及壓縮檔的真實首稿。

> 前批次：依 organization-scope.json 新增10個專案與文件組織圖示，既有210個不變。總計220名稱／151基本概念；本批規劃與結果見 organization-01-plan.md、validation.md。

> 目前範圍：原始 48 保留，另依 ui-scope.json 新繪 162 個通用介面與商務圖示，共 210 名稱／147 基本概念。先前大量擴增仍維持刪除；以下為歷史決策，最新檢查見 validation.md。

> 這份文件前半記錄初始 48 圖示的決策歷史；以下擴增決策取代舊版數量與下一階段範圍。

# Alpha 決策紀錄

2026-11-16。

| 決策 | 原因 | 代價／回頭條件 |
| --- | --- | --- |
| 先服務通用 Web / App UI | 能用真實按鈕、表格、側欄驗證 | 不追求插畫、品牌、專業垂直領域覆蓋 |
| 單一 outline、微圓預設 | 集中調整比例、間距、重量 | solid / 多字重要等母型穩定；2026-12-22 起改為具名 `-filled` 狀態，見 Filled 01 |
| 3 圓角 × 3 尺寸 | 預設有限，可逐個審稿；原生小尺寸有價值 | 48 概念已是 432 變體；300 概念會成為 2700 變體 |
| 不開放連續 radius | 任意插值無法保證尖角、內孔、modifier 不碰撞 | 若未來要動畫，需要兼容路徑拓撲與中間態審稿 |
| 建置時幾何，runtime 選預製圖稿 | 可重現、SVG 可直接使用、沒有瀏覽器路徑計算成本 | 動態入口每圖含九份；固定入口用來控制體積 |
| MIT 核心 + 可追溯來源 | 允許產品與社群使用，避免來源模糊 | 保留所有適用 notices，不把授權名稱當素材範圍 |
| 12 代表圖示研究後建立 48 起稿 | 用箭頭、曲線、框、密集圖形測系統，再看家族整體 | 48 仍是 alpha；沒有跳過人工定案就宣稱完成 300 |
| React + SVG 優先 | 驗證一條完整消費路線 | Vue、Svelte、Web Component、Figma、Iconify 未實作 |
| 先不發布 npm | API 與圖形尚可能變動 | 本地 private package 可打包與整合審查 |

代表圖示：arrow-right、check、search、home、folder、file-text、calendar、settings、bell、user、heart、star。首次原生視覺檢查已調整 more-horizontal 的點徑及 file-text 的內部留白。完整結果見 validation。

## 下一階段順序

1. 審定代表圖示的 soft 16 / 20 / 24，再確認 sharp / rounded 的角型差距。
2. 檢查 48 個的 family consistency，特別是 bell-off 的斷線、16px 齒輪內孔、細長柱狀圖、狀態圖示的重心。
3. 在真實產品接入，確認字重、色彩、RTL 政策、消費端體積。
4. 建立需求清單再擴至約 300；每個新概念都需九份圖稿與來源說明。先補高頻缺口，再處理領域圖示。
5. API、授權文件、設計與相容性審定後再決定公開發佈。

此輪沒有品牌 logo、icon font、連續可變字重、動畫、Figma plugin、雲端發布。它們各自需要獨立的設計與工程評估，不能把已完成的 SVG 建置當作這些功能也已完成。

## 2026-11-16：擴充至 2,000 個基本概念以上

依使用者要求完成整庫擴增，不等待逐批批准。實際交付 2,196 個命名圖稿；將 110 個方向、狀態與相近配置歸回母概念後，計為 2,086 個基本概念，尺寸與圓角均不計入此數。製作中刪除 178 筆跨分類重複、同義名及主要以口味／餡料區分的原稿。

新增圖形採可編輯輪廓配方，未匯入其他圖庫的 SVG 作整庫轉換。已有 12 個研究圖稿的保守授權聲明仍保留。

預覽改為分頁與動態分類計數；離線 HTML 內嵌壓縮圖稿，在下載時本地建立完整 ZIP，避免預先塞入九份重複壓縮包。

結構驗證、全量 raster 與人工逐頁檢視分開記錄。這批是可用的 alpha 圖庫，並不宣稱所有語意已做使用者辨識率盲測，或已取代專業設計定案。
