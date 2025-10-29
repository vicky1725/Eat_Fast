// Sistema de autenticación y gestión de usuarios
class AuthSystem {
    constructor() {
        this.users = JSON.parse(localStorage.getItem('recipeUsers')) || [];
        this.currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
        this.userActivity = JSON.parse(localStorage.getItem('userActivity')) || [];
        
        // Crear usuario admin por defecto si no existe
        if (!this.users.find(user => user.role === 'admin')) {
            this.users.push({
                id: this.generateId(),
                name: 'Administrador',
                email: 'admin@recetas.com',
                password: 'admin123',
                role: 'admin',
                createdAt: new Date().toISOString(),
                lastLogin: null,
                favorites: [],
                history: [],
                ratings: {}
            });
            this.saveUsers();
        }
    }
    
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }
    
    saveUsers() {
        localStorage.setItem('recipeUsers', JSON.stringify(this.users));
    }
    
    saveActivity() {
        localStorage.setItem('userActivity', JSON.stringify(this.userActivity));
    }
    
    register(name, email, password) {
        if (!this.isValidEmail(email)) {
            return { success: false, message: 'El formato del email no es válido' };
        }
        
        const normalizedEmail = email.toLowerCase().trim();
        if (this.users.find(user => user.email === normalizedEmail)) {
            return { success: false, message: 'El email ya está registrado' };
        }
        
        if (name.trim().length < 2) {
            return { success: false, message: 'El nombre debe tener al menos 2 caracteres' };
        }
        
        if (password.length < 6) {
            return { success: false, message: 'La contraseña debe tener al menos 6 caracteres' };
        }
        
        const newUser = {
            id: this.generateId(),
            name: name.trim(),
            email: normalizedEmail,
            password: password,
            role: 'user',
            createdAt: new Date().toISOString(),
            lastLogin: null,
            favorites: [],
            history: [],
            ratings: {}
        };
        
        this.users.push(newUser);
        this.saveUsers();
        this.logActivity(newUser.id, 'register', 'Usuario registrado en el sistema');
        
        return { 
            success: true, 
            message: '¡Cuenta creada exitosamente! Ya puedes iniciar sesión.' 
        };
    }
    
    login(email, password) {
        const normalizedEmail = email.toLowerCase().trim();
        const user = this.users.find(u => 
            u.email === normalizedEmail && u.password === password
        );
        
        if (user) {
            user.lastLogin = new Date().toISOString();
            this.currentUser = user;
            localStorage.setItem('currentUser', JSON.stringify(user));
            this.saveUsers();
            
            this.logActivity(user.id, 'login', 'Inicio de sesión exitoso');
            return { success: true, user: user };
        } else {
            this.logActivity('unknown', 'login_failed', `Intento fallido de login: ${email}`);
            return { 
                success: false, 
                message: 'Email o contraseña incorrectos. Verifica tus credenciales.' 
            };
        }
    }
    
    logout() {
        if (this.currentUser) {
            this.logActivity(this.currentUser.id, 'logout', 'Cierre de sesión');
        }
        this.currentUser = null;
        localStorage.removeItem('currentUser');
    }
    
    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }
    
    logActivity(userId, action, details) {
        const activity = {
            id: this.generateId(),
            userId: userId,
            action: action,
            details: details,
            timestamp: new Date().toISOString()
        };
        
        this.userActivity.unshift(activity);
        if (this.userActivity.length > 1000) {
            this.userActivity = this.userActivity.slice(0, 1000);
        }
        this.saveActivity();
    }
    
    getUserById(userId) {
        const user = this.users.find(u => u.id === userId);
        if (user) {
            const { password, ...userWithoutPassword } = user;
            return userWithoutPassword;
        }
        return null;
    }
    
    getUsers() {
        return this.users.map(user => {
            const { password, ...userWithoutPassword } = user;
            return userWithoutPassword;
        });
    }
    
    getRecentActivity(limit = 10) {
        return this.userActivity.slice(0, limit);
    }
    
    getUserActivity(userId = null) {
        if (userId) {
            return this.userActivity.filter(activity => activity.userId === userId);
        }
        return this.userActivity;
    }
    
    updateUser(userId, updates) {
        const userIndex = this.users.findIndex(user => user.id === userId);
        if (userIndex !== -1) {
            const safeUpdates = { ...updates };
            delete safeUpdates.id;
            delete safeUpdates.role;
            
            this.users[userIndex] = { ...this.users[userIndex], ...safeUpdates };
            this.saveUsers();
            
            if (this.currentUser && this.currentUser.id === userId) {
                this.currentUser = this.users[userIndex];
                localStorage.setItem('currentUser', JSON.stringify(this.currentUser));
            }
            
            this.logActivity(userId, 'profile_update', 'Perfil actualizado');
            return true;
        }
        return false;
    }
    
    changePassword(userId, currentPassword, newPassword) {
        const user = this.users.find(u => u.id === userId);
        if (user && user.password === currentPassword) {
            user.password = newPassword;
            this.saveUsers();
            this.logActivity(userId, 'password_change', 'Contraseña cambiada');
            return true;
        }
        return false;
    }

    verifyPassword(user, password) {
        return user && user.password === password;
    }
    
    // ========== SISTEMA DE FAVORITOS MEJORADO ==========
    
    addToFavorites(userId, recipeId) {
        console.log('=== AGREGANDO A FAVORITOS ===');
        console.log('Usuario:', userId);
        console.log('Receta:', recipeId);
        
        const user = this.users.find(u => u.id === userId);
        if (user) {
            // Asegurarse de que favorites existe y es un array
            if (!user.favorites) {
                user.favorites = [];
                console.log('✅ Array de favoritos inicializado');
            }
            
            // Convertir recipeId a número para consistencia
            const numericRecipeId = typeof recipeId === 'string' ? parseInt(recipeId) : recipeId;
            
            // Verificar si ya está en favoritos
            if (!user.favorites.includes(numericRecipeId)) {
                user.favorites.push(numericRecipeId);
                this.saveUsers();
                
                console.log('✅ Favorito agregado correctamente');
                console.log('Favoritos actuales:', user.favorites);
                
                this.logActivity(userId, 'add_favorite', `Agregó receta ${numericRecipeId} a favoritos`);
                return true;
            } else {
                console.log('⚠️ La receta ya está en favoritos');
                return false;
            }
        } else {
            console.log('❌ Usuario no encontrado');
            return false;
        }
    }
    
    removeFromFavorites(userId, recipeId) {
        console.log('=== QUITANDO DE FAVORITOS ===');
        console.log('Usuario:', userId);
        console.log('Receta:', recipeId);
        
        const user = this.users.find(u => u.id === userId);
        if (user && user.favorites) {
            // Convertir recipeId a número para consistencia
            const numericRecipeId = typeof recipeId === 'string' ? parseInt(recipeId) : recipeId;
            
            const initialLength = user.favorites.length;
            user.favorites = user.favorites.filter(id => id !== numericRecipeId);
            
            if (user.favorites.length !== initialLength) {
                this.saveUsers();
                
                console.log('✅ Favorito eliminado correctamente');
                console.log('Favoritos actuales:', user.favorites);
                
                this.logActivity(userId, 'remove_favorite', `Eliminó receta ${numericRecipeId} de favoritos`);
                return true;
            } else {
                console.log('⚠️ La receta no estaba en favoritos');
                return false;
            }
        }
        console.log('❌ Usuario no encontrado o sin favoritos');
        return false;
    }
    
    isRecipeInFavorites(userId, recipeId) {
        const user = this.users.find(u => u.id === userId);
        if (user && user.favorites) {
            const numericRecipeId = typeof recipeId === 'string' ? parseInt(recipeId) : recipeId;
            return user.favorites.includes(numericRecipeId);
        }
        return false;
    }
    
    // Método para debug: verificar estado de favoritos
    debugFavorites(userId) {
        const user = this.users.find(u => u.id === userId);
        if (user) {
            console.log('=== DEBUG FAVORITOS ===');
            console.log('Usuario:', user.name);
            console.log('Favoritos:', user.favorites);
            console.log('Tipo de favoritos:', typeof user.favorites);
            console.log('Es array:', Array.isArray(user.favorites));
            return user.favorites;
        }
        return null;
    }
    
    // ========== SISTEMA DE RATINGS ==========
    
    addRating(userId, recipeId, rating) {
        console.log('Agregando rating - Usuario:', userId, 'Receta:', recipeId, 'Rating:', rating);
        const user = this.users.find(u => u.id === userId);
        if (user) {
            // Inicializar sistema de ratings si no existe
            if (!user.ratings) {
                user.ratings = {};
            }
            user.ratings[recipeId] = rating;
            this.saveUsers();
            this.logActivity(userId, 'rate_recipe', `Calificó la receta ${recipeId} con ${rating} estrellas`);
            console.log('✅ Rating agregado correctamente');
            return true;
        }
        return false;
    }
    
    getUserRating(userId, recipeId) {
        const user = this.users.find(u => u.id === userId);
        if (user && user.ratings && user.ratings[recipeId]) {
            return user.ratings[recipeId];
        }
        return 0;
    }
    
    getRecipeAverageRating(recipeId) {
        let totalRating = 0;
        let ratingCount = 0;
        
        this.users.forEach(user => {
            if (user.ratings && user.ratings[recipeId]) {
                totalRating += user.ratings[recipeId];
                ratingCount++;
            }
        });
        
        return ratingCount > 0 ? (totalRating / ratingCount).toFixed(1) : 0;
    }
    
    getRecipeReviewCount(recipeId) {
        let count = 0;
        this.users.forEach(user => {
            if (user.ratings && user.ratings[recipeId]) {
                count++;
            }
        });
        return count;
    }
    
    // ========== SISTEMA DE HISTORIAL ==========
    
    addToHistory(userId, recipe, selectedIngredients = []) {
        const user = this.users.find(u => u.id === userId);
        if (user) {
            const historyItem = {
                recipeId: recipe.id,
                recipeName: recipe.name,
                ingredients: selectedIngredients,
                timestamp: new Date().toISOString()
            };
            
            if (!user.history) {
                user.history = [];
            }
            
            user.history.unshift(historyItem);
            if (user.history.length > 50) {
                user.history = user.history.slice(0, 50);
            }
            
            this.saveUsers();
            this.logActivity(userId, 'view_recipe', `Vio la receta: ${recipe.name}`);
            return true;
        }
        return false;
    }
    
    // ========== ESTADÍSTICAS ==========
    
    getTodayActivityCount() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return this.userActivity.filter(activity => 
            new Date(activity.timestamp) >= today
        ).length;
    }
    
    getNewUsersCount(days = 7) {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);
        
        return this.users.filter(user => 
            new Date(user.createdAt) > cutoffDate && user.role === 'user'
        ).length;
    }
    
    // ========== ESTADÍSTICAS DE RECETAS PARA ADMIN ==========
    
    getRecipeStats() {
        const stats = {
            totalRecipes: recipes ? recipes.length : 0,
            mostPopularRecipes: [],
            bestRatedRecipes: [],
            totalRatings: 0,
            totalFavorites: 0
        };
        
        if (!recipes) return stats;
        
        // Calcular favoritos totales
        stats.totalFavorites = this.users.reduce((total, user) => {
            return total + (user.favorites ? user.favorites.length : 0);
        }, 0);
        
        // Calcular ratings totales
        stats.totalRatings = this.users.reduce((total, user) => {
            return total + (user.ratings ? Object.keys(user.ratings).length : 0);
        }, 0);
        
        // Calcular recetas más populares (por vistas en historial)
        const recipeViews = {};
        this.users.forEach(user => {
            if (user.history) {
                user.history.forEach(historyItem => {
                    const recipeId = historyItem.recipeId;
                    recipeViews[recipeId] = (recipeViews[recipeId] || 0) + 1;
                });
            }
        });
        
        stats.mostPopularRecipes = Object.entries(recipeViews)
            .map(([recipeId, views]) => {
                const recipe = recipes.find(r => r.id === parseInt(recipeId));
                return recipe ? { ...recipe, views } : null;
            })
            .filter(recipe => recipe !== null)
            .sort((a, b) => b.views - a.views)
            .slice(0, 5);
        
        // Calcular recetas mejor calificadas
        stats.bestRatedRecipes = recipes.map(recipe => {
            const avgRating = this.getRecipeAverageRating(recipe.id);
            const reviewCount = this.getRecipeReviewCount(recipe.id);
            return {
                ...recipe,
                avgRating: parseFloat(avgRating),
                reviewCount
            };
        }).filter(recipe => recipe.avgRating > 0)
          .sort((a, b) => b.avgRating - a.avgRating)
          .slice(0, 5);
        
        return stats;
    }
    
    // ========== MÉTODOS ADICIONALES ==========
    
    getUserFavorites(userId) {
        const user = this.users.find(u => u.id === userId);
        return user && user.favorites ? user.favorites : [];
    }
    
    getUserHistory(userId) {
        const user = this.users.find(u => u.id === userId);
        return user && user.history ? user.history : [];
    }
    
    getUserRatings(userId) {
        const user = this.users.find(u => u.id === userId);
        return user && user.ratings ? user.ratings : {};
    }
    
    clearUserHistory(userId) {
        const user = this.users.find(u => u.id === userId);
        if (user) {
            user.history = [];
            this.saveUsers();
            this.logActivity(userId, 'clear_history', 'Historial de recetas limpiado');
            return true;
        }
        return false;
    }
    
    getUserStats(userId) {
        const user = this.users.find(u => u.id === userId);
        if (!user) return null;
        
        return {
            totalRecipes: user.history ? user.history.length : 0,
            totalFavorites: user.favorites ? user.favorites.length : 0,
            totalRatings: user.ratings ? Object.keys(user.ratings).length : 0,
            joinedDate: user.createdAt,
            lastLogin: user.lastLogin
        };
    }
}

// Inicializar el sistema de autenticación
const auth = new AuthSystem();

// Función para verificar autenticación
function checkAuth(requiredRole = null) {
    if (!auth.currentUser) {
        window.location.href = 'login.html';
        return false;
    }
    
    if (requiredRole && auth.currentUser.role !== requiredRole) {
        if (auth.currentUser.role === 'admin') {
            window.location.href = 'admin.html';
        } else {
            window.location.href = 'user-dashboard.html';
        }
        return false;
    }
    
    return true;
}

// Configuración global de logout
document.addEventListener('DOMContentLoaded', function() {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            auth.logout();
            window.location.href = 'index.html';
        });
    }
    
    // Verificar autenticación en páginas protegidas
    const currentPage = window.location.pathname.split('/').pop();
    const protectedPages = ['user-dashboard.html', 'admin.html'];
    
    if (protectedPages.includes(currentPage) && !auth.currentUser) {
        window.location.href = 'login.html';
    }
    
    if (currentPage === 'admin.html' && auth.currentUser && auth.currentUser.role !== 'admin') {
        alert('Acceso denegado. Solo los administradores pueden acceder a esta página.');
        window.location.href = 'user-dashboard.html';
    }
});
