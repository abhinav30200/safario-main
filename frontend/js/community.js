// ==============================================
// Safario Community Logic
// ==============================================

const COMMUNITY_URL = `${API_BASE}/community`;

// --- Helpers ---
const getFormattedDate = (dateStr) => {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
};

// --- Render Feed ---
async function fetchAndRenderPosts() {
  const postsContainer = document.getElementById('posts-container');
  if (!postsContainer) return;

  const destination = document.getElementById('filter-destination').value;
  const sort = document.getElementById('sort-posts').value;

  try {
    const url = new URL(`${COMMUNITY_URL}/posts`);
    if (destination) url.searchParams.append('destination', destination);
    if (sort) url.searchParams.append('sort', sort);

    const response = await fetch(url);
    const result = await response.json();

    if (result.success) {
      if (result.data.length === 0) {
        postsContainer.innerHTML = `
          <div class="empty-state">
            <i class="fas fa-comments"></i>
            <h3>No discussions yet</h3>
            <p>Be the first to share your travel questions or tips!</p>
          </div>
        `;
        return;
      }

      postsContainer.innerHTML = result.data.map(post => {
        const currentUser = getUser();
        const currentUserId = currentUser ? (currentUser.id || currentUser._id) : null;
        const isLiked = currentUserId && post.likes.includes(currentUserId);
        const canDelete = currentUserId && (post.user?._id === currentUserId || isAdmin());

        return `
          <div class="glass-card post-card" onclick="goToPostDetail('${post._id}')">
            <div class="post-info">
              <span class="post-user"><i class="fas fa-user-circle"></i> ${post.user?.name || 'Unknown Traveler'}</span>
              <span style="display: flex; gap: 10px; align-items: center;">
                ${post.destination ? `<span class="post-dest">${post.destination}</span>` : ''}
                <span>${getFormattedDate(post.createdAt)}</span>
              </span>
            </div>
            <h2 class="post-title">${post.title}</h2>
            <div class="post-content">${post.content}</div>
            <div class="post-footer">
              <div style="display: flex; gap: 20px;">
                <button class="footer-btn ${isLiked ? 'liked' : ''}" onclick="event.stopPropagation(); toggleLike('${post._id}', 'post', this)">
                  <i class="${isLiked ? 'fas' : 'far'} fa-heart"></i> ${post.likes.length}
                </button>
                <span class="footer-btn"><i class="far fa-comment"></i> ${post.answers.length} Answers</span>
              </div>
              ${canDelete ? `
                <button class="footer-btn" onclick="event.stopPropagation(); deleteItem('${post._id}', 'post')">
                  <i class="far fa-trash-alt"></i> Delete
                </button>
              ` : ''}
            </div>
          </div>
        `;
      }).join('');
    }
  } catch (error) {
    postsContainer.innerHTML = `<p class="error-message">Failed to load discussions. ${error.message}</p>`;
  }
}

// --- Single Post Detail ---
async function loadPostDetail() {
  const urlParams = new URLSearchParams(window.location.search);
  const postId = urlParams.get('id');
  const postDetailContent = document.getElementById('post-detail-content');
  const answersContainer = document.getElementById('answers-container');
  const replyArea = document.getElementById('reply-area');

  if (!postId || !postDetailContent) return;

  try {
    const response = await fetch(`${COMMUNITY_URL}/posts/${postId}`);
    const result = await response.json();

    if (result.success) {
      const post = result.data;
      const currentUser = getUser();
      const currentUserId = currentUser ? (currentUser.id || currentUser._id) : null;
      const isLiked = currentUserId && post.likes.includes(currentUserId);
      const canDelete = currentUserId && (post.user?._id === currentUserId || isAdmin());

      postDetailContent.innerHTML = `
        <div class="glass-card">
          <div class="post-info">
            <span class="post-user" style="font-size: 1.1rem;"><i class="fas fa-user-circle"></i> ${post.user?.name || 'Unknown Traveler'}</span>
            <span style="display: flex; gap: 10px; align-items: center;">
              ${post.destination ? `<span class="post-dest">${post.destination}</span>` : ''}
              <span>${getFormattedDate(post.createdAt)}</span>
            </span>
          </div>
          <h1 style="font-size: 2.2rem; font-weight: 800; margin-bottom: 20px; line-height: 1.2;">${post.title}</h1>
          <p style="font-size: 1.15rem; line-height: 1.8; margin-bottom: 30px; color: #444;">${post.content}</p>
          <div class="post-footer">
            <div style="display: flex; gap: 20px;">
              <button class="footer-btn ${isLiked ? 'liked' : ''}" onclick="toggleLike('${post._id}', 'post', this)">
                <i class="${isLiked ? 'fas' : 'far'} fa-heart"></i> Like (${post.likes.length})
              </button>
              <span class="footer-btn"><i class="far fa-comment"></i> ${post.answers.length} Answers</span>
            </div>
            ${canDelete ? `
              <button class="footer-btn" onclick="deleteItem('${post._id}', 'post')">
                <i class="far fa-trash-alt"></i> Delete
              </button>
            ` : ''}
          </div>
        </div>
      `;

      // Render Answers
      if (post.answers.length === 0) {
        answersContainer.innerHTML = `
          <div style="text-align: center; padding: 40px; color: white;">
            <p>No answers yet. Share your thoughts!</p>
          </div>
        `;
      } else {
        answersContainer.innerHTML = `<h3 style="color: white; margin: 30px 0 20px; font-weight: 800; font-size: 1.6rem;">Answers (${post.answers.length})</h3>` + 
          post.answers.map(answer => {
            const currentUserId = currentUser ? (currentUser.id || currentUser._id) : null;
            const isAnsLiked = currentUserId && answer.likes.includes(currentUserId);
            const canDeleteAns = currentUserId && (answer.user?._id === currentUserId || isAdmin());

            return `
              <div class="glass-card answer-card">
                <div class="post-info">
                  <span class="post-user"><i class="fas fa-user-circle"></i> ${answer.user?.name || 'Unknown Traveler'}</span>
                  <span>${getFormattedDate(answer.createdAt)}</span>
                </div>
                <div style="font-size: 1.1rem; line-height: 1.7; margin-bottom: 15px;">${answer.content}</div>
                <div class="post-footer">
                  <button class="footer-btn ${isAnsLiked ? 'liked' : ''}" onclick="toggleLike('${answer._id}', 'answer', this)">
                    <i class="${isAnsLiked ? 'fas' : 'far'} fa-heart"></i> ${answer.likes.length}
                  </button>
                  ${canDeleteAns ? `
                    <button class="footer-btn" onclick="deleteItem('${answer._id}', 'answer')">
                      <i class="far fa-trash-alt"></i> Delete
                    </button>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('');
      }

      // Show reply area if logged in
      if (isLoggedIn()) {
        replyArea.style.display = 'block';
      } else {
        answersContainer.insertAdjacentHTML('beforeend', `
          <div class="glass-card" style="text-align: center;">
            <p><a href="login.html" style="color: var(--accent-color); font-weight: 700;">Login</a> to share your answer and help the community!</p>
          </div>
        `);
      }
    }
  } catch (error) {
    postDetailContent.innerHTML = `<p class="error-message">Error loading post: ${error.message}</p>`;
  }
}

// --- Actions ---
const goToPostDetail = (id) => {
  window.location.href = `post.html?id=${id}`;
};

async function toggleLike(id, type, btn) {
  if (!isLoggedIn()) {
    alert('Please login to like posts!');
    window.location.href = 'login.html';
    return;
  }

  try {
    const url = type === 'post' ? `${COMMUNITY_URL}/posts/${id}/like` : `${COMMUNITY_URL}/answers/${id}/like`;
    const response = await authFetch(url, { method: 'PUT' });
    const result = await response.json();

    if (result.success) {
      const icon = btn.querySelector('i');
      if (result.isLiked) {
        btn.classList.add('liked');
        icon.className = 'fas fa-heart';
      } else {
        btn.classList.remove('liked');
        icon.className = 'far fa-heart';
      }
      
      // Update text/count
      if (type === 'post' && !window.isDetailPage) {
         btn.innerHTML = `<i class="${result.isLiked ? 'fas' : 'far'} fa-heart"></i> ${result.likes}`;
      } else if (type === 'post') {
         btn.innerHTML = `<i class="${result.isLiked ? 'fas' : 'far'} fa-heart"></i> Like (${result.likes})`;
      } else {
         btn.innerHTML = `<i class="${result.isLiked ? 'fas' : 'far'} fa-heart"></i> ${result.likes}`;
      }
    }
  } catch (error) {
    console.error('Like toggle failed', error);
  }
}

async function deleteItem(id, type) {
  if (!confirm(`Are you sure you want to delete this ${type}?`)) return;

  try {
    const url = type === 'post' ? `${COMMUNITY_URL}/posts/${id}` : `${COMMUNITY_URL}/answers/${id}`;
    const response = await authFetch(url, { method: 'DELETE' });
    const result = await response.json();

    if (result.success) {
      if (type === 'post' && window.isDetailPage) {
        window.location.href = 'community.html';
      } else {
        location.reload();
      }
    } else {
      alert(result.message);
    }
  } catch (error) {
    alert('Delete failed: ' + error.message);
  }
}

// --- Event Listeners ---
document.addEventListener('DOMContentLoaded', () => {
  const createModal = document.getElementById('create-modal');
  const openCreateBtn = document.getElementById('open-create-post');
  const closeModalBtn = document.getElementById('close-modal');
  const createPostForm = document.getElementById('create-post-form');
  const answerForm = document.getElementById('answer-form');
  const filterDest = document.getElementById('filter-destination');
  const sortPosts = document.getElementById('sort-posts');

  if (openCreateBtn) {
    openCreateBtn.addEventListener('click', () => {
      if (!isLoggedIn()) {
        alert('Please login to ask a question!');
        window.location.href = 'login.html';
        return;
      }
      createModal.style.display = 'flex';
    });
  }

  if (closeModalBtn) {
    closeModalBtn.addEventListener('click', () => {
      createModal.style.display = 'none';
    });
  }

  window.addEventListener('click', (e) => {
    if (e.target === createModal) createModal.style.display = 'none';
  });

  if (createPostForm) {
    createPostForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = document.getElementById('submit-post-btn');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Posting...';

      const data = {
        title: document.getElementById('post-title').value,
        destination: document.getElementById('post-destination').value,
        content: document.getElementById('post-content').value
      };

      try {
        const response = await authFetch(`${COMMUNITY_URL}/posts`, {
          method: 'POST',
          body: JSON.stringify(data)
        });
        const result = await response.json();

        if (result.success) {
          createModal.style.display = 'none';
          fetchAndRenderPosts();
          createPostForm.reset();
        } else {
          alert('Failed to create post: ' + result.message);
        }
      } catch (error) {
        alert('Error: ' + error.message);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Post Discussion';
      }
    });
  }

  if (answerForm) {
    answerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const urlParams = new URLSearchParams(window.location.search);
      const postId = urlParams.get('id');
      const submitBtn = document.getElementById('submit-answer-btn');

      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting...';

      try {
        const response = await authFetch(`${COMMUNITY_URL}/posts/${postId}/answers`, {
          method: 'POST',
          body: JSON.stringify({ content: document.getElementById('answer-content').value })
        });
        const result = await response.json();

        if (result.success) {
          document.getElementById('answer-content').value = '';
          loadPostDetail();
        } else {
          alert(result.message);
        }
      } catch (error) {
        alert('Error: ' + error.message);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Add Answer';
      }
    });
  }

  if (filterDest) {
    let timeout;
    filterDest.addEventListener('input', () => {
      clearTimeout(timeout);
      timeout = setTimeout(fetchAndRenderPosts, 500);
    });
  }

  if (sortPosts) {
    sortPosts.addEventListener('change', fetchAndRenderPosts);
  }

  // Initial load
  if (window.isDetailPage) {
    loadPostDetail();
  } else {
    fetchAndRenderPosts();
  }
});
