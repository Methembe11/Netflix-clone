// ============================================================
// Netflix Clone - script.js
// ============================================================
const API_KEY = "b04062fd4554b6d826c14197af16b00e";
const BASE_URL = "https://api.themoviedb.org/3";
const IMG_URL = "https://image.tmdb.org/t/p/original";
const IMG_W500 = "https://image.tmdb.org/t/p/w500";

const GENRE_MAP = {};
let favorites = JSON.parse(localStorage.getItem("netflix_favorites")) || [];
let profiles = JSON.parse(localStorage.getItem("netflix_profiles")) || [];
let activeProfileId = localStorage.getItem("netflix_active_profile") || null;
let currentFilter = "home";
let currentModalMovie = null;

// Profile avatars (Netflix-style color icons)
const AVATARS = [
    "https://upload.wikimedia.org/wikipedia/commons/0/0b/Netflix-avatar.png",
    "https://occ-0-1723-1722.1.nflxso.net/dnm/api/v6/K6hjPJd6cR6FpVELC5Pd6ovHRSk/AAAABbme8JMz4rEKFJhtzpOKWFJ_6qX-0y5wwWyYvBhWS0VKglaQtvxV1ntEypiisJ81i2klZhkXBYvBmQ9ISUu0qqWeywZBefJkukz.png?r=a41",
    "https://occ-0-1723-1722.1.nflxso.net/dnm/api/v6/K6hjPJd6cR6FpVELC5Pd6ovHRSk/AAAABejt_vQv8DVBdjaFSO3v7M3yVbMfSbDoy0g3A9t4BnPYwIPqEoYV8.png?r=e7e",
    "https://occ-0-1723-1722.1.nflxso.net/dnm/api/v6/K6hjPJd6cR6FpVELC5Pd6ovHRSk/AAAABXz2LMlk4bIt4E3I2M-UOJFMh87fKdBfGbn9bQ8s7g8e8G9X4b5.png?r=f1b",
    "https://occ-0-1723-1722.1.nflxso.net/dnm/api/v6/K6hjPJd6cR6FpVELC5Pd6ovHRSk/AAAABfXeY89HsSbZI9PQ2dC-E7R-7vB4Rk3H0aY7N9fX6c8V4bK2wL5mN.png?r=d4e",
    "https://occ-0-1723-1722.1.nflxso.net/dnm/api/v6/K6hjPJd6cR6FpVELC5Pd6ovHRSk/AAAABQqHQjB-L7R9V5mN3cK8xY2dF4gJ6hT0iU8oW7aS5bX3nK9mL1pQ.png?r=c2a"
];

// ============================================================
// DOM References
// ============================================================
const profileScreen = document.getElementById("profileScreen");
const profileList = document.getElementById("profileList");
const manageProfilesBtn = document.getElementById("manageProfilesBtn");
const appContainer = document.getElementById("appContainer");
const navProfileImg = document.getElementById("navProfileImg");

const navbar = document.querySelector(".navbar");
const hero = document.getElementById("hero");
const heroTitle = document.getElementById("heroTitle");
const heroDescription = document.getElementById("heroDescription");
const heroMeta = document.getElementById("heroMeta");
const heroPlayBtn = document.getElementById("heroPlayBtn");
const heroInfoBtn = document.getElementById("heroInfoBtn");

const searchBox = document.getElementById("searchBox");
const searchIcon = document.getElementById("searchIcon");
const searchInput = document.getElementById("searchInput");
const closeSearch = document.getElementById("closeSearch");
const searchResults = document.getElementById("searchResults");
const searchResultsPosters = document.getElementById("searchResultsPosters");

const modalOverlay = document.getElementById("modalOverlay");
const modalClose = document.getElementById("modalClose");
const modalBackdrop = document.getElementById("modalBackdrop");
const modalTitle = document.getElementById("modalTitle");
const modalDescription = document.getElementById("modalDescription");
const modalMatch = document.getElementById("modalMatch");
const modalYear = document.getElementById("modalYear");
const modalRating = document.getElementById("modalRating");
const modalDuration = document.getElementById("modalDuration");
const modalGenres = document.getElementById("modalGenres");
const modalCast = document.getElementById("modalCast");
const modalFavBtn = document.getElementById("modalFavBtn");
const modalPlayBtn = document.getElementById("modalPlayBtn");
const modalTrailerBtn = document.getElementById("modalTrailerBtn");

const trailerOverlay = document.getElementById("trailerOverlay");
const trailerClose = document.getElementById("trailerClose");
const trailerWrapper = document.getElementById("trailerWrapper");

const profileModalOverlay = document.getElementById("profileModalOverlay");
const profileModalTitle = document.getElementById("profileModalTitle");
const profileModalClose = document.getElementById("profileModalClose");
const profileAvatarPreview = document.getElementById("profileAvatarPreview");
const profileNameInput = document.getElementById("profileNameInput");
const avatarGrid = document.getElementById("avatarGrid");
const profileSaveBtn = document.getElementById("profileSaveBtn");
const profileCancelBtn = document.getElementById("profileCancelBtn");
const profileDeleteBtn = document.getElementById("profileDeleteBtn");

const myListBtn = document.getElementById("myListBtn");
const favoritesLink = document.getElementById("favoritesLink");
const manageProfilesLink = document.getElementById("manageProfilesLink");
const switchProfileLink = document.getElementById("switchProfileLink");
const favoritesSection = document.getElementById("favoritesSection");
const favoritesPosters = document.getElementById("favoritesPosters");
const emptyFavMsg = document.getElementById("emptyFavMsg");

const toast = document.getElementById("toast");

let editingProfileId = null;
let selectedAvatar = AVATARS[0];

// ============================================================
// API Fetch Helper
// ============================================================
async function fetchFromAPI(endpoint, bustCache = false) {
    try {
        const sep = endpoint.includes("?") ? "&" : "?";
        const cacheBust = bustCache ? `${sep}_=${Date.now()}` : "";
        const res = await fetch(`${BASE_URL}${endpoint}${cacheBust}`, {
            cache: bustCache ? "no-store" : "default",
        });
        if (!res.ok) throw new Error(`TMDB API error: ${res.status}`);
        return await res.json();
    } catch (err) {
        console.error("Fetch error:", err);
        return null;
    }
}

// ============================================================
// Load Genres
// ============================================================
async function loadGenres() {
    const movieData = await fetchFromAPI(`/genre/movie/list?api_key=${API_KEY}`);
    const tvData = await fetchFromAPI(`/genre/tv/list?api_key=${API_KEY}`);
    if (movieData?.genres) movieData.genres.forEach(g => { GENRE_MAP[g.id] = g.name; });
    if (tvData?.genres) tvData.genres.forEach(g => { GENRE_MAP[g.id] = g.name; });
}

// ============================================================
// NAVBAR SCROLL
// ============================================================
window.addEventListener("scroll", () => {
    navbar.classList.toggle("scrolled", window.scrollY > 60);
});

// ============================================================
// SEARCH
// ============================================================
searchIcon.addEventListener("click", () => {
    searchBox.classList.toggle("active");
    if (searchBox.classList.contains("active")) searchInput.focus();
});

closeSearch.addEventListener("click", () => {
    searchBox.classList.remove("active");
    searchInput.value = "";
    searchResults.style.display = "none";
});

let searchTimeout;
searchInput.addEventListener("input", () => {
    clearTimeout(searchTimeout);
    const query = searchInput.value.trim();
    if (query.length < 2) {
        searchResults.style.display = "none";
        return;
    }
    searchTimeout = setTimeout(() => searchMovies(query), 400);
});

async function searchMovies(query) {
    const data = await fetchFromAPI(
        `/search/multi?api_key=${API_KEY}&query=${encodeURIComponent(query)}&include_adult=false`
    );
    if (!data?.results) return;
    const filtered = data.results.filter(
        r => (r.media_type === "movie" || r.media_type === "tv") && r.backdrop_path
    );
    searchResults.style.display = filtered.length ? "block" : "none";
    searchResultsPosters.innerHTML = "";
    filtered.forEach(item => searchResultsPosters.appendChild(createPosterCard(item)));
}

// ============================================================
// HERO SECTION
// ============================================================
let heroMovie = null;
let heroMovies = [];
let heroIndex = 0;
let heroInterval = null;

async function loadHero() {
    const data = await fetchFromAPI(`/trending/movie/week?api_key=${API_KEY}`, true);
    if (!data?.results?.length) {
        heroTitle.textContent = "Welcome to Netflix";
        heroDescription.textContent = "Please add your TMDB API key in script.js to load content.";
        return;
    }

    // Keep all results that have a backdrop
    heroMovies = data.results.filter(m => m.backdrop_path);
    heroIndex = Math.floor(Math.random() * heroMovies.length);

    await setHeroMovie(heroIndex);

    // Auto-rotate every 30 seconds
    if (heroInterval) clearInterval(heroInterval);
    heroInterval = setInterval(() => {
        heroIndex = (heroIndex + 1) % heroMovies.length;
        setHeroMovie(heroIndex);
    }, 30000);
}

async function setHeroMovie(index) {
    const movie = heroMovies[index];
    if (!movie) return;

    const details = await fetchFromAPI(`/movie/${movie.id}?api_key=${API_KEY}&append_to_response=credits`);

    // Fade out, swap, fade in
    hero.classList.add("hero-fading");
    setTimeout(() => {
        heroMovie = { ...movie, media_type: "movie", _details: details };
        hero.style.backgroundImage = `url(${IMG_URL}${movie.backdrop_path})`;
        heroTitle.textContent = movie.title || movie.name;
        heroDescription.textContent = movie.overview || "No description available.";

        const year = (movie.release_date || "").split("-")[0];
        const match = Math.floor(Math.random() * 15) + 85;
        const maturity = details?.adult ? "18+" : "PG-13";
        const genres = (details?.genres || []).map(g => g.name).slice(0, 3).join(" &bull; ");

        heroMeta.innerHTML = `
            <span class="match">${match}% Match</span>
            <span>${year}</span>
            <span class="maturity">${maturity}</span>
            <span>${genres}</span>
        `;

        heroPlayBtn.onclick = () => playTrailer(movie.id, "movie");
        heroInfoBtn.onclick = () => openModal(heroMovie);

        hero.classList.remove("hero-fading");
    }, 400);
}

// ============================================================
// POSTER CARD
// ============================================================
function createPosterCard(item) {
    const card = document.createElement("div");
    card.classList.add("poster-card");

    const title = item.title || item.name || "Untitled";
    const year = (item.release_date || item.first_air_date || "").split("-")[0];
    const rating = item.vote_average ? item.vote_average.toFixed(1) : "N/A";
    const match = Math.floor(Math.random() * 15) + 85;
    const isFav = favorites.some(f => f.id === item.id);

    const imgSrc = item.backdrop_path || item.poster_path;

    if (imgSrc) {
        card.innerHTML = `
            <img src="${IMG_W500}${imgSrc}" alt="${title}" loading="lazy">
            <div class="card-info">
                <div class="card-title">${title}</div>
                <div class="card-meta">
                    <span class="match">${match}% Match</span>
                    <span>${year}</span>
                    <span class="rating">${rating}</span>
                </div>
                <div class="card-actions">
                    <button class="fav-btn ${isFav ? 'fav-active' : ''}" data-id="${item.id}" title="Favorite">
                        <i class="${isFav ? 'fas' : 'far'} fa-heart"></i>
                    </button>
                    <button class="info-btn" title="More Info">
                        <i class="fas fa-chevron-down"></i>
                    </button>
                </div>
            </div>
        `;
    } else {
        card.innerHTML = `
            <div class="no-poster">${title}</div>
            <div class="card-info">
                <div class="card-title">${title}</div>
                <div class="card-actions">
                    <button class="fav-btn ${isFav ? 'fav-active' : ''}" data-id="${item.id}">
                        <i class="${isFav ? 'fas' : 'far'} fa-heart"></i>
                    </button>
                    <button class="info-btn">
                        <i class="fas fa-chevron-down"></i>
                    </button>
                </div>
            </div>
        `;
    }

    const favBtn = card.querySelector(".fav-btn");
    favBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleFavorite(item, favBtn);
    });

    card.addEventListener("click", () => openModal(item));
    return card;
}

// ============================================================
// LOAD ROWS
// ============================================================
async function loadRow(containerId, endpoint) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
    const data = await fetchFromAPI(endpoint);
    if (!data?.results) {
        container.innerHTML = '<p style="color:#666;">Failed to load content.</p>';
        return;
    }
    container.innerHTML = "";
    data.results
        .filter(item => item.backdrop_path || item.poster_path)
        .forEach(item => container.appendChild(createPosterCard(item)));
}

async function loadAllRows() {
    const rows = [
        ["trendingPosters", `/trending/all/week?api_key=${API_KEY}`],
        ["tvPosters", `/tv/popular?api_key=${API_KEY}`],
        ["topRatedPosters", `/movie/top_rated?api_key=${API_KEY}`],
        ["actionPosters", `/discover/movie?api_key=${API_KEY}&with_genres=28&sort_by=popularity.desc`],
        ["comedyPosters", `/discover/movie?api_key=${API_KEY}&with_genres=35&sort_by=popularity.desc`],
        ["horrorPosters", `/discover/movie?api_key=${API_KEY}&with_genres=27&sort_by=popularity.desc`],
        ["romancePosters", `/discover/movie?api_key=${API_KEY}&with_genres=10749&sort_by=popularity.desc`],
        ["docPosters", `/discover/movie?api_key=${API_KEY}&with_genres=99&sort_by=popularity.desc`],
    ];
    for (const [id, ep] of rows) {
        loadRow(id, ep);
    }
}

// ============================================================
// NAVBAR FILTERING
// ============================================================
function applyFilter(filter) {
    currentFilter = filter;
    favoritesSection.style.display = "none";

    // Update active nav link
    document.querySelectorAll(".nav-links li").forEach(li => {
        li.classList.toggle("active", li.dataset.filter === filter);
    });

    // Show/hide rows based on filter
    document.querySelectorAll(".content-row").forEach(row => {
        const types = row.dataset.type || "";
        row.style.display = types.includes(filter) ? "block" : "none";
    });

    // Handle "mylist" filter
    if (filter === "mylist") {
        document.querySelectorAll(".content-row").forEach(r => r.style.display = "none");
        favoritesSection.style.display = "block";
        renderFavorites();
    }

    // Scroll to top
    window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".nav-links li").forEach(li => {
    li.addEventListener("click", (e) => {
        e.preventDefault();
        applyFilter(li.dataset.filter);
    });
});

// Logo click -> home
document.querySelector(".logo").addEventListener("click", () => applyFilter("home"));

// ============================================================
// TRAILER PLAYBACK
// ============================================================
async function playTrailer(id, mediaType) {
    const type = mediaType || "movie";
    const data = await fetchFromAPI(`/${type}/${id}/videos?api_key=${API_KEY}`);

    if (!data?.results?.length) {
        showToast("No trailer available for this title.");
        return;
    }

    // Find best trailer: prefer Trailer > Teaser > Video
    const videos = data.results;
    let video = videos.find(v => v.type === "Trailer" && v.site === "YouTube");
    if (!video) video = videos.find(v => v.type === "Teaser" && v.site === "YouTube");
    if (!video) video = videos.find(v => v.site === "YouTube");
    if (!video) video = videos[0];

    if (video.site === "YouTube") {
        trailerWrapper.innerHTML = `<iframe src="https://www.youtube.com/embed/${video.key}?autoplay=1&rel=0" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
    } else {
        trailerWrapper.innerHTML = `<div class="trailer-no-video">Video not available on YouTube.</div>`;
    }

    trailerOverlay.classList.add("active");
    document.body.style.overflow = "hidden";
}

function closeTrailer() {
    trailerOverlay.classList.remove("active");
    trailerWrapper.innerHTML = "";
    document.body.style.overflow = "";
}

trailerClose.addEventListener("click", closeTrailer);
trailerOverlay.addEventListener("click", (e) => {
    if (e.target === trailerOverlay) closeTrailer();
});

// ============================================================
// MOVIE MODAL
// ============================================================
async function openModal(item) {
    currentModalMovie = item;
    const type = item.media_type || "movie";

    const details = await fetchFromAPI(
        `/${type}/${item.id}?api_key=${API_KEY}&append_to_response=credits`
    );

    const title = item.title || item.name || "Untitled";
    const year = (item.release_date || item.first_air_date || "").split("-")[0];
    const rating = item.vote_average ? item.vote_average.toFixed(1) : "N/A";
    const match = Math.floor(Math.random() * 15) + 85;
    const runtime = details?.runtime
        ? `${details.runtime} min`
        : (details?.episode_run_time?.[0] ? `${details.episode_run_time[0]} min/ep` : "");
    const genres = (details?.genres || []).map(g => g.name).join(", ");
    const cast = details?.credits?.cast?.slice(0, 6).map(c => c.name).join(", ") || "N/A";
    const overview = item.overview || details?.overview || "No description available.";

    modalBackdrop.style.backgroundImage = `url(${IMG_URL}${item.backdrop_path || item.poster_path})`;
    modalTitle.textContent = title;
    modalMatch.textContent = `${match}% Match`;
    modalYear.textContent = year;
    modalRating.textContent = rating;
    modalDuration.textContent = runtime;
    modalDescription.textContent = overview;
    modalGenres.textContent = genres || "N/A";
    modalCast.textContent = cast;

    const isFav = favorites.some(f => f.id === item.id);
    modalFavBtn.innerHTML = `<i class="${isFav ? 'fas' : 'far'} fa-heart"></i>`;
    modalFavBtn.classList.toggle("active", isFav);

    modalPlayBtn.onclick = () => playTrailer(item.id, type);
    modalTrailerBtn.onclick = () => playTrailer(item.id, type);

    modalOverlay.classList.add("active");
    document.body.style.overflow = "hidden";
}

function closeModal() {
    modalOverlay.classList.remove("active");
    document.body.style.overflow = "";
    currentModalMovie = null;
}

modalClose.addEventListener("click", closeModal);
modalOverlay.addEventListener("click", (e) => {
    if (e.target === modalOverlay) closeModal();
});

modalPlayBtn.addEventListener("click", () => {
    if (currentModalMovie) {
        playTrailer(currentModalMovie.id, currentModalMovie.media_type || "movie");
    }
});

modalFavBtn.addEventListener("click", () => {
    if (!currentModalMovie) return;
    toggleFavorite(currentModalMovie, modalFavBtn, true);
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        if (trailerOverlay.classList.contains("active")) {
            closeTrailer();
        } else if (profileModalOverlay.classList.contains("active")) {
            closeProfileModal();
        } else if (modalOverlay.classList.contains("active")) {
            closeModal();
        }
    }
});

// ============================================================
// FAVORITES
// ============================================================
function toggleFavorite(item, btnElement, isModal = false) {
    const idx = favorites.findIndex(f => f.id === item.id);
    const title = item.title || item.name || "Untitled";

    if (idx > -1) {
        favorites.splice(idx, 1);
        showToast(`Removed "${title}" from favorites`);
        if (isModal) {
            modalFavBtn.innerHTML = '<i class="far fa-heart"></i>';
            modalFavBtn.classList.remove("active");
        } else {
            btnElement.classList.remove("fav-active");
            btnElement.innerHTML = '<i class="far fa-heart"></i>';
        }
    } else {
        favorites.push({
            id: item.id,
            title: item.title || item.name,
            name: item.name,
            backdrop_path: item.backdrop_path,
            poster_path: item.poster_path,
            overview: item.overview,
            release_date: item.release_date,
            first_air_date: item.first_air_date,
            vote_average: item.vote_average,
            media_type: item.media_type || "movie",
        });
        showToast(`Added "${title}" to favorites`);
        if (isModal) {
            modalFavBtn.innerHTML = '<i class="fas fa-heart"></i>';
            modalFavBtn.classList.add("active");
        } else {
            btnElement.classList.add("fav-active");
            btnElement.innerHTML = '<i class="fas fa-heart"></i>';
        }
    }

    localStorage.setItem("netflix_favorites", JSON.stringify(favorites));
    if (currentFilter === "mylist") renderFavorites();
}

function renderFavorites() {
    favoritesPosters.innerHTML = "";
    if (favorites.length === 0) {
        emptyFavMsg.style.display = "block";
        return;
    }
    emptyFavMsg.style.display = "none";
    favorites.forEach(item => favoritesPosters.appendChild(createPosterCard(item)));
}

myListBtn.addEventListener("click", (e) => {
    e.preventDefault();
    applyFilter("mylist");
});

favoritesLink.addEventListener("click", (e) => {
    e.preventDefault();
    applyFilter("mylist");
});

// ============================================================
// TOAST
// ============================================================
function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2500);
}

// ============================================================
// PROFILE SYSTEM
// ============================================================
function renderProfileScreen() {
    profileList.innerHTML = "";

    profiles.forEach(profile => {
        const item = document.createElement("div");
        item.classList.add("profile-item");
        item.innerHTML = `
            <img class="profile-avatar" src="${profile.avatar}" alt="${profile.name}">
            <span class="profile-avatar-name">${profile.name}</span>
        `;
        item.addEventListener("click", () => selectProfile(profile.id));
        profileList.appendChild(item);
    });

    // Add profile button
    const addBtn = document.createElement("div");
    addBtn.classList.add("profile-item", "add-profile-item");
    addBtn.innerHTML = `
        <div class="profile-avatar"><i class="fas fa-plus"></i></div>
        <span class="profile-avatar-name">Add Profile</span>
    `;
    addBtn.addEventListener("click", () => openProfileModal(null));
    profileList.appendChild(addBtn);
}

function selectProfile(profileId) {
    const profile = profiles.find(p => p.id === profileId);
    if (!profile) return;

    activeProfileId = profileId;
    localStorage.setItem("netflix_active_profile", profileId);

    // Show app
    profileScreen.classList.add("hidden");
    appContainer.style.display = "block";

    // Set navbar profile image
    navProfileImg.src = profile.avatar;

    // Load content
    initApp();
}

function showProfileScreen() {
    profileScreen.classList.remove("hidden");
    appContainer.style.display = "none";
    renderProfileScreen();
}

switchProfileLink.addEventListener("click", (e) => {
    e.preventDefault();
    showProfileScreen();
});

logoutLink.addEventListener("click", (e) => {
    e.preventDefault();
    showProfileScreen();
});

// ============================================================
// PROFILE MODAL (Add / Edit / Delete)
// ============================================================
function openProfileModal(profileId) {
    editingProfileId = profileId;
    selectedAvatar = AVATARS[0];

    if (profileId) {
        const profile = profiles.find(p => p.id === profileId);
        if (!profile) return;
        profileModalTitle.textContent = "Edit Profile";
        profileNameInput.value = profile.name;
        selectedAvatar = profile.avatar;
        profileDeleteBtn.style.display = "block";
    } else {
        profileModalTitle.textContent = "Add Profile";
        profileNameInput.value = "";
        selectedAvatar = AVATARS[0];
        profileDeleteBtn.style.display = "none";
    }

    renderAvatarGrid();
    profileAvatarPreview.src = selectedAvatar;
    profileModalOverlay.classList.add("active");
}

function closeProfileModal() {
    profileModalOverlay.classList.remove("active");
    editingProfileId = null;
}

function renderAvatarGrid() {
    avatarGrid.innerHTML = "";
    AVATARS.forEach(avatar => {
        const img = document.createElement("img");
        img.classList.add("avatar-option");
        if (avatar === selectedAvatar) img.classList.add("selected");
        img.src = avatar;
        img.alt = "Avatar";
        img.addEventListener("click", () => {
            selectedAvatar = avatar;
            profileAvatarPreview.src = avatar;
            avatarGrid.querySelectorAll(".avatar-option").forEach(o => o.classList.remove("selected"));
            img.classList.add("selected");
        });
        avatarGrid.appendChild(img);
    });
}

profileNameInput.addEventListener("input", () => {
    // Live preview initial
});

profileSaveBtn.addEventListener("click", () => {
    const name = profileNameInput.value.trim();
    if (!name) {
        showToast("Please enter a profile name.");
        return;
    }

    if (editingProfileId) {
        // Edit existing
        const profile = profiles.find(p => p.id === editingProfileId);
        if (profile) {
            profile.name = name;
            profile.avatar = selectedAvatar;
            showToast(`Profile "${name}" updated!`);

            // Update nav image if editing active profile
            if (editingProfileId === activeProfileId) {
                navProfileImg.src = selectedAvatar;
            }
        }
    } else {
        // Add new
        const newProfile = {
            id: Date.now().toString(),
            name: name,
            avatar: selectedAvatar,
        };
        profiles.push(newProfile);
        showToast(`Profile "${name}" created!`);

        // If first profile, auto-select
        if (profiles.length === 1) {
            activeProfileId = newProfile.id;
            localStorage.setItem("netflix_active_profile", newProfile.id);
        }
    }

    localStorage.setItem("netflix_profiles", JSON.stringify(profiles));
    closeProfileModal();
    renderProfileScreen();

    // If we were in the app, refresh nav image
    if (appContainer.style.display !== "none") {
        const active = profiles.find(p => p.id === activeProfileId);
        if (active) navProfileImg.src = active.avatar;
    }
});

profileCancelBtn.addEventListener("click", closeProfileModal);

profileDeleteBtn.addEventListener("click", () => {
    if (!editingProfileId) return;
    const profile = profiles.find(p => p.id === editingProfileId);
    if (!profile) return;

    if (profiles.length <= 1) {
        showToast("Cannot delete the last profile.");
        return;
    }

    profiles = profiles.filter(p => p.id !== editingProfileId);
    localStorage.setItem("netflix_profiles", JSON.stringify(profiles));

    if (activeProfileId === editingProfileId) {
        activeProfileId = profiles[0].id;
        localStorage.setItem("netflix_active_profile", activeProfileId);
    }

    showToast(`Profile "${profile.name}" deleted.`);
    closeProfileModal();
    renderProfileScreen();
});

profileModalClose.addEventListener("click", closeProfileModal);
profileModalOverlay.addEventListener("click", (e) => {
    if (e.target === profileModalOverlay) closeProfileModal();
});

manageProfilesBtn.addEventListener("click", () => {
    openProfileModal(null);
    // Override save to just close and re-render
    const origSave = profileSaveBtn.onclick;
});

manageProfilesLink.addEventListener("click", (e) => {
    e.preventDefault();
    applyFilter("mylist");
    showToast("Switch to profile screen to manage profiles.");
});

// ============================================================
// INIT
// ============================================================
async function initApp() {
    await loadGenres();
    await loadHero();
    loadAllRows();
    renderFavorites();
}

// ============================================================
// BOOT
// ============================================================
(function boot() {
    if (API_KEY === "YOUR_API_KEY_HERE") {
        profileScreen.classList.add("hidden");
        appContainer.style.display = "block";
        heroTitle.textContent = "Netflix Clone";
        heroDescription.textContent = 'Please add your TMDB API key in script.js.';
        return;
    }

    // Check if profiles exist
    if (profiles.length === 0) {
        // Create default profile
        profiles = [{
            id: "1",
            name: "User",
            avatar: AVATARS[0],
        }];
        localStorage.setItem("netflix_profiles", JSON.stringify(profiles));
    }

    // Check active profile
    if (activeProfileId && profiles.find(p => p.id === activeProfileId)) {
        selectProfile(activeProfileId);
    } else {
        renderProfileScreen();
    }
})();
