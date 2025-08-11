/* Vue Black Dashboard - Admin Task Assignment Page JavaScript */

document.addEventListener('DOMContentLoaded', function() {
    // Initialize task assignment functionality
    initializeTaskAssignment();
    
    // Initialize professional selection handlers
    initializeProfessionalSelection();
    
    // Initialize deadline management
    initializeDeadlineManagement();
    
    // Initialize form validation
    initializeFormValidation();
    
    // Initialize refresh functionality
    initializeRefreshHandlers();
    
    // Initialize modal close handlers
    initializeModalHandlers();
});

function initializeTaskAssignment() {
    // Assignment button handlers
    const assignButtons = document.querySelectorAll('.vue-black-assign-btn');
    assignButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            e.preventDefault();
            const taskId = this.getAttribute('data-task-id');
            if (taskId) {
                openAssignmentModal(taskId);
            }
        });
    });
    
    // Unassignment button handlers
    const unassignButtons = document.querySelectorAll('.vue-black-unassign-btn');
    unassignButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            e.preventDefault();
            const taskId = this.getAttribute('data-task-id');
            if (taskId) {
                handleUnassignTask(taskId);
            }
        });
    });
}

function openAssignmentModal(taskId) {
    console.log('Opening assignment modal for task:', taskId);
    
    // Clear previous form data and errors
    clearInlineErrors();
    resetAssignmentForm();
    
    // Set the task ID in the modal
    const modal = document.getElementById('assignmentModal');
    if (modal) {
        modal.setAttribute('data-task-id', taskId);
        document.getElementById('taskIdInput').value = taskId;
        
        // Try multiple approaches to show the modal
        try {
            // Method 1: Bootstrap 5 Modal
            if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
                const modalInstance = new bootstrap.Modal(modal);
                modalInstance.show();
                console.log('Modal opened with Bootstrap 5');
            } else {
                // Method 2: jQuery Bootstrap (fallback)
                if (typeof $ !== 'undefined' && $.fn.modal) {
                    $(modal).modal('show');
                    console.log('Modal opened with jQuery Bootstrap');
                } else {
                    // Method 3: Manual display (Bootstrap-style)
                    modal.style.display = 'block';
                    modal.classList.add('show');
                    document.body.classList.add('modal-open');
                    
                    // Add modal backdrop
                    const backdrop = document.createElement('div');
                    backdrop.className = 'modal-backdrop fade show';
                    backdrop.style.zIndex = '1050';
                    document.body.appendChild(backdrop);
                    
                    console.log('Modal opened manually with Bootstrap styling');
                }
            }
        } catch (error) {
            console.error('Error opening modal:', error);
            // Fallback to manual display
            modal.style.display = 'block';
            modal.classList.add('show');
            document.body.classList.add('modal-open');
        }
    } else {
        console.error('Assignment modal not found');
    }
}

function handleUnassignTask(taskId) {
    if (confirm('Are you sure you want to unassign this task? The task will become available for reassignment.')) {
        // Show loading state
        const button = document.querySelector(`[data-task-id="${taskId}"].vue-black-unassign-btn`);
        if (button) {
            const originalText = button.innerHTML;
            button.innerHTML = '<i class="bi bi-hourglass-split"></i> Unassigning...';
            button.disabled = true;
            
            // Make API call to unassign task
            fetch(`/admin/unassign-task/${taskId}/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCsrfToken()
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    showSuccessNotification('Task unassigned successfully!');
                    // Refresh the page or update the row
                    setTimeout(() => {
                        window.location.reload();
                    }, 1500);
                } else {
                    showErrorNotification(data.error || 'Failed to unassign task');
                    button.innerHTML = originalText;
                    button.disabled = false;
                }
            })
            .catch(error => {
                console.error('Error unassigning task:', error);
                showErrorNotification('An error occurred while unassigning the task');
                button.innerHTML = originalText;
                button.disabled = false;
            });
        }
    }
}

function initializeProfessionalSelection() {
    const professionalSelect = document.getElementById('professionalSelect');
    if (professionalSelect) {
        professionalSelect.addEventListener('change', function() {
            const selectedOption = this.options[this.selectedIndex];
            const infoDiv = document.getElementById('professionalInfo');
            const detailsDiv = document.getElementById('professionalDetails');
            
            if (selectedOption.value && infoDiv && detailsDiv) {
                const code = selectedOption.dataset.code;
                const name = selectedOption.dataset.name;
                const specialization = selectedOption.dataset.specialization;
                const currentTasks = selectedOption.dataset.currentTasks || '0';
                const maxTasks = selectedOption.dataset.maxTasks || 'Unlimited';
                
                detailsDiv.innerHTML = `
                    <div class="vue-black-professional-preview">
                        <div class="vue-black-professional-avatar">${code.slice(0, 2).toUpperCase()}</div>
                        <div class="vue-black-professional-info">
                            <div><strong>Code:</strong> ${code}</div>
                            <div><strong>Name:</strong> ${name}</div>
                            <div><strong>Specialization:</strong> ${specialization}</div>
                            <div><strong>Current Workload:</strong> ${currentTasks}/${maxTasks} tasks</div>
                        </div>
                    </div>
                `;
                
                infoDiv.classList.remove('d-none');
                
                // Clear any previous errors
                clearFieldError('professionalSelect');
            } else {
                if (infoDiv) infoDiv.classList.add('d-none');
            }
        });
    }
}

function initializeDeadlineManagement() {
    const deadlineInput = document.getElementById('deadlineInput');
    if (deadlineInput) {
        // Set minimum date to today
        const today = new Date().toISOString().split('T')[0];
        deadlineInput.setAttribute('min', today);
        
        deadlineInput.addEventListener('change', function() {
            const deadlineValue = this.value;
            const previewDiv = document.getElementById('deadlinePreview');
            const detailsDiv = document.getElementById('deadlineDetails');
            
            if (deadlineValue && previewDiv && detailsDiv) {
                const daysFromNow = calculateDaysFromNow(deadlineValue);
                const formattedDate = formatDeadlineDisplay(deadlineValue);
                
                let urgencyClass = 'vue-black-deadline-comfortable';
                let urgencyText = 'Comfortable timeline';
                let urgencyIcon = 'bi-check-circle';
                
                if (daysFromNow <= 3) {
                    urgencyClass = 'vue-black-deadline-urgent';
                    urgencyText = 'Urgent deadline';
                    urgencyIcon = 'bi-exclamation-triangle';
                } else if (daysFromNow <= 7) {
                    urgencyClass = 'vue-black-deadline-moderate';
                    urgencyText = 'Moderate timeline';
                    urgencyIcon = 'bi-clock';
                }
                
                detailsDiv.innerHTML = `
                    <div class="vue-black-deadline-preview">
                        <div class="vue-black-deadline-info">
                            <div><strong>Deadline:</strong> ${formattedDate}</div>
                            <div><strong>Time remaining:</strong> ${daysFromNow} day${daysFromNow !== 1 ? 's' : ''}</div>
                        </div>
                        <div class="vue-black-deadline-urgency ${urgencyClass}">
                            <i class="${urgencyIcon}"></i>
                            <div class="vue-black-deadline-text">${urgencyText}</div>
                        </div>
                    </div>
                `;
                
                previewDiv.classList.remove('d-none');
                
                // Clear any previous errors
                clearFieldError('deadlineInput');
            } else {
                if (previewDiv) previewDiv.classList.add('d-none');
            }
        });
    }
}

function initializeFormValidation() {
    const assignTaskBtn = document.getElementById('assignTaskBtn');
    if (assignTaskBtn) {
        assignTaskBtn.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Clear previous errors
            clearInlineErrors();
            
            // Validate form
            const isValid = validateAssignmentForm();
            
            if (isValid) {
                submitAssignmentForm();
            }
        });
    }
}

function validateAssignmentForm() {
    let isValid = true;
    
    // Validate professional selection
    const professionalSelect = document.getElementById('professionalSelect');
    if (!professionalSelect || !professionalSelect.value) {
        showFieldError('professionalSelect', 'Please select a professional to assign this task.');
        isValid = false;
    }
    
    // Validate deadline
    const deadlineInput = document.getElementById('deadlineInput');
    if (!deadlineInput || !deadlineInput.value) {
        showFieldError('deadlineInput', 'Please set a deadline for this task.');
        isValid = false;
    } else {
        // Check if deadline is in the future
        const selectedDate = new Date(deadlineInput.value);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        if (selectedDate < today) {
            showFieldError('deadlineInput', 'Deadline must be in the future.');
            isValid = false;
        }
    }
    
    return isValid;
}

function submitAssignmentForm() {
    const modal = document.getElementById('assignmentModal');
    const taskId = modal ? modal.getAttribute('data-task-id') : null;
    const professionalSelect = document.getElementById('professionalSelect');
    const deadlineInput = document.getElementById('deadlineInput');
    const assignTaskBtn = document.getElementById('assignTaskBtn');
    
    if (!taskId || !professionalSelect || !deadlineInput) {
        showErrorNotification('Form data is incomplete');
        return;
    }
    
    // Show loading state
    const originalText = assignTaskBtn.innerHTML;
    assignTaskBtn.innerHTML = '<i class="bi bi-hourglass-split"></i> Assigning...';
    assignTaskBtn.disabled = true;
    
    // Prepare form data
    const formData = {
        professional_id: professionalSelect.value,
        deadline: deadlineInput.value
    };
    
    // Make API call
    fetch(`/admin/assign-task/${taskId}/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': getCsrfToken()
        },
        body: JSON.stringify(formData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showSuccessNotification('Task assigned successfully!');
            
            // Close modal
            const modalInstance = bootstrap.Modal.getInstance(modal);
            if (modalInstance) {
                modalInstance.hide();
            }
            
            // Refresh the page
            setTimeout(() => {
                window.location.reload();
            }, 1500);
        } else {
            showErrorNotification(data.error || 'Failed to assign task');
            assignTaskBtn.innerHTML = originalText;
            assignTaskBtn.disabled = false;
        }
    })
    .catch(error => {
        console.error('Error assigning task:', error);
        showErrorNotification('An error occurred while assigning the task');
        assignTaskBtn.innerHTML = originalText;
        assignTaskBtn.disabled = false;
    });
}

function initializeRefreshHandlers() {
    const refreshBtn = document.querySelector('.vue-black-refresh-btn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Show loading state
            const originalText = this.innerHTML;
            this.innerHTML = '<i class="bi bi-hourglass-split"></i> Refreshing...';
            this.disabled = true;
            
            // Refresh the page
            setTimeout(() => {
                window.location.reload();
            }, 1000);
        });
    }
}

// Utility Functions
function showFieldError(fieldId, message) {
    const field = document.getElementById(fieldId);
    const errorDiv = document.getElementById(fieldId + 'Error');
    
    if (field) {
        field.classList.add('vue-black-field-error');
        
        // Add visual emphasis to parent card
        const parentCard = field.closest('.vue-black-card');
        if (parentCard) {
            parentCard.style.borderColor = '#f5365c';
            parentCard.style.borderWidth = '2px';
        }
        
        // Focus on the invalid field
        field.focus();
    }
    
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.classList.remove('d-none');
    }
}

function clearFieldError(fieldId) {
    const field = document.getElementById(fieldId);
    const errorDiv = document.getElementById(fieldId + 'Error');
    
    if (field) {
        field.classList.remove('vue-black-field-error');
        
        const parentCard = field.closest('.vue-black-card');
        if (parentCard) {
            parentCard.style.borderColor = '';
            parentCard.style.borderWidth = '';
        }
    }
    
    if (errorDiv) {
        errorDiv.classList.add('d-none');
    }
}

function clearInlineErrors() {
    // Clear all field errors
    ['professionalSelect', 'deadlineInput'].forEach(fieldId => {
        clearFieldError(fieldId);
    });
}

function resetAssignmentForm() {
    const professionalSelect = document.getElementById('professionalSelect');
    const deadlineInput = document.getElementById('deadlineInput');
    const professionalInfo = document.getElementById('professionalInfo');
    const deadlinePreview = document.getElementById('deadlinePreview');
    
    if (professionalSelect) professionalSelect.value = '';
    if (deadlineInput) deadlineInput.value = '';
    if (professionalInfo) professionalInfo.classList.add('d-none');
    if (deadlinePreview) deadlinePreview.classList.add('d-none');
}

function calculateDaysFromNow(dateString) {
    const targetDate = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    targetDate.setHours(0, 0, 0, 0);
    
    const diffTime = targetDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return Math.max(0, diffDays);
}

function formatDeadlineDisplay(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function initializeModalHandlers() {
    const modal = document.getElementById('assignmentModal');
    if (modal) {
        // Close button handler
        const closeButtons = modal.querySelectorAll('[data-bs-dismiss="modal"]');
        closeButtons.forEach(button => {
            button.addEventListener('click', function() {
                closeAssignmentModal();
            });
        });
        
        // Backdrop click handler
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                closeAssignmentModal();
            }
        });
        
        // Escape key handler
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape' && modal.classList.contains('show')) {
                closeAssignmentModal();
            }
        });
    }
}

function closeAssignmentModal() {
    const modal = document.getElementById('assignmentModal');
    if (modal) {
        try {
            // Method 1: Bootstrap 5 Modal
            if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
                const modalInstance = bootstrap.Modal.getInstance(modal);
                if (modalInstance) {
                    modalInstance.hide();
                } else {
                    // Create new instance and hide
                    const newInstance = new bootstrap.Modal(modal);
                    newInstance.hide();
                }
            } else {
                // Method 2: jQuery Bootstrap (fallback)
                if (typeof $ !== 'undefined' && $.fn.modal) {
                    $(modal).modal('hide');
                } else {
                    // Method 3: Manual hide
                    modal.style.display = 'none';
                    modal.classList.remove('show');
                    document.body.classList.remove('modal-open');
                    
                    // Remove backdrop
                    const backdrop = document.querySelector('.modal-backdrop');
                    if (backdrop) {
                        backdrop.remove();
                    }
                }
            }
        } catch (error) {
            console.error('Error closing modal:', error);
            // Fallback to manual hide
            modal.style.display = 'none';
            modal.classList.remove('show');
            document.body.classList.remove('modal-open');
            
            // Remove backdrop
            const backdrop = document.querySelector('.modal-backdrop');
            if (backdrop) {
                backdrop.remove();
            }
        }
    }
}

function getCsrfToken() {
    const token = document.querySelector('[name=csrfmiddlewaretoken]');
    return token ? token.value : '';
}

function showSuccessNotification(message) {
    // Create and show success notification
    const notification = createNotification(message, 'success');
    document.body.appendChild(notification);
    
    // Auto-dismiss after 3 seconds
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

function showErrorNotification(message) {
    // Create and show error notification
    const notification = createNotification(message, 'error');
    document.body.appendChild(notification);
    
    // Auto-dismiss after 5 seconds
    setTimeout(() => {
        notification.remove();
    }, 5000);
}

function createNotification(message, type) {
    const notification = document.createElement('div');
    notification.className = `vue-black-notification vue-black-notification-${type}`;
    notification.innerHTML = `
        <div class="vue-black-notification-content">
            <i class="bi ${type === 'success' ? 'bi-check-circle' : 'bi-exclamation-triangle'}"></i>
            <span>${message}</span>
        </div>
    `;
    
    // Add notification styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 9999;
        padding: 1rem 1.5rem;
        border-radius: 0.5rem;
        color: #ffffff;
        font-weight: 600;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.3);
        animation: slideDown 0.3s ease;
        ${type === 'success' 
            ? 'background: linear-gradient(87deg, #2dce89 0%, #2dcecc 100%);' 
            : 'background: linear-gradient(87deg, #f5365c 0%, #f56036 100%);'
        }
    `;
    
    return notification;
}

// Add CSS for animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideDown {
        from {
            opacity: 0;
            transform: translateX(-50%) translateY(-20px);
        }
        to {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
    }
    
    .vue-black-field-error {
        border-color: #f5365c !important;
        box-shadow: 0 0 0 0.2rem rgba(245, 54, 92, 0.25) !important;
    }
    
    .vue-black-professional-preview {
        display: flex;
        align-items: center;
        gap: 1rem;
        padding: 1rem;
        background: rgba(255, 255, 255, 0.05);
        border-radius: 0.5rem;
        border: 1px solid rgba(255, 255, 255, 0.1);
    }
    
    .vue-black-deadline-preview {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 1rem;
        background: rgba(255, 255, 255, 0.05);
        border-radius: 0.5rem;
        border: 1px solid rgba(255, 255, 255, 0.1);
    }
    
    .vue-black-deadline-urgency {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-weight: 600;
    }
    
    .vue-black-deadline-comfortable { color: #2dce89; }
    .vue-black-deadline-moderate { color: #fb6340; }
    .vue-black-deadline-urgent { color: #f5365c; }
`;
document.head.appendChild(style);

// Export functions for potential external use
window.TaskAssignment = {
    openAssignmentModal,
    handleUnassignTask,
    validateAssignmentForm,
    showSuccessNotification,
    showErrorNotification
};
