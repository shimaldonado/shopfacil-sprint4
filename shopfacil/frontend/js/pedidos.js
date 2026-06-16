const API_PEDIDOS = 'http://localhost:3000/api';

window.onload = function () {
  const usuario = JSON.parse(localStorage.getItem('usuario'));
  const token = localStorage.getItem('token');

  if (!usuario || !token) {
    alert('Debes iniciar sesión para ver tus pedidos');
    window.location.href = 'login.html';
    return;
  }

  cargarPedidos();
};

function escaparHTML(texto) {
  return String(texto ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function metodoPagoTexto(metodo) {
  const textos = {
    contra_entrega: 'Pago contra entrega',
    transferencia: 'Transferencia bancaria',
    tarjeta_simulada: 'Tarjeta simulada'
  };
  return textos[metodo] || 'No registrado';
}

function construirDireccionEntrega(pedido) {
  return [
    pedido.direccion_entrega,
    pedido.ciudad_entrega,
    pedido.provincia_entrega,
    'Ecuador'
  ]
    .filter(Boolean)
    .map(parte => String(parte).trim())
    .filter(Boolean)
    .join(', ');
}

function enlaceMapaEntrega(pedido) {
  if (pedido.latitud_entrega && pedido.longitud_entrega) {
    return `https://www.google.com/maps?q=${encodeURIComponent(pedido.latitud_entrega)},${encodeURIComponent(pedido.longitud_entrega)}`;
  }

  const direccion = construirDireccionEntrega(pedido);
  if (!direccion || direccion === 'Ecuador') return '';

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(direccion)}`;
}

// ================================
// HU-09: Historial de pedidos comprador
// HU-22/HU-23: Visualizar entrega y método de pago
// ================================
async function cargarPedidos() {
  const token = localStorage.getItem('token');

  try {
    const res = await fetch(`${API_PEDIDOS}/pedidos/mis-pedidos`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const pedidos = await res.json();
    const div = document.getElementById('lista-pedidos');

    if (!res.ok) {
      div.innerHTML = `<p>${escaparHTML(pedidos.error || 'Error al cargar pedidos')}</p>`;
      return;
    }

    if (pedidos.length === 0) {
      div.innerHTML = `
        <div class="vacio">
          <p style="font-size:48px;">📋</p>
          <h3>No tienes pedidos registrados</h3>
          <p>Cuando confirmes una compra, aparecerá aquí.</p>
          <a href="index.html" class="btn" style="display:inline-block;width:auto;padding:10px 24px;text-decoration:none;">
            Ir al catálogo
          </a>
        </div>
      `;
      return;
    }

    div.innerHTML = pedidos.map(pedido => {
      const entregaCompleta = [pedido.direccion_entrega, pedido.ciudad_entrega, pedido.provincia_entrega]
        .filter(Boolean)
        .join(', ');

      return `
        <div class="pedido-card">
          <div class="pedido-info">
            <h3>${escaparHTML(pedido.codigo || `Pedido #${pedido.id}`)}</h3>
            <p>📦 Productos: ${escaparHTML(pedido.productos)}</p>
            <p>📅 Fecha: ${new Date(pedido.created_at).toLocaleDateString('es-EC')}</p>
            <p>💰 Total: <b>$${parseFloat(pedido.total).toFixed(2)}</b></p>
            ${pedido.metodo_pago ? `<p>💳 Pago: ${escaparHTML(pedido.metodo_pago_texto || metodoPagoTexto(pedido.metodo_pago))}</p>` : ''}
            ${pedido.metodo_pago === 'transferencia' && pedido.comprobante_transferencia ? `<p>🏦 Comprobante: ${escaparHTML(pedido.comprobante_transferencia)}${pedido.banco_transferencia ? ` · ${escaparHTML(pedido.banco_transferencia)}` : ''}</p>` : ''}
            ${entregaCompleta ? `<p>📍 Entrega: ${escaparHTML(entregaCompleta)}</p>` : ''}
            ${pedido.referencia_entrega ? `<p>📝 Referencia: ${escaparHTML(pedido.referencia_entrega)}</p>` : ''}
            ${enlaceMapaEntrega(pedido) ? `<p>🗺️ Ubicación aproximada: <a class="link-mapa-entrega" href="${enlaceMapaEntrega(pedido)}" target="_blank" rel="noopener">Ver en Google Maps</a></p>` : ''}
          </div>

          <span class="estado ${escaparHTML(pedido.estado)}">
            ${estadoTexto(pedido.estado)}
          </span>
        </div>
      `;
    }).join('');
  } catch (error) {
    document.getElementById('lista-pedidos').innerHTML =
      '<p>Error al conectar con el servidor.</p>';
  }
}

function estadoTexto(estado) {
  const textos = {
    pendiente: '⏳ Pendiente',
    en_proceso: '🔄 En proceso',
    enviado: '🚚 Enviado',
    entregado: '✅ Entregado'
  };

  return textos[estado] || estado;
}
