// Funcionalidades del panel de administración
document.addEventListener('DOMContentLoaded', function() {
    // Verificar que el usuario es admin
    if (!checkAuth('admin')) return;
    
    // Configurar navegación por pestañas
    setupTabs();
    
    // Cargar datos del dashboard
    loadDashboardData();
    loadUsersTable();
    loadActivityTable();
    loadRecipesTable();
    
    // Configurar logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            auth.logout();
            window.location.href = 'index.html';
        });
    }
});

function setupTabs() {
    const navLinks = document.querySelectorAll('.nav-link');
    const tabContents = document.querySelectorAll('.tab-content');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Remover clase active de todos los enlaces y contenidos
            navLinks.forEach(l => l.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));
            
            // Agregar clase active al enlace clickeado
            this.classList.add('active');
            
            // Mostrar el contenido correspondiente
            const tabId = this.getAttribute('data-tab');
            document.getElementById(tabId).classList.add('active');
            
            // Recargar datos específicos de la pestaña si es necesario
            if (tabId === 'users') {
                loadUsersTable();
            } else if (tabId === 'activity') {
                loadActivityTable();
            } else if (tabId === 'recipes') {
                loadRecipesTable();
            }
        });
    });
}

function loadDashboardData() {
    const users = auth.getUsers();
    const activity = auth.getRecentActivity(5);
    const recipeStats = auth.getRecipeStats ? auth.getRecipeStats() : getBasicRecipeStats();
    
    // Actualizar estadísticas básicas
    document.getElementById('totalUsers').textContent = users.length;
    document.getElementById('activeUsers').textContent = users.filter(u => u.lastLogin).length;
    document.getElementById('todayActivity').textContent = auth.getTodayActivityCount();
    document.getElementById('newUsers').textContent = auth.getNewUsersCount(7);
    
    // Calcular recetas generadas (sumando el historial de todos los usuarios)
    const totalRecipes = users.reduce((total, user) => total + (user.history ? user.history.length : 0), 0);
    document.getElementById('totalRecipes').textContent = totalRecipes;
    
    // Actualizar tabla de actividad reciente
    const activityTable = document.getElementById('recentActivityTable').querySelector('tbody');
    activityTable.innerHTML = '';
    
    activity.forEach(item => {
        const user = auth.getUserById(item.userId);
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td>${user ? user.name : 'Usuario eliminado'}</td>
            <td>${getActionText(item.action)}</td>
            <td>${item.details}</td>
            <td>${formatDate(item.timestamp)}</td>
        `;
        
        activityTable.appendChild(row);
    });
    
    // Mostrar estadísticas avanzadas de recetas
    showRecipeStats(recipeStats);
}

// Función para mostrar estadísticas de recetas en el dashboard
function showRecipeStats(recipeStats) {
    const dashboard = document.getElementById('dashboard');
    
    // Remover estadísticas anteriores si existen
    const existingStats = document.getElementById('advancedRecipeStats');
    if (existingStats) {
        existingStats.remove();
    }
    
    const statsHtml = `
        <div id="advancedRecipeStats" style="margin-top: 2rem;">
            <h3>📊 Estadísticas Avanzadas de Recetas</h3>
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-number">${recipeStats.totalFavorites}</div>
                    <div class="stat-label">Total de Favoritos</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${recipeStats.totalRatings}</div>
                    <div class="stat-label">Total de Calificaciones</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${recipeStats.totalRecipes}</div>
                    <div class="stat-label">Recetas en Sistema</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${recipeStats.averageRating || '0.0'}</div>
                    <div class="stat-label">Rating Promedio</div>
                </div>
            </div>
            
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; margin-top: 2rem;">
                <div>
                    <h4>🏆 Recetas Más Populares</h4>
                    <div class="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Receta</th>
                                    <th>Vistas</th>
                                    <th>Favoritos</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${recipeStats.mostPopularRecipes.map(recipe => `
                                    <tr>
                                        <td><strong>${recipe.name}</strong></td>
                                        <td>${recipe.views || 0}</td>
                                        <td>${recipe.favorites || 0}</td>
                                    </tr>
                                `).join('')}
                                ${recipeStats.mostPopularRecipes.length === 0 ? 
                                    '<tr><td colspan="3">No hay datos de popularidad</td></tr>' : ''}
                            </tbody>
                        </table>
                    </div>
                </div>
                
                <div>
                    <h4>⭐ Recetas Mejor Calificadas</h4>
                    <div class="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Receta</th>
                                    <th>Rating</th>
                                    <th>Reseñas</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${recipeStats.bestRatedRecipes.map(recipe => `
                                    <tr>
                                        <td><strong>${recipe.name}</strong></td>
                                        <td>${recipe.avgRating || '0.0'} ⭐</td>
                                        <td>${recipe.reviewCount || 0}</td>
                                    </tr>
                                `).join('')}
                                ${recipeStats.bestRatedRecipes.length === 0 ? 
                                    '<tr><td colspan="3">No hay calificaciones</td></tr>' : ''}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    dashboard.insertAdjacentHTML('beforeend', statsHtml);
}

// Función de respaldo si getRecipeStats no existe en auth
function getBasicRecipeStats() {
    const users = auth.getUsers();
    const stats = {
        totalRecipes: recipes ? recipes.length : 0,
        totalFavorites: 0,
        totalRatings: 0,
        averageRating: '0.0',
        mostPopularRecipes: [],
        bestRatedRecipes: []
    };
    
    // Calcular favoritos totales
    stats.totalFavorites = users.reduce((total, user) => {
        return total + (user.favorites ? user.favorites.length : 0);
    }, 0);
    
    // Calcular ratings totales
    stats.totalRatings = users.reduce((total, user) => {
        return total + (user.ratings ? Object.keys(user.ratings).length : 0);
    }, 0);
    
    // Calcular recetas más populares (por vistas en historial)
    const recipeViews = {};
    const recipeFavorites = {};
    
    users.forEach(user => {
        // Contar vistas
        if (user.history) {
            user.history.forEach(historyItem => {
                const recipeId = historyItem.recipeId;
                recipeViews[recipeId] = (recipeViews[recipeId] || 0) + 1;
            });
        }
        
        // Contar favoritos
        if (user.favorites) {
            user.favorites.forEach(recipeId => {
                recipeFavorites[recipeId] = (recipeFavorites[recipeId] || 0) + 1;
            });
        }
    });
    
    stats.mostPopularRecipes = Object.entries(recipeViews)
        .map(([recipeId, views]) => {
            const recipe = recipes.find(r => r.id === parseInt(recipeId));
            return recipe ? { 
                ...recipe, 
                views,
                favorites: recipeFavorites[recipeId] || 0
            } : null;
        })
        .filter(recipe => recipe !== null)
        .sort((a, b) => b.views - a.views)
        .slice(0, 5);
    
    // Calcular recetas mejor calificadas
    if (auth.getRecipeAverageRating) {
        stats.bestRatedRecipes = recipes.map(recipe => {
            const avgRating = auth.getRecipeAverageRating(recipe.id);
            const reviewCount = auth.getRecipeReviewCount(recipe.id);
            return {
                ...recipe,
                avgRating: parseFloat(avgRating),
                reviewCount
            };
        }).filter(recipe => recipe.avgRating > 0)
          .sort((a, b) => b.avgRating - a.avgRating)
          .slice(0, 5);
        
        // Calcular rating promedio general
        const totalRating = stats.bestRatedRecipes.reduce((sum, recipe) => sum + recipe.avgRating, 0);
        stats.averageRating = stats.bestRatedRecipes.length > 0 ? 
            (totalRating / stats.bestRatedRecipes.length).toFixed(1) : '0.0';
    }
    
    return stats;
}

function loadUsersTable() {
    const users = auth.getUsers();
    const usersTable = document.getElementById('usersTable').querySelector('tbody');
    usersTable.innerHTML = '';
    
    users.forEach(user => {
        // Calcular estadísticas del usuario
        const recipesCount = user.history ? user.history.length : 0;
        const favoritesCount = user.favorites ? user.favorites.length : 0;
        const ratingsCount = user.ratings ? Object.keys(user.ratings).length : 0;
        
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td>
                <strong>${user.name}</strong>
                <br><small>Recetas: ${recipesCount} | Fav: ${favoritesCount} | Ratings: ${ratingsCount}</small>
            </td>
            <td>${user.email}</td>
            <td><span class="user-role ${user.role === 'admin' ? 'role-admin' : 'role-user'}">${user.role}</span></td>
            <td>${formatDate(user.createdAt)}</td>
            <td>${user.lastLogin ? formatDate(user.lastLogin) : 'Nunca'}</td>
            <td>
                <button class="search-btn" onclick="editUser('${user.id}')">Editar</button>
                ${user.role !== 'admin' ? `<button class="logout-btn" onclick="deleteUser('${user.id}')">Eliminar</button>` : ''}
                <button class="search-btn" onclick="viewUserStats('${user.id}')" style="margin-top: 5px;">Estadísticas</button>
            </td>
        `;
        
        usersTable.appendChild(row);
    });
}

function loadActivityTable() {
    const activity = auth.getUserActivity();
    const activityTable = document.getElementById('activityTable').querySelector('tbody');
    activityTable.innerHTML = '';
    
    // Mostrar solo las últimas 50 actividades
    const recentActivity = activity.slice(0, 50);
    
    recentActivity.forEach(item => {
        const user = auth.getUserById(item.userId);
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td>${user ? user.name : 'Usuario eliminado'}</td>
            <td>${getActionText(item.action)}</td>
            <td>${item.details}</td>
            <td>${formatDate(item.timestamp)}</td>
        `;
        
        activityTable.appendChild(row);
    });
}

function loadRecipesTable() {
    // Obtener estadísticas de uso de recetas
    const recipeStats = calculateRecipeStats();
    const recipesTable = document.getElementById('recipesTable').querySelector('tbody');
    recipesTable.innerHTML = '';
    
    if (recipeStats.length === 0) {
        recipesTable.innerHTML = '<tr><td colspan="6">No hay datos de recetas disponibles</td></tr>';
        return;
    }
    
    recipeStats.forEach(stat => {
        const row = document.createElement('tr');
        
        // Obtener estadísticas adicionales si están disponibles
        const avgRating = auth.getRecipeAverageRating ? auth.getRecipeAverageRating(stat.recipe.id) : 'N/A';
        const reviewCount = auth.getRecipeReviewCount ? auth.getRecipeReviewCount(stat.recipe.id) : 0;
        const favoriteCount = getRecipeFavoriteCount(stat.recipe.id);
        
        row.innerHTML = `
            <td>
                <strong>${stat.recipe.name}</strong>
                <br><small>Rating: ${avgRating} ⭐ | Reseñas: ${reviewCount} | Fav: ${favoriteCount}</small>
            </td>
            <td>${stat.recipe.ingredients ? stat.recipe.ingredients.length : 0} ingredientes</td>
            <td>${stat.recipe.difficulty || 'No especificada'}</td>
            <td>${stat.usageCount}</td>
            <td>${favoriteCount}</td>
            <td>
                <button class="search-btn" onclick="viewRecipeDetails(${stat.recipe.id})">Ver</button>
                <button class="logout-btn">Editar</button>
            </td>
        `;
        
        recipesTable.appendChild(row);
    });
}

// Función para contar favoritos de una receta
function getRecipeFavoriteCount(recipeId) {
    const users = auth.getUsers();
    return users.reduce((count, user) => {
        return count + (user.favorites && user.favorites.includes(recipeId) ? 1 : 0);
    }, 0);
}

function calculateRecipeStats() {
    const users = auth.getUsers();
    const recipeUsage = {};
    
    // Contar cuántas veces se ha usado cada receta
    users.forEach(user => {
        if (user.history) {
            user.history.forEach(historyItem => {
                if (!recipeUsage[historyItem.recipeId]) {
                    recipeUsage[historyItem.recipeId] = 0;
                }
                recipeUsage[historyItem.recipeId]++;
            });
        }
    });
    
    // Combinar con la información de las recetas si están disponibles
    if (typeof recipes === 'undefined') {
        return Object.keys(recipeUsage).map(recipeId => ({
            recipe: { 
                name: `Receta ${recipeId}`, 
                ingredients: [], 
                difficulty: 'unknown' 
            },
            usageCount: recipeUsage[recipeId]
        }));
    }
    
    return Object.keys(recipeUsage).map(recipeId => {
        const recipe = recipes.find(r => r.id === parseInt(recipeId));
        return {
            recipe: recipe || { 
                name: 'Receta desconocida', 
                ingredients: [], 
                difficulty: 'unknown' 
            },
            usageCount: recipeUsage[recipeId]
        };
    });
}

function getActionText(action) {
    const actions = {
        'register': 'Registro',
        'login': 'Inicio de sesión',
        'logout': 'Cierre de sesión',
        'login_failed': 'Intento fallido',
        'view_recipe': 'Vio receta',
        'add_favorite': 'Agregó a favoritos',
        'remove_favorite': 'Eliminó de favoritos',
        'rate_recipe': 'Calificó receta',
        'profile_update': 'Actualizó perfil',
        'password_change': 'Cambió contraseña',
        'clear_history': 'Limpio historial'
    };
    
    return actions[action] || action;
}

function formatDate(dateString) {
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('es-ES') + ' ' + date.toLocaleTimeString('es-ES');
    } catch (e) {
        return 'Fecha inválida';
    }
}

// ========== FUNCIONES GLOBALES MEJORADAS ==========

function editUser(userId) {
    const users = auth.getUsers();
    const user = users.find(u => u.id === userId);
    
    if (user) {
        const newName = prompt('Nuevo nombre:', user.name);
        if (newName && newName.trim() !== '' && newName !== user.name) {
            auth.updateUser(userId, { name: newName });
            loadUsersTable();
            loadDashboardData();
        }
        
        if (user.role !== 'admin') {
            const changeRole = confirm(`¿Cambiar rol de ${user.name} a admin?`);
            if (changeRole) {
                auth.updateUser(userId, { role: 'admin' });
                loadUsersTable();
                loadDashboardData();
            }
        }
    }
}

function deleteUser(userId) {
    if (confirm('¿Estás seguro de que quieres eliminar este usuario? Se perderán todos sus datos.')) {
        auth.users = auth.users.filter(user => user.id !== userId);
        auth.saveUsers();
        loadUsersTable();
        loadDashboardData();
    }
}

// Nueva función: Ver estadísticas detalladas del usuario
function viewUserStats(userId) {
    const user = auth.getUserById(userId);
    if (!user) return;
    
    const userStats = auth.getUserStats ? auth.getUserStats(userId) : {
        totalRecipes: user.history ? user.history.length : 0,
        totalFavorites: user.favorites ? user.favorites.length : 0,
        totalRatings: user.ratings ? Object.keys(user.ratings).length : 0,
        joinedDate: user.createdAt,
        lastLogin: user.lastLogin
    };
    
    const statsHtml = `
        <div style="padding: 20px; background: white; border-radius: 10px; margin: 10px 0;">
            <h3>📈 Estadísticas de ${user.name}</h3>
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-number">${userStats.totalRecipes}</div>
                    <div class="stat-label">Recetas Vistas</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${userStats.totalFavorites}</div>
                    <div class="stat-label">Favoritos</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${userStats.totalRatings}</div>
                    <div class="stat-label">Calificaciones</div>
                </div>
            </div>
            <p><strong>Miembro desde:</strong> ${formatDate(userStats.joinedDate)}</p>
            <p><strong>Último acceso:</strong> ${userStats.lastLogin ? formatDate(userStats.lastLogin) : 'Nunca'}</p>
        </div>
    `;
    
    // Mostrar en un alert o podrías crear un modal
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.5);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 1000;
    `;
    modal.innerHTML = `
        <div style="background: white; padding: 2rem; border-radius: 10px; max-width: 500px; width: 90%;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                <h3 style="margin: 0;">Estadísticas de ${user.name}</h3>
                <button onclick="this.closest('.modal-container').remove()" style="background: none; border: none; font-size: 1.5rem; cursor: pointer;">×</button>
            </div>
            ${statsHtml}
            <button onclick="this.closest('.modal-container').remove()" style="width: 100%; padding: 0.8rem; background: #4CAF50; color: white; border: none; border-radius: 5px; margin-top: 1rem; cursor: pointer;">Cerrar</button>
        </div>
    `;
    modal.className = 'modal-container';
    document.body.appendChild(modal);
}

// Nueva función: Ver detalles de receta
function viewRecipeDetails(recipeId) {
    const recipe = recipes.find(r => r.id === recipeId);
    if (!recipe) return;
    
    const avgRating = auth.getRecipeAverageRating ? auth.getRecipeAverageRating(recipeId) : 'N/A';
    const reviewCount = auth.getRecipeReviewCount ? auth.getRecipeReviewCount(recipeId) : 0;
    const favoriteCount = getRecipeFavoriteCount(recipeId);
    
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.5);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 1000;
    `;
    modal.innerHTML = `
        <div style="background: white; padding: 2rem; border-radius: 10px; max-width: 600px; width: 90%; max-height: 80vh; overflow-y: auto;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                <h3 style="margin: 0;">${recipe.name}</h3>
                <button onclick="this.closest('.modal-container').remove()" style="background: none; border: none; font-size: 1.5rem; cursor: pointer;">×</button>
            </div>
            
            <img src="${recipe.image}" alt="${recipe.name}" style="width: 100%; height: 200px; object-fit: cover; border-radius: 8px; margin-bottom: 1rem;">
            
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
                <div><strong>Dificultad:</strong> ${recipe.difficulty}</div>
                <div><strong>Tiempo:</strong> ${recipe.time}</div>
                <div><strong>Porciones:</strong> ${recipe.servings}</div>
                <div><strong>Rating:</strong> ${avgRating} ⭐ (${reviewCount} reseñas)</div>
                <div><strong>Favoritos:</strong> ${favoriteCount} usuarios</div>
            </div>
            
            <p><strong>Descripción:</strong> ${recipe.description}</p>
            
            <button onclick="this.closest('.modal-container').remove()" style="width: 100%; padding: 0.8rem; background: #4CAF50; color: white; border: none; border-radius: 5px; margin-top: 1rem; cursor: pointer;">Cerrar</button>
        </div>
    `;
    modal.className = 'modal-container';
    document.body.appendChild(modal);
}

// Hacer funciones disponibles globalmente
window.editUser = editUser;
window.deleteUser = deleteUser;
window.viewUserStats = viewUserStats;
window.viewRecipeDetails = viewRecipeDetails;