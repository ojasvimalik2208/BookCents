// Bookcents Main Page JS - Animations & Sliders
// Use Swiper.js or similar for carousels (can be swapped for Slick/Glide if you prefer)
document.addEventListener('DOMContentLoaded', function() {
    // Fade-in on scroll
    const fadeEls = document.querySelectorAll('.bc-fade-in');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, { threshold: 0.15 });
    fadeEls.forEach(el => observer.observe(el));

    // Example: Swiper slider init
    if (window.Swiper) {
        new Swiper('.bc-swiper', {
            loop: true,
            autoplay: { delay: 4000 },
            pagination: { el: '.swiper-pagination', clickable: true },
            navigation: { nextEl: '.swiper-button-next', prevEl: '.swiper-button-prev' },
        });
    }
});
