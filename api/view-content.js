module.exports = async function(req,res) {
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST') return res.status(405).json({ok:false});
  const token=process.env.META_ACCESS_TOKEN;
  if(!token) return res.status(503).json({ok:false,error:'Missing server configuration'});
  let b=req.body; if(typeof b==='string'){try{b=JSON.parse(b)}catch{return res.status(400).json({ok:false})}}
  if(!b || typeof b.event_id!=='string' || !/^[a-f0-9-]{36}$/i.test(b.event_id)) return res.status(400).json({ok:false});
  let url; try{url=new URL(b.source_url); if(url.protocol!=='https:' || url.host!==req.headers.host) throw Error();}catch{return res.status(400).json({ok:false})}
  if(req.headers.origin && req.headers.origin!==url.origin) return res.status(403).json({ok:false});
  const user_data={client_user_agent:req.headers['user-agent']||''};
  const ip=(req.headers['x-forwarded-for']||'').split(',')[0].trim(); if(ip)user_data.client_ip_address=ip;
  for(const k of ['fbp','fbc']) if(typeof b[k]==='string' && /^fb\.\d+\.\d+\.[\w.-]+$/.test(b[k]) && b[k].length<500) user_data[k]=b[k];
  if(!user_data.fbc && typeof b.fbclid==='string' && /^[\w-]{1,400}$/.test(b.fbclid)) user_data.fbc='fb.1.'+Date.now()+'.'+b.fbclid;
  const payload={data:[{event_name:'ViewContent',event_time:Math.floor(Date.now()/1000),event_id:b.event_id,action_source:'website',event_source_url:url.origin+url.pathname,user_data,custom_data:{content_name:'Ateliê Rosa'}}]};
  if(process.env.META_TEST_EVENT_CODE)payload.test_event_code=process.env.META_TEST_EVENT_CODE;
  try{const r=await fetch('https://graph.facebook.com/v23.0/1574069114454681/events',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(payload)});const j=await r.json();return res.status(r.ok?200:502).json({ok:r.ok,events_received:j.events_received||0});}catch{return res.status(502).json({ok:false})}
};
