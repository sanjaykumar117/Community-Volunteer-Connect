/* ============================================
   Community Volunteer Connect – Core JS
   ============================================ */

const API_URL = 'http://localhost:5000/api';

/* ---------- Auth helpers ---------- */
const Auth = {
  setToken: (t) => localStorage.setItem('cvc_token', t),
  getToken: () => localStorage.getItem('cvc_token'),
  setUser:  (u) => localStorage.setItem('cvc_user', JSON.stringify(u)),
  getUser:  () => JSON.parse(localStorage.getItem('cvc_user') || 'null'),
  isAuthenticated: () => !!localStorage.getItem('cvc_token'),
  logout: () => {
    localStorage.removeItem('cvc_token');
    localStorage.removeItem('cvc_user');
    window.location.href = 'index.html';
  }
};

/* ---------- Navigation ---------- */
function updateNavigation() {
  const navLinks = document.getElementById('nav-links');
  if (!navLinks) return;

  if (Auth.isAuthenticated()) {
    const user = Auth.getUser();
    navLinks.innerHTML = `
      <li><a href="opportunities.html" class="nav-link" style="color:var(--text-muted);text-decoration:none;padding:0.4rem 0.75rem;font-weight:500;">Browse</a></li>
      <li><a href="dashboard.html" class="nav-link" style="color:var(--text-muted);text-decoration:none;padding:0.4rem 0.75rem;font-weight:500;">Dashboard</a></li>
      <li><a href="#" onclick="Auth.logout()" class="btn-nav-cta" style="background:rgba(239,68,68,0.15);color:#f87171;border:1px solid rgba(239,68,68,0.3);border-radius:8px;padding:0.4rem 1rem;text-decoration:none;font-weight:600;font-size:0.85rem;">Logout (${user.name})</a></li>`;
  } else {
    navLinks.innerHTML = `
      <li><a href="opportunities.html" class="nav-link" style="color:var(--text-muted);text-decoration:none;padding:0.4rem 0.75rem;font-weight:500;">Browse</a></li>
      <li><a href="login.html" style="color:var(--text-muted);text-decoration:none;padding:0.4rem 0.75rem;font-weight:500;">Login</a></li>
      <li><a href="register.html" class="btn-primary-cta" style="padding:0.4rem 1.25rem;font-size:0.9rem;">Register</a></li>`;
  }
}

/* ---------- Sign Up for Opportunity ---------- */
async function signUpForOpportunity(id) {
  if (!Auth.isAuthenticated()) {
    if (confirm('You need to be logged in to sign up. Go to login page?')) {
      window.location.href = 'login.html';
    }
    return;
  }
  const user = Auth.getUser();
  if (user.role !== 'volunteer') {
    showToast('Only volunteers can sign up for opportunities.', 'error');
    return;
  }
  try {
    const res = await fetch(`${API_URL}/signups/${id}`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${Auth.getToken()}` }
    });
    const data = await res.json();
    if (res.ok) {
      showToast('Successfully signed up! Check your dashboard.', 'success');
    } else {
      showToast(data.error || 'Failed to sign up.', 'error');
    }
  } catch(e) {
    showToast('Cannot reach server. Is the backend running?', 'error');
  }
}

/* ---------- Toast Notifications ---------- */
function showToast(message, type = 'info') {
  const existing = document.getElementById('cvc-toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.id = 'cvc-toast';
  const colors = {
    success: { bg: 'rgba(0,212,170,0.15)', border: 'rgba(0,212,170,0.4)', color: '#00d4aa' },
    error:   { bg: 'rgba(239,68,68,0.15)',  border: 'rgba(239,68,68,0.4)',  color: '#f87171' },
    info:    { bg: 'rgba(124,58,237,0.15)', border: 'rgba(124,58,237,0.4)', color: '#a78bfa' }
  };
  const c = colors[type] || colors.info;
  toast.style.cssText = `
    position:fixed;bottom:2rem;right:2rem;z-index:99999;
    background:${c.bg};border:1px solid ${c.border};color:${c.color};
    padding:0.9rem 1.5rem;border-radius:12px;font-weight:600;font-size:0.9rem;
    box-shadow:0 8px 32px rgba(0,0,0,0.4);backdrop-filter:blur(20px);
    animation:fadeUp 0.3s ease;max-width:360px;`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast && toast.remove(), 4000);
}
