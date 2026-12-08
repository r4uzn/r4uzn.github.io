import { homeItems, profile } from './data.js';
import { categories, posts } from './posts.generated.js';
const appRoot = document.querySelector('#app');
if (!appRoot) {
    throw new Error('Missing #app root');
}
const app = appRoot;
let teardownMotion = () => { };
let teardownLightbox = () => { };
let teardownProfileGame = () => { };
const PROFILE_ONLY_MODE = true;
function escapeHtml(value) {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}
function formatDate(value) {
    return new Intl.DateTimeFormat('ko-KR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).format(new Date(`${value}T00:00:00+09:00`));
}
function tagList(tags) {
    return tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join('');
}
function projectList(projects) {
    return `
    <ul class="project-list">
      ${projects
        .map((project) => `
            <li class="project-card">
              <strong class="project-card-title">${escapeHtml(project.name)}</strong>
              <span class="project-card-stack">${escapeHtml(project.stack)}</span>
              ${project.result ? `<em class="project-card-result">${escapeHtml(project.result)}</em>` : ''}
            </li>
          `)
        .join('')}
    </ul>
  `;
}
function highlightedHeadline(value) {
    return escapeHtml(value)
        .replace('Jeroscope', '<span class="team-name team-name--research">Jeroscope</span>')
        .replace('Fermion', '<span class="team-name team-name--ctf">Fermion</span>')
        .replace('RubiyaLab', '<span class="team-name team-name--rubiya">RubiyaLab</span>');
}
function postUrl(slug) {
    return `#/post/${encodeURIComponent(slug)}`;
}
function parseRoute() {
    const hash = window.location.hash.replace(/^#\/?/, '');
    const [path = '', queryString = ''] = hash.split('?');
    const params = new URLSearchParams(queryString);
    if (path.startsWith('post/')) {
        return { name: 'post', slug: decodeURIComponent(path.slice(5)) };
    }
    if (path === 'blog') {
        const route = { name: 'blog' };
        const category = params.get('category');
        const query = params.get('q');
        if (category) {
            route.category = category;
        }
        if (query) {
            route.query = query;
        }
        return route;
    }
    if (path === 'info') {
        return { name: 'info' };
    }
    return { name: 'home' };
}
function layout(content, active) {
    const nav = [
        { id: 'home', label: 'Home', href: '#/' },
        { id: 'blog', label: 'Blog', href: '#/blog' },
        { id: 'info', label: 'Info', href: '#/info' }
    ];
    return `
    <div class="scroll-progress" aria-hidden="true"><span></span></div>
    <header class="site-header">
      <a class="brand" href="#/" aria-label="Go to overview">
        <strong>${profile.name}</strong>
      </a>
      <nav class="tabs" aria-label="Primary navigation">
        ${nav
        .map((item) => `
              <a class="${active === item.id ? 'active' : ''}" href="${item.href}">
                ${item.label}
              </a>
            `)
        .join('')}
      </nav>
    </header>
    <main>${content}</main>
  `;
}
function renderHome() {
    return layout(`
      <section class="home-intro" data-motion>
        <p class="eyebrow">${escapeHtml(profile.role)}</p>
        <h1>${profile.mainName}</h1>
        <p class="headline">${highlightedHeadline(profile.headline)}</p>
        <div class="headline-socials" aria-label="Social links">
          ${profile.socialLinks
        .map((link) => `
                <a class="headline-social-link" href="${escapeHtml(link.href)}" target="_blank" rel="noreferrer">
                  <span>${escapeHtml(link.label)}</span>
                  <strong>${escapeHtml(link.value)}</strong>
                </a>
              `)
        .join('')}
        </div>
        ${profile.intro ? `<p class="intro">${escapeHtml(profile.intro)}</p>` : ''}
        <div class="focus-row">${tagList(profile.focus)}</div>
      </section>

      <aside class="home-indicator" aria-label="Current section">
        <span id="home-section-count">00</span>
        <strong id="home-section-title">Introduce</strong>
      </aside>

      <section class="resume-showcase" aria-label="Resume highlights">
        ${homeItems
        .map((item, index) => {
        const sectionIndex = String(index + 1).padStart(2, '0');
        return `
              <article
                class="resume-item"
                data-motion
                data-section-index="${sectionIndex}"
                data-section-title="${escapeHtml(item.title)}"
              >
                <h2>${escapeHtml(item.title)}</h2>
                ${item.body ? `<p>${escapeHtml(item.body)}</p>` : ''}
                ${item.projects?.length ? projectList(item.projects) : ''}
                ${item.details
            ? `<ul class="resume-detail-list">${item.details
                .map((detail) => `<li>${escapeHtml(detail)}</li>`)
                .join('')}</ul>`
            : ''}
                ${item.tags?.length ? `<div class="mini-tags">${tagList(item.tags)}</div>` : ''}
              </article>
            `;
    })
        .join('')}
      </section>
    `, 'home');
}
function renderProfileOnly() {
    return `
    <main class="profile-only">
      <section class="home-intro" data-motion aria-label="Social profiles">
        <div id="profile-social-view" class="profile-social-view">
          <button id="profile-avatar-trigger" class="profile-avatar-link" type="button" aria-label="Play profile breakout">
            <img
              class="profile-avatar"
              src="https://avatars.githubusercontent.com/u/41263291?s=320&v=4"
              alt="r4uzn GitHub profile"
              width="160"
              height="160"
              crossorigin="anonymous"
              fetchpriority="high"
            />
          </button>
          <div class="headline-socials" aria-label="Social links">
            ${profile.socialLinks
        .map((link) => `
                  <a class="headline-social-link" href="${escapeHtml(link.href)}" target="_blank" rel="noreferrer">
                    <span>${escapeHtml(link.label)}</span>
                    <strong>${escapeHtml(link.value)}</strong>
                  </a>
                `)
        .join('')}
          </div>
        </div>

        <div id="breakout-game" class="breakout-game" hidden>
          <div class="breakout-hud" aria-live="polite">
            <strong>PROFILE BREAKOUT</strong>
            <div class="breakout-hud-metrics">
              <span id="breakout-time">TIME 00:00.0</span>
              <span id="breakout-score">00 / 80 · BALL 01</span>
            </div>
          </div>
          <canvas
            id="breakout-canvas"
            class="breakout-canvas"
            width="760"
            height="480"
            tabindex="0"
            aria-label="Profile image breakout game. Use the mouse, touch, left and right arrow keys, or A and D to move the paddle."
          ></canvas>
          <div class="breakout-controls">
            <span>Mouse · Touch · A D · ← → · Space to retry</span>
            <button id="breakout-back" type="button">Back</button>
          </div>
        </div>
      </section>
    </main>
  `;
}
function initProfileBreakout() {
    const socialView = document.querySelector('#profile-social-view');
    const game = document.querySelector('#breakout-game');
    const trigger = document.querySelector('#profile-avatar-trigger');
    const back = document.querySelector('#breakout-back');
    const canvas = document.querySelector('#breakout-canvas');
    const scoreLabel = document.querySelector('#breakout-score');
    const timeLabel = document.querySelector('#breakout-time');
    const avatar = trigger?.querySelector('.profile-avatar');
    const context = canvas?.getContext('2d');
    if (!socialView ||
        !game ||
        !trigger ||
        !back ||
        !canvas ||
        !scoreLabel ||
        !timeLabel ||
        !avatar ||
        !context) {
        return () => { };
    }
    const ctx = context;
    const world = { width: canvas.width, height: canvas.height };
    const paddle = { x: 0, y: world.height - 34, width: 118, height: 12, speed: 8.5 };
    const keys = new Set();
    const brickRows = 8;
    const brickColumns = 10;
    const brickGap = 5;
    const brickMargin = 22;
    const brickTop = 48;
    const brickHeight = 16;
    const maxBalls = 32;
    const totalBricks = brickRows * brickColumns;
    const brickWidth = (world.width - brickMargin * 2 - brickGap * (brickColumns - 1)) / brickColumns;
    const modifierPattern = ['+1', '-1', '+1', '+3', '+1', '-1', '×2', '+1', '-1', '+1'];
    let phase = 'idle';
    let bricks = [];
    let balls = [];
    let destroyed = 0;
    let frame = 0;
    let previousTime = 0;
    let introStarted = 0;
    let runStarted = 0;
    let elapsedMs = 0;
    let isOpen = false;
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const createBall = (source, index = 0) => {
        if (!source) {
            return {
                x: world.width / 2,
                y: paddle.y - 15,
                radius: 12,
                vx: 4.7,
                vy: -4.7
            };
        }
        const speed = Math.max(5.6, Math.hypot(source.vx, source.vy));
        const direction = index % 2 === 0 ? 1 : -1;
        const spread = direction * (0.22 + Math.floor(index / 2) * 0.08);
        const angle = Math.atan2(source.vy, source.vx) + spread;
        return {
            x: source.x,
            y: source.y,
            radius: source.radius,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed
        };
    };
    const updateScore = () => {
        scoreLabel.textContent = `${String(destroyed).padStart(2, '0')} / ${totalBricks} · BALL ${String(balls.length).padStart(2, '0')}`;
    };
    const formatElapsedTime = () => {
        const minutes = String(Math.floor(elapsedMs / 60_000)).padStart(2, '0');
        const seconds = ((elapsedMs % 60_000) / 1000).toFixed(1).padStart(4, '0');
        return `${minutes}:${seconds}`;
    };
    const updateTimer = () => {
        timeLabel.textContent = `TIME ${formatElapsedTime()}`;
    };
    const createBricks = () => {
        const next = [];
        for (let row = 0; row < brickRows; row += 1) {
            for (let column = 0; column < brickColumns; column += 1) {
                const patternModifier = modifierPattern[(row * brickColumns + column + row * 3) % modifierPattern.length] ?? '+1';
                const modifier = row === brickRows - 1 && column === 7
                    ? '+1'
                    : row === brickRows - 1 && column === 8
                        ? '-1'
                        : patternModifier;
                next.push({
                    x: brickMargin + column * (brickWidth + brickGap),
                    y: brickTop + row * (brickHeight + brickGap),
                    width: brickWidth,
                    height: brickHeight,
                    alive: true,
                    row,
                    modifier
                });
            }
        }
        return next;
    };
    const resetGame = () => {
        paddle.x = (world.width - paddle.width) / 2;
        balls = [createBall()];
        bricks = createBricks();
        destroyed = 0;
        phase = 'intro';
        introStarted = performance.now();
        runStarted = 0;
        elapsedMs = 0;
        previousTime = introStarted;
        updateScore();
        updateTimer();
    };
    const drawBall = (x, y, radius) => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.clip();
        if (avatar.complete && avatar.naturalWidth > 0) {
            ctx.drawImage(avatar, x - radius, y - radius, radius * 2, radius * 2);
        }
        else {
            ctx.fillStyle = '#8fd8d2';
            ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
        }
        ctx.restore();
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = '#8fd8d2';
        ctx.lineWidth = 2;
        ctx.stroke();
    };
    const draw = (time) => {
        ctx.clearRect(0, 0, world.width, world.height);
        ctx.fillStyle = '#070809';
        ctx.fillRect(0, 0, world.width, world.height);
        for (const brick of bricks) {
            if (!brick.alive) {
                continue;
            }
            const alpha = 0.08 + brick.row * 0.025;
            ctx.fillStyle = `rgba(143, 216, 210, ${alpha})`;
            ctx.strokeStyle = '#30363d';
            ctx.lineWidth = 1;
            ctx.fillRect(brick.x, brick.y, brick.width, brick.height);
            ctx.strokeRect(brick.x + 0.5, brick.y + 0.5, brick.width - 1, brick.height - 1);
            ctx.fillStyle =
                brick.modifier === '-1'
                    ? '#ff8b7b'
                    : brick.modifier === '×2'
                        ? '#c4a7e7'
                        : brick.modifier === '+3'
                            ? '#f2cc8f'
                            : '#8fd8d2';
            ctx.font = '700 10px SFMono-Regular, Consolas, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(brick.modifier, brick.x + brick.width / 2, brick.y + brick.height / 2 + 0.5);
        }
        ctx.fillStyle = '#d6d8db';
        ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
        ctx.fillStyle = '#8fd8d2';
        ctx.fillRect(paddle.x, paddle.y, paddle.width, 2);
        if (phase === 'intro') {
            const primaryBall = balls[0];
            if (!primaryBall) {
                return;
            }
            const progress = clamp((time - introStarted) / 620, 0, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const startY = 125;
            const radius = 72 + (primaryBall.radius - 72) * eased;
            const y = startY + (primaryBall.y - startY) * eased;
            drawBall(primaryBall.x, y, radius);
        }
        else {
            for (const activeBall of balls) {
                drawBall(activeBall.x, activeBall.y, activeBall.radius);
            }
        }
        if (phase === 'won' || phase === 'lost') {
            ctx.fillStyle = 'rgba(7, 8, 9, 0.76)';
            ctx.fillRect(0, 0, world.width, world.height);
            ctx.textAlign = 'center';
            ctx.fillStyle = '#f5f6f7';
            ctx.font = '700 28px ui-sans-serif, system-ui, sans-serif';
            ctx.fillText(phase === 'won' ? 'CLEAR' : 'GAME OVER', world.width / 2, world.height / 2 - 34);
            ctx.fillStyle = '#8fd8d2';
            ctx.font = '700 22px SFMono-Regular, Consolas, monospace';
            ctx.fillText(`TIME ${formatElapsedTime()}`, world.width / 2, world.height / 2 + 2);
            ctx.fillStyle = '#8e949b';
            ctx.font = '14px SFMono-Regular, Consolas, monospace';
            ctx.fillText('Press Space / Enter to restart', world.width / 2, world.height / 2 + 36);
        }
    };
    const hitBrick = (activeBall, brick, previousX, previousY, effects) => {
        const closestX = clamp(activeBall.x, brick.x, brick.x + brick.width);
        const closestY = clamp(activeBall.y, brick.y, brick.y + brick.height);
        const deltaX = activeBall.x - closestX;
        const deltaY = activeBall.y - closestY;
        if (deltaX * deltaX + deltaY * deltaY > activeBall.radius * activeBall.radius) {
            return false;
        }
        brick.alive = false;
        destroyed += 1;
        effects.push({ modifier: brick.modifier, source: activeBall });
        if (previousX + activeBall.radius <= brick.x ||
            previousX - activeBall.radius >= brick.x + brick.width) {
            activeBall.vx *= -1;
        }
        else if (previousY + activeBall.radius <= brick.y ||
            previousY - activeBall.radius >= brick.y + brick.height) {
            activeBall.vy *= -1;
        }
        else {
            activeBall.vy *= -1;
        }
        if (destroyed === totalBricks) {
            phase = 'won';
        }
        return true;
    };
    const addBalls = (count, source) => {
        const available = Math.max(0, maxBalls - balls.length);
        const amount = Math.min(count, available);
        for (let index = 0; index < amount; index += 1) {
            balls.push(createBall(source, index));
        }
    };
    const applyModifier = (modifier, source) => {
        if (modifier === '+1') {
            addBalls(1, source);
        }
        else if (modifier === '+3') {
            addBalls(3, source);
        }
        else if (modifier === '×2') {
            const originals = [...balls];
            const available = Math.max(0, maxBalls - balls.length);
            const amount = Math.min(originals.length, available);
            for (let index = 0; index < amount; index += 1) {
                const original = originals[index];
                if (original) {
                    balls.push(createBall(original, index));
                }
            }
        }
        else if (balls.length === 1) {
            balls = [];
            phase = 'lost';
        }
        else if (balls.length > 1) {
            let removableIndex = balls.length - 1;
            if (balls[removableIndex] === source) {
                removableIndex -= 1;
            }
            balls.splice(Math.max(0, removableIndex), 1);
        }
    };
    const update = (delta) => {
        const scale = clamp(delta / 16.667, 0.45, 1.8);
        if (keys.has('ArrowLeft') || keys.has('KeyA')) {
            paddle.x -= paddle.speed * scale;
        }
        if (keys.has('ArrowRight') || keys.has('KeyD')) {
            paddle.x += paddle.speed * scale;
        }
        paddle.x = clamp(paddle.x, 0, world.width - paddle.width);
        const effects = [];
        const survivingBalls = [];
        for (const activeBall of balls) {
            const previousX = activeBall.x;
            const previousY = activeBall.y;
            activeBall.x += activeBall.vx * scale;
            activeBall.y += activeBall.vy * scale;
            if (activeBall.x - activeBall.radius <= 0) {
                activeBall.x = activeBall.radius;
                activeBall.vx = Math.abs(activeBall.vx);
            }
            else if (activeBall.x + activeBall.radius >= world.width) {
                activeBall.x = world.width - activeBall.radius;
                activeBall.vx = -Math.abs(activeBall.vx);
            }
            if (activeBall.y - activeBall.radius <= 0) {
                activeBall.y = activeBall.radius;
                activeBall.vy = Math.abs(activeBall.vy);
            }
            if (activeBall.vy > 0 &&
                activeBall.y + activeBall.radius >= paddle.y &&
                previousY + activeBall.radius <= paddle.y + paddle.height &&
                activeBall.x + activeBall.radius >= paddle.x &&
                activeBall.x - activeBall.radius <= paddle.x + paddle.width) {
                const offset = (activeBall.x - (paddle.x + paddle.width / 2)) / (paddle.width / 2);
                activeBall.y = paddle.y - activeBall.radius;
                activeBall.vx = clamp(offset * 7, -7, 7);
                if (Math.abs(activeBall.vx) < 2) {
                    activeBall.vx = activeBall.vx < 0 ? -2 : 2;
                }
                activeBall.vy = -Math.abs(activeBall.vy);
            }
            for (const brick of bricks) {
                if (brick.alive && hitBrick(activeBall, brick, previousX, previousY, effects)) {
                    break;
                }
            }
            if (activeBall.y - activeBall.radius <= world.height) {
                survivingBalls.push(activeBall);
            }
        }
        balls = survivingBalls;
        for (const effect of effects) {
            applyModifier(effect.modifier, effect.source);
        }
        if (!balls.length && phase === 'running') {
            phase = 'lost';
        }
        updateScore();
    };
    const loop = (time) => {
        if (!isOpen) {
            frame = 0;
            return;
        }
        const delta = time - previousTime;
        previousTime = time;
        if (phase === 'intro' && time - introStarted >= 620) {
            phase = 'running';
            runStarted = time;
            elapsedMs = 0;
        }
        else if (phase === 'running') {
            elapsedMs = Math.max(0, time - runStarted);
            update(delta);
        }
        updateTimer();
        draw(time);
        frame = window.requestAnimationFrame(loop);
    };
    const startGame = () => {
        socialView.hidden = true;
        game.hidden = false;
        isOpen = true;
        resetGame();
        canvas.focus();
        if (!frame) {
            frame = window.requestAnimationFrame(loop);
        }
    };
    const closeGame = () => {
        isOpen = false;
        phase = 'idle';
        keys.clear();
        game.hidden = true;
        socialView.hidden = false;
        if (frame) {
            window.cancelAnimationFrame(frame);
            frame = 0;
        }
        trigger.focus();
    };
    const movePaddleToPointer = (event) => {
        if (!isOpen) {
            return;
        }
        const bounds = canvas.getBoundingClientRect();
        const pointerX = ((event.clientX - bounds.left) / bounds.width) * world.width;
        paddle.x = clamp(pointerX - paddle.width / 2, 0, world.width - paddle.width);
    };
    const onPointerDown = (event) => {
        movePaddleToPointer(event);
        canvas.focus();
        if (phase === 'won' || phase === 'lost') {
            resetGame();
        }
    };
    const onKeyDown = (event) => {
        if (!isOpen) {
            return;
        }
        if (event.code === 'Escape') {
            event.preventDefault();
            closeGame();
            return;
        }
        if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(event.code)) {
            event.preventDefault();
            keys.add(event.code);
        }
        if ((event.code === 'Space' || event.code === 'Enter') && (phase === 'won' || phase === 'lost')) {
            event.preventDefault();
            resetGame();
        }
    };
    const onKeyUp = (event) => {
        keys.delete(event.code);
    };
    trigger.addEventListener('click', startGame);
    back.addEventListener('click', closeGame);
    canvas.addEventListener('pointermove', movePaddleToPointer);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
        isOpen = false;
        if (frame) {
            window.cancelAnimationFrame(frame);
        }
        trigger.removeEventListener('click', startGame);
        back.removeEventListener('click', closeGame);
        canvas.removeEventListener('pointermove', movePaddleToPointer);
        canvas.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
    };
}
function renderPostCard(post) {
    return `
    <article class="post-card">
      <a href="${postUrl(post.slug)}">
        <div class="post-meta">
          <time>${formatDate(post.date)}</time>
          <span>${escapeHtml(post.category)}</span>
        </div>
        <h3>${escapeHtml(post.title)}</h3>
        <p>${escapeHtml(post.summary)}</p>
        <div class="mini-tags">${tagList(post.tags)}</div>
      </a>
    </article>
  `;
}
function filterPosts(category, query) {
    const normalized = query.trim().toLowerCase();
    return posts.filter((post) => {
        const categoryMatch = category === 'All' || post.category === category;
        const haystack = `${post.title} ${post.summary} ${post.tags.join(' ')} ${post.category}`.toLowerCase();
        return categoryMatch && (!normalized || haystack.includes(normalized));
    });
}
function renderPostList(items) {
    return items.length ? items.map(renderPostCard).join('') : '<p class="empty">검색 결과가 없습니다.</p>';
}
function renderBlog(route) {
    const query = route.query ?? '';
    const activeCategory = route.category ?? 'All';
    const filtered = filterPosts(activeCategory, query);
    return layout(`
      <section class="page-head">
        <p class="eyebrow">Blog</p>
        <h1>Blog</h1>
      </section>

      <section class="blog-tools" aria-label="Blog filters">
        <label class="search-box">
          <span>Search</span>
          <input id="post-search" type="search" value="${escapeHtml(route.query ?? '')}" placeholder="" />
        </label>
        <div class="category-tabs" aria-label="Categories">
          ${['All', ...categories]
        .map((category) => {
        const href = category === 'All'
            ? '#/blog'
            : `#/blog?category=${encodeURIComponent(category)}`;
        return `<a class="${activeCategory === category ? 'active' : ''}" href="${href}">${escapeHtml(category)}</a>`;
    })
        .join('')}
        </div>
      </section>

      <section class="post-list" aria-label="Posts">
        ${renderPostList(filtered)}
      </section>
    `, 'blog');
}
function renderInfo() {
    return layout(`
      <section class="page-head">
        <p class="eyebrow">Info</p>
        <h1>About me</h1>
        ${profile.intro ? `<p>${escapeHtml(profile.intro)}</p>` : ''}
      </section>

      <section class="info-grid">
        <div class="info-panel">
          <h2>Focus</h2>
          <div class="focus-row">${tagList(profile.focus)}</div>
        </div>
        <div class="info-panel">
          <h2>Contact</h2>
          <div class="link-list">
            ${profile.links
        .map((link) => `
                  <a href="${escapeHtml(link.href)}" target="${link.href.startsWith('http') ? '_blank' : '_self'}" rel="noreferrer">
                    ${escapeHtml(link.label)}
                  </a>
                `)
        .join('')}
          </div>
        </div>
      </section>
    `, 'info');
}
function renderInlineMarkdown(value) {
    let html = escapeHtml(value);
    html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" loading="lazy" referrerpolicy="no-referrer" />');
    html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>');
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    return html;
}
function stripFrontMatter(markdown) {
    const normalized = markdown.replace(/\r\n/g, '\n');
    if (!normalized.startsWith('---\n')) {
        return normalized;
    }
    const end = normalized.indexOf('\n---', 4);
    return end === -1 ? normalized : normalized.slice(end + 4).trimStart();
}
function renderMarkdown(markdown) {
    const lines = stripFrontMatter(markdown).split('\n');
    const chunks = [];
    let code = [];
    let codeLang = '';
    let inCode = false;
    let list = [];
    const flushList = () => {
        if (list.length) {
            chunks.push(`<ul>${list.map((item) => `<li>${renderInlineMarkdown(item)}</li>`).join('')}</ul>`);
            list = [];
        }
    };
    const flushCode = () => {
        if (code.length || inCode) {
            chunks.push(`<pre><code data-lang="${escapeHtml(codeLang)}">${escapeHtml(code.join('\n'))}</code></pre>`);
            code = [];
            codeLang = '';
        }
    };
    for (const line of lines) {
        const fence = line.match(/^```(\w+)?/);
        if (fence) {
            if (inCode) {
                inCode = false;
                flushCode();
            }
            else {
                flushList();
                inCode = true;
                codeLang = fence[1] ?? '';
            }
            continue;
        }
        if (inCode) {
            code.push(line);
            continue;
        }
        if (!line.trim()) {
            flushList();
            continue;
        }
        if (/^-{3,}$/.test(line.trim())) {
            flushList();
            chunks.push('<hr />');
            continue;
        }
        const heading = line.match(/^(#{1,3})\s+(.+)/);
        if (heading) {
            flushList();
            const level = heading[1]?.length ?? 2;
            chunks.push(`<h${level}>${renderInlineMarkdown(heading[2] ?? '')}</h${level}>`);
            continue;
        }
        const bullet = line.match(/^\s*[-*]\s+(.+)/);
        if (bullet) {
            list.push(bullet[1] ?? '');
            continue;
        }
        const numbered = line.match(/^\s*\d+\.\s+(.+)/);
        if (numbered) {
            list.push(numbered[1] ?? '');
            continue;
        }
        flushList();
        chunks.push(`<p>${renderInlineMarkdown(line.trim())}</p>`);
    }
    flushList();
    flushCode();
    return chunks.join('');
}
function initImageFallbacks(container) {
    const images = [...container.querySelectorAll('img')];
    for (const image of images) {
        image.addEventListener('error', () => {
            const link = document.createElement('a');
            link.className = 'image-fallback';
            link.href = image.src;
            link.target = '_blank';
            link.rel = 'noreferrer';
            link.textContent = `Image unavailable: ${image.alt || image.src}`;
            image.replaceWith(link);
        }, { once: true });
    }
}
function initImageLightbox(container) {
    const overlay = document.createElement('button');
    overlay.className = 'image-lightbox';
    overlay.type = 'button';
    overlay.setAttribute('aria-label', 'Close image preview');
    overlay.innerHTML = '<img alt="" />';
    const preview = overlay.querySelector('img');
    if (!preview) {
        return () => { };
    }
    const close = () => {
        overlay.classList.remove('is-open');
        document.body.classList.remove('has-lightbox');
        preview.removeAttribute('src');
        preview.alt = '';
    };
    const open = (image) => {
        preview.src = image.currentSrc || image.src;
        preview.alt = image.alt;
        document.body.append(overlay);
        document.body.classList.add('has-lightbox');
        overlay.classList.add('is-open');
        overlay.focus();
    };
    const onClick = (event) => {
        const image = event.target?.closest('.article-content img');
        if (!image) {
            return;
        }
        event.preventDefault();
        open(image);
    };
    const onKeyDown = (event) => {
        if (event.key === 'Escape' && overlay.classList.contains('is-open')) {
            close();
        }
    };
    container.addEventListener('click', onClick);
    overlay.addEventListener('click', close);
    window.addEventListener('keydown', onKeyDown);
    return () => {
        close();
        container.removeEventListener('click', onClick);
        overlay.removeEventListener('click', close);
        window.removeEventListener('keydown', onKeyDown);
        overlay.remove();
    };
}
async function renderPost(slug) {
    const post = posts.find((item) => item.slug === slug);
    if (!post) {
        app.innerHTML = layout('<section class="page-head"><h1>Post not found</h1></section>', 'blog');
        initPageMotion('post');
        return;
    }
    app.innerHTML = layout(`
      <article class="article-shell">
        <a class="back-link" href="#/blog">Back to Blog</a>
        <header class="article-head">
          <p class="eyebrow">${escapeHtml(post.category)}</p>
          <h1>${escapeHtml(post.title)}</h1>
          <div class="post-meta">
            <time>${formatDate(post.date)}</time>
            <span>${post.tags.map(escapeHtml).join(' / ')}</span>
          </div>
          <p>${escapeHtml(post.summary)}</p>
        </header>
        <div id="article-content" class="article-content">
          <p class="loading">Loading note...</p>
        </div>
      </article>
    `, 'blog');
    initPageMotion('post');
    const target = document.querySelector('#article-content');
    if (!target) {
        return;
    }
    try {
        const response = await fetch(`./posts/${encodeURIComponent(post.file)}?v=${encodeURIComponent(post.slug)}`);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        const markdown = await response.text();
        target.innerHTML = renderMarkdown(markdown);
        initImageFallbacks(target);
        teardownLightbox();
        teardownLightbox = initImageLightbox(target);
    }
    catch (error) {
        target.innerHTML = `<p class="empty">글을 불러오지 못했습니다. ${escapeHtml(String(error))}</p>`;
    }
}
function wireBlogSearch(route) {
    const input = document.querySelector('#post-search');
    const list = document.querySelector('.post-list');
    if (!input) {
        return;
    }
    input.addEventListener('input', () => {
        const params = new URLSearchParams();
        if (route.category) {
            params.set('category', route.category);
        }
        if (input.value.trim()) {
            params.set('q', input.value.trim());
        }
        const query = params.toString();
        window.history.replaceState(null, '', `#/blog${query ? `?${query}` : ''}`);
        if (list) {
            list.innerHTML = renderPostList(filterPosts(route.category ?? 'All', input.value));
        }
    });
}
function initScrollProgress() {
    const bar = document.querySelector('.scroll-progress span');
    if (!bar) {
        return () => { };
    }
    const update = () => {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        const progress = scrollable > 0 ? window.scrollY / scrollable : 0;
        bar.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
        window.removeEventListener('scroll', update);
        window.removeEventListener('resize', update);
    };
}
function initHomeMotion() {
    const targets = [...document.querySelectorAll('[data-motion]')];
    const items = [...document.querySelectorAll('.resume-item')];
    const title = document.querySelector('#home-section-title');
    const count = document.querySelector('#home-section-count');
    if (!targets.length) {
        return () => { };
    }
    let revealObserver;
    if ('IntersectionObserver' in window) {
        revealObserver = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('in-view');
                }
            }
        }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
        for (const target of targets) {
            revealObserver.observe(target);
        }
    }
    else {
        for (const target of targets) {
            target.classList.add('in-view');
        }
    }
    const updateActiveItem = () => {
        const viewportCenter = window.innerHeight * 0.52;
        const firstItem = items[0];
        if (!firstItem || firstItem.getBoundingClientRect().top > viewportCenter) {
            for (const item of items) {
                item.classList.remove('is-active');
            }
            if (title && count) {
                title.textContent = 'Introduce';
                count.textContent = '00';
            }
            return;
        }
        let activeItem = firstItem;
        let activeDistance = Number.POSITIVE_INFINITY;
        for (const item of items) {
            const rect = item.getBoundingClientRect();
            const itemCenter = rect.top + rect.height / 2;
            const distance = Math.abs(itemCenter - viewportCenter);
            const progress = Math.min(1, Math.max(0, (window.innerHeight - rect.top) / (window.innerHeight + rect.height)));
            item.style.setProperty('--item-progress', progress.toFixed(3));
            if (distance < activeDistance) {
                activeDistance = distance;
                activeItem = item;
            }
        }
        for (const item of items) {
            item.classList.toggle('is-active', item === activeItem);
        }
        if (activeItem && title && count) {
            title.textContent = activeItem.dataset.sectionTitle ?? profile.name;
            count.textContent = activeItem.dataset.sectionIndex ?? '00';
        }
    };
    updateActiveItem();
    window.addEventListener('scroll', updateActiveItem, { passive: true });
    window.addEventListener('resize', updateActiveItem);
    return () => {
        revealObserver?.disconnect();
        window.removeEventListener('scroll', updateActiveItem);
        window.removeEventListener('resize', updateActiveItem);
    };
}
function initPageMotion(routeName) {
    const cleanups = [initScrollProgress()];
    if (routeName === 'home') {
        cleanups.push(initHomeMotion());
    }
    teardownMotion = () => {
        for (const cleanup of cleanups) {
            cleanup();
        }
    };
}
function render() {
    teardownMotion();
    teardownMotion = () => { };
    teardownLightbox();
    teardownLightbox = () => { };
    teardownProfileGame();
    teardownProfileGame = () => { };
    if (PROFILE_ONLY_MODE) {
        app.innerHTML = renderProfileOnly();
        initPageMotion('home');
        teardownProfileGame = initProfileBreakout();
        window.scrollTo({ top: 0 });
        return;
    }
    const route = parseRoute();
    if (route.name === 'post') {
        void renderPost(route.slug);
        window.scrollTo({ top: 0 });
        return;
    }
    if (route.name === 'blog') {
        app.innerHTML = renderBlog(route);
        wireBlogSearch(route);
    }
    else if (route.name === 'info') {
        app.innerHTML = renderInfo();
    }
    else {
        app.innerHTML = renderHome();
    }
    initPageMotion(route.name);
    window.scrollTo({ top: 0 });
}
window.addEventListener('hashchange', render);
render();
