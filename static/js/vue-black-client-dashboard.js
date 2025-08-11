/* Vue Black Dashboard - Client Dashboard JavaScript */

// Global variables
let taskFormVisible = false;
let currentTasks = [];

// Initialize client dashboard
document.addEventListener('DOMContentLoaded', function() {
    initializeClientDashboard();
    setupEventListeners();
    loadDashboardData();
});

// Initialize dashboard components
function initializeClientDashboard() {
    console.log('Vue Black Client Dashboard initialized');
    
    // Set progress bar widths from data attributes
    document.querySelectorAll('.client-progress-bar[data-width]').forEach(function(bar) {
        const width = bar.getAttribute('data-width');
        bar.style.width = width + '%';
    });
    
    // Initialize task cards animations
    animateTaskCards();
}

// Setup event listeners
function setupEventListeners() {
    // Task creation form submission
    const createTaskForm = document.getElementById('create-task-form');
    if (createTaskForm) {
        createTaskForm.addEventListener('submit', handleTaskFormSubmission);
    }
    
    // Task card hover effects
    document.querySelectorAll('.client-task-card').forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-5px)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
        });
    });
    
    // Stats card click effects
    document.querySelectorAll('.client-stats-card').forEach(card => {
        card.addEventListener('click', function() {
            this.style.transform = 'scale(0.98)';
            setTimeout(() => {
                this.style.transform = 'translateY(-5px)';
            }, 150);
        });
    });
}

// Load dashboard data
function loadDashboardData() {
    // Load any dynamic data if needed
    refreshTaskStatuses();
}

// Toggle task creation form visibility
function toggleTaskForm() {
    const form = document.getElementById('task-creation-form');
    const messageDiv = document.getElementById('task-message');
    
    if (!form) return;
    
    if (!taskFormVisible) {
        // Show form
        form.style.display = 'block';
        form.classList.add('client-task-form');
        taskFormVisible = true;
        
        // Clear any previous messages
        if (messageDiv) {
            messageDiv.style.display = 'none';
            messageDiv.className = 'alert';
            messageDiv.innerHTML = '';
        }
        
        // Reset form
        const taskForm = document.getElementById('create-task-form');
        if (taskForm) {
            taskForm.reset();
        }
        
        // Scroll to form with smooth animation
        form.scrollIntoView({ behavior: 'smooth', block: 'start' });
        
        // Focus on first input
        const firstInput = form.querySelector('select, input, textarea');
        if (firstInput) {
            setTimeout(() => firstInput.focus(), 300);
        }
    } else {
        // Hide form
        form.style.display = 'none';
        taskFormVisible = false;
    }
}

// Handle task form submission
function handleTaskFormSubmission(e) {
    e.preventDefault();
    
    const form = e.target;
    const formData = new FormData(form);
    const messageDiv = document.getElementById('task-message');
    const submitBtn = form.querySelector('button[type="submit"]');
    
    if (!messageDiv || !submitBtn) return;
    
    // Show loading state
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="bi bi-hourglass-split me-2"></i>Creating...';
    
    // Get CSRF token
    const csrfToken = document.querySelector('[name=csrfmiddlewaretoken]');
    if (!csrfToken) {
        showTaskMessage('error', 'Security token not found. Please refresh the page.');
        resetSubmitButton(submitBtn);
        return;
    }
    
    fetch('/dashboard/create-task/', {
        method: 'POST',
        body: formData,
        headers: {
            'X-CSRFToken': csrfToken.value
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // Show success message
            showTaskMessage('success', data.message);
            
            // Reset form
            form.reset();
            
            // Show success notification
            showNotification('Task created successfully!', 'success');
            
            // Refresh page after 2 seconds to show new task
            setTimeout(() => {
                window.location.reload();
            }, 2000);
        } else {
            // Show error message
            let errorMsg = 'Error creating task:';
            if (data.errors) {
                errorMsg += '<ul class="mb-0 mt-2">';
                for (const [field, errors] of Object.entries(data.errors)) {
                    errors.forEach(error => {
                        errorMsg += `<li>${field}: ${error}</li>`;
                    });
                }
                errorMsg += '</ul>';
            } else if (data.message) {
                errorMsg += ' ' + data.message;
            }
            showTaskMessage('error', errorMsg);
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showTaskMessage('error', 'An unexpected error occurred. Please try again.');
    })
    .finally(() => {
        resetSubmitButton(submitBtn);
        
        // Scroll to message
        if (messageDiv) {
            messageDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    });
}

// Show task form message
function showTaskMessage(type, message) {
    const messageDiv = document.getElementById('task-message');
    if (!messageDiv) return;
    
    const iconMap = {
        'success': 'bi-check-circle',
        'error': 'bi-exclamation-triangle',
        'warning': 'bi-exclamation-triangle',
        'info': 'bi-info-circle'
    };
    
    const alertClass = type === 'error' ? 'alert-danger' : `alert-${type}`;
    const icon = iconMap[type] || 'bi-info-circle';
    
    messageDiv.className = `alert ${alertClass}`;
    messageDiv.innerHTML = `<i class="bi ${icon} me-2"></i>${message}`;
    messageDiv.style.display = 'block';
}

// Reset submit button state
function resetSubmitButton(submitBtn) {
    if (!submitBtn) return;
    
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<i class="bi bi-plus-circle me-2"></i>Create Task';
}

// Animate task cards on load
function animateTaskCards() {
    const taskCards = document.querySelectorAll('.client-task-card');
    taskCards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            card.style.transition = 'all 0.5s ease';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, index * 100);
    });
}

// Refresh task statuses
function refreshTaskStatuses() {
    // Update progress bars with animation
    document.querySelectorAll('.client-progress-bar').forEach(bar => {
        const width = bar.getAttribute('data-width') || '0';
        bar.style.width = '0%';
        
        setTimeout(() => {
            bar.style.width = width + '%';
        }, 500);
    });
}

// View task details
function viewTaskDetails(taskId) {
    if (taskId) {
        window.location.href = `/dashboard/task/${taskId}/`;
    }
}

// Show notification
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `client-notification ${type}`;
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

// Get notification icon
function getNotificationIcon(type) {
    const iconMap = {
        'success': 'check-circle',
        'error': 'exclamation-triangle',
        'warning': 'exclamation-triangle',
        'info': 'info-circle'
    };
    return iconMap[type] || 'info-circle';
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Format time
function formatTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
    });
}

// Calculate days until deadline
function calculateDaysUntilDeadline(deadlineString) {
    const deadline = new Date(deadlineString);
    const now = new Date();
    const diffTime = deadline - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
}

// Get deadline urgency class
function getDeadlineUrgencyClass(days) {
    if (days <= 3) return 'urgent';
    if (days <= 7) return 'moderate';
    return 'normal';
}

// Update task progress
function updateTaskProgress(taskId, progress) {
    const progressBar = document.querySelector(`[data-task-id="${taskId}"] .client-progress-bar`);
    if (progressBar) {
        progressBar.style.width = progress + '%';
        progressBar.setAttribute('data-width', progress);
    }
}

// Handle task card click
function handleTaskCardClick(taskId) {
    const taskCard = document.querySelector(`[data-task-id="${taskId}"]`);
    if (taskCard) {
        taskCard.style.transform = 'scale(0.98)';
        setTimeout(() => {
            viewTaskDetails(taskId);
        }, 150);
    }
}

// Initialize tooltips
function initializeTooltips() {
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map(function (tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });
}

// Smooth scroll to element
function smoothScrollTo(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
    }
}

// Debounce function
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

// Export functions for global access
window.clientDashboard = {
    toggleTaskForm,
    viewTaskDetails,
    showNotification,
    updateTaskProgress,
    handleTaskCardClick,
    refreshTaskStatuses
};

// Initialize tooltips when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    if (typeof bootstrap !== 'undefined' && bootstrap.Tooltip) {
        initializeTooltips();
    }
});
