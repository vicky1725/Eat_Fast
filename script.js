// Variables globales para la versión básica
let selectedIngredients = [];

document.addEventListener('DOMContentLoaded', function() {
    console.log('Inicializando generador básico de recetas...');
    
    // Verificar que los datos estén disponibles
    if (typeof ingredients === 'undefined' || typeof recipes === 'undefined') {
        console.error('Los datos no están disponibles');
        return;
    }
    
    renderIngredients();
    setupEventListeners();
});

function renderIngredients() {
    const ingredientsGrid = document.getElementById('ingredientsGrid');
    if (!ingredientsGrid) return;
    
    ingredientsGrid.innerHTML = '';
    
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

function setupEventListeners() {
    // Selección de ingredientes
    document.querySelectorAll('.ingredient-card').forEach(card => {
        card.addEventListener('click', function() {
            const ingredientId = parseInt(this.dataset.id);
            toggleIngredientSelection(ingredientId, this);
            updateSearchButton();
        });
    });
    
    // Botón de búsqueda
    const searchBtn = document.getElementById('searchBtn');
    if (searchBtn) {
        searchBtn.addEventListener('click', function() {
            const matchingRecipes = searchRecipes();
            displayRecipes(matchingRecipes);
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
            const recipeCard = createRecipeCard(recipe);
            recipesContainer.appendChild(recipeCard);
        });
    }
    
    recipesSection.style.display = 'block';
    recipesSection.scrollIntoView({ behavior: 'smooth' });
}

function createRecipeCard(recipe) {
    const recipeCard = document.createElement('div');
    recipeCard.className = 'recipe-card';
    
    const ingredientNames = recipe.ingredients.map(id => {
        const ingredient = ingredients.find(ing => ing.id === id);
        return ingredient ? ingredient.name : '';
    }).filter(name => name !== '');
    
    recipeCard.innerHTML = `
        <div class="recipe-image" style="background-image: url('${recipe.image}')"></div>
        <div class="recipe-content">
            <h3 class="recipe-title">${recipe.name}</h3>
            <div class="recipe-difficulty ${getDifficultyClass(recipe.difficulty)}">
                Dificultad: ${getDifficultyText(recipe.difficulty)}
            </div>
            <p class="recipe-ingredients">Ingredientes: ${ingredientNames.join(', ')}</p>
            <p>${recipe.description}</p>
            <a href="login.html" class="recipe-link">Iniciar sesión para guardar</a>
        </div>
    `;
    
    return recipeCard;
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