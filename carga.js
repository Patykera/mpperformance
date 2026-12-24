setTimeout(function () {
  var v = document.getElementById('view'); if (!v || v.children.length !== 1 || v.textContent.trim() !== 'Carregando…') return;
  v.innerHTML = '<section class="card auth"><h2>A internet está lenta</h2><p>O aplicativo ainda não terminou de abrir. Se demorar, toque abaixo. Em celular antigo, atualize o navegador.</p><button class="pri" id="recarga">Tentar de novo</button></section>';
  document.getElementById('recarga').onclick = function () { location.reload(); };
}, 15000);
