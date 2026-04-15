/* ==========================================================================
   Microservices Dashboard – Frontend Application
   ========================================================================== */

// ---------------------------------------------------------------------------
// API Helper
// ---------------------------------------------------------------------------
const api = {
  async request(url, options = {}) {
    try {
      const res = await fetch(url, {
        headers: { 'Content-Type': 'application/json', ...options.headers },
        ...options,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      return data;
    } catch (err) {
      if (err.message === 'Failed to fetch') {
        throw new Error('Service unavailable. Is the backend running?');
      }
      throw err;
    }
  },
  get:    (url)       => api.request(url),
  post:   (url, body) => api.request(url, { method: 'POST',   body: JSON.stringify(body) }),
  put:    (url, body) => api.request(url, { method: 'PUT',    body: JSON.stringify(body) }),
  patch:  (url, body) => api.request(url, { method: 'PATCH',  body: JSON.stringify(body) }),
  delete: (url)       => api.request(url, { method: 'DELETE' }),
};

// ---------------------------------------------------------------------------
// Toast Notifications
// ---------------------------------------------------------------------------
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icons = {
    success: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6L9 17l-5-5"/></svg>',
    error:   '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
    info:    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>',
  };

  toast.innerHTML = `${icons[type] || icons.info}<span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ---------------------------------------------------------------------------
// Modal
// ---------------------------------------------------------------------------
function openModal(title, contentHtml) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = contentHtml;
  document.getElementById('modal-overlay').classList.add('open');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
}

document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('modal-overlay').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) closeModal();
});

// ---------------------------------------------------------------------------
// Navigation
// ---------------------------------------------------------------------------
const navItems = document.querySelectorAll('.nav-item[data-view]');
const views = document.querySelectorAll('.view');

function navigateTo(viewName) {
  navItems.forEach((n) => n.classList.toggle('active', n.dataset.view === viewName));
  views.forEach((v) => v.classList.toggle('active', v.id === `view-${viewName}`));

  const titles = { dashboard: 'Dashboard', users: 'Users', orders: 'Orders' };
  document.getElementById('page-title').textContent = titles[viewName] || viewName;

  if (viewName === 'dashboard') loadDashboard();
  if (viewName === 'users') loadUsers();
  if (viewName === 'orders') loadOrders();

  // Close sidebar on mobile
  document.getElementById('sidebar').classList.remove('open');
}

navItems.forEach((item) => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    navigateTo(item.dataset.view);
  });
});

// Card "View All" links
document.querySelectorAll('[data-navigate]').forEach((link) => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    navigateTo(link.dataset.navigate);
  });
});

// Mobile menu toggle
document.getElementById('menu-toggle').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
});

// ---------------------------------------------------------------------------
// Health Check
// ---------------------------------------------------------------------------
async function checkHealth() {
  const dot = document.getElementById('status-indicator');
  const text = document.getElementById('status-text');
  try {
    await api.get('/health');
    dot.className = 'status-dot online';
    text.textContent = 'All services online';
  } catch {
    dot.className = 'status-dot offline';
    text.textContent = 'Services offline';
  }
}

// ---------------------------------------------------------------------------
// Formatting Helpers
// ---------------------------------------------------------------------------
function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

function formatCurrency(amount) {
  return '$' + Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function truncateId(id) {
  return id ? `${id.slice(0, 4)}…${id.slice(-4)}` : '—';
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------
async function loadDashboard() {
  try {
    const [usersRes, ordersRes] = await Promise.all([
      api.get('/api/users?limit=5'),
      api.get('/api/orders?limit=5'),
    ]);

    // Stats
    document.getElementById('total-users').textContent = usersRes.pagination?.total ?? usersRes.data?.length ?? 0;
    document.getElementById('total-orders').textContent = ordersRes.pagination?.total ?? ordersRes.data?.length ?? 0;

    const pendingCount = ordersRes.data?.filter((o) => o.status === 'pending').length ?? 0;
    document.getElementById('pending-orders').textContent = pendingCount;

    const revenue = ordersRes.data?.reduce((sum, o) => sum + (o.totalAmount || 0), 0) ?? 0;
    document.getElementById('total-revenue').textContent = formatCurrency(revenue);

    // Recent users
    const recentUsersEl = document.getElementById('recent-users-list');
    if (!usersRes.data?.length) {
      recentUsersEl.innerHTML = '<div class="empty-state"><p>No users yet</p></div>';
    } else {
      recentUsersEl.innerHTML = usersRes.data.map((u) => `
        <div class="recent-item">
          <div class="recent-item-info">
            <span class="recent-item-name">${escHtml(u.name)}</span>
            <span class="recent-item-sub">${escHtml(u.email)}</span>
          </div>
          <span class="badge badge-${u.role}">${u.role}</span>
        </div>
      `).join('');
    }

    // Recent orders
    const recentOrdersEl = document.getElementById('recent-orders-list');
    if (!ordersRes.data?.length) {
      recentOrdersEl.innerHTML = '<div class="empty-state"><p>No orders yet</p></div>';
    } else {
      recentOrdersEl.innerHTML = ordersRes.data.map((o) => `
        <div class="recent-item">
          <div class="recent-item-info">
            <span class="recent-item-name">${truncateId(o.id || o._id)}</span>
            <span class="recent-item-sub">${o.items?.length ?? 0} item(s) · ${formatCurrency(o.totalAmount)}</span>
          </div>
          <span class="badge badge-${o.status}">${o.status}</span>
        </div>
      `).join('');
    }
  } catch (err) {
    document.getElementById('total-users').textContent = '—';
    document.getElementById('total-orders').textContent = '—';
    document.getElementById('pending-orders').textContent = '—';
    document.getElementById('total-revenue').textContent = '—';
    showToast(err.message, 'error');
  }
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------
let usersPage = 1;

async function loadUsers(page = 1) {
  usersPage = page;
  const tbody = document.getElementById('users-tbody');
  tbody.innerHTML = '<tr><td colspan="6" class="loading-placeholder">Loading users…</td></tr>';

  try {
    const res = await api.get(`/api/users?page=${page}&limit=10`);
    if (!res.data?.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No users found. Click "Add User" to create one.</td></tr>';
      document.getElementById('users-pagination').innerHTML = '';
      return;
    }

    tbody.innerHTML = res.data.map((u) => `
      <tr>
        <td><strong>${escHtml(u.name)}</strong></td>
        <td>${escHtml(u.email)}</td>
        <td><span class="badge badge-${u.role}">${u.role}</span></td>
        <td><span class="badge badge-${u.isActive !== false ? 'active' : 'inactive'}">${u.isActive !== false ? 'Active' : 'Inactive'}</span></td>
        <td>${formatDate(u.createdAt)}</td>
        <td>
          <div class="action-buttons">
            <button class="btn-icon" title="Edit" onclick="editUser('${u.id || u._id}')">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button class="btn-icon danger" title="Delete" onclick="deleteUser('${u.id || u._id}')">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </button>
          </div>
        </td>
      </tr>
    `).join('');

    // Pagination
    const p = res.pagination;
    document.getElementById('users-pagination').innerHTML = `
      <span>Showing ${(p.page - 1) * p.limit + 1}–${Math.min(p.page * p.limit, p.total)} of ${p.total}</span>
      <div style="display:flex;gap:6px">
        <button class="btn btn-sm btn-secondary" ${p.page <= 1 ? 'disabled' : ''} onclick="loadUsers(${p.page - 1})">← Prev</button>
        <button class="btn btn-sm btn-secondary" ${p.page >= p.pages ? 'disabled' : ''} onclick="loadUsers(${p.page + 1})">Next →</button>
      </div>
    `;
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-state" style="color:var(--accent-red)">${escHtml(err.message)}</td></tr>`;
  }
}

// Add User
document.getElementById('btn-add-user').addEventListener('click', () => {
  openModal('Add New User', `
    <form id="user-form">
      <div class="form-group">
        <label for="user-name">Full Name</label>
        <input class="form-control" id="user-name" type="text" placeholder="John Doe" required>
      </div>
      <div class="form-group">
        <label for="user-email">Email Address</label>
        <input class="form-control" id="user-email" type="email" placeholder="john@example.com" required>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label for="user-password">Password</label>
          <input class="form-control" id="user-password" type="password" placeholder="Min 6 characters" required>
        </div>
        <div class="form-group">
          <label for="user-role">Role</label>
          <select class="form-control" id="user-role">
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
        </div>
      </div>
      <div class="form-actions">
        <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn btn-primary">Create User</button>
      </div>
    </form>
  `);

  document.getElementById('user-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/users', {
        name: document.getElementById('user-name').value,
        email: document.getElementById('user-email').value,
        password: document.getElementById('user-password').value,
        role: document.getElementById('user-role').value,
      });
      closeModal();
      showToast('User created successfully', 'success');
      loadUsers();
      loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
});

// Edit User
async function editUser(id) {
  try {
    const res = await api.get(`/api/users/${id}`);
    const u = res.data;

    openModal('Edit User', `
      <form id="edit-user-form">
        <div class="form-group">
          <label for="edit-name">Full Name</label>
          <input class="form-control" id="edit-name" type="text" value="${escAttr(u.name)}" required>
        </div>
        <div class="form-group">
          <label for="edit-email">Email Address</label>
          <input class="form-control" id="edit-email" type="email" value="${escAttr(u.email)}" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="edit-role">Role</label>
            <select class="form-control" id="edit-role">
              <option value="user" ${u.role === 'user' ? 'selected' : ''}>User</option>
              <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
            </select>
          </div>
          <div class="form-group">
            <label for="edit-active">Status</label>
            <select class="form-control" id="edit-active">
              <option value="true" ${u.isActive !== false ? 'selected' : ''}>Active</option>
              <option value="false" ${u.isActive === false ? 'selected' : ''}>Inactive</option>
            </select>
          </div>
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Changes</button>
        </div>
      </form>
    `);

    document.getElementById('edit-user-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.put(`/api/users/${id}`, {
          name: document.getElementById('edit-name').value,
          email: document.getElementById('edit-email').value,
          role: document.getElementById('edit-role').value,
          isActive: document.getElementById('edit-active').value === 'true',
        });
        closeModal();
        showToast('User updated successfully', 'success');
        loadUsers(usersPage);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// Delete User
async function deleteUser(id) {
  openModal('Delete User', `
    <p style="color:var(--text-secondary);margin-bottom:8px;">Are you sure you want to delete this user? This action cannot be undone.</p>
    <div class="form-actions">
      <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
      <button class="btn btn-danger" id="confirm-delete-user">Delete User</button>
    </div>
  `);

  document.getElementById('confirm-delete-user').addEventListener('click', async () => {
    try {
      await api.delete(`/api/users/${id}`);
      closeModal();
      showToast('User deleted', 'success');
      loadUsers(usersPage);
      loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------
let ordersPage = 1;

async function loadOrders(page = 1) {
  ordersPage = page;
  const tbody = document.getElementById('orders-tbody');
  tbody.innerHTML = '<tr><td colspan="7" class="loading-placeholder">Loading orders…</td></tr>';

  try {
    const res = await api.get(`/api/orders?page=${page}&limit=10`);
    if (!res.data?.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No orders found. Click "New Order" to create one.</td></tr>';
      document.getElementById('orders-pagination').innerHTML = '';
      return;
    }

    tbody.innerHTML = res.data.map((o) => `
      <tr>
        <td><code style="color:var(--accent-cyan);font-size:0.85rem">${truncateId(o.id || o._id)}</code></td>
        <td><code style="font-size:0.85rem">${truncateId(o.userId)}</code></td>
        <td>${o.items?.length ?? 0} item(s)</td>
        <td><strong>${formatCurrency(o.totalAmount)}</strong></td>
        <td><span class="badge badge-${o.status}">${o.status}</span></td>
        <td>${formatDate(o.createdAt)}</td>
        <td>
          <div class="action-buttons">
            <button class="btn-icon" title="Update Status" onclick="updateOrderStatus('${o.id || o._id}', '${o.status}')">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button class="btn-icon danger" title="Cancel" onclick="cancelOrder('${o.id || o._id}', '${o.status}')">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
            </button>
          </div>
        </td>
      </tr>
    `).join('');

    const p = res.pagination;
    document.getElementById('orders-pagination').innerHTML = `
      <span>Showing ${(p.page - 1) * p.limit + 1}–${Math.min(p.page * p.limit, p.total)} of ${p.total}</span>
      <div style="display:flex;gap:6px">
        <button class="btn btn-sm btn-secondary" ${p.page <= 1 ? 'disabled' : ''} onclick="loadOrders(${p.page - 1})">← Prev</button>
        <button class="btn btn-sm btn-secondary" ${p.page >= p.pages ? 'disabled' : ''} onclick="loadOrders(${p.page + 1})">Next →</button>
      </div>
    `;
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-state" style="color:var(--accent-red)">${escHtml(err.message)}</td></tr>`;
  }
}

// Add Order – loads user list for selection
document.getElementById('btn-add-order').addEventListener('click', async () => {
  let userOptions = '<option value="">Loading users…</option>';
  try {
    const usersRes = await api.get('/api/users?limit=100');
    if (usersRes.data?.length) {
      userOptions = usersRes.data.map((u) => `<option value="${u.id || u._id}">${escHtml(u.name)} (${escHtml(u.email)})</option>`).join('');
    } else {
      userOptions = '<option value="">No users available – create one first</option>';
    }
  } catch {
    userOptions = '<option value="">Could not load users</option>';
  }

  openModal('Create New Order', `
    <form id="order-form">
      <div class="form-group">
        <label for="order-user">Customer</label>
        <select class="form-control" id="order-user" required>${userOptions}</select>
      </div>
      <div id="order-items-container">
        <label style="font-size:0.85rem;font-weight:600;color:var(--text-secondary);margin-bottom:8px;display:block">Items</label>
        <div class="order-item-row" style="display:flex;gap:8px;margin-bottom:8px">
          <input class="form-control" placeholder="Product name" style="flex:2" required data-field="productName">
          <input class="form-control" placeholder="Qty" type="number" min="1" value="1" style="flex:0.5" required data-field="quantity">
          <input class="form-control" placeholder="Price" type="number" step="0.01" min="0" style="flex:1" required data-field="price">
        </div>
      </div>
      <button type="button" class="btn btn-sm btn-secondary" style="margin-bottom:16px" onclick="addItemRow()">+ Add Item</button>

      <label style="font-size:0.85rem;font-weight:600;color:var(--text-secondary);margin-bottom:8px;display:block">Shipping Address</label>
      <div class="form-group">
        <input class="form-control" id="order-street" placeholder="Street" required>
      </div>
      <div class="form-row">
        <div class="form-group">
          <input class="form-control" id="order-city" placeholder="City" required>
        </div>
        <div class="form-group">
          <input class="form-control" id="order-state" placeholder="State" required>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <input class="form-control" id="order-zip" placeholder="Zip Code" required>
        </div>
        <div class="form-group">
          <input class="form-control" id="order-country" placeholder="Country" value="US">
        </div>
      </div>
      <div class="form-actions">
        <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn btn-primary">Place Order</button>
      </div>
    </form>
  `);

  document.getElementById('order-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const itemRows = document.querySelectorAll('.order-item-row');
    const items = Array.from(itemRows).map((row) => ({
      productName: row.querySelector('[data-field="productName"]').value,
      quantity: parseInt(row.querySelector('[data-field="quantity"]').value),
      price: parseFloat(row.querySelector('[data-field="price"]').value),
    }));

    try {
      await api.post('/api/orders', {
        userId: document.getElementById('order-user').value,
        items,
        shippingAddress: {
          street: document.getElementById('order-street').value,
          city: document.getElementById('order-city').value,
          state: document.getElementById('order-state').value,
          zipCode: document.getElementById('order-zip').value,
          country: document.getElementById('order-country').value || 'US',
        },
      });
      closeModal();
      showToast('Order placed successfully', 'success');
      loadOrders();
      loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
});

function addItemRow() {
  const container = document.getElementById('order-items-container');
  const row = document.createElement('div');
  row.className = 'order-item-row';
  row.style.cssText = 'display:flex;gap:8px;margin-bottom:8px';
  row.innerHTML = `
    <input class="form-control" placeholder="Product name" style="flex:2" required data-field="productName">
    <input class="form-control" placeholder="Qty" type="number" min="1" value="1" style="flex:0.5" required data-field="quantity">
    <input class="form-control" placeholder="Price" type="number" step="0.01" min="0" style="flex:1" required data-field="price">
    <button type="button" class="btn-icon danger" onclick="this.parentElement.remove()" style="flex-shrink:0">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
    </button>
  `;
  container.appendChild(row);
}

// Update Order Status
function updateOrderStatus(id, currentStatus) {
  const allStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
  const options = allStatuses.map((s) =>
    `<option value="${s}" ${s === currentStatus ? 'selected' : ''}>${s.charAt(0).toUpperCase() + s.slice(1)}</option>`
  ).join('');

  openModal('Update Order Status', `
    <form id="status-form">
      <div class="form-group">
        <label for="new-status">New Status</label>
        <select class="form-control" id="new-status">${options}</select>
      </div>
      <div class="form-actions">
        <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn btn-primary">Update</button>
      </div>
    </form>
  `);

  document.getElementById('status-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/api/orders/${id}/status`, {
        status: document.getElementById('new-status').value,
      });
      closeModal();
      showToast('Order status updated', 'success');
      loadOrders(ordersPage);
      loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// Cancel Order
function cancelOrder(id, currentStatus) {
  if (['shipped', 'delivered', 'cancelled'].includes(currentStatus)) {
    showToast(`Cannot cancel order with status "${currentStatus}"`, 'error');
    return;
  }

  openModal('Cancel Order', `
    <p style="color:var(--text-secondary);margin-bottom:8px;">Are you sure you want to cancel this order?</p>
    <div class="form-actions">
      <button class="btn btn-secondary" onclick="closeModal()">Keep Order</button>
      <button class="btn btn-danger" id="confirm-cancel-order">Cancel Order</button>
    </div>
  `);

  document.getElementById('confirm-cancel-order').addEventListener('click', async () => {
    try {
      await api.delete(`/api/orders/${id}`);
      closeModal();
      showToast('Order cancelled', 'success');
      loadOrders(ordersPage);
      loadDashboard();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// ---------------------------------------------------------------------------
// Search
// ---------------------------------------------------------------------------
let searchTimeout;
document.getElementById('search-input').addEventListener('input', (e) => {
  clearTimeout(searchTimeout);
  const query = e.target.value.toLowerCase().trim();
  searchTimeout = setTimeout(() => {
    // Filter visible table rows
    const activeView = document.querySelector('.view.active');
    const rows = activeView?.querySelectorAll('.data-table tbody tr');
    if (!rows) return;
    rows.forEach((row) => {
      const text = row.textContent.toLowerCase();
      row.style.display = text.includes(query) || !query ? '' : 'none';
    });
  }, 200);
});

// ---------------------------------------------------------------------------
// XSS Protection helpers
// ---------------------------------------------------------------------------
function escHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}

function escAttr(str) {
  return (str || '').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ---------------------------------------------------------------------------
// Init
// ---------------------------------------------------------------------------
checkHealth();
loadDashboard();
setInterval(checkHealth, 30000);
