var $=function(i){return document.getElementById(i)};
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return "&#"+c.charCodeAt(0)+";"})}
function angka(s){return Number(String(s).replace(/[^0-9]/g,""))||0}
function rp(n){return "Rp"+n.toLocaleString("id-ID")}
function baris(){var d=document.createElement("div");d.className="item";d.innerHTML='<input class="in n" placeholder="Nama barang / jasa" aria-label="Nama barang"><input class="in q" inputmode="numeric" value="1" aria-label="Jumlah"><input class="in h" inputmode="numeric" placeholder="Harga satuan" aria-label="Harga satuan"><button type="button" class="btn alt x" aria-label="Hapus barang">×</button>';$("items").appendChild(d)}
function tampil(){var total=0,rows="";
document.querySelectorAll(".item").forEach(function(d){var n=d.querySelector(".n").value,q=angka(d.querySelector(".q").value),h=angka(d.querySelector(".h").value);if(!n&&!h)return;total+=q*h;rows+="<tr><td>"+esc(n)+"<br><small>"+q+" × "+rp(h)+"</small></td><td>"+rp(q*h)+"</td></tr>"});
var t=$("tgl").value?new Date($("tgl").value+"T00:00:00Z").toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}):"";
$("nota").innerHTML="<h2>INVOICE</h2><p><b>"+esc($("dari").value||"Nama usaha")+"</b><br>"+esc($("nomor").value)+" "+t+"</p><p>Kepada: <b>"+esc($("untuk").value||"-")+"</b></p><table><tbody>"+rows+"<tr class='tot'><td>Total</td><td>"+rp(total)+"</td></tr></tbody></table><p>"+esc($("catatan").value)+"</p>"}
$("form").addEventListener("input",function(e){if(e.target.classList.contains("h")){var v=angka(e.target.value);e.target.value=v?v.toLocaleString("id-ID"):""}tampil()});
$("form").addEventListener("click",function(e){if(e.target.classList.contains("x")){e.target.parentNode.remove();tampil()}});
$("tambah").addEventListener("click",function(){baris();tampil()});
$("cetak").addEventListener("click",function(){window.print()});
$("tgl").value=new Date().toLocaleDateString("en-CA");baris();tampil();
