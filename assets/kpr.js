var $=function(i){return document.getElementById(i)};
function num(i){return Math.max(0,parseFloat($(i).value.replace(/\./g,"").replace(",","."))||0)}
function pct(i){return Math.max(0,parseFloat($(i).value.replace(",","."))||0)}
function rp(n){return "Rp"+Math.round(n).toLocaleString("id-ID")}
function ang(n){return n.toLocaleString("id-ID",{maximumFractionDigits:2})}
function tampil(label,besar,baris){$("hasil").innerHTML="<small>"+label+"</small><strong>"+besar+"</strong>"+(baris||[]).map(function(x){return "<p><span>"+x[0]+"</span><b>"+x[1]+"</b></p>"}).join("")}
function titik(e){if(e.target.classList.contains("rp")){var v=e.target.value.replace(/[^0-9]/g,"");e.target.value=v?Number(v).toLocaleString("id-ID"):""}}
function hitung(){var h=num("harga"),dp=Math.min(pct("dp"),100),r=pct("bunga")/100/12,n=Math.round(pct("tahun")*12),p=h*(1-dp/100);
if(!p||!n){$("hasil").textContent="Isi harga dan lama cicilan dulu.";return}
var c=$("jenis").value==="flat"?p/n+p*r:r?p*r/(1-Math.pow(1+r,-n)):p/n;
tampil("Cicilan per bulan",rp(c),[["Uang muka",rp(h-p)],["Jumlah pinjaman",rp(p)],["Total bunga",rp(c*n-p)],["Total cicilan ("+n+" bulan)",rp(c*n)]])}
document.querySelector(".calc").addEventListener("input",function(e){titik(e);hitung()});hitung();
