/* Vue Black Dashboard - Performance Report Page JavaScript */

document.addEventListener('DOMContentLoaded', function() {
    // Initialize charts
    initializeCharts();
    
    // Initialize print functionality
    initializePrintHandlers();
    
    // Initialize export functionality
    initializeExportHandlers();
    
    // Initialize interactive elements
    initializeInteractiveElements();
});

function initializeCharts() {
    // Task Type Performance Chart
    const typePerformanceCanvas = document.getElementById('taskTypePerformanceChart');
    if (typePerformanceCanvas) {
        const typePerformanceCtx = typePerformanceCanvas.getContext('2d');
        
        new Chart(typePerformanceCtx, {
            type: 'radar',
            data: {
                labels: ['Property', 'Tax Filing', 'Legal', 'Investment'],
                datasets: [{
                    label: 'Completion Rate (%)',
                    data: [85, 92, 78, 88],
                    borderColor: '#5e72e4',
                    backgroundColor: 'rgba(94, 114, 228, 0.2)',
                    borderWidth: 2,
                    pointBackgroundColor: '#5e72e4',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 5
                }, {
                    label: 'Response Time Score',
                    data: [75, 88, 82, 79],
                    borderColor: '#f5365c',
                    backgroundColor: 'rgba(245, 54, 92, 0.2)',
                    borderWidth: 2,
                    pointBackgroundColor: '#f5365c',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 5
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
                            font: {
                                size: 12,
                                weight: '500'
                            }
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: 'rgba(255, 255, 255, 0.2)',
                        borderWidth: 1
                    }
                },
                scales: {
                    r: {
                        beginAtZero: true,
                        max: 100,
                        ticks: {
                            color: 'rgba(255, 255, 255, 0.7)',
                            font: {
                                size: 10
                            }
                        },
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)'
                        },
                        angleLines: {
                            color: 'rgba(255, 255, 255, 0.1)'
                        },
                        pointLabels: {
                            color: '#ffffff',
                            font: {
                                size: 11,
                                weight: '500'
                            }
                        }
                    }
                }
            }
        });
    }
    
    // Monthly Trends Chart
    const monthlyTrendsCanvas = document.getElementById('monthlyTrendsChart');
    if (monthlyTrendsCanvas) {
        const monthlyTrendsCtx = monthlyTrendsCanvas.getContext('2d');
        
        new Chart(monthlyTrendsCtx, {
            type: 'line',
            data: {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
                datasets: [{
                    label: 'Tasks Completed',
                    data: [65, 78, 90, 81, 95, 102],
                    borderColor: '#2dce89',
                    backgroundColor: 'rgba(45, 206, 137, 0.1)',
                    borderWidth: 3,
                    tension: 0.4,
                    pointBackgroundColor: '#2dce89',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 6,
                    pointHoverRadius: 8,
                    fill: true
                }, {
                    label: 'New Clients',
                    data: [12, 19, 15, 22, 18, 25],
                    borderColor: '#fb6340',
                    backgroundColor: 'rgba(251, 99, 64, 0.1)',
                    borderWidth: 3,
                    tension: 0.4,
                    pointBackgroundColor: '#fb6340',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 6,
                    pointHoverRadius: 8,
                    fill: true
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
                            font: {
                                size: 12,
                                weight: '500'
                            },
                            usePointStyle: true,
                            padding: 20
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: 'rgba(255, 255, 255, 0.2)',
                        borderWidth: 1,
                        cornerRadius: 8
                    }
                },
                scales: {
                    x: {
                        ticks: {
                            color: 'rgba(255, 255, 255, 0.7)',
                            font: {
                                size: 11
                            }
                        },
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)',
                            drawBorder: false
                        }
                    },
                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: 'rgba(255, 255, 255, 0.7)',
                            font: {
                                size: 11
                            }
                        },
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)',
                            drawBorder: false
                        }
                    }
                },
                interaction: {
                    intersect: false,
                    mode: 'index'
                }
            }
        });
    }
    
    // Quality Metrics Doughnut Chart
    const qualityMetricsCanvas = document.getElementById('qualityMetricsChart');
    if (qualityMetricsCanvas) {
        const qualityMetricsCtx = qualityMetricsCanvas.getContext('2d');
        
        new Chart(qualityMetricsCtx, {
            type: 'doughnut',
            data: {
                labels: ['Excellent', 'Good', 'Average', 'Needs Improvement'],
                datasets: [{
                    data: [45, 30, 20, 5],
                    backgroundColor: [
                        '#2dce89',
                        '#5e72e4',
                        '#fb6340',
                        '#f5365c'
                    ],
                    borderColor: '#1e1e2e',
                    borderWidth: 3,
                    hoverBorderWidth: 4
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
                            font: {
                                size: 11,
                                weight: '500'
                            },
                            padding: 15,
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleColor: '#ffffff',
                        bodyColor: '#ffffff',
                        borderColor: 'rgba(255, 255, 255, 0.2)',
                        borderWidth: 1,
                        cornerRadius: 8,
                        callbacks: {
                            label: function(context) {
                                return context.label + ': ' + context.parsed + '%';
                            }
                        }
                    }
                },
                cutout: '60%'
            }
        });
    }
}

function initializePrintHandlers() {
    // Print button functionality
    const printBtn = document.querySelector('.vue-black-btn-outline-primary');
    if (printBtn && printBtn.textContent.includes('Print')) {
        printBtn.addEventListener('click', function(e) {
            e.preventDefault();
            window.print();
        });
    }
    
    // Print event handlers for styling
    window.addEventListener('beforeprint', function() {
        document.body.classList.add('printing');
        
        // Ensure charts are visible for printing
        const charts = document.querySelectorAll('canvas');
        charts.forEach(chart => {
            chart.style.maxHeight = '300px';
        });
    });
    
    window.addEventListener('afterprint', function() {
        document.body.classList.remove('printing');
    });
}

function initializeExportHandlers() {
    // Export JSON button functionality
    const exportBtn = document.querySelector('[hx-get*="export_report"]');
    if (exportBtn) {
        exportBtn.addEventListener('click', function(e) {
            // Show loading state
            const originalText = this.innerHTML;
            this.innerHTML = '<i class="bi bi-hourglass-split"></i> Exporting...';
            this.disabled = true;
            
            // Reset after 3 seconds (HTMX will handle the actual export)
            setTimeout(() => {
                this.innerHTML = originalText;
                this.disabled = false;
            }, 3000);
        });
    }
}

function initializeInteractiveElements() {
    // Animate progress bars on scroll
    const progressBars = document.querySelectorAll('.vue-black-progress-fill');
    
    const observerOptions = {
        threshold: 0.5,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const progressObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const progressBar = entry.target;
                const targetWidth = progressBar.getAttribute('data-width') || '0%';
                
                // Animate the progress bar
                setTimeout(() => {
                    progressBar.style.width = targetWidth;
                }, 200);
            }
        });
    }, observerOptions);
    
    progressBars.forEach(bar => {
        // Store the target width and reset
        const currentWidth = bar.style.width || '0%';
        bar.setAttribute('data-width', currentWidth);
        bar.style.width = '0%';
        
        progressObserver.observe(bar);
    });
    
    // Animate metric cards on scroll
    const metricCards = document.querySelectorAll('.vue-black-metric-card');
    
    const metricObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry, index) => {
            if (entry.isIntersecting) {
                setTimeout(() => {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                }, index * 100);
            }
        });
    }, observerOptions);
    
    metricCards.forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        metricObserver.observe(card);
    });
    
    // Table row hover effects
    const tableRows = document.querySelectorAll('.vue-black-table tbody tr');
    tableRows.forEach(row => {
        row.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-2px)';
        });
        
        row.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
        });
    });
    
    // Professional avatar click handler (if needed for future functionality)
    const professionalAvatars = document.querySelectorAll('.vue-black-professional-avatar');
    professionalAvatars.forEach(avatar => {
        avatar.style.cursor = 'pointer';
        avatar.addEventListener('click', function() {
            // Future: Could open professional details modal
            console.log('Professional avatar clicked:', this.textContent);
        });
    });
}

// Utility function to format numbers
function formatNumber(num) {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
}

// Utility function to get performance color
function getPerformanceColor(score) {
    if (score >= 90) return '#2dce89';
    if (score >= 75) return '#5e72e4';
    if (score >= 60) return '#fb6340';
    return '#f5365c';
}

// Export functions for potential external use
window.PerformanceReport = {
    formatNumber,
    getPerformanceColor,
    initializeCharts,
    initializePrintHandlers,
    initializeExportHandlers
};
