/**
 * Vue Black Dashboard Homepage JavaScript
 * Handles homepage interactions, animations, and modal functionality
 */

document.addEventListener('DOMContentLoaded', function() {
    // Initialize homepage animations
    initializeAnimations();
    
    // Initialize registration modal
    initializeRegistrationModal();
    
    // Initialize smooth scrolling
    initializeSmoothScrolling();
    
    // Initialize service card interactions
    initializeServiceCards();
});

/**
 * Initialize slide-up animations for cards
 */
function initializeAnimations() {
    const animatedElements = document.querySelectorAll('.vue-slide-up');
    
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);
    
    animatedElements.forEach(element => {
        element.style.opacity = '0';
        element.style.transform = 'translateY(30px)';
        element.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(element);
    });
}

/**
 * Initialize registration choice modal functionality
 */
function initializeRegistrationModal() {
    const modal = document.getElementById('registrationChoiceModal');
    if (!modal) return;
    
    // Add modal event listeners
    modal.addEventListener('show.bs.modal', function() {
        // Add entrance animation
        const modalDialog = modal.querySelector('.modal-dialog');
        modalDialog.style.transform = 'scale(0.8)';
        modalDialog.style.opacity = '0';
        
        setTimeout(() => {
            modalDialog.style.transition = 'all 0.3s ease';
            modalDialog.style.transform = 'scale(1)';
            modalDialog.style.opacity = '1';
        }, 50);
    });
    
    modal.addEventListener('hide.bs.modal', function() {
        // Add exit animation
        const modalDialog = modal.querySelector('.modal-dialog');
        modalDialog.style.transition = 'all 0.2s ease';
        modalDialog.style.transform = 'scale(0.9)';
        modalDialog.style.opacity = '0';
    });
}

/**
 * Initialize smooth scrolling for anchor links
 */
function initializeSmoothScrolling() {
    const scrollLinks = document.querySelectorAll('a[href^="#"]');
    
    scrollLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                e.preventDefault();
                targetElement.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

/**
 * Initialize service card hover effects and interactions
 */
function initializeServiceCards() {
    const serviceCards = document.querySelectorAll('.service-card');
    
    serviceCards.forEach(card => {
        // Add mouse enter effect
        card.addEventListener('mouseenter', function() {
            // Add subtle pulse animation to icon
            const icon = this.querySelector('.service-icon');
            if (icon) {
                icon.style.animation = 'pulse 0.6s ease-in-out';
            }
        });
        
        // Add mouse leave effect
        card.addEventListener('mouseleave', function() {
            const icon = this.querySelector('.service-icon');
            if (icon) {
                icon.style.animation = '';
            }
        });
        
        // Add click ripple effect
        card.addEventListener('click', function(e) {
            createRippleEffect(e, this);
        });
    });
}

/**
 * Create ripple effect on card click
 */
function createRippleEffect(event, element) {
    const ripple = document.createElement('span');
    const rect = element.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = event.clientX - rect.left - size / 2;
    const y = event.clientY - rect.top - size / 2;
    
    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = x + 'px';
    ripple.style.top = y + 'px';
    ripple.classList.add('ripple');
    
    // Add ripple styles
    ripple.style.position = 'absolute';
    ripple.style.borderRadius = '50%';
    ripple.style.background = 'rgba(102, 126, 234, 0.3)';
    ripple.style.transform = 'scale(0)';
    ripple.style.animation = 'ripple 0.6s linear';
    ripple.style.pointerEvents = 'none';
    
    element.appendChild(ripple);
    
    // Remove ripple after animation
    setTimeout(() => {
        ripple.remove();
    }, 600);
}

/**
 * Add CSS animations dynamically
 */
const style = document.createElement('style');
style.textContent = `
    @keyframes pulse {
        0% { transform: scale(1); }
        50% { transform: scale(1.05); }
        100% { transform: scale(1); }
    }
    
    @keyframes ripple {
        to {
            transform: scale(4);
            opacity: 0;
        }
    }
    
    .service-card {
        position: relative;
        overflow: hidden;
    }
`;
document.head.appendChild(style);
