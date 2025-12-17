document.addEventListener('DOMContentLoaded', () => {
    let inventario = JSON.parse(localStorage.getItem('inventarioDocumental')) || [];
    
    const documentForm = document.getElementById('documentForm');
    const tableBody = document.querySelector('#inventarioTable tbody');
    const totalRegistros = document.getElementById('total-registros');
    const loanForm = document.getElementById('loanForm');
    const editForm = document.getElementById('editForm');
    const returnForm = document.getElementById('returnForm');

    // Modales Bootstrap
    const loanModal = new bootstrap.Modal(document.getElementById('loanModal'));
    const detailModal = new bootstrap.Modal(document.getElementById('detailModal'));
    const editModal = new bootstrap.Modal(document.getElementById('editModal'));
    const returnModal = new bootstrap.Modal(document.getElementById('returnModal'));

    let currentIdCounter = inventario.length > 0 
        ? Math.max(...inventario.map(doc => parseInt(doc.id.split('-')[1].replace('NaN', 0))))
        : 0;

    const generarId = () => {
        currentIdCounter++;
        return 'INV-' + currentIdCounter.toString().padStart(4, '0');
    };

    const guardarInventario = () => {
        localStorage.setItem('inventarioDocumental', JSON.stringify(inventario));
        renderizarTabla();
        cargarFiltrosReporte();
    };

    const formatDateTime = (isoString) => {
        if (!isoString) return '';
        const date = new Date(isoString);
        return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    };

    const getDaysDifference = (date1, date2) => {
        const diffTime = Math.abs(date2.getTime() - date1.getTime());
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    };

    const checkStatus = (doc) => {
        if (doc.estatus !== 'Prestado') return doc.estatus;
        
        const limite = new Date(doc.fechaLimite);
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);
        limite.setHours(0, 0, 0, 0);

        if (hoy > limite) {
            const diasDemora = getDaysDifference(hoy, limite);
            doc.diasDemora = diasDemora;
            return 'VENCIDO';
        }
        return 'Prestado';
    };

    const getStatusBadge = (doc) => {
        const status = checkStatus(doc);
        let text = status === 'VENCIDO' ? `⚠️ VENCIDO (${doc.diasDemora} días)` : status;
        let dataAction = (status === 'Prestado' || status === 'VENCIDO') ? `data-action="edit-loan" data-id="${doc.id}" style="cursor: pointer;"` : '';
        return `<span class="status-badge status-${status}" ${dataAction}>${text}</span>`;
    };

    const getFullLocation = (doc) => {
        return `${doc.local} (${doc.tipoArchivo}) / E:${doc.estante}, F:${doc.fila}, C:${doc.columna}, Caja:${doc.caja}, Carpeta:${doc.carpeta || 'N/A'}`;
    };

    const showToast = (message, type = 'success') => {
        const toast = document.createElement('div');
        toast.className = `toast align-items-center text-bg-${type} border-0 position-fixed top-0 end-0 m-3`;
        toast.setAttribute('role', 'alert');
        toast.style.zIndex = '9999';
        toast.innerHTML = `
            <div class="d-flex">
                <div class="toast-body">${message}</div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        `;
        document.body.appendChild(toast);
        const bsToast = new bootstrap.Toast(toast);
        bsToast.show();
        setTimeout(() => toast.remove(), 3000);
    };

    const renderizarTabla = (datos = inventario) => {
        tableBody.innerHTML = '';
        totalRegistros.textContent = datos.length;

        datos.forEach(doc => {
            const row = tableBody.insertRow();
            
            const status = checkStatus(doc);
            if (status === 'VENCIDO') {
                row.style.backgroundColor = '#fce4e4';
            }

            row.insertCell().textContent = doc.id;
            row.insertCell().textContent = doc.nombre;
            row.insertCell().textContent = getFullLocation(doc);
            row.insertCell().textContent = doc.unidadProductora;
            row.insertCell().innerHTML = getStatusBadge(doc);
            row.insertCell().textContent = doc.fechaDocumento;
            
            const actionCell = row.insertCell();
            actionCell.classList.add('text-nowrap');

            actionCell.innerHTML = `
                <button class="btn btn-primary btn-action" data-action="edit" data-id="${doc.id}">
                    <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-info btn-action" data-action="detail" data-id="${doc.id}">
                    <i class="bi bi-eye"></i>
                </button>
                <button class="btn btn-danger btn-action" data-action="delete" data-id="${doc.id}">
                    <i class="bi bi-trash"></i>
                </button>
                ${status === 'Archivado' 
                    ? `<button class="btn btn-warning btn-action" data-action="loan" data-id="${doc.id}"><i class="bi bi-box-arrow-right"></i></button>`
                    : `<button class="btn btn-success btn-action" data-action="return" data-id="${doc.id}"><i class="bi bi-box-arrow-in-left"></i></button>`
                }
            `;
        });
    };

    // Registro de documento
    documentForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const newDoc = {
            id: generarId(),
            nombre: document.getElementById('nombre').value,
            tipo: document.getElementById('tipo').value,
            fechaDocumento: document.getElementById('fechaDocumento').value,
            codigoSerie: document.getElementById('codigoSerie').value,
            unidadProductora: document.getElementById('unidadProductora').value,
            volumen: document.getElementById('volumen').value,
            local: document.getElementById('local').value,
            tipoArchivo: document.getElementById('tipoArchivo').value,
            estante: document.getElementById('estante').value,
            fila: document.getElementById('fila').value,
            columna: document.getElementById('columna').value,
            caja: document.getElementById('caja').value,
            carpeta: document.getElementById('carpeta').value,
            rutaDigital: document.getElementById('rutaDigital').value,
            valorDocumental: document.getElementById('valorDocumental').value,
            condicionConservacion: document.getElementById('condicionConservacion').value,
            usuarioRegistra: document.getElementById('usuarioRegistra').value,
            custodio: document.getElementById('custodio').value,
            fechaRegistro: new Date().toISOString(),
            plazoRetencion: document.getElementById('plazoRetencion').value,
            disposicionFinal: document.getElementById('disposicionFinal').value,
            estatus: 'Archivado',
            personaPrestamo: '',
            areaSolicitante: '',
            fechaPrestamo: '',
            fechaLimite: '',
            observacionesPrestamo: '',
            tiempoPrestamo: null,
            usuarioDevolucion: '',
            fechaDevolucion: '',
        };

        inventario.push(newDoc);
        guardarInventario();
        documentForm.reset();
        showToast(`✅ Documento ${newDoc.id} registrado correctamente`, 'success');
    });

    // Modal de préstamo
    const openLoanModal = (id, isEditing) => {
        const doc = inventario.find(d => d.id === id);
        if (!doc) return;
        
        document.getElementById('currentDocId').value = id;
        document.getElementById('modalDocId').textContent = id;
        
        const loanAlert = document.getElementById('loanAlert');
        loanAlert.classList.add('d-none');
        
        if (isEditing) {
            document.getElementById('personaPrestamo').value = doc.personaPrestamo || '';
            document.getElementById('areaSolicitante').value = doc.areaSolicitante || '';
            document.getElementById('fechaPrestamo').value = doc.fechaPrestamo ? doc.fechaPrestamo.substring(0, 10) : '';
            document.getElementById('fechaLimite').value = doc.fechaLimite ? doc.fechaLimite.substring(0, 10) : '';
            document.getElementById('observacionesPrestamo').value = doc.observacionesPrestamo || '';

            const status = checkStatus(doc);
            if (status === 'VENCIDO') {
                loanAlert.textContent = `🚨 ALERTA: Préstamo vencido por ${doc.diasDemora} días. ACTUALICE LA FECHA LÍMITE.`;
                loanAlert.classList.remove('d-none');
            }
        } else {
            document.getElementById('personaPrestamo').value = '';
            document.getElementById('areaSolicitante').value = '';
            document.getElementById('fechaPrestamo').value = new Date().toISOString().substring(0, 10);
            document.getElementById('fechaLimite').value = '';
            document.getElementById('observacionesPrestamo').value = '';
        }
        
        loanModal.show();
    };

    loanForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const id = document.getElementById('currentDocId').value;
        const docIndex = inventario.findIndex(doc => doc.id === id);
        
        if (docIndex > -1) {
            const fPrestamo = new Date(document.getElementById('fechaPrestamo').value);
            const fLimite = new Date(document.getElementById('fechaLimite').value);
            const tiempoPrestamoDias = getDaysDifference(fPrestamo, fLimite);

            inventario[docIndex].estatus = 'Prestado';
            inventario[docIndex].personaPrestamo = document.getElementById('personaPrestamo').value;
            inventario[docIndex].areaSolicitante = document.getElementById('areaSolicitante').value;
            inventario[docIndex].fechaPrestamo = document.getElementById('fechaPrestamo').value;
            inventario[docIndex].fechaLimite = document.getElementById('fechaLimite').value;
            inventario[docIndex].observacionesPrestamo = document.getElementById('observacionesPrestamo').value;
            inventario[docIndex].tiempoPrestamo = tiempoPrestamoDias;
            
            guardarInventario();
            loanModal.hide();
            showToast('✅ Préstamo registrado correctamente', 'success');
        }
    });

    // Modal de devolución
    const openReturnModal = (id) => {
        const doc = inventario.find(d => d.id === id);
        if (!doc) return;
        
        document.getElementById('returnCurrentDocId').value = id;
        document.getElementById('returnDocId').textContent = id;
        
        const now = new Date();
        const isoNow = new Date(now.getTime() - (now.getTimezoneOffset() * 60000)).toISOString().substring(0, 16);
        document.getElementById('devolucionFecha').value = isoNow;
        document.getElementById('devolucionUsuario').value = doc.personaPrestamo || 'Usuario Desconocido';

        returnModal.show();
    };

    returnForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const id = document.getElementById('returnCurrentDocId').value;
        const docIndex = inventario.findIndex(doc => doc.id === id);

        if (docIndex > -1) {
            inventario[docIndex].usuarioDevolucion = document.getElementById('devolucionUsuario').value;
            inventario[docIndex].fechaDevolucion = document.getElementById('devolucionFecha').value;
            inventario[docIndex].estatus = 'Archivado';
            inventario[docIndex].personaPrestamo = '';
            inventario[docIndex].areaSolicitante = '';
            inventario[docIndex].fechaPrestamo = '';
            inventario[docIndex].fechaLimite = '';
            inventario[docIndex].observacionesPrestamo = '';
            inventario[docIndex].tiempoPrestamo = null;
            inventario[docIndex].diasDemora = 0;

            guardarInventario();
            returnModal.hide();
            showToast(`✅ Documento ${id} devuelto correctamente`, 'success');
        }
    });

    // Modal de edición
    const openEditModal = (id) => {
        const doc = inventario.find(d => d.id === id);
        if (!doc) return;

        document.getElementById('editCurrentDocId').value = id;
        document.getElementById('editDocId').textContent = id;
        
        document.getElementById('editNombre').value = doc.nombre;
        document.getElementById('editTipo').value = doc.tipo;
        document.getElementById('editFechaDocumento').value = doc.fechaDocumento;
        document.getElementById('editCodigoSerie').value = doc.codigoSerie;
        document.getElementById('editUnidadProductora').value = doc.unidadProductora;
        document.getElementById('editVolumen').value = doc.volumen;
        document.getElementById('editLocal').value = doc.local;
        document.getElementById('editTipoArchivo').value = doc.tipoArchivo;
        document.getElementById('editEstante').value = doc.estante;
        document.getElementById('editFila').value = doc.fila;
        document.getElementById('editColumna').value = doc.columna;
        document.getElementById('editCaja').value = doc.caja;
        document.getElementById('editCarpeta').value = doc.carpeta;
        document.getElementById('editRutaDigital').value = doc.rutaDigital;
        document.getElementById('editValorDocumental').value = doc.valorDocumental;
        document.getElementById('editCondicionConservacion').value = doc.condicionConservacion;
        document.getElementById('editUsuarioRegistra').value = doc.usuarioRegistra;
        document.getElementById('editCustodio').value = doc.custodio;
        document.getElementById('editPlazoRetencion').value = doc.plazoRetencion;
        document.getElementById('editDisposicionFinal').value = doc.disposicionFinal;

        editModal.show();
    };

    editForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const id = document.getElementById('editCurrentDocId').value;
        const docIndex = inventario.findIndex(doc => doc.id === id);

        if (docIndex > -1) {
            inventario[docIndex].nombre = document.getElementById('editNombre').value;
            inventario[docIndex].tipo = document.getElementById('editTipo').value;
            inventario[docIndex].fechaDocumento = document.getElementById('editFechaDocumento').value;
            inventario[docIndex].codigoSerie = document.getElementById('editCodigoSerie').value;
            inventario[docIndex].unidadProductora = document.getElementById('editUnidadProductora').value;
            inventario[docIndex].volumen = document.getElementById('editVolumen').value;
            inventario[docIndex].local = document.getElementById('editLocal').value;
            inventario[docIndex].tipoArchivo = document.getElementById('editTipoArchivo').value;
            inventario[docIndex].estante = document.getElementById('editEstante').value;
            inventario[docIndex].fila = document.getElementById('editFila').value;
            inventario[docIndex].columna = document.getElementById('editColumna').value;
            inventario[docIndex].caja = document.getElementById('editCaja').value;
            inventario[docIndex].carpeta = document.getElementById('editCarpeta').value;
            inventario[docIndex].rutaDigital = document.getElementById('editRutaDigital').value;
            inventario[docIndex].valorDocumental = document.getElementById('editValorDocumental').value;
            inventario[docIndex].condicionConservacion = document.getElementById('editCondicionConservacion').value;
            inventario[docIndex].usuarioRegistra = document.getElementById('editUsuarioRegistra').value;
            inventario[docIndex].custodio = document.getElementById('editCustodio').value;
            inventario[docIndex].plazoRetencion = document.getElementById('editPlazoRetencion').value;
            inventario[docIndex].disposicionFinal = document.getElementById('editDisposicionFinal').value;
            
            guardarInventario();
            editModal.hide();
            showToast(`✅ Documento ${id} actualizado correctamente`, 'success');
        }
    });

    // Modal de detalle
    const openDetailModal = (id) => {
        const doc = inventario.find(d => d.id === id);
        if (!doc) return;

        document.getElementById('detailTitle').innerHTML = `<i class="bi bi-info-circle"></i> Detalle: ${doc.id} - ${doc.nombre}`;
        
        const content = document.getElementById('detailContent');
        content.innerHTML = `
            <div class="row">
                <div class="col-md-6">
                    <h6 class="text-primary"><i class="bi bi-file-text"></i> Identificación</h6>
                    <p><strong>Nombre:</strong> ${doc.nombre}</p>
                    <p><strong>Tipo:</strong> ${doc.tipo}</p>
                    <p><strong>Fecha:</strong> ${doc.fechaDocumento}</p>
                    <p><strong>Unidad:</strong> ${doc.unidadProductora}</p>
                    <p><strong>Volumen:</strong> ${doc.volumen}</p>
                    <p><strong>Código Serie:</strong> ${doc.codigoSerie}</p>
                </div>
                <div class="col-md-6">
                    <h6 class="text-primary"><i class="bi bi-geo-alt"></i> Localización</h6>
                    <p><strong>Ubicación:</strong> ${getFullLocation(doc)}</p>
                    <p><strong>Ruta Digital:</strong> <span style="word-break: break-all; overflow-wrap: break-word; display: inline-block;">${doc.rutaDigital || 'N/A'}</span></p>
                    <p><strong>Valor:</strong> ${doc.valorDocumental}</p>
                    <p><strong>Condición:</strong> ${doc.condicionConservacion}</p>
                </div>
                <div class="col-md-6">
                    <h6 class="text-primary"><i class="bi bi-person"></i> Trazabilidad</h6>
                    <p><strong>Registra:</strong> ${doc.usuarioRegistra}</p>
                    <p><strong>Fecha Registro:</strong> ${formatDateTime(doc.fechaRegistro)}</p>
                    <p><strong>Custodio:</strong> ${doc.custodio}</p>
                    <p><strong>Retención:</strong> ${doc.plazoRetencion} años</p>
                    <p><strong>Disposición:</strong> ${doc.disposicionFinal}</p>
                </div>
                <div class="col-md-6">
                    <h6 class="text-primary"><i class="bi bi-clipboard"></i> Estado</h6>
                    <p><strong>Estatus:</strong> ${getStatusBadge(doc)}</p>
                    ${doc.fechaDevolucion ? `
                        <div class="alert alert-success">
                            <strong>✓ DEVUELTO</strong><br>
                            Usuario: ${doc.usuarioDevolucion}<br>
                            Fecha: ${formatDateTime(doc.fechaDevolucion)}
                        </div>
                    ` : ''}
                    ${doc.estatus === 'Prestado' || checkStatus(doc) === 'VENCIDO' ? `
                        <p><strong>Prestado a:</strong> ${doc.personaPrestamo}</p>
                        <p><strong>Área:</strong> ${doc.areaSolicitante}</p>
                        <p><strong>Fecha Préstamo:</strong> ${doc.fechaPrestamo}</p>
                        <p><strong>Límite:</strong> ${doc.fechaLimite}</p>
                        <p><strong>Tiempo:</strong> ${doc.tiempoPrestamo} días</p>
                        ${checkStatus(doc) === 'VENCIDO' ? `<div class="alert alert-danger"><strong>DEMORA:</strong> ${doc.diasDemora} días</div>` : ''}
                        <p><strong>Observaciones:</strong> ${doc.observacionesPrestamo || 'Ninguna'}</p>
                    ` : ''}
                </div>
            </div>
        `;
        detailModal.show();
    };

    // Eliminar documento
    const eliminarDocumento = (id) => {
        if (confirm(`¿Eliminar documento ${id}? Esta acción es irreversible.`)) {
            inventario = inventario.filter(doc => doc.id !== id);
            guardarInventario();
            showToast(`🗑️ Documento ${id} eliminado`, 'danger');
        }
    };

    // Delegación de eventos
    tableBody.addEventListener('click', (e) => {
        const target = e.target.closest('[data-action]');
        if (!target) return;

        const action = target.getAttribute('data-action');
        const docId = target.getAttribute('data-id');
        
        if (!docId) return;

        switch (action) {
            case 'edit': openEditModal(docId); break;
            case 'detail': openDetailModal(docId); break;
            case 'delete': eliminarDocumento(docId); break;
            case 'loan': openLoanModal(docId, false); break;
            case 'return': openReturnModal(docId); break;
            case 'edit-loan': openLoanModal(docId, true); break;
        }
    });

    // Filtrado
    window.filtrarInventario = () => {
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const statusFilter = document.getElementById('filterStatus').value;
        
        let resultadosFiltrados = inventario;

        if (statusFilter) {
            resultadosFiltrados = resultadosFiltrados.filter(doc => checkStatus(doc) === statusFilter);
        }

        resultadosFiltrados = resultadosFiltrados.filter(doc => 
            doc.nombre.toLowerCase().includes(searchTerm) ||
            doc.id.toLowerCase().includes(searchTerm) ||
            getFullLocation(doc).toLowerCase().includes(searchTerm)
        );
        
        renderizarTabla(resultadosFiltrados);
    };

    // Filtros de reporte
    const cargarFiltrosReporte = () => {
        const areas = [...new Set(inventario.map(d => d.areaSolicitante).filter(a => a))].sort();
        const usuarios = [...new Set(inventario.map(d => d.usuarioRegistra).filter(u => u))].sort();
        const valores = [...new Set(inventario.map(d => d.valorDocumental).filter(v => v))].sort();

        const selectArea = document.getElementById('reportArea');
        const selectUser = document.getElementById('reportUser');
        const selectValor = document.getElementById('reportValor');

        [selectArea, selectUser, selectValor].forEach(sel => 
            sel.innerHTML = `<option value="">Filtro por ${sel.id.replace('report', '')}</option>`
        );

        areas.forEach(area => selectArea.innerHTML += `<option value="${area}">${area}</option>`);
        usuarios.forEach(user => selectUser.innerHTML += `<option value="${user}">${user}</option>`);
        valores.forEach(valor => selectValor.innerHTML += `<option value="${valor}">${valor}</option>`);
    };

    // Exportar reporte
    window.exportarReporte = () => {
        const filterArea = document.getElementById('reportArea').value;
        const filterUser = document.getElementById('reportUser').value;
        const filterValor = document.getElementById('reportValor').value;
        const filterFechaStart = document.getElementById('reportFechaDocStart').value;
        const filterFechaEnd = document.getElementById('reportFechaDocEnd').value;

        let reporteFiltrado = inventario.filter(doc => {
            const matchArea = !filterArea || doc.areaSolicitante === filterArea;
            const matchUser = !filterUser || doc.usuarioRegistra === filterUser;
            const matchValor = !filterValor || doc.valorDocumental === filterValor;
            
            const docDate = new Date(doc.fechaDocumento);
            const start = filterFechaStart ? new Date(filterFechaStart) : null;
            const end = filterFechaEnd ? new Date(filterFechaEnd) : null;
            
            const matchFechaStart = !start || docDate >= start;
            const matchFechaEnd = !end || docDate <= end;
            
            return matchArea && matchUser && matchValor && matchFechaStart && matchFechaEnd;
        });

        if (reporteFiltrado.length === 0) {
            showToast('⚠️ No se encontraron registros', 'warning');
            return;
        }

        const header = [
            "ID", "Nombre/Asunto", "Tipo", "Fecha", "Unidad", "Ubicacion", "Valor", 
            "Usuario", "Fecha Registro", "Estatus", "Persona Prestamo", "Area", 
            "Fecha Limite", "Dias Demora", "Tiempo Prestamo", "Usuario Devolucion", "Fecha Devolucion"
        ];
        
        let csvContent = header.join(";") + "\n";
        
        reporteFiltrado.forEach(doc => {
            const status = checkStatus(doc);
            const row = [
                doc.id, doc.nombre.replace(/;/g, ","), doc.tipo, doc.fechaDocumento, 
                doc.unidadProductora, getFullLocation(doc).replace(/;/g, ","), 
                doc.valorDocumental, doc.usuarioRegistra, formatDateTime(doc.fechaRegistro),
                status, doc.personaPrestamo.replace(/;/g, ","), doc.areaSolicitante,
                doc.fechaLimite, status === 'VENCIDO' ? doc.diasDemora : 0, 
                doc.tiempoPrestamo, doc.usuarioDevolucion || 'N/A',
                doc.fechaDevolucion ? formatDateTime(doc.fechaDevolucion) : 'N/A'
            ];
            csvContent += row.join(";") + "\n";
        });

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `Reporte_FileMaster_${new Date().toISOString().substring(0, 10)}.csv`);
        link.click();
        
        showToast(`📊 Reporte generado: ${reporteFiltrado.length} registros`, 'success');
    };

    // Inicializar
    renderizarTabla();
    cargarFiltrosReporte();
});

// Función para cerrar sesión
function cerrarSesion() {
    if (confirm('¿Está seguro que desea cerrar sesión?')) {
        // Opcional: Limpiar datos de sesión si los hay
        // localStorage.removeItem('usuarioActivo');
        // Redirigir al login que está fuera de la carpeta ProyectoInventario
        window.location.href = '../index.html';
    }
}