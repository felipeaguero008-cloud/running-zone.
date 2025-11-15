// Variables globales
let map;
let marker;
let polyline;
let summaryMap;
let isRunning = false;
let isPaused = false;
let startTime;
let pausedTime = 0;
let elapsedTime = 0;
let timerInterval;
let coordinates = [];
let totalDistance = 0;

// Posición demo
let currentLat = 19.4326;
let currentLng = -99.1332;

// Zonas
let allZones = [];
let myZones = [];
let zonesCreated = 0;
let currentZoneCoords = [];
let currentZonePolygon = null; // Polígono temporal mientras creas la zona
let startMarker = null;
let capturingZone = null;
let captureProgress = 0;

// Usuario
const currentUser = {
    id: 'user_' + Math.random().toString(36).substring(2, 11),
    name: 'Tú'
};

// Elementos DOM
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resumeBtn = document.getElementById('resumeBtn');
const stopBtn = document.getElementById('stopBtn');
const distanceEl = document.getElementById('distance');
const paceEl = document.getElementById('pace');
const durationEl = document.getElementById('duration');
const zonesCreatedEl = document.getElementById('zonesCreated');
const summaryModal = document.getElementById('summaryModal');

// Inicializar mapa
function initMap(lat, lng) {
    console.log('Creando mapa en:', lat, lng);
    
    map = L.map('map', {
        zoomControl: false,
        attributionControl: false
    }).setView([lat, lng], 17);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        className: 'map-tiles'
    }).addTo(map);
    
    console.log('Mapa creado');
    
    // Cargar zonas existentes
    loadZones();
    renderZones();
    
    // Crear polyline
    polyline = L.polyline([], {
        color: '#00ff87',
        weight: 5,
        opacity: 0.9,
        smoothFactor: 1,
        lineCap: 'round',
        lineJoin: 'round'
    }).addTo(map);
    
    console.log('Polyline creada');
    
    // Crear marker del corredor
    const markerIcon = L.divIcon({
        className: 'runner-marker',
        html: '<div style="width: 20px; height: 20px; background: #00ff87; border: 4px solid #fff; border-radius: 50%; box-shadow: 0 0 20px rgba(0, 255, 135, 0.8);"></div>',
        iconSize: [20, 20]
    });
    
    marker = L.marker([lat, lng], { icon: markerIcon }).addTo(map);
    
    console.log('Marker del corredor creado');
    
    coordinates = [[lat, lng]];
    currentZoneCoords = [[lat, lng]];
}

// Cargar zonas
function loadZones() {
    const saved = localStorage.getItem('zonesData');
    if (saved) {
        const data = JSON.parse(saved);
        allZones = data.zones || [];
        myZones = allZones.filter(z => z.owner.id === currentUser.id);
    } else {
        generateExampleZones();
    }
}

// Guardar zonas
function saveZones() {
    localStorage.setItem('zonesData', JSON.stringify({
        zones: allZones
    }));
}

// Generar zonas de ejemplo
function generateExampleZones() {
    const exampleUsers = [
        { id: 'user1', name: 'Carlos M.' },
        { id: 'user2', name: 'Ana López' },
        { id: 'user3', name: 'David R.' }
    ];
    
    exampleUsers.forEach(() => {
        const numZones = Math.floor(Math.random() * 2) + 1;
        
        for (let i = 0; i < numZones; i++) {
            const offsetLat = (Math.random() - 0.5) * 0.015;
            const offsetLng = (Math.random() - 0.5) * 0.015;
            
            const zone = {
                id: 'zone_' + Date.now() + '_' + Math.random(),
                owner: exampleUsers[Math.floor(Math.random() * exampleUsers.length)],
                coordinates: generateRandomPolygon(
                    currentLat + offsetLat,
                    currentLng + offsetLng,
                    0.002
                ),
                createdAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
                kmRun: (Math.random() * 5 + 1).toFixed(2)
            };
            
            allZones.push(zone);
        }
    });
    
    saveZones();
}

// Generar polígono aleatorio
function generateRandomPolygon(lat, lng, radius) {
    const points = [];
    const numPoints = 6;
    
    for (let i = 0; i < numPoints; i++) {
        const angle = (i / numPoints) * 2 * Math.PI;
        const r = radius * (0.7 + Math.random() * 0.3);
        const pointLat = lat + r * Math.cos(angle);
        const pointLng = lng + r * Math.sin(angle);
        points.push([pointLat, pointLng]);
    }
    
    return points;
}

// Renderizar zonas
function renderZones() {
    allZones.forEach(zone => {
        const isMyZone = zone.owner.id === currentUser.id;
        
        const polygon = L.polygon(zone.coordinates, {
            className: isMyZone ? 'my-zone-style' : 'enemy-zone-style',
            color: isMyZone ? '#00ff87' : '#ff6b00',
            fillColor: isMyZone ? '#00ff87' : '#ff6b00',
            fillOpacity: 0.25,
            weight: 3
        }).addTo(map);
        
        polygon.on('click', () => showZoneInfo(zone));
        
        zone.polygon = polygon;
    });
}

// Mostrar info de zona
function showZoneInfo(zone) {
    const isMyZone = zone.owner.id === currentUser.id;
    const overlay = document.getElementById('zoneInfoOverlay');
    
    document.getElementById('zoneInfoTitle').textContent = isMyZone ? 'Mi zona' : 'Zona de ' + zone.owner.name;
    document.getElementById('zoneOwnerInfo').textContent = zone.owner.name;
    document.getElementById('zoneAreaInfo').textContent = calculateArea(zone.coordinates).toFixed(0) + ' m²';
    document.getElementById('zoneKmInfo').textContent = zone.kmRun + ' km';
    
    overlay.style.display = 'block';
    overlay.dataset.zoneId = zone.id;
}

window.closeZoneInfo = function() {
    document.getElementById('zoneInfoOverlay').style.display = 'none';
};

// Calcular área
function calculateArea(coords) {
    if (coords.length < 3) return 0;
    
    let area = 0;
    for (let i = 0; i < coords.length; i++) {
        const j = (i + 1) % coords.length;
        area += coords[i][0] * coords[j][1];
        area -= coords[j][0] * coords[i][1];
    }
    area = Math.abs(area / 2);
    
    return area * 111000 * 111000;
}

// Verificar si punto está en polígono
function isPointInPolygon(point, polygon) {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const xi = polygon[i][0], yi = polygon[i][1];
        const xj = polygon[j][0], yj = polygon[j][1];
        
        const intersect = ((yi > point[1]) !== (yj > point[1]))
            && (point[0] < (xj - xi) * (point[1] - yi) / (yj - yi) + xi);
        if (intersect) inside = !inside;
    }
    return inside;
}

// Variable para controlar notificaciones
let lastNotificationTime = 0;
let notificationTimeout = null;

// Mostrar notificación
function showZoneNotification(text, force = false, duration = 3000) {
    const now = Date.now();
    
    // Evitar spam de notificaciones (excepto si es forzada)
    if (!force && now - lastNotificationTime < 2000) {
        return;
    }
    
    lastNotificationTime = now;
    
    const notification = document.getElementById('zoneNotification');
    const overlay = document.getElementById('notificationOverlay');
    const textEl = document.getElementById('notificationText');
    const iconEl = document.getElementById('notificationIcon');
    
    // Limpiar timeout anterior
    if (notificationTimeout) {
        clearTimeout(notificationTimeout);
    }
    
    // Cambiar icono según el tipo de mensaje
    if (text.includes('⚠️')) {
        iconEl.textContent = '⚠️';
    } else if (text.includes('✅')) {
        iconEl.textContent = '✅';
    } else if (text.includes('📍')) {
        iconEl.textContent = '📍';
    } else if (text.includes('🎉')) {
        iconEl.textContent = '🎉';
    } else {
        iconEl.textContent = '🗺️';
    }
    
    // Permitir saltos de línea
    textEl.innerHTML = text.replace(/\n/g, '<br>');
    
    // Mostrar overlay y notificación
    overlay.style.display = 'block';
    notification.style.display = 'flex';
    
    // Si es un mensaje de error (contiene ⚠️), durará más tiempo
    const isError = text.includes('⚠️');
    const displayDuration = isError ? 10000 : duration;
    
    // Ocultar después del tiempo especificado
    notificationTimeout = setTimeout(() => {
        notification.style.display = 'none';
        overlay.style.display = 'none';
    }, displayDuration);
}

// Calcular distancia
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

// Actualizar estadísticas
function updateStats() {
    const seconds = Math.floor(elapsedTime / 1000);
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    durationEl.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    distanceEl.textContent = totalDistance.toFixed(2);
    
    // Calcular ritmo (min/km)
    if (totalDistance > 0 && elapsedTime > 0) {
        const paceMinutes = (elapsedTime / 60000) / totalDistance;
        const paceMin = Math.floor(paceMinutes);
        const paceSec = Math.floor((paceMinutes - paceMin) * 60);
        paceEl.textContent = `${paceMin}'${String(paceSec).padStart(2, '0')}"`;
    } else {
        paceEl.textContent = "0'00\"";
    }
    
    // Actualizar zonas creadas en el contador
    const zonesEl = document.getElementById('zonesCreated');
    if (zonesEl) {
        zonesEl.textContent = zonesCreated;
    }
}

// Mover en modo demo
window.moveDemo = function(direction) {
    if (!isRunning || isPaused) return;
    
    const step = 0.0003; // Reducido para facilitar volver al inicio
    
    switch(direction) {
        case 'up':
            currentLat += step;
            break;
        case 'down':
            currentLat -= step;
            break;
        case 'left':
            currentLng -= step;
            break;
        case 'right':
            currentLng += step;
            break;
    }
    
    // Calcular distancia
    if (coordinates.length > 0) {
        const lastCoord = coordinates[coordinates.length - 1];
        const distance = calculateDistance(lastCoord[0], lastCoord[1], currentLat, currentLng);
        totalDistance += distance;
    }
    
    coordinates.push([currentLat, currentLng]);
    currentZoneCoords.push([currentLat, currentLng]);
    polyline.setLatLngs(coordinates);
    marker.setLatLng([currentLat, currentLng]);
    map.setView([currentLat, currentLng]);
    
    // Actualizar polígono temporal de la zona en creación
    if (currentZoneCoords.length >= 3) {
        if (currentZonePolygon) {
            map.removeLayer(currentZonePolygon);
        }
        
        currentZonePolygon = L.polygon(currentZoneCoords, {
            color: '#00d4ff',
            fillColor: '#00d4ff',
            fillOpacity: 0.15,
            weight: 3,
            dashArray: '10, 5',
            className: 'creating-zone'
        }).addTo(map);
    }
    
    // Verificar si cerraste el circuito (volviste cerca del inicio)
    if (currentZoneCoords.length >= 8) {
        const startPoint = currentZoneCoords[0];
        const distFromStart = calculateDistance(
            startPoint[0], startPoint[1],
            currentLat, currentLng
        ) * 1000;
        
        console.log('Puntos:', currentZoneCoords.length, 'Distancia al inicio:', Math.round(distFromStart) + 'm');
        
        // Mostrar distancia al punto de inicio con diferentes mensajes
        if (distFromStart < 50 && distFromStart >= 30) {
            showZoneNotification('🎯 ¡Casi! ' + Math.round(distFromStart) + 'm del inicio');
        } else if (distFromStart < 100 && distFromStart >= 50) {
            showZoneNotification('🎯 ' + Math.round(distFromStart) + 'm del inicio');
        }
        
        // Si volviste a menos de 40m del inicio, cierra el circuito
        if (distFromStart < 40) {
            console.log('¡Cerrando circuito! Distancia:', Math.round(distFromStart) + 'm');
            createZoneAutomatically();
        }
    }
    
    // Verificar captura de zonas
    checkZoneCapture();
    
    updateStats();
};

// Crear zona automáticamente
function createZoneAutomatically() {
    console.log('Creando zona automáticamente...');
    
    if (currentZoneCoords.length < 8) {
        console.log('No hay suficientes puntos');
        showZoneNotification('Necesitas más puntos para crear la zona');
        return;
    }
    
    // Calcular área
    const area = calculateArea(currentZoneCoords);
    console.log('Área calculada:', area);
    
    // Área mínima reducida para facilitar pruebas
    if (area < 100) {
        console.log('Zona muy pequeña, área:', area);
        showZoneNotification('Zona muy pequeña, haz un circuito más grande');
        return;
    }
    
    console.log('Área válida, creando zona...');
    
    try {
        const newZone = {
            id: 'zone_' + Date.now(),
            owner: currentUser,
            coordinates: [...currentZoneCoords],
            createdAt: new Date().toISOString(),
            kmRun: totalDistance.toFixed(2),
            area: area
        };
        
        console.log('Nueva zona creada:', newZone);
        
        allZones.push(newZone);
        myZones.push(newZone);
        saveZones();
        
        // Remover polígono temporal
        if (currentZonePolygon) {
            map.removeLayer(currentZonePolygon);
            currentZonePolygon = null;
        }
        
        // Renderizar zona permanente
        const polygon = L.polygon(newZone.coordinates, {
            color: '#00ff87',
            fillColor: '#00ff87',
            fillOpacity: 0.3,
            weight: 3
        }).addTo(map);
        
        console.log('Polígono verde creado');
        
        polygon.on('click', () => showZoneInfo(newZone));
        newZone.polygon = polygon;
        
        zonesCreated++;
        
        console.log('Zona creada! Total de zonas:', zonesCreated);
        
        // Actualizar contador en múltiples lugares para asegurar
        const zonesEl = document.getElementById('zonesCreated');
        if (zonesEl) {
            zonesEl.textContent = zonesCreated;
            console.log('Contador actualizado en UI a:', zonesCreated);
        } else {
            console.error('No se encontró el elemento zonesCreated');
        }
        
        // Actualizar también en updateStats
        updateStats();
        
        // Notificación grande y visible
        const notificationText = `🎉 ¡ZONA ${zonesCreated} CREADA! 🗺️\n${Math.round(area)}m² • ${totalDistance.toFixed(2)} km corridos`;
        console.log('Mostrando notificación:', notificationText);
        showZoneNotification(notificationText, true);
        
        // Reiniciar para próxima zona
        currentZoneCoords = [[currentLat, currentLng]];
        
        // Crear nuevo marcador de inicio
        if (startMarker) {
            map.removeLayer(startMarker);
        }
        
        // Crear círculo verde para el nuevo inicio (sin popup para evitar errores)
        startMarker = L.circleMarker([currentLat, currentLng], {
            radius: 15,
            fillColor: '#00ff87',
            color: '#fff',
            weight: 4,
            opacity: 1,
            fillOpacity: 0.8
        }).addTo(map);
        
        console.log('Nuevo marcador verde creado en:', currentLat, currentLng);
        console.log('=== ZONA COMPLETADA EXITOSAMENTE ===');
        
    } catch (error) {
        console.error('Error al crear zona:', error);
    }
}

// Verificar captura de zonas
function checkZoneCapture() {
    allZones.forEach(zone => {
        if (zone.owner.id === currentUser.id) return;
        
        const isInside = isPointInPolygon([currentLat, currentLng], zone.coordinates);
        
        if (isInside) {
            if (!capturingZone || capturingZone.id !== zone.id) {
                capturingZone = zone;
                captureProgress = 0;
                showZoneInfo(zone);
                document.getElementById('captureProgress').style.display = 'block';
            }
            
            // Incrementar progreso
            captureProgress += 2;
            document.getElementById('captureFill').style.width = Math.min(captureProgress, 100) + '%';
            
            if (captureProgress >= 100) {
                captureZone(zone);
            }
        } else if (capturingZone && capturingZone.id === zone.id) {
            // Salió de la zona
            capturingZone = null;
            captureProgress = 0;
            document.getElementById('captureProgress').style.display = 'none';
            closeZoneInfo();
        }
    });
}

// Capturar zona
function captureZone(zone) {
    zone.owner = currentUser;
    zone.kmRun = totalDistance.toFixed(2);
    myZones.push(zone);
    saveZones();
    
    // Actualizar visual
    if (zone.polygon) {
        map.removeLayer(zone.polygon);
    }
    
    const polygon = L.polygon(zone.coordinates, {
        className: 'my-zone-style',
        color: '#00ff87',
        fillColor: '#00ff87',
        fillOpacity: 0.25,
        weight: 3
    }).addTo(map);
    
    polygon.on('click', () => showZoneInfo(zone));
    zone.polygon = polygon;
    
    showZoneNotification('¡Zona capturada! ⚔️');
    
    capturingZone = null;
    captureProgress = 0;
    closeZoneInfo();
};

// Variable para watchId
let watchId = null;

// Iniciar carrera
startBtn.addEventListener('click', () => {
    // Intentar GPS real primero (sin mensaje molesto)
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition((position) => {
            currentLat = position.coords.latitude;
            currentLng = position.coords.longitude;
            startRun();
            
            // GPS funcionando correctamente
            console.log('✅ GPS activado - Usando ubicación real');
            showZoneNotification('✅ GPS activado - Ubicación real', true, 2000);
            
            // Seguir ubicación GPS
            watchId = navigator.geolocation.watchPosition((pos) => {
                const newLat = pos.coords.latitude;
                const newLng = pos.coords.longitude;
                
                if (isRunning && !isPaused) {
                    if (coordinates.length > 0) {
                        const lastCoord = coordinates[coordinates.length - 1];
                        const distance = calculateDistance(lastCoord[0], lastCoord[1], newLat, newLng);
                        totalDistance += distance;
                    }
                    
                    currentLat = newLat;
                    currentLng = newLng;
                    coordinates.push([newLat, newLng]);
                    currentZoneCoords.push([newLat, newLng]);
                    polyline.setLatLngs(coordinates);
                    marker.setLatLng([newLat, newLng]);
                    map.setView([newLat, newLng]);
                    
                    // Actualizar polígono temporal
                    if (currentZoneCoords.length >= 3) {
                        if (currentZonePolygon) {
                            map.removeLayer(currentZonePolygon);
                        }
                        
                        currentZonePolygon = L.polygon(currentZoneCoords, {
                            color: '#00d4ff',
                            fillColor: '#00d4ff',
                            fillOpacity: 0.15,
                            weight: 3,
                            dashArray: '10, 5',
                            className: 'creating-zone'
                        }).addTo(map);
                    }
                    
                    // Verificar cierre de circuito
                    if (currentZoneCoords.length >= 8) {
                        const startPoint = currentZoneCoords[0];
                        const distFromStart = calculateDistance(
                            startPoint[0], startPoint[1],
                            currentLat, currentLng
                        ) * 1000;
                        
                        if (distFromStart < 100 && distFromStart >= 40) {
                            showZoneNotification('🎯 ' + Math.round(distFromStart) + 'm del inicio');
                        }
                        
                        if (distFromStart < 40) {
                            console.log('¡Cerrando circuito! Distancia:', Math.round(distFromStart) + 'm');
                            createZoneAutomatically();
                        }
                    }
                    
                    // Verificar captura de zonas
                    checkZoneCapture();
                    
                    updateStats();
                }
            }, {
                enableHighAccuracy: true,
                maximumAge: 0
            });
        }, (error) => {
            // Si falla GPS, usar modo demo
            console.log('GPS no disponible, usando modo demo');
            
            // Mostrar controles demo
            const demoControls = document.querySelector('.demo-controls');
            if (demoControls) {
                demoControls.style.display = 'block';
            }
            
            // Mensaje simple
            showZoneNotification('🕹️ Modo Demo\n\nUsa las flechas para moverte', true, 3000);
            
            startRun();
        }, {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        });
    } else {
        // Sin GPS, mostrar controles demo
        console.log('Navegador sin GPS - Usando modo demo');
        const demoControls = document.querySelector('.demo-controls');
        if (demoControls) {
            demoControls.style.display = 'block';
        }
        showZoneNotification('🕹️ Modo Demo\n\nUsa las flechas para moverte', true, 3000);
        startRun();
    }
});

function startRun() {
    console.log('Iniciando carrera...');
    
    if (!map) {
        console.log('Inicializando mapa...');
        initMap(currentLat, currentLng);
    }
    
    isRunning = true;
    isPaused = false;
    startTime = Date.now();
    totalDistance = 0;
    zonesCreated = 0;
    pausedTime = 0;
    coordinates = [[currentLat, currentLng]];
    currentZoneCoords = [[currentLat, currentLng]];
    
    console.log('Posición inicial:', currentLat, currentLng);
    
    // Esperar a que el mapa esté listo
    setTimeout(() => {
        // Crear marcador de inicio con círculo verde brillante
        if (startMarker) {
            map.removeLayer(startMarker);
        }
        
        // Crear un círculo verde usando circle en lugar de circleMarker
        startMarker = L.circle([currentLat, currentLng], {
            radius: 15,
            fillColor: '#00ff87',
            color: '#fff',
            weight: 4,
            opacity: 1,
            fillOpacity: 0.8
        }).addTo(map);
        
        console.log('Marcador verde inicial creado en:', currentLat, currentLng);
        
        showZoneNotification('¡Corre en circuito! Vuelve al punto verde para crear tu zona', true);
    }, 100);
    
    startBtn.style.display = 'none';
    pauseBtn.style.display = 'flex';
    stopBtn.style.display = 'flex';
    
    timerInterval = setInterval(() => {
        elapsedTime = Date.now() - startTime - pausedTime;
        updateStats();
    }, 100);
}

// Pausar
pauseBtn.addEventListener('click', () => {
    isPaused = true;
    const pauseStart = Date.now();
    clearInterval(timerInterval);
    
    pauseBtn.style.display = 'none';
    resumeBtn.style.display = 'flex';
    
    resumeBtn.onclick = () => {
        isPaused = false;
        pausedTime += Date.now() - pauseStart;
        
        timerInterval = setInterval(() => {
            elapsedTime = Date.now() - startTime - pausedTime;
            updateStats();
        }, 100);
        
        resumeBtn.style.display = 'none';
        pauseBtn.style.display = 'flex';
    };
});

// Detener
stopBtn.addEventListener('click', () => {
    isRunning = false;
    clearInterval(timerInterval);
    
    if (typeof watchId !== 'undefined') {
        navigator.geolocation.clearWatch(watchId);
    }
    
    showSummary();
    
    startBtn.style.display = 'flex';
    pauseBtn.style.display = 'none';
    resumeBtn.style.display = 'none';
    stopBtn.style.display = 'none';
});

// Mostrar resumen
function showSummary() {
    summaryModal.classList.add('show');
    
    document.getElementById('summaryDistance').textContent = totalDistance.toFixed(2);
    document.getElementById('summaryDuration').textContent = durationEl.textContent;
    document.getElementById('summaryPace').textContent = paceEl.textContent;
    
    // Calcular calorías
    const calories = Math.floor(totalDistance * 60);
    document.getElementById('summaryCalories').textContent = calories;
    
    // Velocidad media
    if (elapsedTime > 0) {
        const hours = elapsedTime / 3600000;
        const speed = totalDistance / hours;
        document.getElementById('summarySpeed').textContent = speed.toFixed(1) + ' km/h';
    }
    
    // Crear mapa de resumen
    setTimeout(() => {
        if (summaryMap) {
            summaryMap.remove();
        }
        
        summaryMap = L.map('summaryMap', {
            zoomControl: false,
            attributionControl: false,
            dragging: false,
            scrollWheelZoom: false
        });
        
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(summaryMap);
        
        if (coordinates.length > 0) {
            const summaryPolyline = L.polyline(coordinates, {
                color: '#00ff87',
                weight: 4,
                opacity: 0.9
            }).addTo(summaryMap);
            
            summaryMap.fitBounds(summaryPolyline.getBounds(), { padding: [30, 30] });
        }
    }, 100);
}

window.closeSummary = function() {
    summaryModal.classList.remove('show');
    
    // Guardar actividad
    if (totalDistance > 0) {
        const calories = Math.floor(totalDistance * 60);
        const activity = {
            distance: totalDistance,
            duration: Math.floor(elapsedTime / 1000),
            pace: paceEl.textContent,
            calories: calories,
            speed: totalDistance / (elapsedTime / 3600000)
        };
        
        // Guardar en localStorage
        const saved = localStorage.getItem('adidasRunningData');
        const data = saved ? JSON.parse(saved) : { activities: [] };
        
        data.activities.push({
            date: new Date().toISOString(),
            ...activity
        });
        
        localStorage.setItem('adidasRunningData', JSON.stringify(data));
    }
    
    // Volver al home
    window.location.href = 'adidas-app.html';
};


// Toggle menu (placeholder)
window.toggleMenu = function() {
    alert('Menú: Configuración de carrera');
};
