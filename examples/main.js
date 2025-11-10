import * as THREE from 'three';
import Stats from 'three/addons/libs/stats.module.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { GUI } from 'three/addons/libs/lil-gui.module.min.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

let camara, escenario, renderizador, cronometro, mezclador, modelo, controles;
const teclado = {};
const velocidadMovimiento = 360;
const objetosColisionables = [];
const boundingBoxesColisionables = [];
const estadisticas = new Stats();

// Variables para las pelotas
const pelotas = [];
const particulasPelotas = [];
const MIN_PELOTAS = 48;
const MAX_PELOTAS = 64;

// Sistema de estados para animaciones
const estadosAnimacion = {
    IDLE: 'idle',
    WALK: 'walk',
    RUN: 'Running',
    JUMP: 'Jump',
    PUSH_UP: 'Push_Up',
    DANCE: 'Gangnam_Style',
    VICTORY: 'Victory'
};

let estadoActual = estadosAnimacion.IDLE;
let animaciones = {};
let teclasEspecialesActivas = new Set();

// Sistema de audio
const listener = new THREE.AudioListener();
const audioLoader = new THREE.AudioLoader();
let musicaFondo, sonidoGangnam;
let musicaReproduciendo = false;

// Variables para GUI
let gui;
let carpetaLuz, carpetaNiebla, carpetaAudio, extras;
let controlesGUI = {
    luzSolar: 1.8,
    luzAmbiente: 0.7,
    nieblaCercana: 50,
    nieblaLejana: 2000,
    nieblaColor: 0xd3d3d3,
    nieblaActiva: true,
    volumenMusica: 0.5,
    volumenEfectos: 0.3
};

// Variables para pantalla de carga
let pantallaCarga;
let tiempoInicioCarga;

// Variables de iluminación globales
let luzDireccional, luzHemisferica;

// Iniciar con pantalla de carga
mostrarPantallaCarga();
iniciarEscenario();

function mostrarPantallaCarga() {
    pantallaCarga = document.createElement('div');
    pantallaCarga.style.position = 'fixed';
    pantallaCarga.style.top = '0';
    pantallaCarga.style.left = '0';
    pantallaCarga.style.width = '100%';
    pantallaCarga.style.height = '100%';
    pantallaCarga.style.backgroundColor = '#0a0a0a';
    pantallaCarga.style.display = 'flex';
    pantallaCarga.style.flexDirection = 'column';
    pantallaCarga.style.justifyContent = 'center';
    pantallaCarga.style.alignItems = 'center';
    pantallaCarga.style.zIndex = '10000';
    pantallaCarga.style.fontFamily = 'Arial, sans-serif';
    pantallaCarga.style.color = 'white';

    // Título
    const titulo = document.createElement('h1');
    titulo.textContent = '⚽ COSMO KICK';
    titulo.style.fontSize = '3em';
    titulo.style.marginBottom = '20px';
    titulo.style.color = '#4CAF50';
    pantallaCarga.appendChild(titulo);

    // Subtítulo
    const subtitulo = document.createElement('p');
    subtitulo.textContent = 'Cargando recursos y optimizando experiencia...';
    subtitulo.style.fontSize = '1.2em';
    subtitulo.style.marginBottom = '40px';
    subtitulo.style.opacity = '0.8';
    pantallaCarga.appendChild(subtitulo);

    // Barra de progreso
    const contenedorBarra = document.createElement('div');
    contenedorBarra.style.width = '400px';
    contenedorBarra.style.height = '25px';
    contenedorBarra.style.backgroundColor = '#333';
    contenedorBarra.style.borderRadius = '12px';
    contenedorBarra.style.overflow = 'hidden';
    contenedorBarra.style.marginBottom = '25px';
    contenedorBarra.style.border = '2px solid #444';

    const barraProgreso = document.createElement('div');
    barraProgreso.style.width = '0%';
    barraProgreso.style.height = '100%';
    barraProgreso.style.background = 'linear-gradient(90deg, #4CAF50, #45a049)';
    barraProgreso.style.borderRadius = '10px';
    barraProgreso.style.transition = 'width 0.5s ease';
    barraProgreso.style.boxShadow = '0 0 10px rgba(76, 175, 80, 0.3)';

    contenedorBarra.appendChild(barraProgreso);
    pantallaCarga.appendChild(contenedorBarra);

    // Texto de porcentaje
    const textoPorcentaje = document.createElement('div');
    textoPorcentaje.textContent = '0%';
    textoPorcentaje.style.fontSize = '1.4em';
    textoPorcentaje.style.marginBottom = '30px';
    textoPorcentaje.style.fontWeight = 'bold';
    pantallaCarga.appendChild(textoPorcentaje);

    // Mensaje de estado
    const mensajeEstado = document.createElement('div');
    mensajeEstado.id = 'mensaje-estado';
    mensajeEstado.textContent = 'Inicializando motor 3D...';
    mensajeEstado.style.marginBottom = '30px';
    mensajeEstado.style.opacity = '0.8';
    mensajeEstado.style.fontStyle = 'italic';
    pantallaCarga.appendChild(mensajeEstado);

    // Puntos de carga animados
    const puntosCarga = document.createElement('div');
    puntosCarga.innerHTML = `
        <style>
            .punto-carga {
                width: 15px; height: 15px; border-radius: 50%; background: #4CAF50;
                animation: latido 1.4s infinite ease-in-out; display: inline-block; margin: 0 8px;
                box-shadow: 0 0 10px rgba(76, 175, 80, 0.5);
            }
            .punto-carga:nth-child(1) { animation-delay: -0.32s; }
            .punto-carga:nth-child(2) { animation-delay: -0.16s; }
            .punto-carga:nth-child(3) { animation-delay: 0s; }
            @keyframes latido {
                0%, 80%, 100% { transform: scale(0.8); opacity: 0.5; }
                40% { transform: scale(1.3); opacity: 1; }
            }
        </style>
        <div class="punto-carga"></div>
        <div class="punto-carga"></div>
        <div class="punto-carga"></div>
    `;
    pantallaCarga.appendChild(puntosCarga);

    document.body.appendChild(pantallaCarga);
    tiempoInicioCarga = Date.now();

    // Mensajes de estado secuenciales
    const mensajes = [
        'Inicializando motor 3D...',
        'Cargando texturas del entorno...',
        'Configurando sistema de iluminación...',
        'Preparando modelos 3D...',
        'Optimizando shaders...',
        'Cargando animaciones...',
        'Inicializando sistema de audio...',
        'Configurando controles...',
        'Preparando interfaz de usuario...',
        'Aplicando optimizaciones finales...',
        '¡Casi listo!...'
    ];

    let mensajeIndex = 0;
    const mensajeInterval = setInterval(() => {
        if (mensajeIndex < mensajes.length) {
            mensajeEstado.textContent = mensajes[mensajeIndex];
            mensajeIndex++;
        } else {
            clearInterval(mensajeInterval);
        }
    }, 1300);

    // Simular progreso de carga más rápido
    let progreso = 0;
    const intervalo = setInterval(() => {
        if (progreso < 30) {
            progreso += Math.random() * 8;
        } else if (progreso < 70) {
            progreso += Math.random() * 12;
        } else {
            progreso += Math.random() * 10;
        }
        
        if (progreso > 98) progreso = 98;
        
        barraProgreso.style.width = progreso + '%';
        textoPorcentaje.textContent = Math.round(progreso) + '%';

        if (progreso >= 100 || Date.now() - tiempoInicioCarga > 8000) {
            clearInterval(intervalo);
            clearInterval(mensajeInterval);
            ocultarPantallaCarga();
        }
    }, 100);
}

function ocultarPantallaCarga() {
    if (!pantallaCarga) return;

    pantallaCarga.style.transition = 'opacity 0.5s ease';
    pantallaCarga.style.opacity = '0';

    setTimeout(() => {
        if (pantallaCarga.parentElement) {
            document.body.removeChild(pantallaCarga);
        }
        pantallaCarga = null;
    }, 500);
}

function crearSistemaParticulas() {
    const geometriaParticulas = new THREE.BufferGeometry();
    const count = 30;
    const positions = new Float32Array(count * 3);
    
    for (let i = 0; i < count * 3; i++) {
        positions[i] = (Math.random() - 0.5) * 8;
    }
    
    geometriaParticulas.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    
    const materialParticulas = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.3,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending
    });
    
    return new THREE.Points(geometriaParticulas, materialParticulas);
}

function crearPelotas() {
    const cargadorOBJ = new OBJLoader();
    
    cargadorOBJ.load('models/fbx/source/Ball.obj', function(objeto) {
        console.log('Pelota OBJ cargada correctamente');
        
        const texturaLoader = new THREE.TextureLoader();
        texturaLoader.load('models/fbx/source/Ball.jpg', function(textura) {
            const materialPelota = new THREE.MeshStandardMaterial({
                map: textura,
                roughness: 0.4,
                metalness: 0.1
            });
            
            objeto.traverse(function(child) {
                if (child.isMesh) {
                    child.material = materialPelota;
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });
            
            crearPelotasDesdeObjeto(objeto);
            
        }, undefined, function(error) {
            console.error('Error cargando textura Ball.jpg:', error);
            const materialPelota = new THREE.MeshStandardMaterial({
                color: 0xffffff,
                roughness: 0.4,
                metalness: 0.1
            });
            
            objeto.traverse(function(child) {
                if (child.isMesh) {
                    child.material = materialPelota;
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });
            
            crearPelotasDesdeObjeto(objeto);
        });
        
    }, 
    function(xhr) {
        console.log((xhr.loaded / xhr.total * 100) + '% cargado de la pelota OBJ');
    },
    function(error) {
        console.error('Error cargando la pelota OBJ:', error);
        crearPelotasFallback();
    });
}

function crearPelotasDesdeObjeto(objeto) {
    const cantidadPelotas = MIN_PELOTAS + Math.floor(Math.random() * (MAX_PELOTAS - MIN_PELOTAS));
    
    for (let i = 0; i < cantidadPelotas; i++) {
        const pelota = objeto.clone();
        
        const x = (Math.random() - 0.5) * 1200;
        const z = (Math.random() - 0.5) * 1200;
        const y = 20 + Math.random() * 20;
        pelota.position.set(x, y, z);
        
        // Variación de tamaño y peso
        const tipoPelota = Math.random();
        let escala, gravedad, radio, masa;
        
        if (tipoPelota < 0.7) { // 70% pelotas normales
            escala = 1.8 + Math.random() * 0.4; // 1.8 - 2.2
            gravedad = 0.6;
            radio = 7;
            masa = 1;
        } else if (tipoPelota < 0.9) { // 20% pelotas grandes y pesadas
            escala = 2.5 + Math.random() * 1.0; // 2.5 - 3.5
            gravedad = 0.9;
            radio = 10;
            masa = 2;
        } else { // 10% pelotas pequeñas y ligeras
            escala = 1.2 + Math.random() * 0.4; // 1.2 - 1.6
            gravedad = 0.4;
            radio = 5;
            masa = 0.5;
        }
        
        pelota.scale.set(escala, escala, escala);
        pelota.userData.radio = radio;
        
        pelota.userData = {
            velocidad: new THREE.Vector3(
                (Math.random() - 0.5) * 1,
                0,
                (Math.random() - 0.5) * 1
            ),
            gravedad: gravedad,
            activa: true,
            enSuelo: false,
            radio: radio,
            masa: masa,
            ultimaColision: 0,
            tipo: tipoPelota < 0.7 ? 'normal' : (tipoPelota < 0.9 ? 'grande' : 'pequena')
        };
        
        escenario.add(pelota);
        pelotas.push(pelota);
        
        const particulas = crearSistemaParticulas();
        particulas.visible = false;
        escenario.add(particulas);
        particulasPelotas.push({
            particulas: particulas,
            pelotaIndex: pelotas.length - 1,
            activa: false,
            tiempo: 0
        });
    }
    
    console.log(`Creadas ${cantidadPelotas} pelotas con variedad de tamaños y pesos`);
}

function crearPelotasFallback() {
    console.log('Creando pelotas de fallback (esferas con textura)');
    
    const texturaLoader = new THREE.TextureLoader();
    texturaLoader.load('models/fbx/source/Ball.jpg', function(textura) {
        const geometriaPelota = new THREE.SphereGeometry(5, 32, 32);
        const materialPelota = new THREE.MeshStandardMaterial({
            map: textura,
            roughness: 0.4,
            metalness: 0.1
        });
        
        crearPelotasFallbackConMaterial(geometriaPelota, materialPelota);
        
    }, undefined, function(error) {
        console.error('Error cargando textura para fallback:', error);
        const geometriaPelota = new THREE.SphereGeometry(5, 32, 32);
        const materialPelota = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.4,
            metalness: 0.1
        });
        
        crearPelotasFallbackConMaterial(geometriaPelota, materialPelota);
    });
}

function crearPelotasFallbackConMaterial(geometria, material) {
    const cantidadPelotas = MIN_PELOTAS + Math.floor(Math.random() * (MAX_PELOTAS - MIN_PELOTAS));
    
    for (let i = 0; i < cantidadPelotas; i++) {
        const pelota = new THREE.Mesh(geometria, material);
        
        const x = (Math.random() - 0.5) * 1200;
        const z = (Math.random() - 0.5) * 1200;
        const y = 20 + Math.random() * 20;
        pelota.position.set(x, y, z);
        
        // Variación de tamaño y peso para fallback también
        const tipoPelota = Math.random();
        let escala, gravedad, radio, masa;
        
        if (tipoPelota < 0.7) {
            escala = 0.8 + Math.random() * 0.4;
            gravedad = 0.6;
            radio = 4;
            masa = 1;
        } else if (tipoPelota < 0.9) {
            escala = 1.2 + Math.random() * 0.4;
            gravedad = 0.9;
            radio = 6;
            masa = 2;
        } else {
            escala = 0.5 + Math.random() * 0.3;
            gravedad = 0.4;
            radio = 3;
            masa = 0.5;
        }
        
        pelota.scale.set(escala, escala, escala);
        pelota.userData.radio = radio;
        
        pelota.userData = {
            velocidad: new THREE.Vector3(
                (Math.random() - 0.5) * 1,
                0,
                (Math.random() - 0.5) * 1
            ),
            gravedad: gravedad,
            activa: true,
            enSuelo: false,
            radio: radio,
            masa: masa,
            ultimaColision: 0,
            tipo: tipoPelota < 0.7 ? 'normal' : (tipoPelota < 0.9 ? 'grande' : 'pequena')
        };
        
        pelota.castShadow = true;
        pelota.receiveShadow = true;
        
        escenario.add(pelota);
        pelotas.push(pelota);
        
        const particulas = crearSistemaParticulas();
        particulas.visible = false;
        escenario.add(particulas);
        particulasPelotas.push({
            particulas: particulas,
            pelotaIndex: pelotas.length - 1,
            activa: false,
            tiempo: 0
        });
    }
    
    console.log(`Creadas ${cantidadPelotas} pelotas de fallback con variedad`);
}

function actualizarPelotas(delta) {
    const limiteMapa = 1000;
    let pelotasActivas = 0;
    const tiempoActual = Date.now();
    
    for (let i = 0; i < pelotas.length; i++) {
        const pelota = pelotas[i];
        if (!pelota.userData.activa) continue;
        
        pelotasActivas++;
        
        if (!pelota.userData.enSuelo) {
            pelota.userData.velocidad.y -= pelota.userData.gravedad * delta * 60;
        }
        
        pelota.position.add(pelota.userData.velocidad.clone().multiplyScalar(delta * 60));
        
        const alturaSuelo = 0;
        const distanciaAlSuelo = pelota.position.y - (alturaSuelo + pelota.userData.radio);
        
        if (distanciaAlSuelo <= 0) {
            pelota.position.y = alturaSuelo + pelota.userData.radio;
            
            if (pelota.userData.velocidad.y < -0.2) {
                pelota.userData.velocidad.y *= -0.4;
            } else {
                pelota.userData.velocidad.y = 0;
                pelota.userData.enSuelo = true;
            }
            
            if (pelota.userData.enSuelo) {
                pelota.userData.velocidad.x *= 0.85;
                pelota.userData.velocidad.z *= 0.85;
                
                if (Math.abs(pelota.userData.velocidad.x) < 0.1) pelota.userData.velocidad.x = 0;
                if (Math.abs(pelota.userData.velocidad.z) < 0.1) pelota.userData.velocidad.z = 0;
            }
        } else {
            pelota.userData.enSuelo = false;
        }
        
        if (modelo) {
            const distancia = pelota.position.distanceTo(modelo.position);
            const radioColision = 40;
            if (distancia < radioColision + pelota.userData.radio) {
                const direccion = new THREE.Vector3()
                    .subVectors(pelota.position, modelo.position)
                    .normalize();
                
                direccion.y += 0.3;
                direccion.normalize();
                
                // Las pelotas más pesadas se mueven menos con el impacto
                const fuerza = 8 / pelota.userData.masa;
                pelota.userData.velocidad.add(direccion.multiplyScalar(fuerza));
                pelota.userData.enSuelo = false;
            }
        }
        
        if (Math.abs(pelota.position.x) > limiteMapa || 
            Math.abs(pelota.position.z) > limiteMapa ||
            pelota.position.y < -100) {
            
            pelota.userData.activa = false;
            pelota.visible = false;
            
            const sistemaParticulas = particulasPelotas.find(p => p.pelotaIndex === i);
            if (sistemaParticulas) {
                sistemaParticulas.activa = true;
                sistemaParticulas.tiempo = 0;
                sistemaParticulas.particulas.position.copy(pelota.position);
                sistemaParticulas.particulas.visible = true;
            }
            
            setTimeout(() => {
                reposicionarPelota(pelota);
            }, 1000 + Math.random() * 1000);
        }
        
        if (!pelota.userData.enSuelo) {
            pelota.userData.velocidad.multiplyScalar(0.998);
        }
    }
    
    for (let i = 0; i < pelotas.length; i++) {
        const pelotaA = pelotas[i];
        if (!pelotaA.userData.activa) continue;
        
        for (let j = i + 1; j < pelotas.length; j++) {
            const pelotaB = pelotas[j];
            if (!pelotaB.userData.activa) continue;
            
            if (tiempoActual - pelotaA.userData.ultimaColision < 100 || 
                tiempoActual - pelotaB.userData.ultimaColision < 100) {
                continue;
            }
            
            const distancia = pelotaA.position.distanceTo(pelotaB.position);
            const radioTotal = pelotaA.userData.radio + pelotaB.userData.radio;
            
            if (distancia < radioTotal) {
                pelotaA.userData.ultimaColision = tiempoActual;
                pelotaB.userData.ultimaColision = tiempoActual;
                
                const direccion = new THREE.Vector3()
                    .subVectors(pelotaA.position, pelotaB.position)
                    .normalize();
                
                const overlap = (radioTotal - distancia) * 0.5;
                const correccion = direccion.clone().multiplyScalar(overlap);
                
                pelotaA.position.add(correccion);
                pelotaB.position.sub(correccion);
                
                const velocidadA = pelotaA.userData.velocidad.length();
                const velocidadB = pelotaB.userData.velocidad.length();
                
                if (velocidadA > 0.5 || velocidadB > 0.5) {
                    const velocidadProyectadaA = pelotaA.userData.velocidad.dot(direccion);
                    const velocidadProyectadaB = pelotaB.userData.velocidad.dot(direccion);
                    
                    // Colisión más realista considerando masa
                    const masaTotal = pelotaA.userData.masa + pelotaB.userData.masa;
                    const nuevaVelocidadA = ((pelotaA.userData.masa - pelotaB.userData.masa) * velocidadProyectadaA + 
                                            2 * pelotaB.userData.masa * velocidadProyectadaB) / masaTotal * 0.6;
                    const nuevaVelocidadB = ((pelotaB.userData.masa - pelotaA.userData.masa) * velocidadProyectadaB + 
                                            2 * pelotaA.userData.masa * velocidadProyectadaA) / masaTotal * 0.6;
                    
                    pelotaA.userData.velocidad.add(direccion.clone().multiplyScalar(nuevaVelocidadA - velocidadProyectadaA));
                    pelotaB.userData.velocidad.add(direccion.clone().multiplyScalar(nuevaVelocidadB - velocidadProyectadaB));
                }
            }
        }
    }
    
    if (pelotasActivas < MIN_PELOTAS) {
        const pelotasNecesarias = MIN_PELOTAS - pelotasActivas;
        for (let i = 0; i < pelotas.length && pelotasNecesarias > 0; i++) {
            if (!pelotas[i].userData.activa) {
                reposicionarPelota(pelotas[i]);
                pelotasNecesarias--;
            }
        }
    }
    
    for (let i = 0; i < particulasPelotas.length; i++) {
        const sistema = particulasPelotas[i];
        if (sistema.activa) {
            sistema.tiempo += delta;
            
            const escala = 1.0 + sistema.tiempo * 3;
            sistema.particulas.scale.set(escala, escala, escala);
            
            const material = sistema.particulas.material;
            material.opacity = 1.0 - (sistema.tiempo / 1.0);
            
            if (sistema.tiempo > 1.0) {
                sistema.activa = false;
                sistema.particulas.visible = false;
                material.opacity = 0.8;
                sistema.particulas.scale.set(1, 1, 1);
            }
        }
    }
}

function reposicionarPelota(pelota) {
    if (!pelota) return;
    
    pelota.position.set(
        (Math.random() - 0.5) * 1200,
        20 + Math.random() * 20,
        (Math.random() - 0.5) * 1200
    );
    pelota.userData.velocidad.set(
        (Math.random() - 0.5) * 0.5,
        0,
        (Math.random() - 0.5) * 0.5
    );
    pelota.userData.activa = true;
    pelota.visible = true;
    pelota.userData.enSuelo = false;
    pelota.userData.ultimaColision = 0;
}

function actualizarNiebla() {
    if (controlesGUI.nieblaActiva) {
        escenario.fog = new THREE.Fog(
            controlesGUI.nieblaColor,
            controlesGUI.nieblaCercana,
            controlesGUI.nieblaLejana
        );
    } else {
        escenario.fog = null;
    }
}

function resetearValores() {
    controlesGUI.luzSolar = 1.8;
    controlesGUI.luzAmbiente = 0.7;
    controlesGUI.nieblaCercana = 50;
    controlesGUI.nieblaLejana = 1500;
    controlesGUI.nieblaColor = 0xd3d3d3;
    controlesGUI.nieblaActiva = true;
    controlesGUI.volumenMusica = 0.5;
    controlesGUI.volumenEfectos = 0.3;
    
    // Actualizar controles de GUI
    if (carpetaLuz && carpetaLuz.controllers[0]) carpetaLuz.controllers[0].setValue(controlesGUI.luzSolar);
    if (carpetaLuz && carpetaLuz.controllers[1]) carpetaLuz.controllers[1].setValue(controlesGUI.luzAmbiente);
    if (carpetaNiebla && carpetaNiebla.controllers[0]) carpetaNiebla.controllers[0].setValue(controlesGUI.nieblaCercana);
    if (carpetaNiebla && carpetaNiebla.controllers[1]) carpetaNiebla.controllers[1].setValue(controlesGUI.nieblaLejana);
    if (carpetaNiebla && carpetaNiebla.controllers[2]) carpetaNiebla.controllers[2].setValue(controlesGUI.nieblaColor);
    if (carpetaNiebla && carpetaNiebla.controllers[3]) carpetaNiebla.controllers[3].setValue(controlesGUI.nieblaActiva);
    if (carpetaAudio && carpetaAudio.controllers[0]) carpetaAudio.controllers[0].setValue(controlesGUI.volumenMusica);
    if (carpetaAudio && carpetaAudio.controllers[1]) carpetaAudio.controllers[1].setValue(controlesGUI.volumenEfectos);
    
    // Aplicar cambios
    if (luzDireccional) luzDireccional.intensity = controlesGUI.luzSolar;
    if (luzHemisferica) luzHemisferica.intensity = controlesGUI.luzAmbiente;
    actualizarNiebla();
    
    if (musicaFondo) musicaFondo.setVolume(controlesGUI.volumenMusica);
    if (sonidoGangnam) sonidoGangnam.setVolume(controlesGUI.volumenEfectos);
}

function iniciarEscenario() {
    const contenedor = document.createElement('div');
    document.body.appendChild(contenedor);

    document.title = 'Cosmo Kick - Football 3D Experience';

    const link = document.createElement('link');
    link.rel = 'icon';
    link.href = 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>⚽</text></svg>';
    document.head.appendChild(link);

    const footer = document.createElement('div');
    footer.style.position = 'fixed';
    footer.style.bottom = '0';
    footer.style.left = '0';
    footer.style.width = '100%';
    footer.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
    footer.style.color = 'white';
    footer.style.padding = '10px';
    footer.style.textAlign = 'center';
    footer.style.fontFamily = 'Arial';
    footer.style.zIndex = '1000';

    const title = document.createElement('h1');
    title.textContent = '⚽ COSMO KICK';
    title.style.color = 'white';
    title.style.margin = '5px 0';
    title.style.fontWeight = 'bold';

    const credits = document.createElement('div');
    credits.innerHTML = `
        <p style="margin: 5px 0; font-weight: bold;">
            Elaborado por: Celis García Leonardo Miguel 23200818
        </p>
    `;

    const controlsInfo = document.createElement('div');
    controlsInfo.innerHTML = `
        <p style="margin: 5px 0;"><strong>Controles:</strong></p>
        <p style="margin: 3px 0;">WASD: Caminar | WASD + Shift: Correr</p>
        <p style="margin: 3px 0;">1: Saltar | 2: Ejercitarse | 3: Bailar | 4: Celebrar</p>
        <p style="margin: 3px 0;">Ratón + Arrastrar: Rotar cámara alrededor del personaje</p>
        <p style="margin: 3px 0;">Rueda del Ratón: Acercar/Alejar cámara</p>
        <p style="margin: 3px 0; color: #4CAF50;">M: Activar/Desactivar música de fondo</p>
        <p style="margin: 3px 0; color: #FFD700;">¡Patea las ${MIN_PELOTAS}+ pelotas! Diferentes tamaños y pesos</p>
    `;

    footer.appendChild(title);
    footer.appendChild(credits);
    footer.appendChild(controlsInfo);
    document.body.appendChild(footer);

    camara = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 1, 5000);
    camara.position.set(0, 300, 350);
    camara.add(listener);

    escenario = new THREE.Scene();
    actualizarNiebla();

    luzHemisferica = new THREE.HemisphereLight(0x87CEEB, 0x3CB371, controlesGUI.luzAmbiente);
    luzHemisferica.position.set(0, 500, 0);
    escenario.add(luzHemisferica);

    luzDireccional = new THREE.DirectionalLight(0xFFFFFF, controlesGUI.luzSolar);
    luzDireccional.position.set(200, 500, 100);
    luzDireccional.castShadow = true;
    luzDireccional.shadow.camera.top = 400;
    luzDireccional.shadow.camera.bottom = -200;
    luzDireccional.shadow.camera.left = -200;
    luzDireccional.shadow.camera.right = 200;
    escenario.add(luzDireccional);

    const loader = new THREE.TextureLoader();
    const texturaSuelo = loader.load('models/fbx/textures/Suelo.jpg');
    
    texturaSuelo.wrapS = texturaSuelo.wrapT = THREE.RepeatWrapping;
    texturaSuelo.repeat.set(12, 12);

    const geometriaSuelo = new THREE.PlaneGeometry(2500, 2500, 64, 64);
    const materialSuelo = new THREE.MeshStandardMaterial({
        map: texturaSuelo,
        roughness: 0.8,
        metalness: 0.2
    });

    const suelo = new THREE.Mesh(geometriaSuelo, materialSuelo);
    suelo.rotation.x = -Math.PI / 2;
    suelo.receiveShadow = true;
    escenario.add(suelo);

    const cargadorFBX = new FBXLoader();
    cargadorFBX.load('models/fbx/Idle.fbx', function (objeto) {
        modelo = objeto;
        modelo.scale.set(1, 1, 1);
        modelo.position.set(0, 0, 0);
        
        modelo.traverse(function (child) {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });
        escenario.add(modelo);

        mezclador = new THREE.AnimationMixer(modelo);
        
        cargarTodasAnimaciones();
        crearPelotas();
        cargarAudios();
        actualizarCamara();
    });

    renderizador = new THREE.WebGLRenderer({ antialias: true });
    renderizador.setPixelRatio(window.devicePixelRatio);
    renderizador.setSize(window.innerWidth, window.innerHeight);
    renderizador.shadowMap.enabled = true;
    contenedor.appendChild(renderizador.domElement);

    establecerFondoCieloHDR('models/rgbe/qwantani_night_puresky_8k.hdr');

    controles = new OrbitControls(camara, renderizador.domElement);
    controles.enableDamping = true;
    controles.dampingFactor = 0.05;
    controles.minDistance = 50;
    controles.maxDistance = 1500;
    controles.minPolarAngle = 0;
    controles.maxPolarAngle = Math.PI;
    controles.target.set(0, 100, 0);

    window.addEventListener('resize', ajustarVentana);
    window.addEventListener('keydown', manejarTeclaPresionada);
    window.addEventListener('keyup', manejarTeclaSoltada);

    cronometro = new THREE.Clock();
    contenedor.appendChild(estadisticas.dom);

    // GUI mejorada
    gui = new GUI({ 
        width: 320,
        title: 'Ajustes de Ambiente',
        closeOnTop: true
    });

    gui.domElement.style.position = 'absolute';
    gui.domElement.style.right = '10px';
    gui.domElement.style.top = '10px';

    carpetaLuz = gui.addFolder('Iluminación');
    carpetaLuz.add(controlesGUI, 'luzSolar', 0, 3, 0.1).name('Luz Solar').onChange(val => {
        luzDireccional.intensity = val;
    });
    carpetaLuz.add(controlesGUI, 'luzAmbiente', 0, 2, 0.1).name('Luz Ambiente').onChange(val => {
        luzHemisferica.intensity = val;
    });
    carpetaLuz.addColor(controlesGUI, 'nieblaColor').name('Color Ambiente').onChange(val => {
        luzHemisferica.color.setHex(val);
        luzDireccional.color.setHex(0xFFFFFF);
    });

    carpetaNiebla = gui.addFolder('Atmósfera y Niebla');
    carpetaNiebla.add(controlesGUI, 'nieblaCercana', 10, 500, 1).name('Inicio Niebla').onChange(actualizarNiebla);
    carpetaNiebla.add(controlesGUI, 'nieblaLejana', 500, 3000, 10).name('Fin Niebla').onChange(actualizarNiebla);
    carpetaNiebla.addColor(controlesGUI, 'nieblaColor').name('Color Niebla').onChange(actualizarNiebla);
    carpetaNiebla.add(controlesGUI, 'nieblaActiva').name('Activar Niebla').onChange(actualizarNiebla);

    carpetaAudio = gui.addFolder('Audio');
    carpetaAudio.add(controlesGUI, 'volumenMusica', 0, 1, 0.1).name('Volumen Música').onChange(val => {
        if (musicaFondo) musicaFondo.setVolume(val);
    });
    carpetaAudio.add(controlesGUI, 'volumenEfectos', 0, 1, 0.1).name('Volumen Efectos').onChange(val => {
        if (sonidoGangnam) sonidoGangnam.setVolume(val);
    });

    extras = gui.addFolder('Extras');
    extras.add({ 'Resetear Valores': resetearValores }, 'Resetear Valores').name('🔁 Resetear a Valores por Defecto');

    carpetaLuz.open();
    carpetaNiebla.open();
    carpetaAudio.open();
    extras.close();

    animarEscena();
}

function cargarAudios() {
    musicaFondo = new THREE.Audio(listener);
    audioLoader.load('models/rgbe/Hans Zimmer - Interstellar.mp3', function(buffer) {
        console.log('Música cargada correctamente');
        musicaFondo.setBuffer(buffer);
        musicaFondo.setLoop(true);
        musicaFondo.setVolume(controlesGUI.volumenMusica);
        setTimeout(() => {
            toggleMusicaFondo();
        }, 1000);
    },
    function(xhr) {
        console.log((xhr.loaded / xhr.total * 100) + '% cargado de la música');
    },
    function(error) {
        console.error('Error cargando la música:', error);
    });

    sonidoGangnam = new THREE.Audio(listener);
    audioLoader.load('models/rgbe/gangnam-style.mp3', function(buffer) {
        console.log('Sonido Gangnam cargado correctamente');
        sonidoGangnam.setBuffer(buffer);
        sonidoGangnam.setLoop(false);
        sonidoGangnam.setVolume(controlesGUI.volumenEfectos);
    },
    function(xhr) {
        console.log((xhr.loaded / xhr.total * 100) + '% cargado del sonido');
    },
    function(error) {
        console.error('Error cargando el sonido:', error);
    });
}

function actualizarCamara() {
    if (!modelo) return;
    controles.target.set(modelo.position.x, modelo.position.y + 80, modelo.position.z);
}

function toggleMusicaFondo() {
    if (!musicaFondo) {
        console.log('Música no cargada aún');
        return;
    }
    
    if (musicaReproduciendo) {
        musicaFondo.pause();
        musicaReproduciendo = false;
        console.log('Música pausada');
    } else {
        if (listener.context.state === 'suspended') {
            listener.context.resume().then(() => {
                console.log('Contexto de audio resumido');
                musicaFondo.play();
                musicaReproduciendo = true;
                console.log('Música reproduciéndose');
            });
        } else {
            musicaFondo.play();
            musicaReproduciendo = true;
            console.log('Música reproduciéndose');
        }
    }
}

function reproducirGangnamStyle() {
    if (!sonidoGangnam) return;
    
    if (listener.context.state === 'suspended') {
        listener.context.resume();
    }
    
    if (sonidoGangnam.isPlaying) {
        sonidoGangnam.stop();
    }
    
    sonidoGangnam.play();
}

function detenerGangnamStyle() {
    if (sonidoGangnam && sonidoGangnam.isPlaying) {
        sonidoGangnam.stop();
    }
}

function establecerFondoCieloHDR(hdrRuta) {
    const rgbeLoader = new RGBELoader();
    const pmremGenerator = new THREE.PMREMGenerator(renderizador);
    pmremGenerator.compileEquirectangularShader();
    rgbeLoader.load(hdrRuta, function (texture) {
        const envMap = pmremGenerator.fromEquirectangular(texture).texture;
        escenario.environment = envMap;
        escenario.background = envMap;
        texture.dispose();
        pmremGenerator.dispose();
    },
    function(xhr) {
        console.log((xhr.loaded / xhr.total * 100) + '% cargado del HDR');
    },
    function(error) {
        console.error('Error cargando el HDR:', error);
    });
}

function cargarTodasAnimaciones() {
    const cargadorFBX = new FBXLoader();
    
    cargadorFBX.load('models/fbx/Idle.fbx', function (anim) {
        const accionIdle = mezclador.clipAction(anim.animations[0]);
        accionIdle.setLoop(THREE.LoopRepeat);
        accionIdle.clampWhenFinished = true;
        animaciones.idle = accionIdle;
        if (!animaciones.activa) {
            animaciones.activa = accionIdle;
            accionIdle.play();
        }
    });

    cargadorFBX.load('models/fbx/Walking.fbx', function (anim) {
        const accionCaminar = mezclador.clipAction(anim.animations[0]);
        accionCaminar.setLoop(THREE.LoopRepeat);
        accionCaminar.clampWhenFinished = false;
        accionCaminar.timeScale = 1.0;
        animaciones.walk = accionCaminar;
    });

    cargadorFBX.load('models/fbx/Running.fbx', function (anim) {
        const accionRunning = mezclador.clipAction(anim.animations[0]);
        accionRunning.setLoop(THREE.LoopRepeat);
        accionRunning.clampWhenFinished = false;
        accionRunning.timeScale = 1.0;
        animaciones.Running = accionRunning;
    });

    cargadorFBX.load('models/fbx/jump.fbx', function (anim) {
        const accionJump = mezclador.clipAction(anim.animations[0]);
        accionJump.setLoop(THREE.LoopOnce);
        accionJump.clampWhenFinished = true;
        animaciones.Jump = accionJump;
    });

    cargadorFBX.load('models/fbx/Push_Up.fbx', function (anim) {
        const accionPush_Up = mezclador.clipAction(anim.animations[0]);
        accionPush_Up.setLoop(THREE.LoopRepeat);
        accionPush_Up.clampWhenFinished = false;
        animaciones.Push_Up = accionPush_Up;
    });

    cargadorFBX.load('models/fbx/Gangnam_Style.fbx', function (anim) {
        const accionGangnam_Style = mezclador.clipAction(anim.animations[0]);
        accionGangnam_Style.setLoop(THREE.LoopRepeat);
        accionGangnam_Style.clampWhenFinished = false;
        animaciones.Gangnam_Style = accionGangnam_Style;
    });

    cargadorFBX.load('models/fbx/Victory.fbx', function (anim) {
        const accionVictory = mezclador.clipAction(anim.animations[0]);
        accionVictory.setLoop(THREE.LoopRepeat);
        accionVictory.clampWhenFinished = false;
        animaciones.Victory = accionVictory;
    });
}

function ajustarVentana() {
    camara.aspect = window.innerWidth / window.innerHeight;
    camara.updateProjectionMatrix();
    renderizador.setSize(window.innerWidth, window.innerHeight);
}

function cambiarEstadoAnimacion(nuevoEstado) {
    if (estadoActual === nuevoEstado) return;
    const estadoAnterior = estadoActual;
    estadoActual = nuevoEstado;
    
    if (nuevoEstado === estadosAnimacion.DANCE) reproducirGangnamStyle();
    else if (estadoAnterior === estadosAnimacion.DANCE) detenerGangnamStyle();
    
    const accionAnterior = animaciones[estadoAnterior];
    const accionNueva = animaciones[estadoActual];
    
    if (accionAnterior && accionNueva) {
        accionAnterior.crossFadeTo(accionNueva, 0.2, true);
        accionNueva.play();
        setTimeout(() => { if (estadoActual !== estadoAnterior) accionAnterior.stop(); }, 200);
    } else if (accionNueva) {
        accionNueva.reset().play();
    }
}

function manejarTeclaPresionada(evento) {
    const tecla = evento.key.toLowerCase();
    teclado[tecla] = true;
    if (tecla === 'm') {
        toggleMusicaFondo();
        return;
    }
    if (['1', '2', '3', '4'].includes(tecla)) {
        teclasEspecialesActivas.add(tecla);
        manejarTeclasEspeciales();
    } else {
        gestionarAnimacionMovimiento();
    }
}

function manejarTeclaSoltada(evento) {
    const tecla = evento.key.toLowerCase();
    teclado[tecla] = false;
    if (['1', '2', '3', '4'].includes(tecla)) {
        teclasEspecialesActivas.delete(tecla);
        if (teclasEspecialesActivas.size === 0) {
            gestionarAnimacionMovimiento();
        } else {
            manejarTeclasEspeciales();
        }
    } else {
        gestionarAnimacionMovimiento();
    }
}

function manejarTeclasEspeciales() {
    const teclasConPrioridad = ['4', '3', '2', '1'];
    for (const tecla of teclasConPrioridad) {
        if (teclasEspecialesActivas.has(tecla)) {
            let estadoEspecial;
            switch(tecla) {
                case '1': estadoEspecial = estadosAnimacion.JUMP; break;
                case '2': estadoEspecial = estadosAnimacion.PUSH_UP; break;
                case '3': estadoEspecial = estadosAnimacion.DANCE; break;
                case '4': estadoEspecial = estadosAnimacion.VICTORY; break;
            }
            if (estadoActual !== estadoEspecial) cambiarEstadoAnimacion(estadoEspecial);
            return;
        }
    }
}

function gestionarAnimacionMovimiento() {
    if (teclasEspecialesActivas.size > 0) return;
    const estaMovimiento = teclado['w'] || teclado['s'] || teclado['a'] || teclado['d'];
    if (estaMovimiento) {
        const nuevoEstado = teclado['shift'] ? estadosAnimacion.RUN : estadosAnimacion.WALK;
        cambiarEstadoAnimacion(nuevoEstado);
    } else {
        cambiarEstadoAnimacion(estadosAnimacion.IDLE);
    }
}

function animarEscena() {
    requestAnimationFrame(animarEscena);
    const delta = cronometro.getDelta();
    
    if (mezclador) mezclador.update(delta);
    
    actualizarPelotas(delta);
    
    const estaMovimiento = teclado['w'] || teclado['s'] || teclado['a'] || teclado['d'];
    const hayTeclaEspecial = teclasEspecialesActivas.size > 0;
    
    if (estaMovimiento && !hayTeclaEspecial && modelo) {
        const estaCorriendo = teclado['shift'];
        const velocidadActual = estaCorriendo ? velocidadMovimiento * 1.5 : velocidadMovimiento;
        const distancia = velocidadActual * delta;

        let moverX = 0, moverZ = 0;
        if (teclado['w']) moverZ = -distancia;
        if (teclado['s']) moverZ = distancia;
        if (teclado['a']) moverX = -distancia;
        if (teclado['d']) moverX = distancia;

        if (moverX !== 0 || moverZ !== 0) {
            const vectorMovimiento = new THREE.Vector3(moverX, 0, moverZ);
            const direccion = vectorMovimiento.clone().applyQuaternion(camara.quaternion);
            direccion.y = 0;
            modelo.lookAt(modelo.position.clone().add(direccion));
            const nuevaPosicion = modelo.position.clone().add(direccion);
            if (!verificarColision(nuevaPosicion)) modelo.position.copy(nuevaPosicion);
        }
    }

    actualizarCamara();
    controles.update();
    renderizador.render(escenario, camara);
    estadisticas.update();
}

function verificarColision(nuevaPosicion) {
    if (!modelo) return false;
    const cajaActual = new THREE.Box3().setFromObject(modelo);
    const desplazamiento = nuevaPosicion.clone().sub(modelo.position);
    cajaActual.translate(desplazamiento);
    for (let i = 0; i < boundingBoxesColisionables.length; i++) {
        if (cajaActual.intersectsBox(boundingBoxesColisionables[i])) return true;
    }
    return false;
}