orachNFT v3 — README
====================

What's new in v3
- Dark-blue Telegram Mini App with @orachxxx in "details".
- Buttons: Передати, Продати, Купити.
- 'Купити' opens a choice: TON payment (wallet) or Stars invoice via @orachnftbot.
- Real TON transactions use ton-inpage-provider (Tonkeeper / Telegram Wallet).
- Stars payments require a bot and backend that calls Telegram Bot API createInvoiceLink.

Frontend -> Backend flow for Stars
1. Frontend POSTs to /create-invoice with { bot_username, item_id, title, price_stars }.
2. Backend (example provided) calls Telegram Bot API createInvoiceLink using BOT_TOKEN and returns invoice_url.
3. Frontend opens invoice via WebApp.openInvoice(invoice_url, cb).

Deployment steps
1. Push frontend/ to GitHub.
2. Deploy frontend to Vercel (static).
3. Deploy backend (backend/) to Vercel Serverless, Heroku, or any Node host.
4. Set BOT_TOKEN and PROVIDER_TOKEN in backend env vars.
5. Update INVOICE_BACKEND variable in frontend/app.js to point to deployed backend (e.g. https://your-backend.com).

Security notes
- Do NOT expose BOT_TOKEN or other secrets in public repos.
- Validate requests on backend and implement rate limits and auth if needed.

