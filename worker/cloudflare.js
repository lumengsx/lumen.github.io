import { createClient } from '@libsql/client/web';
import { head, del } from '@vercel/blob';
import core from './index.js';
const enc = new TextEncoder();
const CHUNK = 8 * 1024 * 1024;
const json = (data, status=200) => Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
async function sign(secret, value) {
  const k=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(value)))].map(x=>x.toString(16).padStart(2,'0')).join('');
}
function equal(a,b) { a=String(a??''); b=String(b??''); let diff=a.length^b.length; for(let i=0;i<Math.max(a.length,b.length);i++) diff|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0); return diff===0; }
function adapter(db) {
 return {
  prepare(sql) { return { bind(...args) { const statement={sql,args}; return {
   statement,
   async run(){const r=await db.execute(statement);return {meta:{changes:r.rowsAffected}}},
   async first(){return (await db.execute(statement)).rows[0]||null},
   async all(){return {results:(await db.execute(statement)).rows}}
  }; } }; },
  batch(items){return db.batch(items.map(i=>i.statement),'write')}
 };
}
function environment(env,db) {
  const legacy=async key=>{if(!env.BLOB_READ_WRITE_TOKEN)return null;try{return await head('lumen/'+key,{token:env.BLOB_READ_WRITE_TOKEN})}catch(e){if(e.name==='BlobNotFoundError')return null;throw e}};
  const bucket=env.MEDIA_BUCKET;
  return {...env,DB:adapter(db),BUCKET:bucket?{
    put:(key,body,opts)=>bucket.put(key,body,opts),
    async get(key,opts){const obj=await bucket.get(key,opts);if(obj)return obj;const old=await legacy(key);if(!old)return null;const r=await fetch(old.url,{headers:opts?.range?.get('Range')?{Range:opts.range.get('Range')}:{}});if(!r.ok)throw Error('Falha na leitura da mídia antiga');const m=r.headers.get('content-range')?.match(/bytes (\d+)-(\d+)\/(\d+)/);return {body:r.body,size:old.size,httpMetadata:{contentType:old.contentType},range:m?{offset:+m[1],length:+m[2]-+m[1]+1}:undefined}},
    async delete(key){const obj=await bucket.head(key);if(obj)await bucket.delete(key);else {const old=await legacy(key);if(old)await del(old.url,{token:env.BLOB_READ_WRITE_TOKEN})}}
  }:undefined, ENABLE_PUBLISHING:env.ENABLE_PUBLISHING==='true'?'true':'false', STORAGE_PROVIDER:'Cloudflare R2', TICK_LIMIT:'6'};
}
async function upload(req,env,db,owner,u) {
  if(!owner||req.headers.get('Origin')!==u.origin||req.headers.get('X-Lumen-Request')!=='1')return json({error:'Não autorizado.'},403);
  const bucket=env.MEDIA_BUCKET;if(!bucket)return json({error:'R2 não configurado.'},503);
  const id=u.searchParams.get('id') || (u.pathname.endsWith('/complete')?(await req.json()).id:'');
  if(!/^[a-f0-9-]{36}$/.test(id))return json({error:'Envio inválido.'},400);
  const s=(await db.execute({sql:'SELECT * FROM upload_sessions WHERE id=? AND owner=?',args:[id,owner]})).rows[0];
  if(!s)return json({error:'Envio não encontrado.'},404);
  if(s.completed_at)return json({id,completed:true});
  if(s.expires_at<Date.now())return json({error:'Envio expirado.'},409);
  const action=u.pathname.split('/').pop(), key='r2-upload:'+id;
  const read=async()=> (await db.execute({sql:'SELECT value FROM runtime WHERE id=?',args:[key]})).rows[0]?.value;
  if(action==='start') {
    if(await bucket.head(id))return json({id,completed:true});
    let uploadId=await read();
    if(!uploadId){const m=await bucket.createMultipartUpload(id,{httpMetadata:{contentType:s.mime}});const r=await db.execute({sql:'INSERT INTO runtime VALUES (?,?,?) ON CONFLICT(id) DO NOTHING',args:[key,m.uploadId,Date.now()]});if(!r.rowsAffected){await m.abort();uploadId=await read()}else uploadId=m.uploadId;}
    return json({uploadId,chunkSize:CHUNK});
  }
  if(action==='part'||action==='finish') {
    const uploadId=await read();if(!uploadId)return json({error:'Sessão de envio ausente.'},409);
    const m=bucket.resumeMultipartUpload(id,uploadId), count=Math.ceil(s.size/CHUNK);
    if(action==='part') {const n=Number(u.searchParams.get('part'));const size=Math.min(CHUNK,s.size-(n-1)*CHUNK);if(!Number.isInteger(n)||n<1||n>count||Number(req.headers.get('Content-Length'))!==size)return json({error:'Parte inválida.'},400);const bytes=await req.arrayBuffer();if(bytes.byteLength!==size)return json({error:"Tamanho inválido."},400);return json(await m.uploadPart(n,bytes));}
    if(!await bucket.head(id)){const parts=await req.json();if(!Array.isArray(parts)||parts.length!==count||parts.some((p,i)=>p.partNumber!==i+1||typeof p.etag!=='string'))return json({error:'Partes incompletas.'},400);await m.complete(parts);}
    return json({id});
  }
  if(action==='complete') {const obj=await bucket.head(id);if(!obj||obj.size!==s.size||obj.httpMetadata?.contentType!==s.mime)return json({error:'Arquivo não corresponde à sessão.'},409);await db.batch([{sql:'INSERT INTO uploads (id,owner,name,size,mime,created_at) VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING',args:[id,owner,s.name,s.size,s.mime,Date.now()]},{sql:'UPDATE upload_sessions SET completed_at=? WHERE id=?',args:[Date.now(),id]},{sql:'DELETE FROM runtime WHERE id=?',args:[key]}],'write');return json({id});}
  return json({error:'Rota inválida.'},404);
}
const login=()=>new Response('<!doctype html><html lang="pt-BR"><meta name="viewport" content="width=device-width"><title>Lumen | Entrar</title><body style="font:18px system-ui;background:#222b25;color:white;padding:40px"><h1>Lumen</h1><form method="post" action="/auth/login"><label>Senha <input type="password" name="password" required></label> <button>Entrar</button></form></body></html>',{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
function client(env){return createClient({url:env.TURSO_DATABASE_URL,authToken:env.TURSO_AUTH_TOKEN});}
export default {
 async fetch(req,env,ctx){const u=new URL(req.url),h=new Headers(req.headers);for(const k of ['oai-authenticated-user-id','oai-authenticated-user-email','oai-authenticated-user-full-name'])h.delete(k);
  if(!env.SESSION_SECRET||!env.ADMIN_PASSWORD)return new Response('Configure SESSION_SECRET e ADMIN_PASSWORD.',{status:503});
  if(u.pathname==='/auth/login'){if(req.method==='GET')return login();if(req.method!=='POST'||h.get('origin')!==u.origin)return json({error:'Origem inválida.'},403);const f=await req.formData();if(!equal(f.get('password'),env.ADMIN_PASSWORD))return json({error:'Senha incorreta.'},401);const exp=String(Date.now()+86400000);return new Response(null,{status:303,headers:{Location:'/', 'Set-Cookie':`lumen_session=${exp}.${await sign(env.SESSION_SECRET,exp)}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=86400`}});}
  const [exp,sig]=(h.get('cookie')?.match(/(?:^|;\s*)lumen_session=([^;]+)/)?.[1]||'').split('.');const owner=Number(exp)>Date.now()&&equal(sig,await sign(env.SESSION_SECRET,exp))?'admin':null;if(owner){h.set('oai-authenticated-user-id',owner);h.set('oai-authenticated-user-full-name','Administrador');}
  if(!u.pathname.startsWith('/api/')&&!u.pathname.startsWith('/media/')&&u.pathname!=='/auth/instagram/callback'&&u.pathname!=='/favicon.svg'){if(!owner)return Response.redirect(u.origin+'/auth/login',302);return env.ASSETS.fetch(req);}
  if(!env.TURSO_DATABASE_URL||!env.TURSO_AUTH_TOKEN)return json({error:'Configure o Turso.'},503);
  const db=client(env),e=environment({...env,PUBLIC_MEDIA_BASE_URL:env.PUBLIC_MEDIA_BASE_URL||u.origin},db);
  try {if(/^\/api\/uploads\/(start|part|finish|complete)$/.test(u.pathname)&&req.method==='POST')return await upload(req,env,db,owner,u);
  if(u.pathname.startsWith('/media/'))u.pathname=u.pathname.replace('/media/','/api/delivery/');
  if(u.pathname==='/api/jobs/tick'&&req.method==='GET')req=new Request(u,{method:'POST',headers:h});else req=new Request(u,{method:req.method,headers:h,...(!['GET','HEAD'].includes(req.method)?{body:req.body}: {})});
  return await core.fetch(req,e,ctx);
  }catch(err){console.error('Lumen Cloudflare:',err.name);return json({error:'Operação não concluída. Confira a configuração e os logs.'},500);}
 },
 async scheduled(controller,env,ctx){if(env.ENABLE_PUBLISHING!=='true')return;const db=client(env);await core.scheduled(controller,environment(env,db),ctx);}
};
