// URL de base de l'API locale OCMovies
const API_BASE_URL = "http://localhost:8000/api/v1/titles/";

// Image de secours intégrée (génère un encadré propre "Image indisponible")
const FALLBACK_IMAGE = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='450' fill='%231a1a1a'><rect width='100%' height='100%'/><text x='50%' y='50%' fill='%23ffffff' font-family='Arial, sans-serif' font-size='16' text-anchor='middle' dominant-baseline='middle'>Image indisponible</text></svg>";

// --- 1. CHARGEMENT DU MEILLEUR FILM (Hero) ---
async function loadBestMovie() {
    try {
        const response = await fetch(`${API_BASE_URL}?sort_by=-imdb_score`);
        const data = await response.json();
        const bestMovieSummary = data.results[0];

        const detailResponse = await fetch(`${API_BASE_URL}${bestMovieSummary.id}`);
        const bestMovie = await detailResponse.json();

        const container = document.querySelector('.section-featured');
        if (container) {
            container.innerHTML = `
                <h2>Meilleur film</h2>
                <article class="featured-card">
                    <img src="${bestMovie.image_url || ''}" alt="Affiche de ${bestMovie.title}" class="featured-cover" onerror="this.onerror=null; this.src='${FALLBACK_IMAGE}';">
                    <div class="featured-content">
                        <h3>${bestMovie.title}</h3>
                        <p class="summary">${bestMovie.description}</p>
                        <button class="btn-details" data-id="${bestMovie.id}">Détails</button>
                    </div>
                </article>
            `;

            const btn = container.querySelector('.btn-details');
            btn.addEventListener('click', () => openModal(bestMovie.id));
        }
    } catch (error) {
        console.error("Erreur lors du chargement du meilleur film :", error);
    }
}

// --- CHARGEMENT D'UNE CATÉGORIE DE FILMS (mis à jour avec le tri) ---
async function loadCategoryMovies(genre, containerId, limit = 6, sortBy = "title") {
    try {
        let url = `${API_BASE_URL}?sort_by=${sortBy}`;
        if (genre) {
            url += `&genre=${genre}`;
        }

        const response = await fetch(url);
        const data = await response.json();
        let movies = [...data.results];

        // Si on a besoin de plus de films et que l'API propose une page suivante
        if (movies.length < limit && data.next) {
            const responsePage2 = await fetch(data.next);
            const dataPage2 = await responsePage2.json();
            movies = movies.concat(dataPage2.results);
        }

        // On applique la limite finale souhaitée (ex: 6 films)
        movies = movies.slice(0, limit);

        const container = document.getElementById(containerId);
        if (!container) return;

        container.innerHTML = ""; // Vider le conteneur

        movies.forEach(movie => {
            const card = document.createElement('article');
            card.className = 'movie-card';
            
            card.innerHTML = `
                <img src="${movie.image_url || ''}" alt="${movie.title}" onerror="this.onerror=null; this.src='${FALLBACK_IMAGE}';">
                <div class="card-overlay">
                    <h4>${movie.title}</h4>
                    <button class="btn-details-small" data-id="${movie.id}">Détails</button>
                </div>
            `;
            container.appendChild(card);
        });

        // Association des écouteurs d'événements pour la modale sur chaque bouton généré
        container.querySelectorAll('.btn-details-small').forEach(btn => {
            btn.addEventListener('click', () => {
                const movieId = btn.getAttribute('data-id');
                openModal(movieId);
            });
        });

    } catch (error) {
        console.error(`Erreur lors du chargement des films :`, error);
    }
}

// --- 3. GESTION DU MENU DÉROULANT "AUTRES" ---
function setupDropdownCategory() {
    const select = document.getElementById('category-select');
    const containerId = 'custom-category-movies';

    if (!select) return;

    loadCategoryMovies(select.value, containerId);

    select.addEventListener('change', (event) => {
        const selectedGenre = event.target.value;
        loadCategoryMovies(selectedGenre, containerId);
    });
}

// --- 4. GESTION DE LA FENÊTRE MODALE (POPUP) ---
async function openModal(movieId) {
    try {
        const response = await fetch(`${API_BASE_URL}${movieId}`);
        const movie = await response.json();

        let modal = document.getElementById('movie-modal');
        if (!modal) {
            modal = document.createElement('dialog');
            modal.id = 'movie-modal';
            modal.className = 'modal';
            document.body.appendChild(modal);
        }

        modal.innerHTML = `
            <div class="modal-content">
                <button class="close-btn" id="close-modal">&times;</button>
                <div class="modal-header">
                    <img src="${movie.image_url || ''}" alt="${movie.title}" onerror="this.onerror=null; this.src='${FALLBACK_IMAGE}';">
                    <div class="modal-info">
                        <h2>${movie.title}</h2>
                        <p><strong>Genre :</strong> ${movie.genres.join(', ')}</p>
                        <p><strong>Date de sortie :</strong> ${movie.year}</p>
                        <p><strong>Classé (Rated) :</strong> ${movie.rated || 'Tous publics'}</p>
                        <p><strong>Score IMDb :</strong> ${movie.imdb_score}/10</p>
                        <p><strong>Réalisateur(s) :</strong> ${movie.directors.join(', ')}</p>
                    </div>
                </div>
                <div class="modal-body">
                    <p><strong>Acteurs :</strong> ${movie.actors.join(', ')}</p>
                    <p><strong>Durée :</strong> ${movie.duration} minutes</p>
                    <p><strong>Pays d'origine :</strong> ${movie.countries.join(', ')}</p>
                    <p><strong>Résultat au box-office :</strong> ${movie.worldwide_gross_income ? movie.worldwide_gross_income.toLocaleString() + ' $' : 'Inconnu'}</p>
                    <p class="modal-summary"><strong>Résumé :</strong><br>${movie.description}</p>
                </div>
            </div>
        `;

        modal.showModal();

        const closeBtn = document.getElementById('close-modal');
        closeBtn.addEventListener('click', () => modal.close());

        modal.addEventListener('click', (event) => {
            const rect = modal.getBoundingClientRect();
            if (
                event.clientX < rect.left ||
                event.clientX > rect.right ||
                event.clientY < rect.top ||
                event.clientY > rect.bottom
            ) {
                modal.close();
            }
        });

    } catch (error) {
        console.error("Erreur lors de la récupération des détails du film :", error);
    }
}

// --- INITIALISATION AU CHARGEMENT DE LA PAGE ---
document.addEventListener('DOMContentLoaded', () => {
    loadBestMovie();
    
    // Chargement des 6 films les mieux notés dans la grille dédiée (triés par score IMDB)
    loadCategoryMovies('', 'top-rated-movies-container', 6, '-imdb_score');
    
    // Autres catégories
    loadCategoryMovies('Mystery', 'mystery-category', 6);
    loadCategoryMovies('Sci-Fi', 'category-2', 6);
    setupDropdownCategory();
});