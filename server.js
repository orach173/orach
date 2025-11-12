// backend/server.js
// Example server that creates an invoice link using Telegram Bot API (createInvoiceLink).
// You MUST set BOT_TOKEN in .env (bot token from BotFather) and deploy this server.
// This is just an example — adapt security, validation, and HTTPS for production.

const express = require('express');
const fetch = require('node-fetch');
const bodyParser = require('body-parser');
require('dotenv').config();

const BOT_TOKEN = process.env.BOT_TOKEN; // e.g. 123456:ABC-DEF...
if(!BOT_TOKEN){
  console.warn('BOT_TOKEN not set in .env');
}
const app = express();
app.use(bodyParser.json());

app.post('/create-invoice', async (req, res) => {
  try {
    const { bot_username, item_id, title, price_stars } = req.body;
    // createInvoiceLink params
    // For Stars, use currency 'XTR' and price in minimal units (e.g., 1 star => amount 100 ???) — check Telegram docs for exact pricing mapping.
    const payload = {
      title: title || 'Purchase',
      description: 'Buy NFT via orachNFT',
      payload: item_id || 'purchase_' + Date.now(),
      provider_token: process.env.PROVIDER_TOKEN || '',
      currency: 'XTR',
      prices: [{ label: 'Stars', amount: 100 }] // example; adapt to correct amount mapping
    };
    const url = `https://api.telegram.org/bot${BOT_TOKEN}/createInvoiceLink`;
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type':'application/json' },
      body: JSON.stringify(payload)
    });
    const j = await resp.json();
    if(!j.ok) return res.status(500).json({ error: j });
    return res.json({ invoice_url: j.result.invoice_link || j.result.url || j.result });
  } catch(e){
    console.error(e);
    res.status(500).json({ error: String(e) });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, ()=> console.log('Invoice backend listening on', PORT));
