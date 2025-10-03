import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

// Mémoire (reset à chaque reboot). Remplace par une vraie DB si besoin.
let reviews = [...[
  { id:'r1', type:'game', title:'Elden Ring: Shadow of the Erdtree', cover:'', tags:['Action-RPG'], rating:9.2, date:'2025-06-20', excerpt:'…', body:'…' }
]];

let votes = {}; // { [reviewId]: [1..5, 1..5, ...] }

app.get('/reviews', (req,res)=> res.json(reviews));

app.post('/reviews', (req,res)=>{
  const r = req.body;
  if (!r || !r.title) return res.status(400).json({error:'Invalid payload'});
  r.id = 'r' + Math.random().toString(36).slice(2,8);
  reviews.unshift(r);
  res.json(r);
});

app.get('/reviews/:id', (req,res)=>{
  const r = reviews.find(x=>x.id===req.params.id);
  if (!r) return res.status(404).json({error:'Not found'});
  res.json(r);
});

// votes simples (agrégés)
app.post('/reviews/:id/vote', (req,res)=>{
  const { value } = req.body || {};
  const v = Math.max(1, Math.min(5, Number(value)||0));
  if (!votes[req.params.id]) votes[req.params.id] = [];
  votes[req.params.id].push(v);
  const arr = votes[req.params.id];
  const avg = arr.reduce((a,b)=>a+b,0)/arr.length;
  res.json({ average: avg, count: arr.length });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, ()=> console.log(`API on http://localhost:${PORT}`));
