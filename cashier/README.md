# 收銀台中台

這是多網站共用的收銀台與管理後台。A 站沿用原本靜態頁，結帳會進入本系統。

## 本機啟動

1. 在 Supabase 建立專案。
2. 到 SQL Editor 執行 `supabase/schema.sql`。
3. 把 Project URL、anon key、service_role key 填進 `.env.local`。
4. 安裝依賴後啟動：

```bash
cd cashier
npm install
npm run seed
npm run import-products
npm run dev
```

5. 打開 http://localhost:3000

## 測試帳號

執行 `npm run seed` 後會寫入 `seed-output.txt`。

- 平台後台：http://localhost:3000/login
- A 站老闆可管理商品、訂單、會員、帳務
- B / C 示範站：http://localhost:3000/demo/b 、 http://localhost:3000/demo/c

## 加盟網站串接

`POST /api/v1/checkout/sessions`

Header: `Authorization: Bearer <API_KEY>`

```json
{
  "items": [{ "name": "商品", "quantity": 1, "unit_price": 100, "sku": "SKU1" }],
  "success_url": "https://example.com/success",
  "cancel_url": "https://example.com/cancel"
}
```

目前付款是模擬成功／失敗。正式信用卡 API 之後再接。
