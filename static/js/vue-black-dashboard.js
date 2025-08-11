/**
 * Vue Black Dashboard Theme JavaScript for BookCents
 * Authentic Creative Tim Vue Black Dashboard interactions and animations
 * Zero tolerance migration - complete theme transformation
 */

// ===== GLOBAL VARIABLES =====
const VueBlackDashboard = {
    // Animation timing
    TRANSITION_FAST: 150,
    TRANSITION_NORMAL: 300,
    TRANSITION_SLOW: 500,
    
    // Breakpoints
    BREAKPOINT_SM: 576,
    BREAKPOINT_MD: 768,
    BREAKPOINT_LG: 992,
    BREAKPOINT_XL: 1200,
    
    // Initialize the dashboard
    init: function() {
        this.initSidebar();
        this.initNavbar();
        this.initCards();
        this.initButtons();
        this.initTables();
        this.initModals();
        this.initTooltips();
        this.initAnimations();
        this.initResponsive();
        console.log('Vue Black Dashboard initialized successfully');
    }
};

// ===== SIDEBAR FUNCTIONALITY =====
VueBlackDashboard.initSidebar = function() {
    const sidebar = document.querySelector('.vue-black-sidebar');
    const sidebarLinks = document.querySelectorAll('.vue-black-sidebar .nav-link');
    
    if (sidebar && sidebarLinks.length > 0) {
        // Add active state management
        sidebarLinks.forEach(link => {
            link.addEventListener('click', function(e) {
                // Remove active class from all links
                sidebarLinks.forEach(l => l.classList.remove('active'));
                // Add active class to clicked link
                this.classList.add('active');
            });
            
            // Add hover effects
            link.addEventListener('mouseenter', function() {
                this.style.transform = 'translateX(5px)';
            });
            
            link.addEventListener('mouseleave', function() {
                if (!this.classList.contains('active')) {
                    this.style.transform = 'translateX(0)';
                }
            });
        });
        
        // Set active link based on current URL
        const currentPath = window.location.pathname;
        sidebarLinks.forEach(link => {
            if (link.getAttribute('href') === currentPath) {
                link.classList.add('active');
            }
        });
    }
};

// ===== NAVBAR FUNCTIONALITY =====
VueBlackDashboard.initNavbar = function() {
    const navbar = document.querySelector('.vue-black-navbar');
    const navLinks = document.querySelectorAll('.vue-black-navbar .nav-link');
    const dropdownMenus = document.querySelectorAll('.vue-black-navbar .dropdown-menu');
    
    if (navbar) {
        // Add scroll effect to navbar
        window.addEventListener('scroll', function() {
            if (window.scrollY > 50) {
                navbar.style.boxShadow = '0 4px 25px rgba(0, 0, 0, 0.3)';
            } else {
                navbar.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.3)';
            }
        });
        
        // Enhanced hover effects for nav links
        navLinks.forEach(link => {
            link.addEventListener('mouseenter', function() {
                this.style.transform = 'translateY(-2px)';
            });
            
            link.addEventListener('mouseleave', function() {
                this.style.transform = 'translateY(0)';
            });
        });
        
        // Dropdown menu enhancements
        dropdownMenus.forEach(menu => {
            menu.style.opacity = '0';
            menu.style.transform = 'translateY(-10px)';
            menu.style.transition = 'all 0.3s ease';
            
            const toggleButton = menu.previousElementSibling;
            if (toggleButton) {
                toggleButton.addEventListener('click', function() {
                    setTimeout(() => {
                        menu.style.opacity = '1';
                        menu.style.transform = 'translateY(0)';
                    }, 10);
                });
            }
        });
    }
};

// ===== CARD ANIMATIONS =====
VueBlackDashboard.initCards = function() {
    const cards = document.querySelectorAll('.vue-black-card, .stats-card');
    
    cards.forEach(card => {
        // Add entrance animation
        card.classList.add('vue-fade-in');
        
        // Enhanced hover effects
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-8px)';
            this.style.boxShadow = '0 15px 40px rgba(0, 0, 0, 0.3)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
            this.style.boxShadow = '0 4px 25px rgba(0, 0, 0, 0.1)';
        });
    });
    
    // Stats card counter animation
    const statsCards = document.querySelectorAll('.stats-card h3');
    statsCards.forEach(stat => {
        const finalValue = parseInt(stat.textContent.replace(/,/g, ''));
        if (!isNaN(finalValue)) {
            animateCounter(stat, 0, finalValue, 2000);
        }
    });
};

// ===== BUTTON ENHANCEMENTS =====
VueBlackDashboard.initButtons = function() {
    const buttons = document.querySelectorAll('.btn-vue-primary, .btn-vue-success, .btn-vue-info, .btn-vue-warning, .btn-vue-danger');
    
    buttons.forEach(button => {
        // Add ripple effect
        button.addEventListener('click', function(e) {
            const ripple = document.createElement('span');
            const rect = this.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const x = e.clientX - rect.left - size / 2;
            const y = e.clientY - rect.top - size / 2;
            
            ripple.style.width = ripple.style.height = size + 'px';
            ripple.style.left = x + 'px';
            ripple.style.top = y + 'px';
            ripple.classList.add('ripple');
            
            this.appendChild(ripple);
            
            setTimeout(() => {
                ripple.remove();
            }, 600);
        });
        
        // Enhanced hover effects
        button.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-3px)';
        });
        
        button.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
        });
    });
    
    // Add ripple CSS if not exists
    if (!document.querySelector('#ripple-styles')) {
        const style = document.createElement('style');
        style.id = 'ripple-styles';
        style.textContent = `
            .ripple {
                position: absolute;
                border-radius: 50%;
                background: rgba(255, 255, 255, 0.3);
                transform: scale(0);
                animation: ripple-animation 0.6s linear;
                pointer-events: none;
            }
            
            @keyframes ripple-animation {
                to {
                    transform: scale(4);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);
    }
};

// ===== TABLE ENHANCEMENTS =====
VueBlackDashboard.initTables = function() {
    const tables = document.querySelectorAll('.vue-black-table table');
    
    tables.forEach(table => {
        const rows = table.querySelectorAll('tbody tr');
        
        rows.forEach((row, index) => {
            // Add entrance animation with delay
            row.style.opacity = '0';
            row.style.transform = 'translateY(20px)';
            row.style.transition = 'all 0.3s ease';
            
            setTimeout(() => {
                row.style.opacity = '1';
                row.style.transform = 'translateY(0)';
            }, index * 50);
            
            // Enhanced hover effects
            row.addEventListener('mouseenter', function() {
                this.style.backgroundColor = 'rgba(255, 255, 255, 0.08)';
                this.style.transform = 'translateX(5px)';
            });
            
            row.addEventListener('mouseleave', function() {
                this.style.backgroundColor = 'transparent';
                this.style.transform = 'translateX(0)';
            });
        });
    });
};

// ===== MODAL ENHANCEMENTS =====
VueBlackDashboard.initModals = function() {
    const modals = document.querySelectorAll('.vue-black-modal');
    
    modals.forEach(modal => {
        modal.addEventListener('show.bs.modal', function() {
            this.style.opacity = '0';
            setTimeout(() => {
                this.style.opacity = '1';
                this.style.transition = 'opacity 0.3s ease';
            }, 10);
        });
        
        modal.addEventListener('hide.bs.modal', function() {
            this.style.opacity = '0';
        });
    });
};

// ===== TOOLTIP INITIALIZATION =====
VueBlackDashboard.initTooltips = function() {
    // Initialize Bootstrap tooltips if available
    if (typeof bootstrap !== 'undefined' && bootstrap.Tooltip) {
        const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
        tooltipTriggerList.map(function(tooltipTriggerEl) {
            return new bootstrap.Tooltip(tooltipTriggerEl, {
                template: '<div class="tooltip vue-black-tooltip" role="tooltip"><div class="tooltip-arrow"></div><div class="tooltip-inner"></div></div>'
            });
        });
    }
};

// ===== ANIMATIONS =====
VueBlackDashboard.initAnimations = function() {
    // Intersection Observer for scroll animations
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('vue-slide-up');
            }
        });
    }, observerOptions);
    
    // Observe all cards and important elements
    const elementsToAnimate = document.querySelectorAll('.vue-black-card, .stats-card, .vue-black-table');
    elementsToAnimate.forEach(el => observer.observe(el));
    
    // Page load animation
    document.addEventListener('DOMContentLoaded', function() {
        document.body.classList.add('vue-fade-in');
    });
};

// ===== RESPONSIVE FUNCTIONALITY =====
VueBlackDashboard.initResponsive = function() {
    const sidebar = document.querySelector('.vue-black-sidebar');
    const navbar = document.querySelector('.vue-black-navbar');
    
    // Mobile sidebar toggle
    function toggleMobileSidebar() {
        if (window.innerWidth <= VueBlackDashboard.BREAKPOINT_MD) {
            if (sidebar) {
                sidebar.classList.toggle('mobile-hidden');
            }
        }
    }
    
    // Add mobile styles if not exists
    if (!document.querySelector('#mobile-styles')) {
        const style = document.createElement('style');
        style.id = 'mobile-styles';
        style.textContent = `
            @media (max-width: 768px) {
                .vue-black-sidebar.mobile-hidden {
                    transform: translateX(-100%);
                    transition: transform 0.3s ease;
                }
                
                .vue-black-sidebar {
                    position: fixed;
                    top: 0;
                    left: 0;
                    z-index: 1050;
                    height: 100vh;
                    width: 250px;
                    transition: transform 0.3s ease;
                }
                
                .sidebar-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: rgba(0, 0, 0, 0.5);
                    z-index: 1040;
                    opacity: 0;
                    visibility: hidden;
                    transition: all 0.3s ease;
                }
                
                .sidebar-overlay.active {
                    opacity: 1;
                    visibility: visible;
                }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Window resize handler
    window.addEventListener('resize', function() {
        if (window.innerWidth > VueBlackDashboard.BREAKPOINT_MD) {
            if (sidebar) {
                sidebar.classList.remove('mobile-hidden');
            }
        }
    });
    
    // Mobile menu toggle button
    const mobileToggle = document.querySelector('.navbar-toggler');
    if (mobileToggle) {
        mobileToggle.addEventListener('click', toggleMobileSidebar);
    }
};

// ===== UTILITY FUNCTIONS =====

// Counter animation function
function animateCounter(element, start, end, duration) {
    const startTime = performance.now();
    const difference = end - start;
    
    function updateCounter(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Easing function (ease-out)
        const easeOut = 1 - Math.pow(1 - progress, 3);
        const current = Math.floor(start + (difference * easeOut));
        
        element.textContent = current.toLocaleString();
        
        if (progress < 1) {
            requestAnimationFrame(updateCounter);
        } else {
            element.textContent = end.toLocaleString();
        }
    }
    
    requestAnimationFrame(updateCounter);
}

// Smooth scroll function
function smoothScrollTo(target, duration = 800) {
    const targetElement = document.querySelector(target);
    if (!targetElement) return;
    
    const targetPosition = targetElement.offsetTop;
    const startPosition = window.pageYOffset;
    const distance = targetPosition - startPosition;
    let startTime = null;
    
    function animation(currentTime) {
        if (startTime === null) startTime = currentTime;
        const timeElapsed = currentTime - startTime;
        const run = ease(timeElapsed, startPosition, distance, duration);
        window.scrollTo(0, run);
        if (timeElapsed < duration) requestAnimationFrame(animation);
    }
    
    function ease(t, b, c, d) {
        t /= d / 2;
        if (t < 1) return c / 2 * t * t + b;
        t--;
        return -c / 2 * (t * (t - 2) - 1) + b;
    }
    
    requestAnimationFrame(animation);
}

// Show notification function
function showVueNotification(message, type = 'info', duration = 5000) {
    const notification = document.createElement('div');
    notification.className = `vue-black-alert alert-${type} position-fixed`;
    notification.style.cssText = `
        top: 20px;
        right: 20px;
        z-index: 9999;
        max-width: 350px;
        opacity: 0;
        transform: translateX(100%);
        transition: all 0.3s ease;
    `;
    notification.innerHTML = `
        <div class="d-flex align-items-center">
            <i class="bi bi-${getIconForType(type)} me-2"></i>
            <span>${message}</span>
            <button type="button" class="btn-close ms-auto" onclick="this.parentElement.parentElement.remove()"></button>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    // Show animation
    setTimeout(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateX(0)';
    }, 10);
    
    // Auto remove
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => notification.remove(), 300);
    }, duration);
}

function getIconForType(type) {
    const icons = {
        'primary': 'info-circle',
        'success': 'check-circle',
        'info': 'info-circle',
        'warning': 'exclamation-triangle',
        'danger': 'x-circle'
    };
    return icons[type] || 'info-circle';
}

// Loading overlay function
function showLoadingOverlay(message = 'Loading...') {
    const overlay = document.createElement('div');
    overlay.id = 'vue-loading-overlay';
    overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(30, 30, 46, 0.9);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9999;
        opacity: 0;
        transition: opacity 0.3s ease;
    `;
    overlay.innerHTML = `
        <div class="text-center text-white">
            <div class="spinner-border text-primary mb-3" role="status">
                <span class="visually-hidden">Loading...</span>
            </div>
            <div>${message}</div>
        </div>
    `;
    
    document.body.appendChild(overlay);
    setTimeout(() => overlay.style.opacity = '1', 10);
    
    return overlay;
}

function hideLoadingOverlay() {
    const overlay = document.getElementById('vue-loading-overlay');
    if (overlay) {
        overlay.style.opacity = '0';
        setTimeout(() => overlay.remove(), 300);
    }
}

// ===== INITIALIZATION =====

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', VueBlackDashboard.init);
} else {
    VueBlackDashboard.init();
}

// Export for global use
window.VueBlackDashboard = VueBlackDashboard;
window.showVueNotification = showVueNotification;
window.showLoadingOverlay = showLoadingOverlay;
window.hideLoadingOverlay = hideLoadingOverlay;
window.smoothScrollTo = smoothScrollTo;
