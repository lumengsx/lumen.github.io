import {readFile,mkdir,writeFile,copyFile} from 'node:fs/promises';
await mkdir('cf-public',{recursive:true});
const css=await readFile('web/style.css','utf8');
const js=(await Promise.all(['web/app.js','web/studio.js'].map(p=>readFile(p,'utf8')))).join('\n').replaceAll('Vercel Blob','Cloudflare R2').replaceAll('Confirmando arquivo no Blob','Confirmando arquivo no R2').replace('Settings → Environment Variables do projeto na Vercel','Settings → Variables and Secrets do Worker').replace('BLOB_READ_WRITE_TOKEN<br>ALLOW_PUBLIC_MEDIA=true','MEDIA_BUCKET (binding R2)');
const html=(await readFile('web/index.html','utf8')).replace('/*STYLE*/',()=>css).replace('/*APP*/',()=>js).replace('</head>','<script src="/blob-client.js" defer></script></head>');
await writeFile('cf-public/index.html',html);await copyFile('web/r2-client.js','cf-public/blob-client.js');
