// HEIC -> JPG. Native decoder first (Safari), then libheif (assets/vendor/libheif-bundle.js, loaded only when needed).
(function(){
 var $=function(i){return document.getElementById(i)};if(!$("hin"))return;
 var lib=null,queue=Promise.resolve();
 function loadLib(){if(lib)return lib;lib=new Promise(function(ok,no){var s=document.createElement("script");s.src="/assets/vendor/libheif-bundle.js";
   s.onload=function(){try{var m=window.libheif;if(typeof m==="function")m=m();if(m&&m.HeifDecoder)ok(m);else Promise.resolve(m).then(ok,no)}catch(e){no(e)}};
   s.onerror=no;document.head.appendChild(s)});lib.catch(function(){lib=null});return lib}
 function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c}
 async function decode(f){
  try{var b=await createImageBitmap(f),c=canvas(b.width,b.height);c.getContext("2d").drawImage(b,0,0);b.close();return c}catch(e){}
  var m=await loadLib(),imgs=new m.HeifDecoder().decode(new Uint8Array(await f.arrayBuffer()));
  if(!imgs||!imgs.length)throw new Error("decode");
  var img=imgs[0],cv=canvas(img.get_width(),img.get_height()),x=cv.getContext("2d"),d=x.createImageData(cv.width,cv.height);
  await new Promise(function(ok,no){img.display(d,function(res){res?ok():no(new Error("display"))})});
  x.putImageData(d,0,0);imgs.forEach(function(i){if(i.free)i.free()});return cv}
 async function convert(f,st,li){
  st.textContent="Memproses…";
  try{var c=await decode(f),b=await new Promise(function(ok){c.toBlob(ok,"image/jpeg",.92)});if(!b)throw new Error("blob");
   st.textContent=c.width+" × "+c.height+" px, "+Math.round(b.size/1024)+" KB";c.width=c.height=0;
   var a=document.createElement("a");a.className="btn";a.textContent="Unduh JPG";a.href=URL.createObjectURL(b);a.download=f.name.replace(/\.[^.]+$/,"")+".jpg";li.appendChild(a)}
  catch(e){st.textContent="Tidak bisa diproses di browser ini, atau file bukan HEIC yang valid. Coba buka dengan Chrome atau Safari versi terbaru."}}
 $("hin").onchange=function(){Array.prototype.forEach.call(this.files,function(f){
   var li=document.createElement("li"),n=document.createElement("b"),st=document.createElement("span");
   n.textContent=f.name;st.textContent="Menunggu…";li.appendChild(n);li.appendChild(st);$("hlist").appendChild(li);
   queue=queue.then(function(){return convert(f,st,li)})});this.value=""};
})();
