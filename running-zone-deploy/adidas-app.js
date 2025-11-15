// Variables globales
let activities = [];
let currentScreen = 'home';

// Cargar datos del localStorage
function loadData() {
    const saved = localStorage.getItem('adidasRunningData');
    if (saved) {
        const data = JSON.parse(saved);
        activities = data.activities || [];
        updateHomeStats();
        renderActivities();
    }
}

// Guardar datos
function saveData() {
    localStorage.setItem('adidasRunningData', JSON.stringify({
        activities: activities
    }));
}

// Cambiar de pantalla
window.showScreen = function(screen) {
    // Ocultar todas las pantallas
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    
    // Mostrar la pantalla seleccionada
    const screenMap = {
        'home': 'homeScreen',
        'zones': 'zonesScreen',
        'progress': 'progressScreen',
        'training': 'trainingScreen',
        'profile': 'profileScreen'
    };
    
    document.getElementById(screenMap[screen]).classList.add('active');
    
    // Actualizar navegación
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    if (event && event.currentTarget) {
        event.currentTarget.classList.add('active');
    }
    
    currentScreen = screen;
    
    // Actualizar datos según la pantalla
    if (screen === 'zones') {
        updateZonesScreen();
    } else if (screen === 'progress') {
        updateProgressScreen();
    } else if (screen === 'profile') {
        updateProfileScreen();
    }
};

// Actualizar estadísticas de la semana
function updateHomeStats() {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    const weekActivities = activities.filter(a => new Date(a.date) >= weekAgo);
    
    const totalDistance = weekActivities.reduce((sum, a) => sum + a.distance, 0);
    const totalDuration = weekActivities.reduce((sum, a) => sum + a.duration, 0);
    const totalCalories = weekActivities.reduce((sum, a) => sum + a.calories, 0);
    
    document.getElementById('weekActivities').textContent = weekActivities.length;
    document.getElementById('weekDistance').textContent = totalDistance.toFixed(1);
    
    const hours = Math.floor(totalDuration / 3600);
    const minutes = Math.floor((totalDuration % 3600) / 60);
    document.getElementById('weekDuration').textContent = `${hours}:${String(minutes).padStart(2, '0')}`;
    
    document.getElementById('weekCalories').textContent = totalCalories;
}

// Renderizar lista de actividades
function renderActivities() {
    const listEl = document.getElementById('activityList');
    
    if (activities.length === 0) {
        listEl.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">🏃‍♂️</div>
                <p>No hay actividades aún</p>
                <p class="empty-subtitle">¡Comienza tu primera carrera!</p>
            </div>
        `;
        return;
    }
    
    listEl.innerHTML = activities.slice().reverse().map(activity => {
        const date = new Date(activity.date);
        const dateStr = date.toLocaleDateString('es-ES', { 
            day: 'numeric', 
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
        });
        
        const hours = Math.floor(activity.duration / 3600);
        const minutes = Math.floor((activity.duration % 3600) / 60);
        const seconds = activity.duration % 60;
        const durationStr = hours > 0 
            ? `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
            : `${minutes}:${String(seconds).padStart(2, '0')}`;
        
        return `
            <div class="activity-card">
                <div class="activity-header">
                    <div class="activity-type">🏃 Carrera</div>
                    <div class="activity-date">${dateStr}</div>
                </div>
                <div class="activity-stats">
                    <div>
                        <div class="activity-stat-label">Distancia</div>
                        <div class="activity-stat-value">${activity.distance.toFixed(2)} km</div>
                    </div>
                    <div>
                        <div class="activity-stat-label">Duración</div>
                        <div class="activity-stat-value">${durationStr}</div>
                    </div>
                    <div>
                        <div class="activity-stat-label">Ritmo</div>
                        <div class="activity-stat-value">${activity.pace}</div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Iniciar actividad (ir a la pantalla de carrera)
window.startActivity = function() {
    window.location.href = 'adidas-running.html';
};

// Agregar actividad (llamado desde adidas-running.html)
window.addActivity = function(activity) {
    activities.push({
        date: new Date().toISOString(),
        distance: activity.distance,
        duration: activity.duration,
        pace: activity.pace,
        calories: activity.calories,
        speed: activity.speed
    });
    
    saveData();
    updateHomeStats();
    renderActivities();
};

// Inicializar
loadData();

// Actualizar todas las pantallas al cargar
updateHomeStats();
updateProgressScreen();
updateProfileScreen();

// Simular algunas actividades de ejemplo (solo para demo)
if (activities.length === 0) {
    // Puedes descomentar esto para ver actividades de ejemplo
    /*
    activities = [
        {
            date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
            distance: 5.2,
            duration: 1800,
            pace: "5'46\"",
            calories: 312,
            speed: 10.4
        },
        {
            date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
            distance: 3.5,
            duration: 1200,
            pace: "5'43\"",
            calories: 210,
            speed: 10.5
        }
    ];
    saveData();
    updateHomeStats();
    renderActivities();
    */
}


// Funciones de zonas
window.viewZonesMap = function() {
    window.location.href = 'zones-map.html';
};

window.refreshZones = function() {
    updateZonesScreen();
};

function updateZonesScreen() {
    const saved = localStorage.getItem('zonesData');
    if (!saved) {
        document.getElementById('myZonesCount').textContent = '0';
        document.getElementById('capturedZones').textContent = '0';
        document.getElementById('zoneRank').textContent = '-';
        document.getElementById('myZonesList').innerHTML = '<div class="zone-empty">No has creado zonas aún</div>';
        document.getElementById('nearbyZonesList').innerHTML = '<div class="zone-empty">No hay zonas cercanas</div>';
        return;
    }
    
    const data = JSON.parse(saved);
    const allZones = data.zones || [];
    
    // ID del usuario actual
    const currentUserId = 'user_' + Math.random().toString(36).substr(2, 9);
    
    const myZones = allZones.filter(z => z.owner.name === 'Tú');
    const otherZones = allZones.filter(z => z.owner.name !== 'Tú');
    
    document.getElementById('myZonesCount').textContent = myZones.length;
    document.getElementById('capturedZones').textContent = myZones.filter(z => z.captured).length || 0;
    
    // Ranking (simulado)
    const totalUsers = new Set(allZones.map(z => z.owner.id)).size;
    const myRank = Math.max(1, totalUsers - myZones.length + 1);
    document.getElementById('zoneRank').textContent = myRank + '/' + totalUsers;
    
    // Renderizar mis zonas
    const myZonesList = document.getElementById('myZonesList');
    if (myZones.length === 0) {
        myZonesList.innerHTML = '<div class="zone-empty">No has creado zonas aún</div>';
    } else {
        myZonesList.innerHTML = myZones.map(zone => {
            const date = new Date(zone.createdAt);
            const daysAgo = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
            const dateStr = daysAgo === 0 ? 'Hoy' : `Hace ${daysAgo} días`;
            
            return `
                <div class="zone-card my-zone">
                    <div class="zone-color" style="background: linear-gradient(135deg, #00ff87, #00d4ff);">
                        🗺️
                    </div>
                    <div class="zone-info">
                        <div class="zone-owner">Mi zona</div>
                        <div class="zone-details">${Math.round(zone.area)} m² • ${dateStr}</div>
                    </div>
                </div>
            `;
        }).join('');
    }
    
    // Renderizar zonas cercanas
    const nearbyZonesList = document.getElementById('nearbyZonesList');
    if (otherZones.length === 0) {
        nearbyZonesList.innerHTML = '<div class="zone-empty">No hay zonas cercanas</div>';
    } else {
        nearbyZonesList.innerHTML = otherZones.slice(0, 5).map(zone => {
            return `
                <div class="zone-card enemy-zone">
                    <div class="zone-color" style="background: linear-gradient(135deg, #ff6b00, #ff3d00);">
                        ⚔️
                    </div>
                    <div class="zone-info">
                        <div class="zone-owner">${zone.owner.name}</div>
                        <div class="zone-details">${Math.round(zone.area)} m²</div>
                        <div class="zone-distance">~${Math.floor(Math.random() * 500 + 100)}m de distancia</div>
                    </div>
                    <button class="btn-capture" onclick="viewZonesMap()">Ver</button>
                </div>
            `;
        }).join('');
    }
}


// Actualizar pantalla de progreso
function updateProgressScreen() {
    const saved = localStorage.getItem('adidasRunningData');
    const zonesSaved = localStorage.getItem('zonesData');
    
    let totalDistance = 0;
    let totalDuration = 0;
    let totalCalories = 0;
    let activities = [];
    
    if (saved) {
        const data = JSON.parse(saved);
        activities = data.activities || [];
        
        totalDistance = activities.reduce((sum, a) => sum + a.distance, 0);
        totalDuration = activities.reduce((sum, a) => sum + a.duration, 0);
        totalCalories = activities.reduce((sum, a) => sum + a.calories, 0);
    }
    
    // Calcular ritmo promedio
    let avgPace = '0\'00"';
    if (totalDistance > 0 && totalDuration > 0) {
        const paceMinutes = (totalDuration / 60) / totalDistance;
        const paceMin = Math.floor(paceMinutes);
        const paceSec = Math.floor((paceMinutes - paceMin) * 60);
        avgPace = `${paceMin}'${String(paceSec).padStart(2, '0')}"`;
    }
    
    // Actualizar UI
    const progressItems = document.querySelectorAll('.progress-item');
    if (progressItems.length >= 4) {
        progressItems[0].querySelector('.progress-value').textContent = totalDistance.toFixed(1) + ' km';
        
        const hours = Math.floor(totalDuration / 3600);
        const minutes = Math.floor((totalDuration % 3600) / 60);
        progressItems[1].querySelector('.progress-value').textContent = `${hours}h ${minutes}min`;
        
        progressItems[2].querySelector('.progress-value').textContent = avgPace + ' /km';
        progressItems[3].querySelector('.progress-value').textContent = totalCalories + ' kcal';
    }
    
    // Contar zonas
    let myZonesCount = 0;
    if (zonesSaved) {
        const zonesData = JSON.parse(zonesSaved);
        const allZones = zonesData.zones || [];
        myZonesCount = allZones.filter(z => z.owner.name === 'Tú').length;
    }
    
    // Desbloquear logros
    unlockAchievements(activities, totalDistance, myZonesCount);
}

// Desbloquear logros
function unlockAchievements(activities, totalDistance, myZonesCount) {
    const achievementCards = document.querySelectorAll('.achievement-card');
    
    // Primera carrera
    if (activities.length >= 1 && achievementCards[0]) {
        achievementCards[0].classList.remove('locked');
    }
    
    // 5 km o 3 zonas
    if ((totalDistance >= 5 || myZonesCount >= 3) && achievementCards[1]) {
        achievementCards[1].classList.remove('locked');
    }
    
    // 10 km o 5 zonas
    if ((totalDistance >= 10 || myZonesCount >= 5) && achievementCards[2]) {
        achievementCards[2].classList.remove('locked');
    }
    
    // Racha 7 días (simplificado: 7 actividades o 10 zonas)
    if ((activities.length >= 7 || myZonesCount >= 10) && achievementCards[3]) {
        achievementCards[3].classList.remove('locked');
    }
}

// Actualizar pantalla de perfil
function updateProfileScreen() {
    const saved = localStorage.getItem('adidasRunningData');
    const zonesSaved = localStorage.getItem('zonesData');
    
    let activities = [];
    let totalDistance = 0;
    let totalDuration = 0;
    
    if (saved) {
        const data = JSON.parse(saved);
        activities = data.activities || [];
        totalDistance = activities.reduce((sum, a) => sum + a.distance, 0);
        totalDuration = activities.reduce((sum, a) => sum + a.duration, 0);
    }
    
    // Contar zonas
    let myZonesCount = 0;
    if (zonesSaved) {
        const zonesData = JSON.parse(zonesSaved);
        const allZones = zonesData.zones || [];
        myZonesCount = allZones.filter(z => z.owner.name === 'Tú').length;
    }
    
    // Actualizar stats del perfil
    const profileStats = document.querySelectorAll('.profile-stat');
    if (profileStats.length >= 3) {
        // Carreras + Zonas
        const totalActivities = activities.length + myZonesCount;
        profileStats[0].querySelector('.profile-stat-value').textContent = totalActivities;
        profileStats[0].querySelector('.profile-stat-label').textContent = 'Actividades';
        
        profileStats[1].querySelector('.profile-stat-value').textContent = totalDistance.toFixed(1) + ' km';
        
        const hours = Math.floor(totalDuration / 3600);
        profileStats[2].querySelector('.profile-stat-value').textContent = hours + 'h';
    }
}
