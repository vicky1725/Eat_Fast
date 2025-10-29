// Funcionalidades del panel de usuario
let selectedIngredients = [];

document.addEventListener('DOMContentLoaded', function() {
    if (!checkAuth()) return;
    
    console.log('=== INICIANDO PANEL DE USUARIO ===');
    console.log('Usuario:', auth.currentUser);
    
    // Debug: verificar estado inicial de favoritos
    if (auth.debugFavorites) {
        auth.debugFavorites(auth.currentUser.id);
    }
    
    // Mostrar información del usuario
    document.getElementById('userWelcome').textContent = `Bienvenido, ${auth.currentUser.name}`;
    if (document.getElementById('profileName')) {
        document.getElementById('profileName').value = auth.currentUser.name;
        document.getElementById('profileEmail').value = auth.currentUser.email;
    }
    
    // Configurar navegación por pestañas
    setupUserTabs();
    
    // Cargar datos del usuario
    loadUserStats();
    loadRecentRecipes();
    loadHistoryTable();
    loadFavorites();
    
    // Configurar formulario de perfil
    setupProfileForm();
    
    // Configurar logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            auth.logout();
            window.location.href = 'index.html';
        });
    }
    
    // Integrar con el generador de recetas
    setupRecipeGenerator();
});

// ========== FUNCIONES DE NAVEGACIÓN ==========

function setupUserTabs() {
    const navLinks = document.querySelectorAll('.user-nav .nav-link');
    const tabContents = document.querySelectorAll('.user-content .tab-content');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            navLinks.forEach(l => l.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));
            
            this.classList.add('active');
            
            const tabId = this.getAttribute('data-tab');
            const targetTab = document.getElementById(tabId);
            if (targetTab) {
                targetTab.classList.add('active');
            }
            
            if (tabId === 'history') {
                loadHistoryTable();
            } else if (tabId === 'favorites') {
                loadFavorites();
            } else if (tabId === 'recipes') {
                setTimeout(() => {
                    selectedIngredients = [];
                    renderIngredients();
                    setupRecipeGeneratorEvents();
                    document.getElementById('recipesSection').style.display = 'none';
                }, 100);
            }
        });
    });
}

// ========== FUNCIONES DE PERFIL ==========

function setupProfileForm() {
    const profileForm = document.getElementById('profileForm');
    if (!profileForm) return;
    
    profileForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const name = document.getElementById('profileName').value;
        const email = document.getElementById('profileEmail').value;
        const currentPassword = document.getElementById('currentPassword')?.value || '';
        const newPassword = document.getElementById('newPassword')?.value || '';
        const confirmPassword = document.getElementById('confirmPassword')?.value || '';
        
        const updates = { name, email };
        
        if (newPassword) {
            if (newPassword !== confirmPassword) {
                showTempMessage('Las nuevas contraseñas no coinciden', 'error');
                return;
            }
            if (newPassword.length < 6) {
                showTempMessage('La nueva contraseña debe tener al menos 6 caracteres', 'error');
                return;
            }
            if (!currentPassword) {
                showTempMessage('Debes ingresar tu contraseña actual para cambiarla', 'error');
                return;
            }
            if (!auth.changePassword(auth.currentUser.id, currentPassword, newPassword)) {
                showTempMessage('La contraseña actual es incorrecta', 'error');
                return;
            }
        }
        
        if (auth.updateUser(auth.currentUser.id, updates)) {
            document.getElementById('userWelcome').textContent = `Bienvenido, ${name}`;
            showTempMessage('Perfil actualizado correctamente', 'success');
            
            if (document.getElementById('currentPassword')) {
                document.getElementById('currentPassword').value = '';
                document.getElementById('newPassword').value = '';
                document.getElementById('confirmPassword').value = '';
            }
        } else {
            showTempMessage('Error al actualizar el perfil', 'error');
        }
    });
}

// ========== FUNCIONES DE ESTADÍSTICAS ==========

function loadUserStats() {
    const user = auth.currentUser;
    
    const recipesCount = user.history ? user.history.length : 0;
    const recipesCountElement = document.getElementById('userRecipesCount');
    if (recipesCountElement) {
        recipesCountElement.textContent = recipesCount;
    }
    
    const favoritesCount = user.favorites ? user.favorites.length : 0;
    const favoritesCountElement = document.getElementById('userFavoritesCount');
    if (favoritesCountElement) {
        favoritesCountElement.textContent = favoritesCount;
    }
    
    const thisWeekCount = calculateThisWeekActivity();
    const thisWeekElement = document.getElementById('userThisWeek');
    if (thisWeekElement) {
        thisWeekElement.textContent = thisWeekCount;
    }
}

function calculateThisWeekActivity() {
    const user = auth.currentUser;
    if (!user.history) return 0;
    
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    return user.history.filter(historyItem => 
        new Date(historyItem.timestamp) > oneWeekAgo
    ).length;
}

// ========== FUNCIONES DE RECETAS RECIENTES ==========

function loadRecentRecipes() {
    const user = auth.currentUser;
    const recentRecipesContainer = document.getElementById('recentRecipes');
    if (!recentRecipesContainer) return;
    
    if (!user.history || user.history.length === 0) {
        recentRecipesContainer.innerHTML = '<p class="no-data">No hay recetas recientes.</p>';
        return;
    }
    
    const recentHistory = user.history.slice(0, 6);
    recentRecipesContainer.innerHTML = '';
    
    recentHistory.forEach(historyItem => {
        const recipe = getRecipeById(historyItem.recipeId);
        if (recipe) {
            const recipeCard = createRecipeCard(recipe, true);
            recentRecipesContainer.appendChild(recipeCard);
        }
    });
    
    setTimeout(setupRecipeCardEvents, 100);
}

// ========== FUNCIONES DE HISTORIAL ==========

function loadHistoryTable() {
    const user = auth.currentUser;
    const historyTable = document.getElementById('historyTable');
    if (!historyTable) return;
    
    const tbody = historyTable.querySelector('tbody');
    if (!tbody) return;
    
    if (!user.history || user.history.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="no-data">No hay historial de recetas.</td></tr>';
        return;
    }
    
    tbody.innerHTML = '';
    
    user.history.forEach(historyItem => {
        const recipe = getRecipeById(historyItem.recipeId);
        if (recipe) {
            const row = document.createElement('tr');
            
            const ingredientNames = historyItem.ingredients ? 
                getIngredientNames(historyItem.ingredients) : 
                getIngredientNames(recipe.ingredients);
            
            row.innerHTML = `
                <td>${recipe.name}</td>
                <td>${ingredientNames.join(', ')}</td>
                <td>${formatDate(historyItem.timestamp)}</td>
                <td>
                    <button class="search-btn" onclick="viewRecipeAgain(${recipe.id})">Ver</button>
                    <button class="logout-btn" onclick="removeFromHistory('${historyItem.timestamp}')">Eliminar</button>
                </td>
            `;
            
            tbody.appendChild(row);
        }
    });
}

// ========== FUNCIONES DE FAVORITOS CORREGIDAS ==========

function loadFavorites() {
    const user = auth.currentUser;
    const favoritesContainer = document.getElementById('favoriteRecipesContainer');
    if (!favoritesContainer) {
        console.error('❌ No se encontró el contenedor de favoritos');
        return;
    }
    
    console.log('=== CARGANDO FAVORITOS ===');
    console.log('Usuario:', user.name);
    console.log('Favoritos del usuario:', user.favorites);
    
    // Debug adicional
    if (auth.debugFavorites) {
        auth.debugFavorites(user.id);
    }
    
    if (!user.favorites || user.favorites.length === 0) {
        favoritesContainer.innerHTML = `
            <div class="no-data" style="text-align: center; padding: 2rem; color: #666;">
                <h3>No tienes recetas favoritas</h3>
                <p>Agrega algunas recetas a favoritos para verlas aquí.</p>
                <p>Ve a la pestaña "Generar Recetas" y haz clic en el corazón ❤️ de las recetas que te gusten.</p>
            </div>
        `;
        return;
    }
    
    favoritesContainer.innerHTML = '';
    let loadedRecipes = 0;
    
    user.favorites.forEach(recipeId => {
        console.log('Buscando receta con ID:', recipeId, 'Tipo:', typeof recipeId);
        const recipe = getRecipeById(recipeId);
        if (recipe) {
            console.log('✅ Receta encontrada:', recipe.name);
            const recipeCard = createRecipeCard(recipe, false);
            favoritesContainer.appendChild(recipeCard);
            loadedRecipes++;
        } else {
            console.log('❌ Receta no encontrada para ID:', recipeId);
            // Intentar con número si era string
            const numericId = typeof recipeId === 'string' ? parseInt(recipeId) : recipeId;
            const recipeAlt = getRecipeById(numericId);
            if (recipeAlt) {
                console.log('✅ Receta encontrada (conversión numérica):', recipeAlt.name);
                const recipeCard = createRecipeCard(recipeAlt, false);
                favoritesContainer.appendChild(recipeCard);
                loadedRecipes++;
            }
        }
    });
    
    console.log(`✅ Se cargaron ${loadedRecipes} de ${user.favorites.length} recetas favoritas`);
    
    if (loadedRecipes === 0) {
        favoritesContainer.innerHTML = `
            <div class="no-data" style="text-align: center; padding: 2rem; color: #666;">
                <h3>Error al cargar favoritos</h3>
                <p>Las recetas favoritas no se pudieron cargar. Esto puede deberse a un error en los datos.</p>
            </div>
        `;
    }
    
    setTimeout(setupRecipeCardEvents, 100);
}

// ========== FUNCIONES DE FAVORITOS MEJORADAS ==========

function addToFavorites(recipeId, buttonElement) {
    console.log('=== INICIANDO AGREGAR A FAVORITOS ===');
    console.log('Receta ID:', recipeId, 'Tipo:', typeof recipeId);
    console.log('Usuario actual:', auth.currentUser.id);
    
    // Convertir a número para consistencia
    const numericRecipeId = typeof recipeId === 'string' ? parseInt(recipeId) : recipeId;
    
    if (auth.addToFavorites(auth.currentUser.id, numericRecipeId)) {
        console.log('✅ Favorito agregado exitosamente en auth');
        
        // Actualizar UI inmediatamente
        if (buttonElement) {
            buttonElement.textContent = '💔 Quitar de Favoritos';
            buttonElement.className = 'logout-btn unfavorite-btn';
            buttonElement.setAttribute('data-recipe-id', numericRecipeId);
            
            // Re-asignar event listener
            buttonElement.onclick = function() {
                removeFromFavorites(numericRecipeId, this);
            };
        }
        
        showTempMessage('¡Receta agregada a favoritos!', 'success');
        
        // Actualizar estadísticas
        loadUserStats();
        
        // Recargar la sección de favoritos si está activa
        if (document.getElementById('favorites').classList.contains('active')) {
            console.log('Recargando sección de favoritos...');
            loadFavorites();
        }
        
        // Debug: verificar estado actual
        if (auth.debugFavorites) {
            auth.debugFavorites(auth.currentUser.id);
        }
        
    } else {
        console.log('❌ Error al agregar a favoritos');
        showTempMessage('Error al agregar a favoritos. La receta ya podría estar en favoritos.', 'error');
    }
}

function removeFromFavorites(recipeId, buttonElement) {
    console.log('=== INICIANDO QUITAR DE FAVORITOS ===');
    console.log('Receta ID:', recipeId, 'Tipo:', typeof recipeId);
    console.log('Usuario actual:', auth.currentUser.id);
    
    // Convertir a número para consistencia
    const numericRecipeId = typeof recipeId === 'string' ? parseInt(recipeId) : recipeId;
    
    if (auth.removeFromFavorites(auth.currentUser.id, numericRecipeId)) {
        console.log('✅ Favorito eliminado exitosamente en auth');
        
        // Actualizar UI inmediatamente
        if (buttonElement) {
            buttonElement.textContent = '❤️ Agregar a Favoritos';
            buttonElement.className = 'search-btn favorite-btn';
            buttonElement.setAttribute('data-recipe-id', numericRecipeId);
            
            // Re-asignar event listener
            buttonElement.onclick = function() {
                addToFavorites(numericRecipeId, this);
            };
        }
        
        showTempMessage('Receta eliminada de favoritos', 'success');
        
        // Actualizar estadísticas
        loadUserStats();
        
        // Si estamos en la pestaña de favoritos, remover la tarjeta visualmente
        if (document.getElementById('favorites').classList.contains('active')) {
            const recipeCard = document.querySelector(`.recipe-card[data-recipe-id="${numericRecipeId}"]`);
            if (recipeCard) {
                recipeCard.remove();
                console.log('✅ Tarjeta removida visualmente de favoritos');
            }
            
            // Recargar si no quedan favoritos
            if (document.querySelectorAll('#favoriteRecipesContainer .recipe-card').length === 0) {
                console.log('No quedan favoritos, recargando sección...');
                loadFavorites();
            }
        }
        
        // Debug: verificar estado actual
        if (auth.debugFavorites) {
            auth.debugFavorites(auth.currentUser.id);
        }
        
    } else {
        console.log('❌ Error al quitar de favoritos');
        showTempMessage('Error al quitar de favoritos. La receta no estaba en favoritos.', 'error');
    }
}

// ========== GENERADOR DE RECETAS ==========

function setupRecipeGenerator() {
    console.log('Inicializando generador de recetas...');
    
    selectedIngredients = [];
    renderIngredients();
    setupRecipeGeneratorEvents();
}

function renderIngredients() {
    const ingredientsGrid = document.getElementById('ingredientsGrid');
    if (!ingredientsGrid) return;
    
    ingredientsGrid.innerHTML = '';
    
    if (typeof ingredients === 'undefined') {
        ingredientsGrid.innerHTML = '<p class="no-data">Error: No se pueden cargar los ingredientes</p>';
        return;
    }
    
    ingredients.forEach(ingredient => {
        const ingredientCard = document.createElement('div');
        ingredientCard.className = 'ingredient-card';
        ingredientCard.dataset.id = ingredient.id;
        
        ingredientCard.innerHTML = `
            <div class="ingredient-icon">${ingredient.icon}</div>
            <div class="ingredient-name">${ingredient.name}</div>
        `;
        
        ingredientsGrid.appendChild(ingredientCard);
    });
}

function setupRecipeGeneratorEvents() {
    const ingredientCards = document.querySelectorAll('.ingredient-card');
    ingredientCards.forEach(card => {
        card.addEventListener('click', function() {
            const ingredientId = parseInt(this.dataset.id);
            toggleIngredientSelection(ingredientId, this);
            updateSearchButton();
        });
    });
    
    const searchBtn = document.getElementById('searchBtn');
    if (searchBtn) {
        searchBtn.addEventListener('click', function() {
            const matchingRecipes = searchRecipes();
            displayRecipes(matchingRecipes);
            
            if (auth.currentUser && matchingRecipes.length > 0) {
                matchingRecipes.forEach(recipe => {
                    auth.addToHistory(auth.currentUser.id, recipe, selectedIngredients);
                });
                
                loadUserStats();
                loadRecentRecipes();
                loadHistoryTable();
            }
        });
    }
}

function toggleIngredientSelection(ingredientId, element) {
    const index = selectedIngredients.indexOf(ingredientId);
    
    if (index === -1) {
        selectedIngredients.push(ingredientId);
        element.classList.add('selected');
    } else {
        selectedIngredients.splice(index, 1);
        element.classList.remove('selected');
    }
}

function updateSearchButton() {
    const searchBtn = document.getElementById('searchBtn');
    if (searchBtn) {
        searchBtn.disabled = selectedIngredients.length === 0;
    }
}

function searchRecipes() {
    if (typeof recipes === 'undefined') return [];
    
    return recipes.filter(recipe => {
        return recipe.ingredients.some(ingredient => 
            selectedIngredients.includes(ingredient)
        );
    });
}

function displayRecipes(recipesToShow) {
    const recipesContainer = document.getElementById('recipesContainer');
    const recipesSection = document.getElementById('recipesSection');
    
    if (!recipesContainer || !recipesSection) return;
    
    recipesContainer.innerHTML = '';
    
    if (recipesToShow.length === 0) {
        recipesContainer.innerHTML = `
            <div class="no-results">
                <h3>No se encontraron recetas</h3>
                <p>Intenta seleccionar otros ingredientes</p>
            </div>
        `;
    } else {
        recipesToShow.forEach(recipe => {
            const recipeCard = createRecipeCard(recipe, false);
            recipesContainer.appendChild(recipeCard);
        });
        
        setTimeout(setupRecipeCardEvents, 100);
    }
    
    recipesSection.style.display = 'block';
    recipesSection.scrollIntoView({ behavior: 'smooth' });
}

// ========== FUNCIONES AUXILIARES MEJORADAS ==========

function getRecipeById(recipeId) {
    if (typeof recipes === 'undefined') {
        console.error('❌ La variable recipes no está definida');
        return null;
    }
    
    console.log('Buscando receta con ID:', recipeId, 'Tipo:', typeof recipeId);
    
    // Intentar diferentes formatos de ID
    let recipe = null;
    
    // Intentar como número
    const numericId = typeof recipeId === 'string' ? parseInt(recipeId) : recipeId;
    recipe = recipes.find(r => r.id === numericId);
    
    if (recipe) {
        console.log('✅ Receta encontrada (búsqueda numérica):', recipe.name);
        return recipe;
    }
    
    // Intentar como string
    recipe = recipes.find(r => r.id.toString() === recipeId.toString());
    if (recipe) {
        console.log('✅ Receta encontrada (búsqueda string):', recipe.name);
        return recipe;
    }
    
    console.log('❌ Receta no encontrada para ningún formato de ID:', recipeId);
    return null;
}

function getIngredientNames(ingredientIds) {
    if (typeof ingredients === 'undefined') return ['Ingredientes no disponibles'];
    
    return ingredientIds.map(id => {
        const ingredient = ingredients.find(ing => ing.id === id);
        return ingredient ? ingredient.name : '';
    }).filter(name => name !== '');
}

function createRecipeCard(recipe, isRecent) {
    const recipeCard = document.createElement('div');
    recipeCard.className = 'recipe-card';
    recipeCard.dataset.recipeId = recipe.id;
    
    const ingredientNames = getIngredientNames(recipe.ingredients);
    
    // Verificar si es favorito - método mejorado
    let isFavorite = false;
    if (auth.currentUser.favorites) {
        // Intentar diferentes formatos de comparación
        isFavorite = auth.currentUser.favorites.includes(recipe.id) || 
                    auth.currentUser.favorites.includes(recipe.id.toString());
    }
    
    const userRating = auth.getUserRating ? auth.getUserRating(auth.currentUser.id, recipe.id) : 0;
    
    console.log(`Creando tarjeta para "${recipe.name}":`, {
        id: recipe.id,
        esFavorito: isFavorite,
        favoritosUsuario: auth.currentUser.favorites
    });
    
    recipeCard.innerHTML = `
        <div class="recipe-image" style="background-image: url('${recipe.image}')"></div>
        <div class="recipe-content">
            <h3 class="recipe-title">${recipe.name}</h3>
            
            <div class="recipe-meta">
                <div class="recipe-difficulty ${getDifficultyClass(recipe.difficulty)}">
                    Dificultad: ${getDifficultyText(recipe.difficulty)}
                </div>
                <div class="recipe-time">⏱️ ${recipe.time}</div>
                <div class="recipe-servings">👥 ${recipe.servings} personas</div>
            </div>
            
            <div class="recipe-rating">
                <div class="star-rating" data-recipe-id="${recipe.id}">
                    ${generateInteractiveStarRating(userRating, recipe.id)}
                </div>
                <span class="rating-text">${recipe.rating} (${recipe.reviews} reseñas)</span>
            </div>
            
            <p class="recipe-ingredients"><strong>Ingredientes:</strong> ${ingredientNames.join(', ')}</p>
            <p class="recipe-description">${recipe.description}</p>
            
            <div class="recipe-actions">
                <button class="recipe-link view-recipe-btn" data-recipe-id="${recipe.id}">Ver Receta Completa</button>
                ${!isFavorite ? 
                    `<button class="search-btn favorite-btn" data-recipe-id="${recipe.id}">❤️ Agregar a Favoritos</button>` :
                    `<button class="logout-btn unfavorite-btn" data-recipe-id="${recipe.id}">💔 Quitar de Favoritos</button>`
                }
            </div>
        </div>
    `;
    
    return recipeCard;
}

// FUNCIÓN MEJORADA: Estrellas interactivas
function generateInteractiveStarRating(userRating, recipeId) {
    let starsHtml = '';
    
    for (let i = 1; i <= 5; i++) {
        if (userRating >= i) {
            starsHtml += `<span class="star active" data-rating="${i}" data-recipe-id="${recipeId}">⭐</span>`;
        } else {
            starsHtml += `<span class="star" data-rating="${i}" data-recipe-id="${recipeId}">☆</span>`;
        }
    }
    
    return starsHtml;
}

function setupRecipeCardEvents() {
    console.log('Configurando eventos de tarjetas...');
    
    // Botones "Agregar a Favoritos"
    document.querySelectorAll('.favorite-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const recipeId = this.getAttribute('data-recipe-id');
            console.log('Clic en Agregar Favorito - ID:', recipeId);
            addToFavorites(recipeId, this);
        });
    });
    
    // Botones "Quitar de Favoritos"
    document.querySelectorAll('.unfavorite-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const recipeId = this.getAttribute('data-recipe-id');
            console.log('Clic en Quitar Favorito - ID:', recipeId);
            removeFromFavorites(recipeId, this);
        });
    });
    
    // Botones "Ver Receta"
    document.querySelectorAll('.view-recipe-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const recipeId = parseInt(this.getAttribute('data-recipe-id'));
            viewRecipeDetails(recipeId);
        });
    });
    
    // Estrellas de rating
    document.querySelectorAll('.star').forEach(star => {
        star.addEventListener('click', function() {
            const recipeId = parseInt(this.getAttribute('data-recipe-id'));
            const rating = parseInt(this.getAttribute('data-rating'));
            rateRecipe(recipeId, rating, this);
        });
    });
}

// FUNCIÓN MEJORADA: Calificar receta
function rateRecipe(recipeId, rating, clickedStar) {
    console.log(`Calificando receta ${recipeId} con ${rating} estrellas`);
    
    if (auth.addRating(auth.currentUser.id, recipeId, rating)) {
        // Actualizar todas las estrellas del mismo grupo
        const starContainer = clickedStar.closest('.star-rating');
        const stars = starContainer.querySelectorAll('.star');
        
        stars.forEach((star, index) => {
            if (index < rating) {
                star.classList.add('active');
                star.textContent = '⭐';
            } else {
                star.classList.remove('active');
                star.textContent = '☆';
            }
        });
        
        showTempMessage(`¡Calificaste con ${rating} estrellas!`, 'success');
    } else {
        showTempMessage('Error al calificar la receta', 'error');
    }
}

function getDifficultyClass(difficulty) {
    switch(difficulty) {
        case 'easy': return 'difficulty-easy';
        case 'medium': return 'difficulty-medium';
        case 'hard': return 'difficulty-hard';
        default: return 'difficulty-easy';
    }
}

function getDifficultyText(difficulty) {
    switch(difficulty) {
        case 'easy': return 'Fácil';
        case 'medium': return 'Media';
        case 'hard': return 'Difícil';
        default: return 'Fácil';
    }
}

function formatDate(dateString) {
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('es-ES') + ' ' + date.toLocaleTimeString('es-ES');
    } catch (e) {
        return 'Fecha inválida';
    }
}

// ========== FUNCIONES GLOBALES ==========

function viewRecipeDetails(recipeId) {
    const recipe = getRecipeById(recipeId);
    if (!recipe) {
        showTempMessage('Receta no encontrada', 'error');
        return;
    }
    
    const ingredientNames = getIngredientNames(recipe.ingredients);
    const userRating = auth.getUserRating ? auth.getUserRating(auth.currentUser.id, recipe.id) : 0;
    
    // Crear modal con preparación paso a paso
    const modalHtml = `
        <div class="recipe-modal">
            <div class="recipe-modal-content">
                <div class="recipe-modal-header">
                    <h2>${recipe.name}</h2>
                    <button class="recipe-modal-close" onclick="closeRecipeModal()">×</button>
                </div>
                
                <img src="${recipe.image}" alt="${recipe.name}" class="recipe-modal-image">
                
                <div class="recipe-modal-meta">
                    <div class="recipe-difficulty ${getDifficultyClass(recipe.difficulty)}">
                        Dificultad: ${getDifficultyText(recipe.difficulty)}
                    </div>
                    <div class="recipe-time">⏱️ ${recipe.time}</div>
                    <div class="recipe-servings">👥 ${recipe.servings} personas</div>
                </div>
                
                <div class="recipe-modal-rating">
                    <h3>Tu Calificación:</h3>
                    <div class="star-rating" data-recipe-id="${recipe.id}">
                        ${generateInteractiveStarRating(userRating, recipe.id)}
                    </div>
                    <span class="rating-text">Rating promedio: ${recipe.rating} ⭐ (${recipe.reviews} reseñas)</span>
                </div>
                
                <div class="recipe-modal-ingredients">
                    <h3>📝 Ingredientes:</h3>
                    <ul>
                        ${ingredientNames.map(ingredient => `<li>${ingredient}</li>`).join('')}
                    </ul>
                </div>
                
                <div class="recipe-modal-preparation">
                    <h3>👩‍🍳 Preparación Paso a Paso:</h3>
                    <ol>
                        ${recipe.preparation.map((step, index) => 
                            `<li>${step}</li>`
                        ).join('')}
                    </ol>
                </div>
                
                <div class="recipe-modal-actions">
                    <button class="recipe-modal-close-btn" onclick="closeRecipeModal()">Cerrar</button>
                </div>
            </div>
        </div>
    `;
    
    const modal = document.createElement('div');
    modal.innerHTML = modalHtml;
    modal.id = 'recipeModal';
    document.body.appendChild(modal);
    
    // Configurar eventos en el modal
    setTimeout(() => {
        document.querySelectorAll('#recipeModal .star').forEach(star => {
            star.addEventListener('click', function() {
                const rating = parseInt(this.getAttribute('data-rating'));
                rateRecipe(recipe.id, rating, this);
            });
        });
    }, 100);
    
    // Registrar en el historial
    auth.addToHistory(auth.currentUser.id, recipe, selectedIngredients);
    loadUserStats();
    loadRecentRecipes();
    loadHistoryTable();
}

function closeRecipeModal() {
    const modal = document.getElementById('recipeModal');
    if (modal) {
        modal.remove();
    }
}

function viewRecipeAgain(recipeId) {
    viewRecipeDetails(recipeId);
}

function removeFromHistory(timestamp) {
    const user = auth.currentUser;
    if (user.history) {
        user.history = user.history.filter(item => item.timestamp !== timestamp);
        auth.saveUsers();
        loadHistoryTable();
        loadUserStats();
        loadRecentRecipes();
        showTempMessage('Receta eliminada del historial', 'success');
    }
}

// Función auxiliar para mostrar mensajes temporales
function showTempMessage(message, type) {
    // Remover mensajes existentes
    document.querySelectorAll('.temp-message').forEach(msg => msg.remove());
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `temp-message ${type}`;
    messageDiv.textContent = message;
    messageDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 2rem;
        background: ${type === 'success' ? '#4CAF50' : '#f44336'};
        color: white;
        border-radius: 5px;
        z-index: 1001;
        box-shadow: 0 4px 8px rgba(0,0,0,0.2);
        font-weight: bold;
    `;
    
    document.body.appendChild(messageDiv);
    
    setTimeout(() => {
        messageDiv.remove();
    }, 3000);
}

// Hacer las funciones disponibles globalmente
window.viewRecipeDetails = viewRecipeDetails;
window.closeRecipeModal = closeRecipeModal;
window.viewRecipeAgain = viewRecipeAgain;
window.addToFavorites = addToFavorites;
window.removeFromFavorites = removeFromFavorites;
window.removeFromHistory = removeFromHistory;
window.rateRecipe = rateRecipe;