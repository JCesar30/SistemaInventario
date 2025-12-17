document.addEventListener('DOMContentLoaded', () => {
    // 1. Obtener elementos del DOM
    const audioPlayer = document.getElementById('musicaFondo');
    const loginForm = document.getElementById('loginForm');
    const mensaje = document.getElementById('mensaje');
    
    // --- CREDENCIALES FIJAS Y RUTA DE REDIRECCIÓN ---
    const USUARIO_CORRECTO = "admin";
    const CONTRASENA_CORRECTA = "1234";
    const RUTA_REDIRECCION = "ProyectoInventario/index.html";
    // ------------------------------------------------

    // Código para manejar la reproducción automática y el primer clic
    audioPlayer.volume = 0.5;
    const playPromise = audioPlayer.play();

    if (playPromise !== undefined) {
        playPromise.then(() => {
            // Éxito: Música iniciada automáticamente
            console.log("Música de fondo iniciada con éxito.");
        }).catch(error => {
            console.warn("Reproducción automática bloqueada. Esperando interacción...");
            // Pedir interacción
            document.body.addEventListener('click', function intentarReproducir() {
                audioPlayer.play().catch(e => console.error("No se pudo reproducir después del clic", e));
            }, { once: true });
        });
    }

    // 2. Manejar el envío del formulario
    loginForm.addEventListener('submit', function(event) {
        event.preventDefault(); 
        
        const usuarioIngresado = document.getElementById('usuario').value;
        const contrasenaIngresada = document.getElementById('password').value;

        // --- VERIFICACIÓN DE CREDENCIALES Y REDIRECCIÓN ---
        if (usuarioIngresado === USUARIO_CORRECTO && contrasenaIngresada === CONTRASENA_CORRECTA) {
            
            // ÉXITO: 
            audioPlayer.pause();
            audioPlayer.currentTime = 0; 
            loginForm.querySelector('button').disabled = true;

            // SIMULAR JOPTIONPANE con alert()
            // El alert bloqueará el script hasta que el usuario haga clic en Aceptar.
            alert("¡Bienvenido! Iniciando sesión...");
            
            // Redirección después de que el usuario acepte el alert
            window.location.href = RUTA_REDIRECCION;

        } else {
            // ERROR: Mostrar mensaje de error sin detener la música
            mensaje.textContent = "Usuario o Contraseña incorrectos.";
            mensaje.style.color = 'red';
            mensaje.classList.remove('hidden');

            setTimeout(() => {
                mensaje.classList.add('hidden');
            }, 5000);
        }
    });
});