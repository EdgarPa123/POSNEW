// js/app.js
document.addEventListener('DOMContentLoaded', () => {
  // ====== Cache ======
  const entrada    = document.getElementById('inputCodigo');
  const tbody      = document.getElementById('carrito');
  const totalBox   = document.getElementById('monto');
  const btnClear   = document.getElementById('btnClear');
  const btnRepeat  = document.getElementById('btnRepeat');
  const btnCerrar  = document.getElementById('btnCerrar');

  // ====== Estado ======
  let ultimoItem = null; // {codigo, nombre, precio, cantidad}

  // ====== Utilidades ======
  const moneda = (n) =>
    Number(n).toLocaleString('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 2
    });

  const pad3 = (v) => String(v).padStart(3, '0');

  function findByCode(code) {
    const norm = pad3(code);
    return productos.find(p => pad3(p[0]) === norm) || null;
  }

  // Busca por código o por nombre que contenga el texto
  function findByCodeOrName(query) {
    if (/^\d+$/.test(query)) return findByCode(query);
    const q = String(query).toLowerCase();
    return productos.find(p => String(p[1]).toLowerCase().includes(q)) || null;
  }

  // "3x001", "001*3", "3 001", "001 3", "3x coca", "coca 3", "001", "coca"
  function parseInput(text) {
    const t = (text || '').trim();
    if (!t) return null;

    const m1 = t.match(/^(\d+)\s*[x\* ]\s*(.+)$/i);
    if (m1) return { qty: Number(m1[1]), query: m1[2].trim() };

    const m2 = t.match(/^(.+?)\s*[x\* ]\s*(\d+)$/i);
    if (m2) return { qty: Number(m2[2]), query: m2[1].trim() };

    return { qty: 1, query: t };
  }

  // ====== Carrito ======
  function upsertRow(codigo, nombre, precio, qty = 1) {
    let tr = tbody.querySelector(`tr[data-code="${codigo}"]`);
    if (tr) {
      const nueva = Number(tr.dataset.qty || 0) + Number(qty);
      tr.dataset.qty = String(nueva);
      tr.querySelector('.qty').textContent = nueva;
      tr.querySelector('.line-total').textContent = moneda(nueva * precio);
    } else {
      tr = document.createElement('tr');
      tr.dataset.code  = codigo;
      tr.dataset.qty   = String(qty);
      tr.dataset.price = String(precio);

      tr.innerHTML = `
        <td class="qty" style="text-align:center;">${qty}</td>
        <td class="name">${nombre}</td>
        <td class="price" style="text-align:right;">${moneda(precio)}</td>
        <td class="line-total" style="text-align:right;">${moneda(qty * precio)}</td>
      `;
      tbody.appendChild(tr);
    }
    recalcTotal();
    ultimoItem = { codigo, nombre, precio: Number(precio), cantidad: Number(qty) };
  }

  function recalcTotal() {
    let sum = 0;
    tbody.querySelectorAll('tr').forEach(tr => {
      const qty    = Number(tr.dataset.qty || 1);
      const precio = Number(tr.dataset.price || 0);
      sum += qty * precio;
    });
    totalBox.textContent = moneda(sum);
  }

  function clearCart() {
    tbody.innerHTML = '';
    recalcTotal();
    entrada?.focus();
  }

  function removeLastRow() {
    const last = tbody.lastElementChild;
    if (!last) return;
    last.remove();
    recalcTotal();
    entrada?.focus();
  }

  function repeatLastProduct() {
    if (!ultimoItem) return;
    const { codigo, nombre, precio, cantidad } = ultimoItem;
    upsertRow(codigo, nombre, precio, cantidad); // recalcTotal dentro de upsertRow
    entrada?.focus();
  }

  // ====== Cerrar venta ======
  function cerrarVenta() {
    // si no hay filas, no hay venta que cerrar
    if (!tbody.firstElementChild) {
      // feedback opcional
      entrada?.focus();
      return;
    }

    const totalTexto = totalBox.textContent || '$0.00';
    const ok = confirm(`¿Cerrar venta por ${totalTexto}?`);
    if (!ok) { entrada?.focus(); return; }

    // (opcional) aquí podrías “guardar ticket” en localStorage o enviar a backend
    // const ticket = exportTicket(); // si luego quieres

    clearCart(); // vacía y deja foco listo
  }

  // ====== Alta por ENTER ======
  entrada.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;

    e.preventDefault();
    const parsed = parseInput(entrada.value);
    if (!parsed) return;

    const { qty, query } = parsed;
    const item = findByCodeOrName(query);

    if (item) {
      const [codigo, nombre, precio] = item;
      upsertRow(pad3(codigo), nombre, Number(precio), Number(qty) || 1);
      entrada.value = '';
      entrada.focus(); // limpia y regresa foco ✅
    } else {
      entrada.classList.add('no-encontrado');
      entrada.select();
      setTimeout(() => entrada.classList.remove('no-encontrado'), 400);
    }
  });

  // ====== Atajos de teclado (mouseless) ======
  document.addEventListener('keydown', (e) => {
    // F2: enfoque rápido al input
    if (e.key === 'F2') {
      e.preventDefault();
      entrada.focus();
      entrada.select();
      return;
    }

    // TAB: repetir último (sin mover foco)
    if (e.key === 'Tab') {
      e.preventDefault();
      if (e.repeat) return; // evita autorepetición
      repeatLastProduct();
      return;
    }

    // ESC solo: borrar SOLO la última línea
    if (e.key === 'Escape' && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      removeLastRow();
      return;
    }

    // CTRL+ESC o CTRL+Backspace: borrar TODO
    if ((e.key === 'Escape' && e.ctrlKey) || (e.key === 'Backspace' && e.ctrlKey)) {
      e.preventDefault();
      clearCart();
      return;
    }

    // F9 o Ctrl+Enter: cerrar venta
    if (e.key === 'F9' || (e.key === 'Enter' && e.ctrlKey)) {
      e.preventDefault();
      cerrarVenta();
      return;
    }

    // (opcional) F4 también repite el último
    if (e.key === 'F4') {
      e.preventDefault();
      repeatLastProduct();
      return;
    }
  });

  // ====== Enlaces de botones visibles ======
  btnClear?.addEventListener('click', clearCart);
  btnRepeat?.addEventListener('click', repeatLastProduct);
  btnCerrar?.addEventListener('click', cerrarVenta);
});
