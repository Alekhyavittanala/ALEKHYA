// Configuration - Replace 'ba93ebcb' with your actual OMDB API key
const OMDB_API_KEY = '7d5573fd'; // Get your free key from http://www.omdbapi.com/apikey.aspx
const API_BASE_URL = 'https://www.omdbapi.com/?apikey=' + OMDB_API_KEY;

// Global variables
let currentMovies = [];
let movieRatings = {};
let movieReviews = {};
let isLoading = false;

// Featured movies to display initially
const featuredMovies = [
    'The Shawshank Redemption', 'The Godfather', 'The Dark Knight', 
    'Pulp Fiction', 'Forrest Gump', 'Inception'
];

const recommendedMovies = [
    'Interstellar', 'The Prestige', 'Memento', 'Django Unchained'
];

// Initialize app - FIXED to prevent infinite loops
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded, initializing app...');
    loadStoredData();
    
    // Test API connection first
    testAPIConnection();
    
    // Add enter key functionality to search
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                searchMovies();
            }
        });
    }
    
    // Setup feedback form
    const feedbackForm = document.getElementById('feedbackForm');
    if (feedbackForm) {
        feedbackForm.addEventListener('submit', submitFeedback);
    }
    
    // Initialize navigation
    initializeNavigation();
    
    // Add notification styles
    addNotificationStyles();
});

// Welcome screen functionality - FIXED
function enterApp() {
    console.log('Entering app...');
    const welcomeScreen = document.getElementById('welcomeScreen');
    const appContainer = document.getElementById('appContainer');
    
    if (welcomeScreen) {
        welcomeScreen.classList.add('hidden');
    }
    
    setTimeout(() => {
        if (appContainer) {
            appContainer.classList.add('visible');
        }
        loadFeaturedMovies();
        loadRecommendedMovies();
    }, 1000);
}

// Test API connection
async function testAPIConnection() {
    console.log('Testing API connection...');
    try {
        const testResponse = await fetch(`${API_BASE_URL}&t=Titanic`);
        const testData = await testResponse.json();
        
        if (testData.Response === 'True') {
            console.log('✅ API connection successful!', testData);
        } else {
            console.error('❌ API Error:', testData.Error);
            if (testData.Error && testData.Error.includes('Invalid API key')) {
                showNotification('Invalid API key! Please get a free key from omdbapi.com', 'error');
            }
        }
    } catch (error) {
        console.error('❌ API connection failed:', error);
        showNotification('API connection failed. Check your internet connection.', 'error');
    }
}

// Load stored data from localStorage
function loadStoredData() {
    try {
        const storedRatings = localStorage.getItem('movieRatings');
        const storedReviews = localStorage.getItem('movieReviews');
        
        movieRatings = storedRatings ? JSON.parse(storedRatings) : {};
        movieReviews = storedReviews ? JSON.parse(storedReviews) : {};
        
        console.log('Loaded stored data:', { movieRatings, movieReviews });
    } catch (error) {
        console.error('Error loading stored data:', error);
        movieRatings = {};
        movieReviews = {};
    }
}

// Save data to localStorage
function saveToStorage() {
    try {
        localStorage.setItem('movieRatings', JSON.stringify(movieRatings));
        localStorage.setItem('movieReviews', JSON.stringify(movieReviews));
        console.log('Data saved to localStorage');
    } catch (error) {
        console.error('Error saving to localStorage:', error);
    }
}

// API call function with better error handling
async function fetchMovieData(title) {
    try {
        console.log(`Fetching data for: ${title}`);
        const response = await fetch(`${API_BASE_URL}&t=${encodeURIComponent(title)}&plot=full`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log(`API Response for ${title}:`, data);
        
        if (data.Response === 'True') {
            return data;
        } else {
            console.error(`API Error for ${title}:`, data.Error);
            return null;
        }
    } catch (error) {
        console.error(`Error fetching movie data for ${title}:`, error);
        return null;
    }
}

// Load featured movies - FIXED to prevent infinite loops
async function loadFeaturedMovies() {
    if (isLoading) {
        console.log('Already loading movies, skipping...');
        return;
    }
    
    isLoading = true;
    const moviesGrid = document.getElementById('moviesGrid');
    
    if (!moviesGrid) {
        console.error('Movies grid element not found');
        isLoading = false;
        return;
    }
    
    moviesGrid.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
    
    console.log('Loading featured movies...');
    
    try {
        const movies = [];
        
        // Load movies to avoid rate limiting and infinite loops
        for (let i = 0; i < featuredMovies.length; i++) {
            const movieData = await fetchMovieData(featuredMovies[i]);
            if (movieData) {
                movies.push(movieData);
            }
            
            // Add delay to prevent rate limiting
            if (i < featuredMovies.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 500));
            }
        }
        
        currentMovies = movies;
        console.log(`Loaded ${currentMovies.length} movies successfully`);
        
        if (currentMovies.length === 0) {
            moviesGrid.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; color: white; font-size: 1.2rem; padding: 2rem;">
                    <i class="fas fa-exclamation-triangle" style="font-size: 3rem; opacity: 0.5; display: block; margin-bottom: 1rem;"></i>
                    Unable to load movies. Please check your API key or internet connection.
                    <br><br>
                    <small>Make sure you have a valid OMDB API key in the JavaScript file.</small>
                </div>
            `;
        } else {
            displayMovies(currentMovies, 'moviesGrid');
        }
        
        const titleElement = document.getElementById('moviesTitle');
        if (titleElement) {
            titleElement.textContent = 'Featured Movies';
        }
        
    } catch (error) {
        console.error('Error loading featured movies:', error);
        moviesGrid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; color: white; padding: 2rem;">
                <i class="fas fa-exclamation-triangle" style="font-size: 3rem; opacity: 0.5; display: block; margin-bottom: 1rem;"></i>
                Error loading movies. Please try again later.
            </div>
        `;
    } finally {
        isLoading = false;
    }
}

// Load recommended movies - FIXED
async function loadRecommendedMovies() {
    console.log('Loading recommended movies...');
    
    try {
        const movies = [];
        
        // Load recommended movies
        for (let i = 0; i < recommendedMovies.length; i++) {
            const movieData = await fetchMovieData(recommendedMovies[i]);
            if (movieData) {
                movies.push(movieData);
            }
            
            // Add delay
            if (i < recommendedMovies.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 500));
            }
        }
        
        console.log(`Loaded ${movies.length} recommended movies`);
        displayMovies(movies, 'recommendedGrid');
        
    } catch (error) {
        console.error('Error loading recommended movies:', error);
        const recommendedGrid = document.getElementById('recommendedGrid');
        if (recommendedGrid) {
            recommendedGrid.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; color: white; padding: 1rem;">
                    <i class="fas fa-exclamation-triangle" style="font-size: 2rem; opacity: 0.5; display: block; margin-bottom: 1rem;"></i>
                    Unable to load recommended movies
                </div>
            `;
        }
    }
}

// Search movies - FIXED
async function searchMovies() {
    const searchInput = document.getElementById('searchInput');
    if (!searchInput) return;
    
    const searchTerm = searchInput.value.trim();
    if (!searchTerm) {
        loadFeaturedMovies();
        return;
    }
    
    if (isLoading) {
        console.log('Already loading, please wait...');
        return;
    }
    
    isLoading = true;
    const moviesGrid = document.getElementById('moviesGrid');
    
    if (!moviesGrid) {
        isLoading = false;
        return;
    }
    
    moviesGrid.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
    
    try {
        console.log(`Searching for: ${searchTerm}`);
        const response = await fetch(`${API_BASE_URL}&s=${encodeURIComponent(searchTerm)}`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Search results:', data);
        
        if (data.Response === 'True') {
            const movies = [];
            const searchResults = data.Search.slice(0, 4); // Limit to 4 results
            
            for (let i = 0; i < searchResults.length; i++) {
                const movieData = await fetchMovieData(searchResults[i].Title);
                if (movieData) {
                    movies.push(movieData);
                }
                
                // Add delay
                if (i < searchResults.length - 1) {
                    await new Promise(resolve => setTimeout(resolve, 500));
                }
            }
            
            currentMovies = movies;
            displayMovies(currentMovies, 'moviesGrid');
            
            const titleElement = document.getElementById('moviesTitle');
            if (titleElement) {
                titleElement.textContent = `Search Results for "${searchTerm}"`;
            }
            
        } else {
            console.error('Search error:', data.Error);
            moviesGrid.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; color: white; font-size: 1.2rem; padding: 2rem;">
                    <i class="fas fa-film" style="font-size: 3rem; opacity: 0.5; display: block; margin-bottom: 1rem;"></i>
                    No movies found for "${searchTerm}"
                    <br><br>
                    <small>Try searching with different keywords or check the spelling.</small>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error searching movies:', error);
        moviesGrid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; color: white; padding: 2rem;">
                <i class="fas fa-exclamation-triangle" style="font-size: 3rem; opacity: 0.5; display: block; margin-bottom: 1rem;"></i>
                Error searching movies. Please check your internet connection and try again.
            </div>
        `;
    } finally {
        isLoading = false;
    }
}

// Display movies in grid
function displayMovies(movies, containerId) {
    const container = document.getElementById(containerId);
    
    if (!container) {
        console.error(`Container ${containerId} not found`);
        return;
    }
    
    if (movies.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; color: white; padding: 2rem;">
                <i class="fas fa-film" style="font-size: 3rem; opacity: 0.5; display: block; margin-bottom: 1rem;"></i>
                No movies to display
            </div>
        `;
        return;
    }
    
    container.innerHTML = movies.map(movie => createMovieCard(movie)).join('');
}

// Create movie card HTML with better fallbacks
function createMovieCard(movie) {
    if (!movie || !movie.imdbID) {
        console.error('Invalid movie data:', movie);
        return '';
    }
    
    const movieId = movie.imdbID;
    const userRating = movieRatings[movieId] || 0;
    const reviews = movieReviews[movieId] || [];
    const averageRating = reviews.length > 0 
        ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)
        : 'No ratings yet';
    
    // Better poster URL handling
    let posterUrl = 'https://via.placeholder.com/300x400/667eea/ffffff?text=No+Poster+Available';
    if (movie.Poster && movie.Poster !== 'N/A' && movie.Poster !== '') {
        posterUrl = movie.Poster;
    }
    
    // Handle missing data gracefully
    const title = movie.Title || 'Unknown Title';
    const year = movie.Year || 'Unknown';
    const genre = movie.Genre || 'Unknown Genre';
    const plot = movie.Plot || 'Plot information not available.';
    
    return `
        <div class="movie-card" data-movie-id="${movieId}">
            <img src="${posterUrl}" alt="${title}" class="movie-poster" 
                 onerror="this.src='https://via.placeholder.com/300x400/667eea/ffffff?text=Poster+Not+Available'">
            <div class="movie-info">
                <h3 class="movie-title">${title}</h3>
                <p class="movie-year">${year} • ${genre}</p>
                <p class="movie-plot">${plot}</p>
                
                <div class="rating-section">
                    <div class="rating-display" id="rating-display-${movieId}">
                        <strong>Average Rating:</strong> ${averageRating} 
                        ${averageRating !== 'No ratings yet' ? '⭐' : ''}
                        <br>
                        <strong>Total Reviews:</strong> ${reviews.length}
                        <br>
                        <strong>IMDB Rating:</strong> ${movie.imdbRating || 'N/A'} ⭐
                    </div>
                    
                    <div class="stars-container" data-movie-id="${movieId}">
                        ${createStarRating(movieId, userRating)}
                    </div>
                    <div id="user-rating-${movieId}" style="font-size: 0.9rem; color: #666; margin-bottom: 1rem;">
                        Your Rating: ${userRating > 0 ? userRating + ' ⭐' : 'Not rated'}
                    </div>
                </div>
                
                <div class="review-form">
                    <textarea class="review-textarea" id="review-${movieId}" 
                        placeholder="Write your review here..." rows="3"></textarea>
                    <button class="submit-review-btn" onclick="submitReview('${movieId}')">
                        <i class="fas fa-paper-plane"></i> Submit Review
                    </button>
                </div>
                
                <div class="reviews-list" id="reviews-${movieId}">
                    ${reviews.map(review => `
                        <div class="review-item">
                            <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                                <strong>Rating: ${review.rating} ⭐</strong>
                                <small>${new Date(review.date).toLocaleDateString()}</small>
                            </div>
                            <div>${review.text}</div>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;
}

// Create star rating system - FIXED
function createStarRating(movieId, currentRating) {
    let starsHtml = '';
    for (let i = 1; i <= 5; i++) {
        starsHtml += `
            <span class="star ${i <= currentRating ? 'active' : ''}" 
                  data-rating="${i}" 
                  data-movie-id="${movieId}"
                  onclick="setRating('${movieId}', ${i})"
                  style="cursor: pointer;">
                ★
            </span>
        `;
    }
    return starsHtml;
}

// Set movie rating - FIXED
function setRating(movieId, rating) {
    if (!movieId || !rating) {
        console.error('Invalid movie ID or rating');
        return;
    }
    
    console.log(`Setting rating ${rating} for movie ${movieId}`);
    
    movieRatings[movieId] = rating;
    saveToStorage();
    
    // Update stars display - FIXED selector
    const starsContainer = document.querySelector(`[data-movie-id="${movieId}"] .stars-container`);
    if (starsContainer) {
        const stars = starsContainer.querySelectorAll('.star');
        stars.forEach((star, index) => {
            if (index + 1 <= rating) {
                star.classList.add('active');
            } else {
                star.classList.remove('active');
            }
        });
    }
    
    // Update the user rating display
    const userRatingDisplay = document.getElementById(`user-rating-${movieId}`);
    if (userRatingDisplay) {
        userRatingDisplay.textContent = `Your Rating: ${rating} ⭐`;
    }
    
    // Show rating feedback
    showNotification(`Rated ${rating} stars!`);
}

// Submit review - FIXED
function submitReview(movieId) {
    if (!movieId) {
        console.error('Invalid movie ID');
        return;
    }
    
    const reviewTextarea = document.getElementById(`review-${movieId}`);
    if (!reviewTextarea) {
        console.error('Review textarea not found');
        return;
    }
    
    const reviewText = reviewTextarea.value.trim();
    
    if (!reviewText) {
        showNotification('Please write a review before submitting.', 'error');
        return;
    }
    
    const userRating = movieRatings[movieId];
    if (!userRating) {
        showNotification('Please rate the movie before submitting a review.', 'error');
        return;
    }
    
    // Initialize reviews array if it doesn't exist
    if (!movieReviews[movieId]) {
        movieReviews[movieId] = [];
    }
    
    // Add new review
    const newReview = {
        text: reviewText,
        rating: userRating,
        date: new Date().toISOString()
    };
    
    movieReviews[movieId].push(newReview);
    saveToStorage();
    
    // Clear the textarea
    reviewTextarea.value = '';
    
    // Update reviews display
    const reviewsList = document.getElementById(`reviews-${movieId}`);
    if (reviewsList) {
        const reviewHtml = `
            <div class="review-item">
                <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                    <strong>Rating: ${newReview.rating} ⭐</strong>
                    <small>${new Date(newReview.date).toLocaleDateString()}</small>
                </div>
                <div>${newReview.text}</div>
            </div>
        `;
        reviewsList.insertAdjacentHTML('afterbegin', reviewHtml);
    }
    
    // Update average rating display
    updateAverageRating(movieId);
    
    showNotification('Review submitted successfully!');
}

// Update average rating display
function updateAverageRating(movieId) {
    const reviews = movieReviews[movieId] || [];
    const averageRating = reviews.length > 0 
        ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)
        : 'No ratings yet';
    
    const ratingDisplay = document.getElementById(`rating-display-${movieId}`);
    if (ratingDisplay) {
        ratingDisplay.innerHTML = `
            <strong>Average Rating:</strong> ${averageRating} 
            ${averageRating !== 'No ratings yet' ? '⭐' : ''}
            <br>
            <strong>Total Reviews:</strong> ${reviews.length}
            <br>
            <strong>IMDB Rating:</strong> N/A ⭐
        `;
    }
}

// Feedback modal functions
function openFeedbackModal() {
    const modal = document.getElementById('feedbackModal');
    if (modal) {
        modal.classList.add('active');
    }
}

function closeFeedbackModal() {
    const modal = document.getElementById('feedbackModal');
    if (modal) {
        modal.classList.remove('active');
    }
    
    const form = document.getElementById('feedbackForm');
    if (form) {
        form.reset();
    }
}

// Submit feedback
function submitFeedback(e) {
    e.preventDefault();
    
    const formData = {
        name: document.getElementById('feedbackName')?.value || '',
        email: document.getElementById('feedbackEmail')?.value || '',
        category: document.getElementById('feedbackCategory')?.value || '',
        message: document.getElementById('feedbackMessage')?.value || '',
        timestamp: new Date().toISOString()
    };
    
    try {
        // Store feedback in localStorage
        const existingFeedback = JSON.parse(localStorage.getItem('userFeedback') || '[]');
        existingFeedback.push(formData);
        localStorage.setItem('userFeedback', JSON.stringify(existingFeedback));
        
        showNotification('Thank you for your feedback!');
        closeFeedbackModal();
    } catch (error) {
        console.error('Error saving feedback:', error);
        showNotification('Error saving feedback. Please try again.', 'error');
    }
}

// Notification system
function showNotification(message, type = 'success') {
    // Remove any existing notifications
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(notification => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    });
    
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? 'linear-gradient(45deg, #28a745, #20c997)' : 'linear-gradient(45deg, #dc3545, #fd7e14)'};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 25px;
        box-shadow: 0 8px 25px rgba(0,0,0,0.2);
        z-index: 1001;
        animation: slideInRight 0.3s ease-out;
        max-width: 300px;
        word-wrap: break-word;
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    `;
    
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
        ${message}
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        if (notification.parentNode) {
            notification.style.animation = 'slideOutRight 0.3s ease-out';
            setTimeout(() => {
                if (notification.parentNode) {
                    document.body.removeChild(notification);
                }
            }, 300);
        }
    }, 3000);
}

// Navigation functionality
function initializeNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Remove active class from all links
            navLinks.forEach(l => l.classList.remove('active'));
            
            // Add active class to clicked link
            this.classList.add('active');
            
            // Handle navigation
            const href = this.getAttribute('href');
            if (href === '#home') {
                loadFeaturedMovies();
                const titleElement = document.getElementById('moviesTitle');
                if (titleElement) {
                    titleElement.textContent = 'Featured Movies';
                }
                const searchInput = document.getElementById('searchInput');
                if (searchInput) {
                    searchInput.value = '';
                }
            } else if (href === '#movies') {
                loadFeaturedMovies();
            } else if (href === '#recommended') {
                const recommendedSection = document.getElementById('recommendedSection');
                if (recommendedSection) {
                    recommendedSection.scrollIntoView({ behavior: 'smooth' });
                }
            }
        });
    });
}

// Close modal when clicking outside
window.addEventListener('click', function(e) {
    const modal = document.getElementById('feedbackModal');
    if (modal && e.target === modal) {
        closeFeedbackModal();
    }
});

// Add CSS animations for notifications
function addNotificationStyles() {
    if (document.querySelector('#notification-styles')) {
        return; // Already added
    }
    
    const style = document.createElement('style');
    style.id = 'notification-styles';
    style.textContent = `
        @keyframes slideInRight {
            0% {
                opacity: 0;
                transform: translateX(100px);
            }
            100% {
                opacity: 1;
                transform: translateX(0);
            }
        }
        
        @keyframes slideOutRight {
            0% {
                opacity: 1;
                transform: translateX(0);
            }
            100% {
                opacity: 0;
                transform: translateX(100px);
            }
        }
    `;
    document.head.appendChild(style);
}