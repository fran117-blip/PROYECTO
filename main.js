const CLAVE_SESION = "usuario_sesion_activa";
let listaReportes = []; 
let usuarioActual = null; 
let idRegistroSeleccionado = null;
let graficaInstancia = null;

// =========================================
// 1. INICIO Y SESIÓN
// =========================================
window.onload = function() {
    let sesionGuardada = localStorage.getItem(CLAVE_SESION) || sessionStorage.getItem(CLAVE_SESION);
    if (sesionGuardada) {
        usuarioActual = JSON.parse(sesionGuardada);
        configurarInterfazUsuario();
    }
};

async function iniciarSesion(event) {
    event.preventDefault();
    const correo = document.getElementById('input-correo').value;
    const pass = document.getElementById('input-password').value;
    const mantener = document.getElementById('check-mantener').checked;
    const errorMsg = document.getElementById('login-error');
    const btn = event.target.querySelector('button');

    btn.innerText = "Accediendo..."; btn.disabled = true; errorMsg.style.display = 'none';

    try {
        const respuesta = await fetch('login.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ correo: correo, password: pass })
        });
        const datos = await respuesta.json();

        if (datos.success) {
            usuarioActual = datos.usuario;
            const userStr = JSON.stringify(usuarioActual);
            mantener ? localStorage.setItem(CLAVE_SESION, userStr) : sessionStorage.setItem(CLAVE_SESION, userStr);
            configurarInterfazUsuario();
        } else {
            errorMsg.style.display = 'block'; errorMsg.innerText = "❌ Datos incorrectos";
        }
    } catch (e) {
        errorMsg.style.display = 'block'; errorMsg.innerText = "❌ Sin conexión";
    } finally {
        btn.innerText = "Iniciar Sesión"; btn.disabled = false;
    }
}

function cerrarSesion() {
    Swal.fire({
        title: '¿Salir del sistema?', text: "Se cerrará tu sesión actual.", icon: 'question',
        showCancelButton: true, confirmButtonColor: '#ee5d50', confirmButtonText: 'Sí, salir', cancelButtonText: 'Cancelar'
    }).then((result) => {
        if (result.isConfirmed) {
            localStorage.removeItem(CLAVE_SESION); sessionStorage.removeItem(CLAVE_SESION);
            location.reload();
        }
    });
}

function configurarInterfazUsuario() {
    document.body.classList.remove('login-mode'); // Quita el fondo del login
    document.getElementById('vista-login').classList.remove('pantalla-activa');
    document.getElementById('encabezado-nav').style.display = 'flex';
    document.getElementById('usuario-nav').innerText = usuarioActual.nombre;
    document.getElementById('rol-usuario').innerText = usuarioActual.rol.toUpperCase();
    
    if (usuarioActual.rol === 'admin') {
        cargarVistaAdmin();
    } else {
        cargarVistaOperador();
    }
}

function cambiarPantalla(id) {
    document.querySelectorAll('.pantalla').forEach(p => p.classList.remove('pantalla-activa'));
    document.getElementById(id).classList.add('pantalla-activa');
    window.scrollTo(0, 0); // Sube al inicio de la página
}

// =========================================
// 2. UTILIDADES
// =========================================
function alternarModoOscuro() {
    document.body.classList.toggle('modo-oscuro');
    const icono = document.getElementById('icono-tema');
    if (document.body.classList.contains('modo-oscuro')) {
        icono.classList.replace('fa-moon', 'fa-sun');
    } else {
        icono.classList.replace('fa-sun', 'fa-moon');
    }
}

function mostrarOcultarPassword() {
    const input = document.getElementById('input-password');
    const icono = document.getElementById('toggle-password');
    if (input.type === "password") {
        input.type = "text"; icono.classList.replace('fa-eye', 'fa-eye-slash');
    } else {
        input.type = "password"; icono.classList.replace('fa-eye-slash', 'fa-eye');
    }
}

async function actualizarDatosDesdeServer() {
    try {
        const res = await fetch('obtener_reportes.php');
        listaReportes = await res.json();
    } catch (e) { console.error("Error datos:", e); }
}

// =========================================
// 3. OPERADOR
// =========================================
async function cargarVistaOperador() {
    cambiarPantalla('vista-operador');
    document.getElementById('nombre-operador-titulo').innerText = usuarioActual.nombre.split(' ')[0]; // Solo primer nombre
    
    cargarTareasOperador();
    await actualizarDatosDesdeServer();

    const tbody = document.getElementById('cuerpo-tabla-operador');
    tbody.innerHTML = '';
    const misRegistros = listaReportes.filter(r => r.correo_operador === usuarioActual.correo);
    
    if(misRegistros.length === 0) {
        document.getElementById('mensaje-vacio-operador').style.display = 'block';
    } else {
        document.getElementById('mensaje-vacio-operador').style.display = 'none';
        misRegistros.forEach(r => {
            tbody.innerHTML += `<tr><td>${r.fecha}</td><td>${r.maquina}</td><td>${r.tipo}</td></tr>`;
        });
    }
}

function irARegistro() {
    cambiarPantalla('vista-registro');
    document.querySelector('#vista-registro form').reset();
    document.getElementById('campo-fecha').valueAsDate = new Date();
    document.getElementById('img-preview-operador').style.display = 'none';
}

function mostrarPreview(event) {
    const input = event.target;
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = e => { 
            const img = document.getElementById('img-preview-operador');
            img.src = e.target.result; img.style.display = 'block'; 
        }
        reader.readAsDataURL(input.files[0]);
    }
}

async function guardarRegistro(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true; btn.innerText = "Guardando...";

    const file = document.getElementById('campo-foto').files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = ev => enviarDatos(ev.target.result, btn);
        reader.readAsDataURL(file);
    } else {
        enviarDatos(null, btn);
    }
}

async function enviarDatos(fotoBase64, btn) {
    const nuevo = {
        fecha: document.getElementById('campo-fecha').value,
        maquina: document.getElementById('campo-maquina').value,
        tipo: document.getElementById('campo-tipo').value,
        fechaProximo: document.getElementById('campo-proximo').value,
        descripcion: document.getElementById('campo-detalles').value,
        operador: usuarioActual.nombre,
        correoOperador: usuarioActual.correo,
        foto: fotoBase64
    };

    try {
        const res = await fetch('guardar_reporte.php', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(nuevo)
        });
        const data = await res.json();
        if(data.success) {
            Swal.fire({ title: '¡Guardado!', icon: 'success', timer: 1500, showConfirmButton: false }).then(() => {
                cargarVistaOperador();
            });
        } else { Swal.fire('Error', data.message, 'error'); }
    } catch(e) { Swal.fire('Error', 'Fallo de red', 'error'); } 
    finally { btn.disabled = false; btn.innerText = "Guardar Reporte"; }
}

// =========================================
// 4. ADMIN
// =========================================
async function cargarVistaAdmin() {
    cambiarPantalla('vista-admin');
    const tbody = document.getElementById('cuerpo-tabla-admin');
    tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;">Cargando datos...</td></tr>';
    
    await actualizarDatosDesdeServer();
    renderizarTablaAdmin(listaReportes);
    actualizarDashboard(listaReportes);
    renderizarGrafica(listaReportes);
}

function renderizarTablaAdmin(datos) {
    const tbody = document.getElementById('cuerpo-tabla-admin');
    tbody.innerHTML = '';
    
    if (datos.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align: center; padding: 40px; color: #a3aed0;">Sin registros encontrados</td></tr>`;
        return;
    }

    datos.forEach(r => {
        let color = '#6c757d', icono = '';
        switch(r.tipo) {
            case 'Correctivo': case 'Overhaul': color = '#ee5d50'; icono = '<i class="fa-solid fa-triangle-exclamation"></i>'; break;
            case 'Preventivo': case 'Lubricación': color = '#4318ff'; icono = '<i class="fa-solid fa-calendar-check"></i>'; break;
            default: color = '#05cd99'; icono = '<i class="fa-solid fa-check"></i>'; break;
        }
        
        // BADGE MODERNO (Transparente con borde)
        const badge = `<span style="background-color: ${color}20; color: ${color}; border: 1px solid ${color}; padding: 4px 10px; border-radius: 30px; font-size: 11px; font-weight: 700;">${icono} ${r.tipo}</span>`;

        tbody.innerHTML += `
            <tr class="fila-clicable">
                <td onclick="irAPreview(${r.id})"><strong>${r.fecha}</strong></td>
                <td onclick="irAPreview(${r.id})">
                    <div style="font-weight:600;">${r.maquina}</div>
                    <div style="margin-top:5px;">${badge}</div>
                </td>
                <td onclick="irAPreview(${r.id})">${r.operador}</td>
                <td style="text-align: right;">
                    <button onclick="irAPreview(${r.id})" class="boton btn-azul" style="padding: 8px 12px; border-radius:10px;"><i class="fa-solid fa-eye"></i></button>
                    <button onclick="confirmarEliminacion(${r.id})" class="boton btn-rojo" style="padding: 8px 12px; border-radius:10px;"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>`;
    });
}

function filtrarTablaAdmin() {
    const txt = document.getElementById('buscador-admin').value.toLowerCase();
    const filtrados = listaReportes.filter(r => r.maquina.toLowerCase().includes(txt) || r.operador.toLowerCase().includes(txt) || r.tipo.toLowerCase().includes(txt));
    renderizarTablaAdmin(filtrados);
}

function actualizarDashboard(datos) {
    document.getElementById('dash-total').innerText = datos.length;
    document.getElementById('dash-correctivos').innerText = datos.filter(r => r.tipo === 'Correctivo' || r.tipo === 'Overhaul').length;
    document.getElementById('dash-otros').innerText = datos.length - parseInt(document.getElementById('dash-correctivos').innerText);
    document.getElementById('dash-proximos').innerText = datos.filter(r => r.fecha_proximo).length;
}

function renderizarGrafica(datos) {
    let c=0, p=0, o=0;
    datos.forEach(r => {
        if(r.tipo === 'Correctivo' || r.tipo === 'Overhaul') c++;
        else if(r.tipo === 'Preventivo' || r.tipo === 'Lubricación') p++;
        else o++;
    });

    const ctx = document.getElementById('miGrafica');
    if(graficaInstancia) graficaInstancia.destroy();

    graficaInstancia = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Urgentes', 'Preventivos', 'Otros'],
            datasets: [{ data: [c, p, o], backgroundColor: ['#ee5d50', '#4318ff', '#05cd99'], borderWidth: 0 }]
        },
        options: { responsive: true, cutout: '70%', plugins: { legend: { position: 'bottom' } } }
    });
}

// =========================================
// 5. ACCIONES
// =========================================
function confirmarEliminacion(id) {
    Swal.fire({
        title: '¿Eliminar registro?', icon: 'warning', showCancelButton: true, confirmButtonColor: '#ee5d50', confirmButtonText: 'Sí, borrar'
    }).then((result) => { if (result.isConfirmed) eliminarRegistroAPI(id); });
}

async function eliminarRegistroAPI(id) {
    await fetch('eliminar_reporte.php', { method: 'POST', body: JSON.stringify({id:id}) });
    cargarVistaAdmin(); Swal.fire('Eliminado', '', 'success');
}

function descargarExcel() {
    if(listaReportes.length === 0) return Swal.fire('Vacío', 'No hay datos', 'info');
    let csv = "ID,Fecha,Maquina,Operador,Tipo,Descripcion,Proximo\n";
    listaReportes.forEach(r => {
        let d = r.descripcion.replace(/(\r\n|\n|\r)/gm, " ");
        let p = r.fecha_proximo || "-";
        csv += `${r.id},${r.fecha},${r.maquina},${r.operador},${r.tipo},"${d}",${p}\n`;
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    link.download = "reporte_mantenimiento.csv"; link.click();
}

async function registrarUsuario(e) {
    e.preventDefault();
    const nuevo = {
        nombre: document.getElementById('reg-nombre').value,
        correo: document.getElementById('reg-correo').value,
        password: document.getElementById('reg-pass').value,
        rol: document.getElementById('reg-rol').value
    };
    const res = await fetch('guardar_usuario.php', { method: 'POST', body: JSON.stringify(nuevo) });
    const data = await res.json();
    if(data.success) { Swal.fire('Creado', '', 'success'); e.target.reset(); cargarUsuarios(); }
    else { Swal.fire('Error', data.message, 'error'); }
}

async function cargarUsuarios() {
    const tbody = document.getElementById('cuerpo-tabla-usuarios');
    const res = await fetch('obtener_usuarios.php');
    const usuarios = await res.json();
    tbody.innerHTML = '';
    usuarios.forEach(u => {
        let btn = u.correo !== usuarioActual.correo ? `<button onclick="borrarUser(${u.id})" class="boton btn-rojo" style="padding:5px 10px; font-size:12px;">Eliminar</button>` : '(Tú)';
        tbody.innerHTML += `<tr><td>${u.nombre}</td><td>${u.rol.toUpperCase()}</td><td>${btn}</td></tr>`;
    });
}

async function borrarUser(id) {
    if(await Swal.fire({title:'¿Borrar usuario?', icon:'warning', showCancelButton:true}).then(r=>r.isConfirmed)) {
        await fetch('eliminar_usuario.php', { method:'POST', body:JSON.stringify({id:id}) });
        cargarUsuarios();
    }
}

async function crearTarea(e) {
    e.preventDefault();
    const t = {
        titulo: document.getElementById('task-titulo').value,
        operador: document.getElementById('task-operador').value,
        prioridad: document.getElementById('task-prioridad').value,
        fecha: document.getElementById('task-fecha').value,
        descripcion: document.getElementById('task-desc').value
    };
    await fetch('asignar_tarea.php', { method:'POST', body:JSON.stringify(t) });
    Swal.fire('Asignada', '', 'success'); document.querySelector('#vista-asignar form').reset(); cambiarPantalla('vista-admin');
}

async function cargarTareasOperador() {
    const div = document.getElementById('lista-tareas-pendientes');
    const res = await fetch(`obtener_mis_tareas.php?correo=${usuarioActual.correo}`);
    const tareas = await res.json();
    div.innerHTML = tareas.length ? '' : '<p style="color:var(--text-sec);">No tienes tareas pendientes.</p>';
    tareas.forEach(t => {
        let color = t.prioridad==='alta'?'#ee5d50':'#2b3674';
        let txt = t.prioridad==='alta'?'🔥 URGENTE':'Normal';
        div.innerHTML += `<div style="background:white; padding:15px; border-radius:15px; margin-bottom:10px; box-shadow:0 5px 15px rgba(0,0,0,0.05);">
            <div style="display:flex; justify-content:space-between;"><h4>${t.titulo}</h4><span style="color:${color}; font-weight:700; font-size:12px;">${txt}</span></div>
            <p style="font-size:14px; margin:5px 0;">${t.descripcion}</p>
            <div style="margin-top:10px;"><button onclick="iniciarTarea('${t.titulo}')" class="boton btn-azul" style="padding:5px 15px; font-size:12px;">Comenzar</button></div>
        </div>`;
    });
}

function iniciarTarea(titulo) { irARegistro(); document.getElementById('campo-detalles').value = `TAREA ASIGNADA: ${titulo}\n\nREPORTE: `; }

// =========================================
// 6. DETALLES
// =========================================
function irAPreview(id) {
    idRegistroSeleccionado = id;
    const reg = listaReportes.find(r => r.id == id);
    if(!reg) return;
    document.getElementById('prev-maquina').innerText = reg.maquina;
    document.getElementById('prev-operador').innerText = reg.operador;
    document.getElementById('prev-contenedor-img').innerHTML = (reg.foto && reg.foto.length > 20) ? `<img src="${reg.foto}" class="img-preview">` : 'Sin foto';
    document.getElementById('btn-ver-detalles').onclick = () => irADetalles(id);
    cambiarPantalla('vista-preview');
}

function irADetalles(id) {
    const reg = listaReportes.find(r => r.id == id);
    document.getElementById('det-fecha').innerText = reg.fecha;
    document.getElementById('det-maquina').innerText = reg.maquina;
    document.getElementById('det-operador').innerText = reg.operador;
    document.getElementById('det-tipo').innerText = reg.tipo;
    document.getElementById('det-desc').innerText = reg.descripcion;
    
    const blq = document.getElementById('bloque-proximo');
    if(reg.fecha_proximo) { document.getElementById('det-proximo').innerText = reg.fecha_proximo; blq.style.display = 'block'; }
    else { blq.style.display = 'none'; }

    document.getElementById('det-contenedor-img').innerHTML = (reg.foto && reg.foto.length > 20) ? `<img src="${reg.foto}" style="max-width:100%; border-radius:10px;">` : '';
    document.getElementById('firma-nombre-operador').innerText = reg.operador;
    cambiarPantalla('vista-detalle');
}

function volverAPreview() { irAPreview(idRegistroSeleccionado); }