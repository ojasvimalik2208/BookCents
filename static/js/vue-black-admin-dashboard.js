/* Vue Black Dashboard - Admin Dashboard JavaScript */

// Global variables
let clientsData = [];
let professionalsData = [];
let currentNotifications = [];

// Initialize admin dashboard
document.addEventListener('DOMContentLoaded', function() {
    initializeAdminDashboard();
    loadDashboardData();
    setupEventListeners();
});

// Initialize dashboard components
function initializeAdminDashboard() {
    console.log('Vue Black Admin Dashboard initialized');
    
    // Add loading states to tables
    showTableLoading('clients');
    showTableLoading('professionals');
    
    // Setup auto-refresh for notifications
    setInterval(loadNotifications, 30000); // Refresh every 30 seconds
}

// Load all dashboard data
function loadDashboardData() {
    loadClientsData();
    loadProfessionalsData();
    loadNotifications();
}

// Setup event listeners
function setupEventListeners() {
    // Stats card click handlers
    document.querySelectorAll('.admin-stats-card').forEach(card => {
        card.addEventListener('click', function() {
            const target = this.dataset.target;
            if (target) {
                scrollToSection(target);
            }
        });
    });
    
    // Search input handlers
    const searchInputs = document.querySelectorAll('.admin-search-input');
    searchInputs.forEach(input => {
        input.addEventListener('input', debounce(function() {
            const tableType = this.dataset.table;
            filterTable(tableType, this.value);
        }, 300));
    });
}

// Load clients data
function loadClientsData() {
    fetch('/admin-panel/api/get-clients-data/', {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': getCSRFToken(),
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            clientsData = data.clients;
            renderClientsTable(clientsData);
        } else {
            showNotification('Error loading clients data', 'error');
        }
    })
    .catch(error => {
        console.error('Error loading clients:', error);
        showNotification('Failed to load clients data', 'error');
    });
}

// Load professionals data
function loadProfessionalsData() {
    fetch('/admin-panel/api/get-professionals-data/', {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': getCSRFToken(),
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            professionalsData = data.professionals;
            renderProfessionalsTable(professionalsData);
        } else {
            showNotification('Error loading professionals data', 'error');
        }
    })
    .catch(error => {
        console.error('Error loading professionals:', error);
        showNotification('Failed to load professionals data', 'error');
    });
}

// Render clients table
function renderClientsTable(clients) {
    const tableBody = document.getElementById('clients-table-body');
    if (!tableBody) return;
    
    if (clients.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center py-4">
                    <div class="admin-loading">
                        <i class="bi bi-inbox" style="font-size: 3rem; color: #888;"></i>
                        <div class="mt-2">No clients found</div>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = clients.map(client => `
        <tr>
            <td>
                <div class="d-flex align-items-center">
                    <div class="admin-user-avatar">
                        ${client.name.charAt(0).toUpperCase()}
                    </div>
                    <div class="admin-user-info">
                        <h6 class="mb-0">${client.name}</h6>
                        <small>${client.email}</small>
                    </div>
                </div>
            </td>
            <td>
                <a href="${client.dashboard_url}" class="text-vue-info fw-bold">
                    ${client.code}
                </a>
            </td>
            <td>
                <span class="admin-badge ${getStatusBadgeClass(client.status)}">
                    ${client.status}
                </span>
            </td>
            <td>
                <span class="text-white">${client.total_tasks}</span>
            </td>
            <td>
                ${client.assignment ? 
                    `<a href="${client.assignment.dashboard_url}" class="text-vue-success">
                        ${client.assignment.code}
                    </a>` : 
                    '<span class="text-muted">Unassigned</span>'
                }
            </td>
            <td>
                <small class="text-vue-muted">${formatDate(client.date_joined)}</small>
            </td>
            <td>
                <div class="d-flex gap-1">
                    ${client.status === 'Pending Verification' ? 
                        `<button class="admin-action-btn success" onclick="verifyUser(${client.id}, 'client')" title="Verify User">
                            <i class="bi bi-check-circle"></i>
                        </button>` : ''
                    }
                    ${client.status !== 'Blacklisted' ? 
                        `<button class="admin-action-btn danger" onclick="showBlacklistModal(${client.id}, 'client', '${client.name}', 'blacklist')" title="Blacklist User">
                            <i class="bi bi-lock"></i>
                        </button>` : 
                        `<button class="admin-action-btn warning" onclick="showBlacklistModal(${client.id}, 'client', '${client.name}', 'unblacklist')" title="Unblacklist User">
                            <i class="bi bi-unlock"></i>
                        </button>`
                    }
                </div>
            </td>
        </tr>
    `).join('');
}

// Render professionals table
function renderProfessionalsTable(professionals) {
    const tableBody = document.getElementById('professionals-table-body');
    if (!tableBody) return;
    
    if (professionals.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="8" class="text-center py-4">
                    <div class="admin-loading">
                        <i class="bi bi-inbox" style="font-size: 3rem; color: #888;"></i>
                        <div class="mt-2">No professionals found</div>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = professionals.map(professional => `
        <tr>
            <td>
                <div class="d-flex align-items-center">
                    <div class="admin-user-avatar">
                        ${professional.name.charAt(0).toUpperCase()}
                    </div>
                    <div class="admin-user-info">
                        <h6 class="mb-0">${professional.name}</h6>
                        <small>${professional.email}</small>
                    </div>
                </div>
            </td>
            <td>
                <a href="${professional.dashboard_url}" class="text-vue-info fw-bold">
                    ${professional.code}
                </a>
            </td>
            <td>
                <span class="admin-badge info">
                    ${professional.specialization || 'General'}
                </span>
            </td>
            <td>
                <span class="text-white">${professional.experience_years || 0} years</span>
            </td>
            <td>
                <span class="admin-badge ${getStatusBadgeClass(professional.status)}">
                    ${professional.status}
                </span>
            </td>
            <td>
                <span class="text-white">${professional.active_tasks || 0}</span>
            </td>
            <td>
                <small class="text-vue-muted">${formatDate(professional.date_joined)}</small>
            </td>
            <td>
                <div class="d-flex gap-1">
                    ${professional.status === 'Pending Verification' ? 
                        `<button class="admin-action-btn success" onclick="verifyUser(${professional.id}, 'professional')" title="Verify User">
                            <i class="bi bi-check-circle"></i>
                        </button>` : ''
                    }
                    ${professional.status !== 'Blacklisted' ? 
                        `<button class="admin-action-btn danger" onclick="showBlacklistModal(${professional.id}, 'professional', '${professional.name}', 'blacklist')" title="Blacklist User">
                            <i class="bi bi-lock"></i>
                        </button>` : 
                        `<button class="admin-action-btn warning" onclick="showBlacklistModal(${professional.id}, 'professional', '${professional.name}', 'unblacklist')" title="Unblacklist User">
                            <i class="bi bi-unlock"></i>
                        </button>`
                    }
                </div>
            </td>
        </tr>
    `).join('');
}

// Show table loading state
function showTableLoading(tableType) {
    const tableBody = document.getElementById(`${tableType}-table-body`);
    if (!tableBody) return;
    
    const colSpan = tableType === 'clients' ? 7 : 8;
    tableBody.innerHTML = `
        <tr>
            <td colspan="${colSpan}" class="text-center py-4">
                <div class="admin-loading">
                    <div class="spinner-border" role="status">
                        <span class="visually-hidden">Loading...</span>
                    </div>
                    <div class="mt-2">Loading ${tableType} data...</div>
                </div>
            </td>
        </tr>
    `;
}

// Filter table data
function filterTable(tableType, searchTerm) {
    const data = tableType === 'clients' ? clientsData : professionalsData;
    const filteredData = data.filter(item => 
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.code.toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    if (tableType === 'clients') {
        renderClientsTable(filteredData);
    } else {
        renderProfessionalsTable(filteredData);
    }
}

// Refresh table data
function refreshTable(tableType) {
    showTableLoading(tableType);
    
    if (tableType === 'clients') {
        loadClientsData();
    } else {
        loadProfessionalsData();
    }
    
    showNotification(`${tableType.charAt(0).toUpperCase() + tableType.slice(1)} data refreshed`, 'success');
}

// Verify user
function verifyUser(userId, userType) {
    fetch('/admin-panel/api/verify-user/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': getCSRFToken(),
        },
        body: JSON.stringify({
            user_id: userId,
            user_type: userType
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showNotification(data.message, 'success');
            refreshTable(userType === 'client' ? 'clients' : 'professionals');
        } else {
            showNotification(data.error || 'Verification failed', 'error');
        }
    })
    .catch(error => {
        console.error('Error verifying user:', error);
        showNotification('Failed to verify user', 'error');
    });
}

// Show blacklist modal
function showBlacklistModal(userId, userType, username, action) {
    const actionText = action === 'blacklist' ? 'Blacklist' : 'Unblacklist';
    const warningText = action === 'blacklist' ? 
        'This will deactivate the user account and prevent them from logging in.' :
        'This will reactivate the user account and allow them to log in.';
    
    const modalHtml = `
        <div class="modal fade" id="blacklistModal" tabindex="-1" aria-labelledby="blacklistModalLabel" aria-hidden="true">
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content" style="background: linear-gradient(135deg, #1e1e2e 0%, #2a2a3e 100%); border: 1px solid rgba(255, 255, 255, 0.1);">
                    <div class="modal-header" style="border-bottom: 1px solid rgba(255, 255, 255, 0.1);">
                        <h5 class="modal-title text-white" id="blacklistModalLabel">
                            <i class="bi bi-${action === 'blacklist' ? 'exclamation-triangle' : 'info-circle'} me-2"></i>
                            ${actionText} User
                        </h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div class="modal-body text-white">
                        <div class="text-center mb-3">
                            <i class="bi bi-${action === 'blacklist' ? 'exclamation-triangle' : 'info-circle'} text-${action === 'blacklist' ? 'danger' : 'warning'}" style="font-size: 3rem;"></i>
                        </div>
                        <h6 class="text-center mb-3">Are you sure you want to ${action} user <strong>${username}</strong>?</h6>
                        <p class="text-muted text-center">${warningText}</p>
                        ${action === 'blacklist' ? `
                            <div class="mb-3">
                                <label for="blacklistReason" class="form-label">Reason for blacklisting:</label>
                                <textarea class="form-control" id="blacklistReason" rows="3" placeholder="Enter reason for blacklisting this user..." style="background: rgba(255, 255, 255, 0.1); border: 1px solid rgba(255, 255, 255, 0.2); color: #ffffff;"></textarea>
                            </div>
                        ` : ''}
                    </div>
                    <div class="modal-footer" style="border-top: 1px solid rgba(255, 255, 255, 0.1);">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                            <i class="bi bi-x-circle me-1"></i> Cancel
                        </button>
                        <button type="button" class="btn btn-${action === 'blacklist' ? 'danger' : 'warning'}" onclick="executeBlacklistAction(${userId}, '${userType}', '${username}', '${action}')">
                            <i class="bi bi-${action === 'blacklist' ? 'lock' : 'unlock'} me-1"></i> ${actionText}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Remove existing modal if any
    const existingModal = document.getElementById('blacklistModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Add modal to body
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('blacklistModal'));
    modal.show();
    
    // Remove modal from DOM when hidden
    document.getElementById('blacklistModal').addEventListener('hidden.bs.modal', function () {
        this.remove();
    });
}

// Execute blacklist action
function executeBlacklistAction(userId, userType, username, action) {
    const reason = action === 'blacklist' ? document.getElementById('blacklistReason')?.value || '' : '';
    
    fetch('/admin-panel/api/toggle-blacklist/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': getCSRFToken(),
        },
        body: JSON.stringify({
            user_id: userId,
            user_type: userType,
            blacklist: action === 'blacklist',
            reason: reason
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // Close modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('blacklistModal'));
            modal.hide();
            
            // Show success notification
            showNotification(data.message, 'success');
            
            // Refresh the appropriate table
            refreshTable(userType === 'client' ? 'clients' : 'professionals');
        } else {
            showNotification(data.error || 'Unknown error occurred', 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showNotification('An error occurred while updating the user status.', 'error');
    });
}

// Load notifications
function loadNotifications() {
    fetch('/admin-panel/api/get-notifications/', {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': getCSRFToken(),
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            currentNotifications = data.notifications;
            updateNotificationBadge();
        }
    })
    .catch(error => {
        console.error('Error loading notifications:', error);
    });
}

// Update notification badge
function updateNotificationBadge() {
    const badge = document.getElementById('notification-badge');
    if (badge && currentNotifications.length > 0) {
        badge.textContent = currentNotifications.length;
        badge.style.display = 'inline-block';
    } else if (badge) {
        badge.style.display = 'none';
    }
}

// Show notification
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `admin-notification ${type}`;
    notification.innerHTML = `
        <div class="d-flex align-items-center">
            <i class="bi bi-${getNotificationIcon(type)} me-2"></i>
            <span>${message}</span>
            <button type="button" class="btn-close btn-close-white ms-auto" onclick="this.parentElement.parentElement.remove()"></button>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

// Utility functions
function getStatusBadgeClass(status) {
    const statusMap = {
        'Verified': 'success',
        'Pending Verification': 'warning',
        'Blacklisted': 'danger',
        'Active': 'success',
        'Inactive': 'secondary'
    };
    return statusMap[status] || 'secondary';
}

function getNotificationIcon(type) {
    const iconMap = {
        'success': 'check-circle',
        'error': 'exclamation-triangle',
        'warning': 'exclamation-triangle',
        'info': 'info-circle'
    };
    return iconMap[type] || 'info-circle';
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function scrollToSection(sectionId) {
    const element = document.getElementById(sectionId);
    if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
    }
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function getCSRFToken() {
    const token = document.querySelector('meta[name="csrf-token"]');
    if (token) {
        return token.getAttribute('content');
    }
    
    const cookieToken = document.querySelector('[name=csrfmiddlewaretoken]');
    if (cookieToken) {
        return cookieToken.value;
    }
    
    return '';
}

// Export functions for global access
window.adminDashboard = {
    refreshTable,
    verifyUser,
    showBlacklistModal,
    executeBlacklistAction,
    showNotification
};
