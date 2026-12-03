import {readFile,mkdir,writeFile,copyFile} from 'node:fs/promises';
await mkdir('cf-public',{recursive:true});
const css=await readFile('web/style.css','utf8');
const js=(await Promise.all(['web/app.js','web/studio.js'].map(p=>readFile(p,'utf8')))).join('\n').replaceAll('até 1 GB','até 50 MB').replaceAll('Até 1 GB','Até 50 MB').replaceAll('de 2 GB usados','de 800 MB usados').replaceAll('1024 ** 3','50 * 1000 ** 2').replaceAll('Vercel Blob','Supabase Storage').replaceAll('Confirmando arquivo no Blob','Confirmando arquivo no Supabase').replace('Settings → Environment Variables do projeto na Vercel','Settings → Variables and Secrets do Worker').replace('BLOB_READ_WRITE_TOKEN<br>ALLOW_PUBLIC_MEDIA=true','SUPABASE_URL e SUPABASE_SECRET_KEY');
const html=(await readFile('web/index.html','utf8')).replace('/*STYLE*/',()=>css).replace('/*APP*/',()=>js).replace('</head>','<script src="/blob-client.js" defer></script></head>');
await writeFile('cf-public/index.html',html);await copyFile('web/r2-client.js','cf-public/blob-client.js');
