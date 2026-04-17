// ===== DOM REFERENCES — HUNTER MODE =====
const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const searchSection = document.getElementById('search-section');
const loadingSection = document.getElementById('loading-section');
const errorSection = document.getElementById('error-section');
const errorMessage = document.getElementById('error-message');
const profileSection = document.getElementById('profile-section');
const reposSection = document.getElementById('repos-section');
const reposList = document.getElementById('repos-list');
const reposBadge = document.getElementById('repos-badge');

const profileAvatar = document.getElementById('profile-avatar');
const profileName = document.getElementById('profile-name');
const profileUsername = document.getElementById('profile-username');
const profileBio = document.getElementById('profile-bio');
const statRepos = document.getElementById('stat-repos-value');
const statFollowers = document.getElementById('stat-followers-value');
const statFollowing = document.getElementById('stat-following-value');
const infoLocation = document.getElementById('info-location-text');
const infoCompany = document.getElementById('info-company-text');
const infoPortfolioLink = document.getElementById('info-portfolio-link');
const infoJoined = document.getElementById('info-joined-text');
const viewGithubBtn = document.getElementById('view-github-btn');

// ===== DOM REFERENCES — BATTLE MODE =====
const battleSection = document.getElementById('battle-section');
const battleInput1 = document.getElementById('battle-input-1');
const battleInput2 = document.getElementById('battle-input-2');
const battleBtn = document.getElementById('battle-btn');
const battleLoadingSection = document.getElementById('battle-loading-section');
const battleErrorSection = document.getElementById('battle-error-section');
const battleErrorMessage = document.getElementById('battle-error-message');
const battleResultsSection = document.getElementById('battle-results-section');
const battleVerdictBanner = document.getElementById('battle-verdict-banner');
const battleSlot1 = document.getElementById('battle-slot-1');
const battleSlot2 = document.getElementById('battle-slot-2');
const battleCompareTable = document.getElementById('battle-compare-table');
const modeTabs = document.querySelectorAll('.mode-tab');

const API_BASE = 'https://api.github.com/users/';
let currentMode = 'hunter';

// GitHub language → colour map
const LANG_COLORS = {
    JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5',
    HTML: '#e34c26', CSS: '#563d7c', Java: '#b07219',
    'C#': '#178600', 'C++': '#f34b7d', C: '#555555',
    Go: '#00ADD8', Rust: '#dea584', Swift: '#ffac45',
    Kotlin: '#A97BFF', PHP: '#4F5D95', Ruby: '#701516',
    Shell: '#89e051', Vue: '#41b883', Dart: '#00B4AB',
    Scala: '#c22d40', R: '#198CE7', SCSS: '#c6538c',
    Lua: '#000080', Elixir: '#6e4a7e',
};

// ===========================================================
// ===== MODE TOGGLE =========================================
// ===========================================================
modeTabs.forEach(tab => tab.addEventListener('click', () => switchMode(tab.dataset.mode)));

function switchMode(mode) {
    currentMode = mode;
    modeTabs.forEach(t => t.classList.toggle('active', t.dataset.mode === mode));
    document.body.classList.toggle('battle-mode', mode === 'battle');

    if (mode === 'hunter') {
        searchSection.classList.remove('hidden');
        battleSection.classList.add('hidden');
        hideAllBattle();
    } else {
        searchSection.classList.add('hidden');
        battleSection.classList.remove('hidden');
        hideAllHunter();
    }
}

// ===========================================================
// ===== EVENT LISTENERS =====================================
// ===========================================================
searchBtn.addEventListener('click', handleSearch);
searchInput.addEventListener('keydown', e => { if (e.key === 'Enter') handleSearch(); });

battleBtn.addEventListener('click', handleBattle);
battleInput1.addEventListener('keydown', e => { if (e.key === 'Enter') battleInput2.focus(); });
battleInput2.addEventListener('keydown', e => { if (e.key === 'Enter') handleBattle(); });

// Hover effects for the top GitHub Logo based on input focused
battleInput1.addEventListener('mouseenter', () => document.body.classList.add('hover-p1'));
battleInput1.addEventListener('mouseleave', () => document.body.classList.remove('hover-p1'));

battleInput2.addEventListener('mouseenter', () => document.body.classList.add('hover-p2'));
battleInput2.addEventListener('mouseleave', () => document.body.classList.remove('hover-p2'));

// ===========================================================
// ===== HUNTER: SEARCH =====================================
// ===========================================================
async function handleSearch() {
    const username = searchInput.value.trim();
    if (!username) { shakeElement(document.querySelector('.search-wrapper')); return; }

    showLoading();
    try {
        const res = await fetch(`${API_BASE}${encodeURIComponent(username)}`);

        if (res.status === 404) { showError(`We couldn't find "${username}" on GitHub. Check the spelling and try again.`); return; }
        if (res.status === 403) { showError('API rate limit exceeded. Please wait a minute and try again.'); return; }
        if (!res.ok) { showError(`Something went wrong (HTTP ${res.status}). Please try again.`); return; }

        const user = await res.json();
        const repos = await fetchTopRepos(user.repos_url);
        renderProfile(user);
        renderRepos(repos);
    } catch {
        showError('Network error — check your internet connection and try again.');
    }
}

// ===========================================================
// ===== BATTLE: SEARCH =====================================
// ===========================================================
async function handleBattle() {
    const u1 = battleInput1.value.trim();
    const u2 = battleInput2.value.trim();

    if (!u1) { shakeElement(battleInput1); }
    if (!u2) { shakeElement(battleInput2); }
    if (!u1 || !u2) return;

    showBattleLoading();
    try {
        // Fetch both profiles simultaneously
        const [r1, r2] = await Promise.all([
            fetch(`${API_BASE}${encodeURIComponent(u1)}`),
            fetch(`${API_BASE}${encodeURIComponent(u2)}`),
        ]);

        if (r1.status === 404) { showBattleError(`User "${u1}" was not found on GitHub.`); return; }
        if (r2.status === 404) { showBattleError(`User "${u2}" was not found on GitHub.`); return; }
        if (r1.status === 403 || r2.status === 403) { showBattleError('API rate limit exceeded. Wait a minute and try again.'); return; }
        if (!r1.ok) { showBattleError(`Failed to load "${u1}" (HTTP ${r1.status}).`); return; }
        if (!r2.ok) { showBattleError(`Failed to load "${u2}" (HTTP ${r2.status}).`); return; }

        const [user1, user2] = await Promise.all([r1.json(), r2.json()]);

        // Fetch up to 100 repos for each user to tally total stars
        const [repos1, repos2] = await Promise.all([
            fetchAllRepos(user1.repos_url),
            fetchAllRepos(user2.repos_url),
        ]);

        const stars1 = repos1.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
        const stars2 = repos2.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);

        renderBattleResults(user1, user2, stars1, stars2);
    } catch {
        showBattleError('Network error — check your internet connection and try again.');
    }
}

// ===========================================================
// ===== API HELPERS =========================================
// ===========================================================
async function fetchTopRepos(reposUrl) {
    try {
        const res = await fetch(`${reposUrl}?sort=pushed&direction=desc&per_page=5`);
        return res.ok ? res.json() : [];
    } catch { return []; }
}

async function fetchAllRepos(reposUrl) {
    try {
        const res = await fetch(`${reposUrl}?per_page=100&sort=pushed`);
        return res.ok ? res.json() : [];
    } catch { return []; }
}

// ===========================================================
// ===== FORMATTING ==========================================
// ===========================================================

// "2023-01-25T12:00:00Z" → "25 Jan 2023"
function formatDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatNumber(n) {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
    if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
    return String(n);
}

function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

// ===========================================================
// ===== RENDER — HUNTER PROFILE ============================
// ===========================================================
function renderProfile(user) {
    profileAvatar.src = user.avatar_url;
    profileAvatar.alt = `${user.login}'s avatar`;
    profileName.textContent = user.name || user.login;
    profileUsername.textContent = `@${user.login}`;
    profileUsername.href = user.html_url;
    profileBio.textContent = user.bio || '';

    animateCount(statRepos, user.public_repos);
    animateCount(statFollowers, user.followers);
    animateCount(statFollowing, user.following);

    infoLocation.textContent = user.location || 'Not specified';
    infoCompany.textContent = user.company || 'Not specified';

    if (user.blog) {
        const url = user.blog.startsWith('http') ? user.blog : `https://${user.blog}`;
        infoPortfolioLink.href = url;
        infoPortfolioLink.textContent = user.blog.replace(/^https?:\/\//, '');
    } else {
        infoPortfolioLink.href = '#';
        infoPortfolioLink.textContent = 'Not specified';
    }

    infoJoined.textContent = formatDate(user.created_at);
    viewGithubBtn.href = user.html_url;

    hideAllHunter();
    profileSection.classList.remove('hidden');
}

// ===========================================================
// ===== RENDER — HUNTER REPOS ==============================
// ===========================================================
function renderRepos(repos) {
    reposList.innerHTML = '';
    if (!repos || repos.length === 0) { reposSection.classList.add('hidden'); return; }

    reposBadge.textContent = repos.length;

    repos.forEach(repo => {
        const card = document.createElement('div');
        card.className = 'repo-card';

        const langColor = repo.language ? (LANG_COLORS[repo.language] || '#8b949e') : null;
        const langDot = langColor ? `<span class="repo-lang-dot" style="background:${langColor};color:${langColor};"></span>` : '';
        const langLabel = repo.language ? `<span class="repo-meta-item">${langDot}<span>${repo.language}</span></span>` : '';

        const stars = repo.stargazers_count > 0
            ? `<span class="repo-meta-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                </svg>
                <span>${formatNumber(repo.stargazers_count)}</span>
               </span>` : '';

        const forks = repo.forks_count > 0
            ? `<span class="repo-meta-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/>
                    <circle cx="6" cy="18" r="3"/><circle cx="6" cy="6" r="3"/>
                    <path d="M18 9a9 9 0 01-9 9"/>
                </svg>
                <span>${formatNumber(repo.forks_count)}</span>
               </span>` : '';

        card.innerHTML = `
            <div class="repo-top-row">
                <a class="repo-name-link" href="${repo.html_url}" target="_blank" rel="noopener noreferrer">${repo.name}</a>
                <span class="repo-visibility">${repo.visibility || 'public'}</span>
            </div>
            <p class="repo-description">${repo.description ? escapeHtml(repo.description) : ''}</p>
            <div class="repo-meta">
                ${langLabel}${stars}${forks}
                <span class="repo-date">Updated ${formatDate(repo.pushed_at || repo.updated_at)}</span>
            </div>`;
        reposList.appendChild(card);
    });

    reposSection.classList.remove('hidden');
}

// ===========================================================
// ===== RENDER — BATTLE RESULTS ============================
// ===========================================================
function renderBattleResults(u1, u2, stars1, stars2) {
    // --- Determine winner ---
    let winner, loser, winReason;
    const isDraw = stars1 === stars2 && u1.followers === u2.followers;

    if (!isDraw) {
        if (stars1 !== stars2) {
            // Primary: total stars
            if (stars1 > stars2) {
                [winner, loser] = [u1, u2];
                winReason = `${formatNumber(stars1)} total stars vs ${formatNumber(stars2)}`;
            } else {
                [winner, loser] = [u2, u1];
                winReason = `${formatNumber(stars2)} total stars vs ${formatNumber(stars1)}`;
            }
        } else {
            // Tiebreaker: followers
            if (u1.followers >= u2.followers) {
                [winner, loser] = [u1, u2];
                winReason = `${formatNumber(u1.followers)} followers (stars tied at ${formatNumber(stars1)})`;
            } else {
                [winner, loser] = [u2, u1];
                winReason = `${formatNumber(u2.followers)} followers (stars tied at ${formatNumber(stars1)})`;
            }
        }
    }

    // --- Verdict banner ---
    if (isDraw) {
        battleVerdictBanner.innerHTML = `
            <h2 style="background:var(--accent-gradient);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;">🤝 It's a Draw!</h2>
            <p>Both developers are perfectly matched — total tie!</p>`;
    } else {
        battleVerdictBanner.innerHTML = `
            <h2 style="color:#4ade80;">🏆 @${winner.login} Wins!</h2>
            <p>${winReason}</p>`;
    }

    // --- Battle cards ---
    battleSlot1.innerHTML = '';
    battleSlot2.innerHTML = '';

    const result1 = isDraw ? 'draw' : (u1 === winner ? 'winner' : 'loser');
    const result2 = isDraw ? 'draw' : (u2 === winner ? 'winner' : 'loser');

    battleSlot1.appendChild(buildBattleCard(u1, stars1, result1));
    battleSlot2.appendChild(buildBattleCard(u2, stars2, result2));

    // --- Comparison table ---
    const metrics = [
        { icon: '⭐', label: 'Total Stars', val1: stars1, val2: stars2 },
        { icon: '👥', label: 'Followers', val1: u1.followers, val2: u2.followers },
        { icon: '📦', label: 'Public Repos', val1: u1.public_repos, val2: u2.public_repos },
        { icon: '🔀', label: 'Following', val1: u1.following, val2: u2.following },
    ];

    battleCompareTable.innerHTML = metrics.map(m => {
        const v1wins = m.val1 > m.val2;
        const v2wins = m.val2 > m.val1;
        return `
            <div class="battle-compare-row">
                <span class="battle-compare-val left ${v1wins ? 'is-winner' : v2wins ? 'is-loser' : ''}">
                    ${v1wins ? '🏆 ' : ''}${formatNumber(m.val1)}
                </span>
                <div class="battle-compare-metric">
                    <span class="battle-compare-metric-icon">${m.icon}</span>
                    <span>${m.label}</span>
                </div>
                <span class="battle-compare-val right ${v2wins ? 'is-winner' : v1wins ? 'is-loser' : ''}">
                    ${v2wins ? '🏆 ' : ''}${formatNumber(m.val2)}
                </span>
            </div>`;
    }).join('');

    hideAllBattle();
    battleResultsSection.classList.remove('hidden');
}

function buildBattleCard(user, totalStars, result) {
    const card = document.createElement('div');
    card.className = `battle-card${result === 'winner' ? ' winner' : result === 'loser' ? ' loser' : ''}`;

    const tagHTML = result === 'winner'
        ? `<span class="battle-result-tag winner-tag">🏆 Winner</span>`
        : result === 'loser'
            ? `<span class="battle-result-tag loser-tag">💀 Loser</span>`
            : '';

    card.innerHTML = `
        <div class="battle-card-crown">👑</div>
        <img class="battle-card-avatar" src="${user.avatar_url}" alt="${escapeHtml(user.login)}'s avatar">
        <div class="battle-card-name">${escapeHtml(user.name || user.login)}</div>
        <a class="battle-card-username" href="${user.html_url}" target="_blank" rel="noopener noreferrer">@${user.login}</a>
        <div class="battle-card-stats">
            <div class="battle-card-stat">
                <span class="battle-card-stat-label">⭐ Stars</span>
                <span class="battle-card-stat-value">${formatNumber(totalStars)}</span>
            </div>
            <div class="battle-card-stat">
                <span class="battle-card-stat-label">👥 Followers</span>
                <span class="battle-card-stat-value">${formatNumber(user.followers)}</span>
            </div>
            <div class="battle-card-stat">
                <span class="battle-card-stat-label">📦 Repos</span>
                <span class="battle-card-stat-value">${formatNumber(user.public_repos)}</span>
            </div>
        </div>
        ${tagHTML}`;
    return card;
}

// ===========================================================
// ===== ANIMATED COUNT-UP ==================================
// ===========================================================
function animateCount(element, target) {
    const duration = 800;
    const start = performance.now();
    function update(now) {
        const p = Math.min((now - start) / duration, 1);
        const e = 1 - Math.pow(1 - p, 3);
        element.textContent = formatNumber(Math.round(target * e));
        if (p < 1) requestAnimationFrame(update);
    }
    requestAnimationFrame(update);
}

// ===========================================================
// ===== UI STATE HELPERS ===================================
// ===========================================================
function hideAllHunter() {
    loadingSection.classList.add('hidden');
    errorSection.classList.add('hidden');
    profileSection.classList.add('hidden');
    reposSection.classList.add('hidden');
}

function hideAllBattle() {
    battleLoadingSection.classList.add('hidden');
    battleErrorSection.classList.add('hidden');
    battleResultsSection.classList.add('hidden');
}

function showLoading() { hideAllHunter(); loadingSection.classList.remove('hidden'); }
function showError(msg) { hideAllHunter(); errorMessage.textContent = msg; errorSection.classList.remove('hidden'); }
function showBattleLoading() { hideAllBattle(); battleLoadingSection.classList.remove('hidden'); }
function showBattleError(msg) { hideAllBattle(); battleErrorMessage.textContent = msg; battleErrorSection.classList.remove('hidden'); }

// ===========================================================
// ===== SHAKE ANIMATION ====================================
// ===========================================================
function shakeElement(el) {
    el.style.animation = 'none';
    void el.offsetHeight;
    el.style.animation = 'shake 0.45s ease';
    setTimeout(() => { el.style.animation = ''; }, 450);
}

const shakeStyle = document.createElement('style');
shakeStyle.textContent = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        15%, 55%, 85% { transform: translateX(-7px); }
        35%, 70% { transform: translateX(7px); }
    }`;
document.head.appendChild(shakeStyle);
