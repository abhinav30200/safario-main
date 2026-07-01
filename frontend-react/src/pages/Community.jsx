import React, { useState, useEffect } from 'react';
import api, { getUser, isLoggedIn, isAdmin } from '../utils/api';
import './Community.css';

export default function Community() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Selected post for detailed view
  const [selectedPost, setSelectedPost] = useState(null);
  const [postDetailLoading, setPostDetailLoading] = useState(false);

  // Filter & Sort State
  const [destinationFilter, setDestinationFilter] = useState('');
  const [sortBy, setSortBy] = useState('recent');

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostDest, setNewPostDest] = useState('');
  const [newPostContent, setNewPostContent] = useState('');

  // Answer State
  const [newAnswer, setNewAnswer] = useState('');

  // Load Feed
  const fetchPosts = async () => {
    setLoading(true);
    try {
      const params = {};
      if (destinationFilter) params.destination = destinationFilter;
      if (sortBy) params.sort = sortBy;

      const res = await api.get('/community/posts', { params });
      if (res.data && res.data.success) {
        setPosts(res.data.data);
      }
    } catch (err) {
      setError('Failed to load discussions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [destinationFilter, sortBy]);

  // Load Detailed Post
  const loadPostDetail = async (id) => {
    setPostDetailLoading(true);
    try {
      const res = await api.get(`/community/posts/${id}`);
      if (res.data && res.data.success) {
        setSelectedPost(res.data.data);
      }
    } catch (err) {
      alert('Error loading discussion details.');
    } finally {
      setPostDetailLoading(false);
    }
  };

  // Create Post
  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!isLoggedIn()) {
      alert('Please login to ask a question!');
      return;
    }

    try {
      const res = await api.post('/community/posts', {
        title: newPostTitle,
        destination: newPostDest,
        content: newPostContent
      });

      if (res.data && res.data.success) {
        setModalOpen(false);
        setNewPostTitle('');
        setNewPostDest('');
        setNewPostContent('');
        fetchPosts();
      }
    } catch (err) {
      alert('Error creating discussion post.');
    }
  };

  // Add Answer
  const handleAddAnswer = async (e) => {
    e.preventDefault();
    if (!newAnswer) return;

    try {
      const res = await api.post(`/community/posts/${selectedPost._id}/answers`, {
        content: newAnswer
      });

      if (res.data && res.data.success) {
        setNewAnswer('');
        loadPostDetail(selectedPost._id);
        fetchPosts(); // Refresh counts in background
      }
    } catch (err) {
      alert('Error posting answer.');
    }
  };

  // Like Toggle
  const handleLike = async (id, type) => {
    if (!isLoggedIn()) {
      alert('Please login to like!');
      return;
    }

    try {
      const endpoint = type === 'post' ? `/community/posts/${id}/like` : `/community/answers/${id}/like`;
      const res = await api.put(endpoint);
      if (res.data && res.data.success) {
        if (selectedPost && selectedPost._id === id && type === 'post') {
          loadPostDetail(id);
        } else if (selectedPost && type === 'answer') {
          loadPostDetail(selectedPost._id);
        } else {
          fetchPosts();
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete Item
  const handleDelete = async (id, type) => {
    if (!window.confirm(`Are you sure you want to delete this ${type}?`)) return;
    try {
      const endpoint = type === 'post' ? `/community/posts/${id}` : `/community/answers/${id}`;
      const res = await api.delete(endpoint);
      if (res.data && res.data.success) {
        if (type === 'post') {
          setSelectedPost(null);
          fetchPosts();
        } else {
          loadPostDetail(selectedPost._id);
        }
      }
    } catch (err) {
      alert('Delete failed.');
    }
  };

  const getFormattedDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const currentUser = getUser();
  const currentUserId = currentUser ? (currentUser.id || currentUser._id) : null;

  return (
    <div className="community-page-react" style={{ minHeight: '100vh', position: 'relative', overflowX: 'hidden' }}>
      <div className="community-overlay"></div>
      <main className="community-container">
        
        {/* Detail View */}
        {selectedPost ? (
          <div className="post-detail-container">
            <button className="back-btn" onClick={() => setSelectedPost(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
              ← Back to Discussions
            </button>

            {postDetailLoading ? (
              <div className="loader-container">
                <div className="spinner"></div>
                <p>Loading discussion details...</p>
              </div>
            ) : (
              <div>
                {/* Main Post */}
                <div className="glass-card">
                  <div className="post-info">
                    <span className="post-user" style={{ fontSize: '1.1rem' }}>👤 {selectedPost.user?.name || 'Unknown Traveler'}</span>
                    <span style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      {selectedPost.destination && <span className="post-dest">{selectedPost.destination}</span>}
                      <span>{getFormattedDate(selectedPost.createdAt)}</span>
                    </span>
                  </div>
                  <h1 style={{ fontSize: '2.2rem', fontWeight: 800, marginBottom: '20px', lineHeight: 1.2, color: 'var(--text-dark)' }}>{selectedPost.title}</h1>
                  <p style={{ fontSize: '1.15rem', lineHeight: '1.8', marginBottom: '30px', color: '#444' }}>{selectedPost.content}</p>
                  <div className="post-footer">
                    <div style={{ display: 'flex', gap: '20px' }}>
                      <button 
                        className={`footer-btn ${currentUserId && selectedPost.likes?.includes(currentUserId) ? 'liked' : ''}`}
                        onClick={() => handleLike(selectedPost._id, 'post')}
                        style={{ color: currentUserId && selectedPost.likes?.includes(currentUserId) ? '#e74c3c' : '#666', border: 'none', background: 'none', cursor: 'pointer' }}
                      >
                        ❤️ Like ({selectedPost.likes?.length || 0})
                      </button>
                      <span className="footer-btn">💬 {selectedPost.answers?.length || 0} Answers</span>
                    </div>
                    {currentUserId && (selectedPost.user?._id === currentUserId || isAdmin()) && (
                      <button className="footer-btn" onClick={() => handleDelete(selectedPost._id, 'post')} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
                        🗑️ Delete
                      </button>
                    )}
                  </div>
                </div>

                {/* Answers Section */}
                <div id="answers-container">
                  <h3 style={{ color: 'white', margin: '30px 0 20px', fontWeight: 800, fontSize: '1.6rem' }}>
                    Answers ({selectedPost.answers?.length || 0})
                  </h3>
                  {selectedPost.answers?.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px', color: 'white' }}>
                      <p>No answers yet. Share your thoughts!</p>
                    </div>
                  ) : (
                    selectedPost.answers?.map((answer) => {
                      const isAnsLiked = currentUserId && answer.likes?.includes(currentUserId);
                      const canDeleteAns = currentUserId && (answer.user?._id === currentUserId || isAdmin());

                      return (
                        <div className="glass-card answer-card" key={answer._id} style={{ marginLeft: '40px', borderLeft: '4px solid var(--accent-color)' }}>
                          <div className="post-info">
                            <span className="post-user">👤 {answer.user?.name || 'Unknown Traveler'}</span>
                            <span>{getFormattedDate(answer.createdAt)}</span>
                          </div>
                          <div style={{ fontSize: '1.1rem', lineHeight: 1.7, marginBottom: '15px', color: 'var(--text-dark)' }}>{answer.content}</div>
                          <div className="post-footer">
                            <button 
                              className={`footer-btn ${isAnsLiked ? 'liked' : ''}`}
                              onClick={() => handleLike(answer._id, 'answer')}
                              style={{ color: isAnsLiked ? '#e74c3c' : '#666', border: 'none', background: 'none', cursor: 'pointer' }}
                            >
                              ❤️ {answer.likes?.length || 0}
                            </button>
                            {canDeleteAns && (
                              <button className="footer-btn" onClick={() => handleDelete(answer._id, 'answer')} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
                                🗑️ Delete
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Reply Form */}
                {isLoggedIn() ? (
                  <div className="glass-card" style={{ marginTop: '30px' }}>
                    <h3 style={{ marginBottom: '15px', fontWeight: 800 }}>Answer this question</h3>
                    <form onSubmit={handleAddAnswer} className="create-form">
                      <textarea 
                        placeholder="Provide your helpful travel tip or answer..." 
                        value={newAnswer}
                        onChange={(e) => setNewAnswer(e.target.value)}
                        required
                        style={{ width: '100%', minHeight: '100px', padding: '15px', borderRadius: '12px', border: '2px solid #eee' }}
                      />
                      <button type="submit" style={{ width: 'auto', padding: '10px 25px', alignSelf: 'flex-start', background: 'var(--accent-color)', color: 'white', border: 'none', borderRadius: '12px', cursor: 'pointer', fontWeight: 700 }}>
                        Post Answer
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="glass-card" style={{ textStyle: 'center', marginTop: '30px' }}>
                    <p style={{ textAlign: 'center' }}>Please <Link to="/login" style={{ color: 'var(--accent-color)', fontWeight: 700 }}>Login</Link> to share your answer and help the community!</p>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div>
            {/* Feed List View */}
            <header className="feed-header">
              <h1>Travel Community</h1>
              <div className="post-actions">
                <button onClick={() => setModalOpen(true)} className="btn btn-primary" style={{ background: 'var(--accent-color)', border: 'none', color: 'white', borderRadius: '30px', padding: '12px 30px', fontWeight: 700, cursor: 'pointer' }}>
                  + Ask a Question
                </button>
              </div>
            </header>

            {/* Filters & Sort */}
            <div className="feed-controls glass-card" style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
              <div className="control-group" style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'white', padding: '8px 15px', borderRadius: '30px', flex: 1, minWidth: '200px' }}>
                <span>🔍</span>
                <input 
                  type="text" 
                  placeholder="Filter by destination..." 
                  value={destinationFilter}
                  onChange={(e) => setDestinationFilter(e.target.value)}
                  style={{ border: 'none', outline: 'none', width: '100%', fontWeight: 600 }}
                />
              </div>
              <div className="control-group" style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'white', padding: '8px 15px', borderRadius: '30px' }}>
                <span>⇅</span>
                <select 
                  value={sortBy} 
                  onChange={(e) => setSortBy(e.target.value)}
                  style={{ border: 'none', outline: 'none', fontWeight: 600, background: 'transparent' }}
                >
                  <option value="recent">Most Recent</option>
                  <option value="popular">Most Popular</option>
                </select>
              </div>
            </div>

            {/* Posts Grid */}
            <div id="posts-container">
              {loading ? (
                <div className="loader-container">
                  <div className="spinner"></div>
                  <p>Loading discussions...</p>
                </div>
              ) : posts.length === 0 ? (
                <div className="empty-state">
                  <h3>No discussions yet</h3>
                  <p>Be the first to share your travel questions or tips!</p>
                </div>
              ) : (
                posts.map((post) => {
                  const isLiked = currentUserId && post.likes?.includes(currentUserId);
                  const canDelete = currentUserId && (post.user?._id === currentUserId || isAdmin());

                  return (
                    <div 
                      className="glass-card post-card" 
                      key={post._id}
                      onClick={() => loadPostDetail(post._id)}
                    >
                      <div className="post-info">
                        <span className="post-user">👤 {post.user?.name || 'Unknown Traveler'}</span>
                        <span style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                          {post.destination && <span className="post-dest">{post.destination}</span>}
                          <span>{getFormattedDate(post.createdAt)}</span>
                        </span>
                      </div>
                      <h2 className="post-title">{post.title}</h2>
                      <div className="post-content" style={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', color: '#444', lineHeight: 1.6 }}>{post.content}</div>
                      <div className="post-footer">
                        <div style={{ display: 'flex', gap: '20px' }}>
                          <button 
                            className={`footer-btn ${isLiked ? 'liked' : ''}`}
                            onClick={(e) => { e.stopPropagation(); handleLike(post._id, 'post'); }}
                            style={{ color: isLiked ? '#e74c3c' : '#666', border: 'none', background: 'none', cursor: 'pointer' }}
                          >
                            ❤️ {post.likes?.length || 0}
                          </button>
                          <span className="footer-btn">💬 {post.answers?.length || 0} Answers</span>
                        </div>
                        {canDelete && (
                          <button 
                            className="footer-btn" 
                            onClick={(e) => { e.stopPropagation(); handleDelete(post._id, 'post'); }}
                            style={{ border: 'none', background: 'none', cursor: 'pointer' }}
                          >
                            🗑️ Delete
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

      </main>

      {/* Post Modal */}
      {modalOpen && (
        <div id="create-modal" className="modal" style={{ display: 'flex' }}>
          <div className="modal-content glass-card">
            <div className="modal-header" style={{ display: 'flex', justifyWindow: 'space-between', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
              <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--accent-color)' }}>Ask a Question</h2>
              <button onClick={() => setModalOpen(false)} style={{ fontSize: '1.5rem', border: 'none', background: 'none', cursor: 'pointer' }}>×</button>
            </div>
            <form onSubmit={handleCreatePost} className="create-form">
              <input 
                type="text" 
                placeholder="What's your question? (e.g. Best budget hostels in Manali?)" 
                value={newPostTitle}
                onChange={(e) => setNewPostTitle(e.target.value)}
                required
                style={{ padding: '15px', borderRadius: '12px', border: '2px solid #eee', fontSize: '1rem' }}
              />
              <input 
                type="text" 
                placeholder="Destination (Optional, e.g. Manali, Goa)" 
                value={newPostDest}
                onChange={(e) => setNewPostDest(e.target.value)}
                style={{ padding: '15px', borderRadius: '12px', border: '2px solid #eee', fontSize: '1rem' }}
              />
              <textarea 
                placeholder="Add more details about your concern..." 
                value={newPostContent}
                onChange={(e) => setNewPostContent(e.target.value)}
                required
                style={{ padding: '15px', borderRadius: '12px', border: '2px solid #eee', fontSize: '1rem', minHeight: '150px' }}
              />
              <button type="submit" style={{ padding: '15px', background: 'var(--accent-color)', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 700, cursor: 'pointer', boxShadow: '0 10px 20px rgba(255, 122, 89, 0.2)' }}>
                Post Discussion
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
