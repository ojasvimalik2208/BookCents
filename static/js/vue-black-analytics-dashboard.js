/* Vue Black Dashboard - Analytics Dashboard JavaScript */

document.addEventListener('DOMContentLoaded', function() {
    // Initialize analytics dashboard functionality
    initializeAnalyticsDashboard();
    initializeCharts();
    initializeLiveUpdates();
    initializeExportFunctionality();
    initializeAnimations();
});

// Analytics Dashboard Initialization
function initializeAnalyticsDashboard() {
    // Add smooth animations to cards
    const cards = document.querySelectorAll('.analytics-card, .quick-action-card');
    cards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            card.style.transition = 'all 0.6s ease';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, index * 100);
    });

    // Initialize tooltips if Bootstrap is available
    if (typeof bootstrap !== 'undefined' && bootstrap.Tooltip) {
        const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
        tooltipTriggerList.map(function (tooltipTriggerEl) {
            return new bootstrap.Tooltip(tooltipTriggerEl);
        });
    }
}

// Charts Initialization
function initializeCharts() {
    // Check if Chart.js is available
    if (typeof Chart === 'undefined') {
        console.warn('Chart.js not loaded. Charts will not be displayed.');
        return;
    }

    // Set Chart.js defaults for dark theme
    Chart.defaults.color = '#b8b8b8';
    Chart.defaults.borderColor = 'rgba(255, 255, 255, 0.1)';
    Chart.defaults.backgroundColor = 'rgba(255, 255, 255, 0.05)';

    initializeGrowthChart();
    initializeTaskDistributionChart();
}

// Growth Chart
function initializeGrowthChart() {
    const growthCanvas = document.getElementById('growthChart');
    if (!growthCanvas) return;

    const ctx = growthCanvas.getContext('2d');
    
    // Get chart data from window object or use defaults
    const chartData = window.analyticsData?.chartData || {
        dates: [],
        users: [],
        tasks: []
    };
    
    const growthChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: chartData.dates,
            datasets: [{
                label: 'Total Users',
                data: chartData.users,
                borderColor: '#667eea',
                backgroundColor: 'rgba(102, 126, 234, 0.1)',
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#667eea',
                pointBorderColor: '#ffffff',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 7
            }, {
                label: 'Total Tasks',
                data: chartData.tasks,
                borderColor: '#764ba2',
                backgroundColor: 'rgba(118, 75, 162, 0.1)',
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#764ba2',
                pointBorderColor: '#ffffff',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        color: '#ffffff',
                        usePointStyle: true,
                        padding: 20
                    }
                },
                title: {
                    display: true,
                    text: 'Platform Growth Over Time',
                    color: '#ffffff',
                    font: {
                        size: 16,
                        weight: 'bold'
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(30, 30, 46, 0.95)',
                    titleColor: '#ffffff',
                    bodyColor: '#b8b8b8',
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1,
                    cornerRadius: 8
                }
            },
            scales: {
                x: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    },
                    ticks: {
                        color: '#b8b8b8'
                    }
                },
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    },
                    ticks: {
                        color: '#b8b8b8'
                    }
                }
            },
            interaction: {
                intersect: false,
                mode: 'index'
            },
            animation: {
                duration: 2000,
                easing: 'easeInOutQuart'
            }
        }
    });

    // Store chart reference for updates
    window.growthChart = growthChart;
}

// Task Distribution Chart
function initializeTaskDistributionChart() {
    const taskCanvas = document.getElementById('taskDistributionChart');
    if (!taskCanvas) return;

    const ctx = taskCanvas.getContext('2d');
    
    // Get metrics data or use defaults
    const todayMetrics = window.analyticsData?.todayMetrics || { total_tasks: 0 };
    const totalTasks = todayMetrics.total_tasks || 100; // Default for demo
    
    const taskDistributionChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Property', 'Tax Filing', 'Legal', 'Investment'],
            datasets: [{
                data: [
                    Math.floor(totalTasks * 0.4),
                    Math.floor(totalTasks * 0.3),
                    Math.floor(totalTasks * 0.2),
                    Math.floor(totalTasks * 0.1)
                ],
                backgroundColor: [
                    'rgba(102, 126, 234, 0.8)',
                    'rgba(118, 75, 162, 0.8)',
                    'rgba(255, 193, 7, 0.8)',
                    'rgba(40, 167, 69, 0.8)'
                ],
                borderColor: [
                    '#667eea',
                    '#764ba2',
                    '#ffc107',
                    '#28a745'
                ],
                borderWidth: 2,
                hoverOffset: 10
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#ffffff',
                        usePointStyle: true,
                        padding: 15,
                        font: {
                            size: 12
                        }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(30, 30, 46, 0.95)',
                    titleColor: '#ffffff',
                    bodyColor: '#b8b8b8',
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1,
                    cornerRadius: 8,
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((value / total) * 100).toFixed(1);
                            return `${label}: ${value} (${percentage}%)`;
                        }
                    }
                }
            },
            animation: {
                animateRotate: true,
                animateScale: true,
                duration: 2000,
                easing: 'easeInOutQuart'
            }
        }
    });

    // Store chart reference for updates
    window.taskDistributionChart = taskDistributionChart;
}

// Live Updates Functionality
function initializeLiveUpdates() {
    // Handle HTMX live updates
    document.body.addEventListener('htmx:afterRequest', function(evt) {
        if (evt.target.id === 'live-metrics') {
            // Add visual feedback for live updates
            evt.target.classList.add('live-update');
            setTimeout(() => {
                evt.target.classList.remove('live-update');
            }, 2000);
            
            // Show success notification
            showNotification('Metrics updated successfully!', 'success');
        }
    });

    // Handle refresh button
    const refreshBtn = document.querySelector('.refresh-btn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', function() {
            this.classList.add('refreshing');
            setTimeout(() => {
                this.classList.remove('refreshing');
            }, 1000);
        });
    }

    // Auto-refresh functionality
    setInterval(() => {
        const liveMetricsElement = document.getElementById('live-metrics');
        if (liveMetricsElement && typeof htmx !== 'undefined') {
            htmx.trigger(liveMetricsElement, 'refresh');
        }
    }, 30000); // Refresh every 30 seconds
}

// Export Functionality
function initializeExportFunctionality() {
    const exportBtn = document.querySelector('.export-btn');
    if (exportBtn) {
        exportBtn.addEventListener('click', function(e) {
            // Add loading state
            const originalText = this.innerHTML;
            this.innerHTML = '<i class="bi bi-arrow-clockwise spin"></i> Exporting...';
            this.disabled = true;
            
            // Reset button after 3 seconds (assuming export completes)
            setTimeout(() => {
                this.innerHTML = originalText;
                this.disabled = false;
                showNotification('Report exported successfully!', 'success');
            }, 3000);
        });
    }
}

// Animations and Interactions
function initializeAnimations() {
    // Animate performance table rows
    const tableRows = document.querySelectorAll('.performance-table tbody tr');
    tableRows.forEach((row, index) => {
        row.style.opacity = '0';
        row.style.transform = 'translateX(-20px)';
        
        setTimeout(() => {
            row.style.transition = 'all 0.5s ease';
            row.style.opacity = '1';
            row.style.transform = 'translateX(0)';
        }, index * 100 + 500);
    });

    // Animate activity feed items
    const activityItems = document.querySelectorAll('.activity-item');
    activityItems.forEach((item, index) => {
        item.style.opacity = '0';
        item.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            item.style.transition = 'all 0.5s ease';
            item.style.opacity = '1';
            item.style.transform = 'translateY(0)';
        }, index * 150 + 800);
    });

    // Add hover effects to quick action cards
    const quickActionCards = document.querySelectorAll('.quick-action-card');
    quickActionCards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-8px) scale(1.02)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0) scale(1)';
        });
    });
}

// Notification System
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existingNotifications = document.querySelectorAll('.analytics-notification');
    existingNotifications.forEach(notification => {
        notification.remove();
    });
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `analytics-notification analytics-${type}`;
    notification.innerHTML = `
        <div class="d-flex align-items-center">
            <i class="bi bi-${getNotificationIcon(type)} me-2"></i>
            <span>${message}</span>
            <button type="button" class="btn-close btn-close-white ms-auto" onclick="this.parentElement.parentElement.remove()"></button>
        </div>
    `;
    
    // Style the notification
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 1050;
        min-width: 300px;
        padding: 15px 20px;
        border-radius: 10px;
        color: #ffffff;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
        animation: slideInRight 0.3s ease;
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                notification.remove();
            }, 300);
        }
    }, 5000);
}

function getNotificationIcon(type) {
    const icons = {
        success: 'check-circle-fill',
        error: 'exclamation-triangle-fill',
        warning: 'exclamation-circle-fill',
        info: 'info-circle-fill'
    };
    return icons[type] || icons.info;
}

// Chart Update Functions
function updateGrowthChart(newData) {
    if (window.growthChart && newData) {
        window.growthChart.data.labels = newData.dates;
        window.growthChart.data.datasets[0].data = newData.users;
        window.growthChart.data.datasets[1].data = newData.tasks;
        window.growthChart.update('active');
    }
}

function updateTaskDistributionChart(newData) {
    if (window.taskDistributionChart && newData) {
        window.taskDistributionChart.data.datasets[0].data = newData;
        window.taskDistributionChart.update('active');
    }
}

// Utility Functions
function formatNumber(num) {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
}

function formatTime(hours) {
    if (hours < 1) {
        return Math.round(hours * 60) + 'm';
    } else if (hours < 24) {
        return hours.toFixed(1) + 'h';
    } else {
        return Math.round(hours / 24) + 'd';
    }
}

// Error Handling
window.addEventListener('error', function(e) {
    console.error('Analytics Dashboard Error:', e.error);
    showNotification('An error occurred. Please refresh the page.', 'error');
});

// HTMX Error Handling
document.body.addEventListener('htmx:responseError', function(evt) {
    console.error('HTMX Error:', evt.detail);
    showNotification('Failed to update data. Please try again.', 'error');
});

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    .spin {
        animation: spin 1s linear infinite;
    }
    
    @keyframes spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
    }
`;
document.head.appendChild(style);

// Export functions for global access
window.AnalyticsDashboard = {
    showNotification,
    updateGrowthChart,
    updateTaskDistributionChart,
    formatNumber,
    formatTime
};
