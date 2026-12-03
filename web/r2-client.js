window.lumenBlobUpload = async (pathname,file,progress=()=>{}) => {
  const id=pathname.split('/').pop();
  const call=async(action,body,part)=>{const r=await fetch('/api/uploads/'+action+'?id='+encodeURIComponent(id)+(part?'&part='+part:''),{method:'POST',headers:{'X-Lumen-Request':'1',...(body instanceof Blob?{}:{'Content-Type':'application/json'})},body:body instanceof Blob?body:JSON.stringify(body??{})});const d=await r.json();if(!r.ok)throw Error(d.error||'Falha no envio');return d;};
  const start=await call('start');if(start.completed){progress({loaded:file.size,percentage:100});return;}
  const parts=[];for(let offset=0;offset<file.size;offset+=start.chunkSize){const end=Math.min(file.size,offset+start.chunkSize);parts.push(await call('part',file.slice(offset,end),parts.length+1));progress({loaded:end,percentage:100*end/file.size});}await call('finish',parts);
};
