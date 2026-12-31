var $=function(i){return document.getElementById(i)};
function num(i){return Math.max(0,parseFloat($(i).value.replace(/\./g,"").replace(",","."))||0)}
function pct(i){return Math.max(0,parseFloat($(i).value.replace(",","."))||0)}
function rp(n){return "Rp"+Math.round(n).toLocaleString("id-ID")}
function ang(n){return n.toLocaleString("id-ID",{maximumFractionDigits:2})}
function tampil(label,besar,baris){$("hasil").innerHTML="<small>"+label+"</small><strong>"+besar+"</strong>"+(baris||[]).map(function(x){return "<p><span>"+x[0]+"</span><b>"+x[1]+"</b></p>"}).join("")}
function titik(e){if(e.target.classList.contains("rp")){var v=e.target.value.replace(/[^0-9]/g,"");e.target.value=v?Number(v).toLocaleString("id-ID"):""}}
var L={diskon:["Harga awal (Rp)","Diskon (%)"],dari:["Angka","Persen (%)"],berapa:["Angka A","Angka B"],ubah:["Angka awal","Angka akhir"]};
function hitung(){var m=$("mode").value,a=num("a"),b=m==="diskon"||m==="dari"?pct("b"):num("b");
$("la").textContent=L[m][0];$("lb").textContent=L[m][1];$("wc").hidden=m!=="diskon";
if(m==="diskon"){var h=a*(1-Math.min(b,100)/100)*(1-Math.min(pct("c"),100)/100);tampil("Harga yang dibayar",rp(h),[["Kamu hemat",rp(a-h)],["Total potongan",ang(a?(a-h)/a*100:0)+"%"]])}
else if(m==="dari")tampil(ang(b)+"% dari "+ang(a),ang(a*b/100));
else if(m==="berapa")tampil("Hasil",b?ang(a/b*100)+"%":"Isi angka B");
else tampil(b>=a?"Naik":"Turun",a?ang(Math.abs(b-a)/a*100)+"%":"Isi angka awal",[["Selisih",ang(Math.abs(b-a))]])}
var box=document.querySelector(".calc");box.addEventListener("input",function(e){titik(e);hitung()});
$("mode").addEventListener("change",function(){var m=this.value;$("a").classList.toggle("rp",m==="diskon");$("a").value={diskon:"200.000",dari:"200000",berapa:"25",ubah:"100"}[m];$("b").value={diskon:"50",dari:"10",berapa:"200",ubah:"125"}[m];hitung()});hitung();
