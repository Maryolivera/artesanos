// public/js/notificaciones.js
(function () {
  // ============================================
  //  CONFIGURACIÓN BÁSICA DE SOCKET.IO
  // ============================================
  const socket = io();

  const userIdRaw = window.USUARIO_LOGUEADO_ID;
  const userId = userIdRaw ? Number(userIdRaw) : null;

  if (userId) {
    console.log('📡 Registrando usuario en Socket.IO:', userId);
    socket.emit('registrarse', userId);
  } else {
    console.warn('⚠ USUARIO_LOGUEADO_ID no está definido en window');
  }

  // ============================================
  //  ELEMENTOS DEL DOM
  // ============================================
  const badge = document.getElementById('notif-count');   // span del número
  const toggle = document.getElementById('notif-toggle'); // link 🔔 /notificaciones

  // ============================================
  //  FUNCIONES AUXILIARES PARA EL CONTADOR
  // ============================================
  function setContador(valor) {
    if (!badge) return;

    const n = Number(valor) || 0;
    badge.textContent = n;

    if (n > 0) {
      badge.style.display = 'inline-block';
    } else {
      badge.style.display = 'none';
    }
  }

  function incrementarContador() {
    if (!badge) return;

    let actual = parseInt(badge.textContent || '0', 10);
    if (isNaN(actual)) actual = 0;
    actual++;

    badge.textContent = actual;
    badge.style.display = 'inline-block';
  }

  // ============================================
  //  RECIBIR NOTIFICACIONES DESDE EL SERVIDOR
  // ============================================
  socket.on('nuevaNotificacion', (data) => {
    console.log('🔔 Nueva notificación recibida (bruta):', data);

    if (!userId || !data) return;

    // Si el servidor envía usuarioId en el payload, filtramos
    if (typeof data.usuarioId !== 'undefined') {
      const destino = Number(data.usuarioId);
      if (destino !== userId) {
        return; // no es para este usuario
      }
    }

    console.log('🔔 Nueva notificación para este usuario:', data);
    incrementarContador();
  });

  // ============================================
  //  MARCAR NOTIFICACIONES COMO LEÍDAS
  // ============================================
  async function marcarNotificacionesComoLeidas() {
    if (!userId) return;

    try {
      const resp = await fetch('/notificaciones/marcar-leidas', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        },
        body: JSON.stringify({})
      });

      if (!resp.ok) {
        console.warn('⚠ Error HTTP al marcar notificaciones como leídas:', resp.status);
        return;
      }

      const data = await resp.json();
      if (data && data.ok) {
        console.log('✅ Notificaciones marcadas como leídas en el servidor');
        setContador(0);
      } else {
        console.warn('⚠ El servidor respondió pero sin ok=true al marcar como leídas:', data);
      }

    } catch (error) {
      console.error('❌ Error al llamar /notificaciones/marcar-leidas:', error);
    }
  }

 
})();
