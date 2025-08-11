/**
 * Vue Black Dashboard Professional Dashboard JavaScript
 * Handles dashboard interactions, task management, and team functionality
 */

document.addEventListener('DOMContentLoaded', function() {
    // Initialize dashboard components
    initializeDashboard();
    initializeTaskManagement();
    initializeTeamManagement();
    initializeAnimations();
});

/**
 * Initialize dashboard functionality
 */
function initializeDashboard() {
    // Add entrance animations to stat cards
    const statCards = document.querySelectorAll('.stat-card');
    statCards.forEach((card, index) => {
        card.style.animationDelay = `${index * 0.1}s`;
        card.classList.add('fade-in');
    });
    
    // Initialize tooltips
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map(function (tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });
}

/**
 * Initialize task management functionality
 */
function initializeTaskManagement() {
    // Add hover effects to task rows
    const taskRows = document.querySelectorAll('.task-row');
    taskRows.forEach(row => {
        row.addEventListener('mouseenter', function() {
            this.style.transform = 'translateX(5px)';
        });
        
        row.addEventListener('mouseleave', function() {
            this.style.transform = 'translateX(0)';
        });
    });
    
    // Initialize task update modal
    const taskUpdateModal = document.getElementById('taskUpdateModal');
    if (taskUpdateModal) {
        taskUpdateModal.addEventListener('show.bs.modal', function(event) {
            const button = event.relatedTarget;
            const taskId = button.getAttribute('data-task-id');
            if (taskId) {
                document.getElementById('updateTaskId').value = taskId;
            }
        });
        
        taskUpdateModal.addEventListener('hidden.bs.modal', function() {
            // Reset form
            document.getElementById('taskUpdateForm').reset();
        });
    }
}

/**
 * Update task status
 */
function updateTaskStatus(taskId) {
    const modal = new bootstrap.Modal(document.getElementById('taskUpdateModal'));
    document.getElementById('updateTaskId').value = taskId;
    modal.show();
}

/**
 * Submit task status update
 */
function submitTaskUpdate() {
    const form = document.getElementById('taskUpdateForm');
    const formData = new FormData(form);
    const submitBtn = document.querySelector('#taskUpdateModal .btn-primary');
    const originalText = submitBtn.innerHTML;
    
    // Show loading state
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="bi bi-hourglass-split me-2"></i>Updating...';
    
    fetch('/api/update-task-status/', {
        method: 'POST',
        headers: {
            'X-CSRFToken': document.querySelector('[name=csrfmiddlewaretoken]').value,
        },
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // Show success message
            showToast('Task status updated successfully!', 'success');
            
            // Close modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('taskUpdateModal'));
            modal.hide();
            
            // Refresh page to show updated status
            setTimeout(() => {
                location.reload();
            }, 1000);
        } else {
            showToast('Error: ' + data.message, 'error');
        }
    })
    .catch(error => {
        console.error('Error updating task status:', error);
        showToast('Error: Failed to update task status. Please try again.', 'error');
    })
    .finally(() => {
        // Reset button state
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    });
}

/**
 * Initialize team management functionality
 */
function initializeTeamManagement() {
    const teamContainer = document.getElementById('teamMembersContainer');
    const usernameInput = document.getElementById('teamMemberUsername');
    
    if (teamContainer && usernameInput) {
        // Load team members on page load
        loadTeamMembers();
        
        // Add enter key support for username input
        usernameInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                addTeamMember();
            }
        });
        
        // Add input validation
        usernameInput.addEventListener('input', function() {
            const value = this.value.trim();
            const addBtn = document.querySelector('button[onclick="addTeamMember()"]');
            
            if (value.length >= 3) {
                addBtn.disabled = false;
                this.classList.remove('is-invalid');
            } else {
                addBtn.disabled = true;
                if (value.length > 0) {
                    this.classList.add('is-invalid');
                }
            }
        });
    }
}

/**
 * Load team members
 */
function loadTeamMembers() {
    const container = document.getElementById('teamMembersContainer');
    if (!container) return;
    
    container.innerHTML = '<div class="text-center py-3"><i class="bi bi-hourglass-split me-2"></i>Loading team members...</div>';
    
    fetch('/api/team-members/')
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            displayTeamMembers(data.members);
        } else {
            container.innerHTML = '<div class="text-center py-3 text-muted">No team members found</div>';
        }
    })
    .catch(error => {
        console.error('Error loading team members:', error);
        container.innerHTML = '<div class="text-center py-3 text-danger">Error loading team members</div>';
    });
}

/**
 * Display team members
 */
function displayTeamMembers(members) {
    const container = document.getElementById('teamMembersContainer');
    
    if (members.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">
                    <i class="bi bi-people"></i>
                </div>
                <h6 class="empty-state-title">No Team Members</h6>
                <p class="empty-state-text">Add team members to collaborate on tasks.</p>
            </div>
        `;
        return;
    }
    
    const membersHtml = members.map(member => `
        <div class="team-member-card" data-member-id="${member.id}">
            <div class="team-member-info">
                <div class="team-member-avatar">
                    <i class="bi bi-person-circle"></i>
                </div>
                <div class="team-member-details">
                    <div class="team-member-name">${member.first_name} ${member.last_name}</div>
                    <div class="team-member-username">@${member.username}</div>
                    <div class="team-member-role">${member.role || 'Team Member'}</div>
                </div>
            </div>
            <div class="team-member-actions">
                <button class="btn btn-action btn-view" onclick="viewTeamMemberDetails(${member.id})" title="View Details">
                    <i class="bi bi-eye"></i>
                </button>
                <button class="btn btn-action btn-remove" onclick="removeTeamMember(${member.id})" title="Remove Member">
                    <i class="bi bi-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
    
    container.innerHTML = membersHtml;
    
    // Add entrance animations
    const memberCards = container.querySelectorAll('.team-member-card');
    memberCards.forEach((card, index) => {
        card.style.animationDelay = `${index * 0.1}s`;
        card.classList.add('fade-in');
    });
}

/**
 * Add team member
 */
function addTeamMember() {
    const usernameInput = document.getElementById('teamMemberUsername');
    const username = usernameInput.value.trim();
    const addBtn = document.querySelector('button[onclick="addTeamMember()"]');
    const originalText = addBtn.innerHTML;
    
    if (!username || username.length < 3) {
        showToast('Please enter a valid username (at least 3 characters)', 'error');
        return;
    }
    
    // Show loading state
    addBtn.disabled = true;
    addBtn.innerHTML = '<i class="bi bi-hourglass-split me-2"></i>Adding...';
    
    fetch('/api/add-team-member/', {
        method: 'POST',
        headers: {
            'X-CSRFToken': document.querySelector('[name=csrfmiddlewaretoken]').value,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            username: username
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showToast('Team member added successfully!', 'success');
            usernameInput.value = '';
            usernameInput.classList.remove('is-invalid');
            loadTeamMembers(); // Reload team members
        } else {
            showToast('Error: ' + data.message, 'error');
        }
    })
    .catch(error => {
        console.error('Error adding team member:', error);
        showToast('Error: Failed to add team member. Please try again.', 'error');
    })
    .finally(() => {
        // Reset button state
        addBtn.disabled = false;
        addBtn.innerHTML = originalText;
    });
}

/**
 * Remove team member
 */
function removeTeamMember(memberId) {
    if (!confirm('Are you sure you want to remove this team member?')) {
        return;
    }
    
    fetch('/api/remove-team-member/', {
        method: 'POST',
        headers: {
            'X-CSRFToken': document.querySelector('[name=csrfmiddlewaretoken]').value,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            member_id: memberId
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showToast('Team member removed successfully!', 'success');
            loadTeamMembers(); // Reload team members
        } else {
            showToast('Error: ' + data.message, 'error');
        }
    })
    .catch(error => {
        console.error('Error removing team member:', error);
        showToast('Error: Failed to remove team member. Please try again.', 'error');
    });
}

/**
 * View team member details
 */
function viewTeamMemberDetails(memberId) {
    const modal = new bootstrap.Modal(document.getElementById('teamMemberDetailsModal'));
    const content = document.getElementById('teamMemberDetailsContent');
    
    content.innerHTML = `
        <div class="text-center py-4">
            <i class="bi bi-hourglass-split fs-1 text-muted mb-3"></i>
            <h5>Loading Details...</h5>
        </div>
    `;
    
    modal.show();
    
    fetch(`/api/team-member-details/${memberId}/`)
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            const member = data.member;
            content.innerHTML = `
                <div class="team-member-details">
                    <div class="row">
                        <div class="col-md-4 text-center">
                            <div class="member-avatar-large">
                                <i class="bi bi-person-circle"></i>
                            </div>
                            <h5 class="mt-3">${member.first_name} ${member.last_name}</h5>
                            <p class="text-muted">@${member.username}</p>
                        </div>
                        <div class="col-md-8">
                            <h6>Member Information</h6>
                            <div class="member-info-grid">
                                <div class="info-item">
                                    <label>Role:</label>
                                    <span>${member.role || 'Team Member'}</span>
                                </div>
                                <div class="info-item">
                                    <label>Email:</label>
                                    <span>${member.email || 'Not provided'}</span>
                                </div>
                                <div class="info-item">
                                    <label>Joined:</label>
                                    <span>${new Date(member.date_joined).toLocaleDateString()}</span>
                                </div>
                                <div class="info-item">
                                    <label>Status:</label>
                                    <span class="badge bg-success">Active</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        } else {
            content.innerHTML = `
                <div class="text-center py-4">
                    <i class="bi bi-exclamation-triangle fs-1 text-warning mb-3"></i>
                    <h5>Error Loading Details</h5>
                    <p class="text-muted">${data.message}</p>
                </div>
            `;
        }
    })
    .catch(error => {
        console.error('Error loading team member details:', error);
        content.innerHTML = `
            <div class="text-center py-4">
                <i class="bi bi-exclamation-triangle fs-1 text-danger mb-3"></i>
                <h5>Error Loading Details</h5>
                <p class="text-muted">Failed to load team member details. Please try again.</p>
            </div>
        `;
    });
}

/**
 * Initialize page animations
 */
function initializeAnimations() {
    // Add entrance animation to main sections
    const sections = document.querySelectorAll('.stats-section, .tasks-section, .team-section');
    sections.forEach((section, index) => {
        section.style.animationDelay = `${index * 0.2}s`;
        section.classList.add('slide-up');
    });
    
    // Add hover effects to interactive elements
    const interactiveElements = document.querySelectorAll('.stat-card, .btn-action, .team-member-card');
    interactiveElements.forEach(element => {
        element.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-2px)';
        });
        
        element.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
        });
    });
}

/**
 * Show toast notification
 */
function showToast(message, type = 'info') {
    // Create toast container if it doesn't exist
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container position-fixed top-0 end-0 p-3';
        container.style.zIndex = '9999';
        document.body.appendChild(container);
    }
    
    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast align-items-center text-white bg-${type === 'error' ? 'danger' : type === 'success' ? 'success' : 'info'} border-0`;
    toast.setAttribute('role', 'alert');
    toast.innerHTML = `
        <div class="d-flex">
            <div class="toast-body">
                <i class="bi bi-${type === 'error' ? 'exclamation-triangle' : type === 'success' ? 'check-circle' : 'info-circle'}-fill me-2"></i>
                ${message}
            </div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
        </div>
    `;
    
    container.appendChild(toast);
    
    // Initialize and show toast
    const bsToast = new bootstrap.Toast(toast, {
        autohide: true,
        delay: type === 'error' ? 5000 : 3000
    });
    bsToast.show();
    
    // Remove toast after it's hidden
    toast.addEventListener('hidden.bs.toast', function() {
        if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
        }
    });
}

/**
 * Add dynamic CSS for team member cards and other components
 */
const style = document.createElement('style');
style.textContent = `
    .team-member-card {
        background: var(--vue-black-card-background);
        border: 1px solid var(--vue-black-border);
        border-radius: 10px;
        padding: 1.5rem;
        margin-bottom: 1rem;
        display: flex;
        justify-content: space-between;
        align-items: center;
        transition: all 0.3s ease;
    }
    
    .team-member-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);
        border-color: var(--vue-black-primary);
    }
    
    .team-member-info {
        display: flex;
        align-items: center;
        gap: 1rem;
    }
    
    .team-member-avatar {
        font-size: 2.5rem;
        color: var(--vue-black-primary);
    }
    
    .team-member-name {
        color: var(--vue-black-text);
        font-weight: 600;
        margin-bottom: 0.25rem;
    }
    
    .team-member-username {
        color: var(--vue-black-muted);
        font-size: 0.9rem;
        margin-bottom: 0.25rem;
    }
    
    .team-member-role {
        color: var(--vue-black-info);
        font-size: 0.8rem;
        font-weight: 500;
    }
    
    .team-member-actions {
        display: flex;
        gap: 0.5rem;
    }
    
    .btn-remove {
        background: rgba(220, 53, 69, 0.1);
        color: var(--vue-black-danger);
    }
    
    .btn-remove:hover {
        background: var(--vue-black-danger);
        color: white;
    }
    
    .member-avatar-large {
        font-size: 4rem;
        color: var(--vue-black-primary);
    }
    
    .member-info-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 1rem;
        margin-top: 1rem;
    }
    
    .info-item {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
    }
    
    .info-item label {
        font-weight: 600;
        color: var(--vue-black-muted);
        font-size: 0.9rem;
    }
    
    .info-item span {
        color: var(--vue-black-text);
        font-weight: 500;
    }
    
    @media (max-width: 768px) {
        .team-member-card {
            flex-direction: column;
            align-items: flex-start;
            gap: 1rem;
        }
        
        .team-member-actions {
            width: 100%;
            justify-content: flex-end;
        }
        
        .member-info-grid {
            grid-template-columns: 1fr;
        }
    }
`;
document.head.appendChild(style);
