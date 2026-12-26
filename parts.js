const rawFetch=globalThis.fetch.bind(globalThis)
async function bundle(name,progress){
 const item=files[name], list=[],jobs=item.parts.map((url,i)=>({url,i}))
 if(!item.parts)throw Error("资源清单不完整")
 async function pull(){
  while(jobs.length){
   let {url,i}=jobs.shift(), part
   for(let n=0;n<3;n++){
    try{
     const res=await rawFetch(url)
     if(!res.ok)throw Error(String(res.status))
     part=await res.blob()
     if(part.size!==Math.min(8000000,item.size-i*8000000))throw Error("文件长度不符")
     break
    }catch(e){ if(n==2)throw Error('资源传输失败，请检查网络并重试。');await new Promise(r=>setTimeout(r,700*(1+n)))}
   }
   list[i]=part
   progress(part.size)
  }
 }
 await Promise.all([pull(),pull(),pull()])
 let blob=new Blob(list)
 if(item.gzip){
  const stream=blob.stream().pipeThrough(new DecompressionStream("gzip"))
  blob=await new Response(stream).blob()
 }
 if(blob.size!==item.bytes)throw Error('资源不完整，请重新加载。')
 if(crypto.subtle){
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('')
  if(hash!==item.sha)throw Error('文件校验失败，请重新加载。')
 }
 return blob
}
