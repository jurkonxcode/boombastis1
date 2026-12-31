(function(){
 var $=function(i){return document.getElementById(i)};if(!$("pin"))return;
 var base=document.createElement("canvas"),view=$("pcv"),box=$("pbox"),r=null,name="gambar",drag=null,url=null;
 function ratio(){var v=$("prat").value;if(!v)return 0;v=v.split(":");return v[0]/v[1]}
 function info(){$("pinfo").textContent="Ukuran hasil: "+Math.round(r.w)+" × "+Math.round(r.h)+" px"}
 function paint(){var s=box.style;s.left=r.x/base.width*100+"%";s.top=r.y/base.height*100+"%";s.width=r.w/base.width*100+"%";s.height=r.h/base.height*100+"%";info()}
 function reset(){var a=ratio(),w=base.width,h=base.height;if(a){if(w/h>a)w=h*a;else h=w/a}else{w*=.9;h*=.9}r={x:(base.width-w)/2,y:(base.height-h)/2,w:w,h:h};paint()}
 function show(){view.width=base.width;view.height=base.height;view.getContext("2d").drawImage(base,0,0);
  $("pstage").style.maxWidth="calc(65vh * "+(base.width/base.height)+")";$("parea").hidden=false;reset()}
 $("pin").onchange=function(){var f=this.files[0];if(!f)return;var u=URL.createObjectURL(f),im=new Image();
  im.onload=function(){var k=Math.min(1,Math.sqrt(16000000/(im.naturalWidth*im.naturalHeight)));
   base.width=Math.round(im.naturalWidth*k);base.height=Math.round(im.naturalHeight*k);base.getContext("2d").drawImage(im,0,0,base.width,base.height);
   URL.revokeObjectURL(u);name=f.name.replace(/\.[^.]+$/,"");$("pmsg").textContent=k<1?"Gambar sangat besar, jadi diperkecil ke "+base.width+" × "+base.height+" px sebelum dipotong.":"";show()};
  im.onerror=function(){URL.revokeObjectURL(u);$("parea").hidden=true;$("pmsg").textContent="Gambar tidak bisa dibuka. Gunakan JPG, PNG, atau WebP."};
  im.src=u};
 $("prat").onchange=function(){if(r)reset()};
 $("prot").onclick=function(){var c=document.createElement("canvas");c.width=base.height;c.height=base.width;var x=c.getContext("2d");x.translate(c.width,0);x.rotate(Math.PI/2);x.drawImage(base,0,0);base=c;show()};
 box.onpointerdown=function(e){e.preventDefault();box.setPointerCapture(e.pointerId);drag={h:e.target.getAttribute("data-h"),x:e.clientX,y:e.clientY,r:{x:r.x,y:r.y,w:r.w,h:r.h}}};
 box.onpointermove=function(e){if(!drag)return;
  var k=base.width/view.getBoundingClientRect().width,dx=(e.clientX-drag.x)*k,dy=(e.clientY-drag.y)*k,o=drag.r,h=drag.h,W=base.width,H=base.height;
  function cl(v,a,b){return Math.max(a,Math.min(b,v))}
  if(!h){r.x=cl(o.x+dx,0,W-o.w);r.y=cl(o.y+dy,0,H-o.h)}
  else{var left=h.indexOf("w")>-1,top=h.indexOf("n")>-1,ax=left?o.x+o.w:o.x,ay=top?o.y+o.h:o.y,mw=left?ax:W-ax,mh=top?ay:H-ay,min=Math.min(32,W,H),a=ratio();
   var w=cl(o.w+(left?-dx:dx),min,mw),t=cl(o.h+(top?-dy:dy),min,mh);
   if(a){w=Math.min(Math.max(w,t*a),mw,mh*a);t=w/a}
   r={x:left?ax-w:ax,y:top?ay-t:ay,w:w,h:t}}
  paint()};
 box.onpointerup=box.onpointercancel=function(){drag=null};
 function save(type,ext){if(!r)return;var c=document.createElement("canvas");c.width=Math.max(1,Math.round(r.w));c.height=Math.max(1,Math.round(r.h));var x=c.getContext("2d");
  if(ext==="jpg"){x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height)}
  x.drawImage(base,r.x,r.y,r.w,r.h,0,0,c.width,c.height);
  c.toBlob(function(b){if(!b){$("pmsg").textContent="Gagal membuat hasil. Coba potongan yang lebih kecil.";return}
   if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(b);var a=document.createElement("a");a.href=url;a.download=name+"-potong."+ext;document.body.appendChild(a);a.click();a.remove();
   $("pmsg").textContent="Selesai: "+c.width+" × "+c.height+" px, "+ext.toUpperCase()+"."},type,.92)}
 $("pjpg").onclick=function(){save("image/jpeg","jpg")};$("ppng").onclick=function(){save("image/png","png")};
})();
