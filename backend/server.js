// backend proxy server
require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const axios = require('axios');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 4000;
const SHOP_NAME = process.env.SHOP_NAME || 'twisted-with-k-and-j-2';
const STOREFRONT_TOKEN = process.env.SHOPIFY_STOREFRONT_TOKEN || '';
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
app.disable('x-powered-by');
app.use(helmet());
app.set('trust proxy',1);
app.use(cors({ origin: function(origin, cb){ if(!origin) return cb(null,true); if(ALLOWED_ORIGINS.length===0) return cb(null,true); return ALLOWED_ORIGINS.indexOf(origin)!==-1 ? cb(null,true) : cb(new Error('Not allowed by CORS')); }, credentials:true }));
app.use('/api/', rateLimit({ windowMs: 15*60*1000, max:200 }));
app.use(express.json({ limit:'100kb' }));
app.use(express.static(path.join(__dirname,'..','frontend')));

app.get('/api/products', async (req,res)=>{
  if(!STOREFRONT_TOKEN) return res.status(500).json({ error:'Storefront token not configured' });
  try{
    const query = `{ products(first:20) { edges { node { id title description images(first:1){ edges{ node{ transformedSrc } } } variants(first:1){ edges{ node{ id price } } } } } } }`;
    const resp = await axios.post(`https://${SHOP_NAME}/api/2024-10/graphql.json`, { query }, { headers: { 'X-Shopify-Storefront-Access-Token': STOREFRONT_TOKEN, 'Content-Type': 'application/json' }, timeout:15000 });
    const products = (resp.data.data.products.edges||[]).map(e=>{ const n=e.node; return { id:n.id, title:n.title, description:n.description, image:n.images.edges[0]?.node?.transformedSrc||null, price:n.variants.edges[0]?.node?.price||null, variantId:n.variants.edges[0]?.node?.id||null }; });
    res.json({ products });
  }catch(e){ console.error('shopify error', e.message); res.status(502).json({ error:'Upstream fetch failed' }); }
});

app.post('/api/create-checkout', async (req,res)=>{
  if(!STOREFRONT_TOKEN) return res.status(500).json({ error:'Storefront token not configured' });
  try{
    const items = req.body.items;
    if(!Array.isArray(items)||items.length===0) return res.status(400).json({ error:'Invalid items' });
    const mutation = 'mutation checkoutCreate($input: CheckoutCreateInput!) { checkoutCreate(input:$input) { checkout { id webUrl } userErrors { field message } } }';
    const variables = { input: { lineItems: items.map(i=>({ variantId:i.variantId, quantity: Number(i.quantity||1) })) } };
    const resp = await axios.post(`https://${SHOP_NAME}/api/2024-10/graphql.json`, { query: mutation, variables }, { headers: { 'X-Shopify-Storefront-Access-Token': STOREFRONT_TOKEN, 'Content-Type': 'application/json' }, timeout:15000 });
    const checkout = resp.data.data.checkoutCreate.checkout;
    res.json({ checkout_url: checkout.webUrl });
  }catch(e){ console.error('create-checkout error', e.message); res.status(502).json({ error:'Failed to create checkout' }); }
});

app.get('*', (req,res)=>{ res.sendFile(path.join(__dirname,'..','frontend','index.html')); });
app.listen(PORT, ()=>console.log(`Proxy running on ${PORT}`));