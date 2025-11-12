// app.js — orachNFT v3
// Features:
// - Connect Telegram Wallet (ton-inpage-provider)
// - Transfer, Sell (TON transactions)
// - Buy: choose TON payment or Stars invoice via bot @orachnftbot
// - @orachxxx only in "докладніше" link
// - Back button closes WebApp if inside Telegram

const BOT_USERNAME = "@orachnftbot";
const INFO_PROFILE = "@orachxxx";
const SELLER_ADDRESS = "UQBnfbmVT3qY7PefykAEvfzJhRLq_Yovh4bCC_VukbQ1UouS"; // provided by you
const INVOICE_BACKEND = ""; // Set your deployed backend URL here (e.g. https://your-backend.com/create-invoice)

const backBtn = document.getElementById('backBtn');
const connectTG = document.getElementById('connectTG');
const transferBtn = document.getElementById('transferBtn');
const sellBtn = document.getElementById('sellBtn');
const payStarsBtn = document.getElementById('payStars');
const nftGrid = document.getElementById('nftGrid');
const toAddrInput = document.getElementById('toAddr');
const amountInput = document.getElementById('amount');
const profileLink = document.getElementById('profileLink');

profileLink.href = 'https://t.me/' + INFO_PROFILE.replace('@','');
profileLink.textContent = INFO_PROFILE;

let provider = null;
let userAddress = null;

// sample NFTs mapped to Telegram gift pages
const SAMPLE_NFTS = [
  { id: 'n1', title: 'Telegram Gift — Aurora', link: 'https://t.me/gifts', img:'', owner: INFO_PROFILE, price: 0.5 },
  { id: 'n2', title: 'Collectible — Neon Fox', link: 'https://t.me/collectibles', img:'', owner: INFO_PROFILE, price: 1.2 }
];

function el(tag, attrs={}, ...children){
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k,v])=>{
    if(k==='class') e.className=v;
    else if(k==='onclick') e.onclick=v;
    else e.setAttribute(k,v);
  });
  children.forEach(c => {
    if(typeof c === 'string') e.appendChild(document.createTextNode(c));
    else e.appendChild(c);
  });
  return e;
}

function renderNFTs(){
  nftGrid.innerHTML = '';
  SAMPLE_NFTS.forEach(nft=>{
    const c = el('div',{class:'card'});
    const img = el('img',{class:'nft-img', src: nft.img || ('https://via.placeholder.com/400x300?text='+encodeURIComponent(nft.title))});
    const h = el('h4',{}, nft.title);
    const owner = el('div',{class:'small muted'}, 'Owner: ' + nft.owner);
    const price = el('div',{class:'small muted'}, 'Price: ' + nft.price + ' TON');
    const transferBtn = el('button',{}, 'Передати');
    transferBtn.onclick = ()=> prepareTransfer(nft);
    const sellBtn = el('button',{}, 'Продати');
    sellBtn.onclick = ()=> prepareSell(nft);
    const buyBtn = el('button',{}, 'Купити');
    buyBtn.onclick = ()=> openBuyOptions(nft);
    const info = el('a',{href: nft.link, target:'_blank'}, 'Детальніше (в Telegram)');
    c.appendChild(img); c.appendChild(h); c.appendChild(owner); c.appendChild(price);
    c.appendChild(transferBtn); c.appendChild(sellBtn); c.appendChild(buyBtn); c.appendChild(info);
    nftGrid.appendChild(c);
  });
}

// Back button behavior
backBtn.onclick = ()=> {
  if(window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.close) {
    window.Telegram.WebApp.close();
  } else {
    window.history.back();
  }
};

// Connect wallet
connectTG.onclick = async ()=>{
  try {
    if(!window.TonProvider){
      alert('Ton inpage provider not found. Open inside Tonkeeper or Telegram Wallet WebView.');
      return;
    }
    provider = new TonProvider.TonInpageProvider();
    await provider.request({ method: 'ton_requestAccounts' });
    const accounts = await provider.request({ method: 'ton_getAccounts' });
    if(accounts && accounts.length){
      userAddress = accounts[0];
      connectTG.textContent = 'Підключено: ' + userAddress;
      alert('Connected: ' + userAddress);
    } else alert('No accounts found.');
  } catch(e){
    console.error(e); alert('Connection failed: ' + (e.message || e));
  }
};

async function sendTonTransaction(to, amountTon){
  if(!provider) throw new Error('Гаманець не підключено');
  const valueNano = BigInt(Math.round(amountTon * 1e9));
  const tx = { to, value: valueNano.toString(), data: '' };
  const resp = await provider.request({ method: 'ton_sendTransaction', params: [tx] });
  return resp;
}

function prepareTransfer(nft){
  const to = prompt('Адреса отримувача (EQ...):', '');
  const amt = prompt('Сума в TON:', nft.price || 0.1);
  if(!to || !amt) return;
  sendTonTransaction(to, parseFloat(amt)).then(id=>{
    alert('Транзакція відправлена. ID: ' + id);
  }).catch(e=> alert('Помилка: ' + (e.message || e)));
}

function prepareSell(nft){
  const seller = prompt('Адреса отримувача (продавець) (EQ...):', SELLER_ADDRESS);
  const price = prompt('Ціна в TON:', nft.price || 1.0);
  if(!seller || !price) return;
  sendTonTransaction(seller, parseFloat(price)).then(id=>{
    alert('Платіж від покупця відправлено. TX ID: ' + id + '\nПісля цього продавець має передати NFT.');
  }).catch(e=> alert('Помилка при оплаті: ' + (e.message || e)));
}

async function openBuyOptions(nft){
  const choice = confirm('Натисни OK — оплатити TON (з гаманця). Cancel — оплатити Stars через бот.');
  if(choice){
    // TON flow
    const buyer = userAddress || prompt('Ваша адреса (EQ...):', '');
    const seller = SELLER_ADDRESS;
    try{
      const tx = await sendTonTransaction(seller, nft.price);
      alert('TON payment sent. TX ID: ' + tx);
    }catch(e){ alert('TON payment failed: ' + (e.message || e)); }
  } else {
    // Stars flow — call backend to create invoice for bot
    try{
      const backend = INVOICE_BACKEND || (location.origin);
      const res = await fetch(backend + '/create-invoice', {
        method:'POST',
        headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({
          bot_username: BOT_USERNAME,
          item_id: nft.id,
          title: nft.title,
          price_stars: 1
        })
      });
      if(!res.ok) throw new Error('Invoice creation failed (backend required)');
      const j = await res.json();
      const invoiceUrl = j.invoice_url;
      if(window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.openInvoice){
        window.Telegram.WebApp.openInvoice(invoiceUrl, (status)=>{
          alert('Invoice status: ' + JSON.stringify(status));
        });
      } else {
        window.open(invoiceUrl, '_blank');
      }
    }catch(e){
      console.error(e); alert('Не вдалося створити рахунок для зірок. Потрібен бекенд та бот. Деталі в README.');
    }
  }
}

// Quick action buttons
transferBtn.onclick = ()=> {
  const to = toAddrInput.value.trim();
  const amt = parseFloat(amountInput.value);
  if(!to || !amt) { alert('Введіть адресу та суму'); return; }
  sendTonTransaction(to, amt).then(id=> alert('TX sent: ' + id)).catch(e=> alert('Error: ' + (e.message || e)));
};

sellBtn.onclick = ()=> {
  const seller = toAddrInput.value.trim() || SELLER_ADDRESS;
  const price = parseFloat(amountInput.value) || 0.1;
  sendTonTransaction(seller, price).then(id=> alert('Sold: TX ' + id)).catch(e=> alert('Error: ' + (e.message || e)));
};

// Stars quick pay
payStarsBtn.onclick = async ()=>{
  try{
    const backend = INVOICE_BACKEND || (location.origin);
    const res = await fetch(backend + '/create-invoice', {
      method:'POST',
      headers:{ 'Content-Type':'application/json' },
      body: JSON.stringify({ bot_username: BOT_USERNAME, item_id: 'stars_topup', title: 'Stars payment', price_stars: 1 })
    });
    if(!res.ok) throw new Error('Invoice creation failed');
    const j = await res.json();
    const invoiceUrl = j.invoice_url;
    if(window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.openInvoice){
      window.Telegram.WebApp.openInvoice(invoiceUrl, (status)=> alert('Invoice status: ' + JSON.stringify(status)));
    } else {
      window.open(invoiceUrl, '_blank');
    }
  }catch(e){
    console.error(e); alert('Не вдалося створити зірки invoice. Потрібен backend з Bot token.');
  }
};

renderNFTs();
