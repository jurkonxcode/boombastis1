var $=function(i){return document.getElementById(i)};
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return "&#"+c.charCodeAt(0)+";"})}
function angka(i){return Number($(i).value.replace(/[^0-9]/g,""))||0}
function rp(n){return (n<0?"-":"")+"Rp"+Math.abs(n).toLocaleString("id-ID")}
function bagian(judul,isi){var total=0,rows="";isi.forEach(function(x){var v=angka(x[0]);if(!v)return;total+=v;rows+="<tr><td>"+x[1]+"</td><td>"+rp(v)+"</td></tr>"});
return {total:total,html:"<h3>"+judul+"</h3><table><tbody>"+rows+"<tr class='sub-t'><td>Total "+judul.toLowerCase()+"</td><td>"+rp(total)+"</td></tr></tbody></table>"}}
function tampil(){var a=bagian("Pendapatan",[["pokok","Gaji pokok"],["tunjangan","Tunjangan"],["lembur","Lembur"],["bonus","Bonus"]]),b=bagian("Potongan",[["bpjs","BPJS"],["pph","PPh 21"],["kasbon","Kasbon"],["lain","Lainnya"]]);
var p=$("periode").value?new Date($("periode").value+"-01T00:00:00Z").toLocaleDateString("id-ID",{month:"long",year:"numeric",timeZone:"UTC"}):"";
$("nota").innerHTML="<h2>SLIP GAJI</h2><p><b>"+esc($("usaha").value||"Nama usaha")+"</b><br>"+p+"</p><p>Nama: <b>"+esc($("karyawan").value||"-")+"</b><br>Jabatan: "+esc($("jabatan").value||"-")+"</p>"+a.html+b.html+"<table><tbody><tr class='tot'><td>Gaji diterima</td><td>"+rp(a.total-b.total)+"</td></tr></tbody></table>"}
$("form").addEventListener("input",function(e){if(e.target.classList.contains("rp")){var v=Number(e.target.value.replace(/[^0-9]/g,""));e.target.value=v?v.toLocaleString("id-ID"):""}tampil()});
$("cetak").addEventListener("click",function(){window.print()});
$("periode").value=new Date().toLocaleDateString("en-CA").slice(0,7);tampil();
