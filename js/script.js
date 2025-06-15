// Mutley Motos - Main JavaScript File

document.addEventListener('DOMContentLoaded', function() {
    
    // Header scroll effect
    initHeaderScroll();
    
    // Smooth scrolling for navigation links
    initSmoothScrolling();
    
    // Search functionality
    initSearch();
    
    // Contact form handling
    initContactForm();
    
    // Mobile menu (if needed)
    initMobileMenu();
    
    // Animation on scroll
    initScrollAnimations();
    
    // Category cards interaction
    initCategoryCards();
});

// Header scroll effect
function initHeaderScroll() {
    const header = document.querySelector('.header');
    let lastScroll = 0;
    
    window.addEventListener('scroll', () => {
        const currentScroll = window.pageYOffset;
        
        if (currentScroll > 100) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
        
        // Hide header on scroll down, show on scroll up
        if (currentScroll > lastScroll && currentScroll > 200) {
            header.style.transform = 'translateY(-100%)';
        } else {
            header.style.transform = 'translateY(0)';
        }
        
        lastScroll = currentScroll;
    });
}

// Smooth scrolling for navigation links
function initSmoothScrolling() {
    const navLinks = document.querySelectorAll('a[href^="#"]');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            const targetId = this.getAttribute('href').substring(1);
            const targetElement = document.getElementById(targetId);
            
            if (targetElement) {
                const headerHeight = document.querySelector('.header').offsetHeight;
                const targetPosition = targetElement.offsetTop - headerHeight - 20;
                
                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });
}

// Search functionality
function initSearch() {
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');
    const categoryCards = document.querySelectorAll('.category-card');
    
    // Sample parts data for search
    const partsData = {
        'motor': ['pistão', 'anel', 'junta', 'biela', 'virabrequim', 'válvula', 'comando'],
        'freios': ['pastilha', 'disco', 'cabo', 'fluido', 'pinça', 'tambor', 'lona'],
        'suspensão': ['amortecedor', 'mola', 'bengala', 'retentor', 'bieleta', 'pivô'],
        'pneus': ['radial', 'diagonal', 'tubeless', 'câmara', 'válvula', 'protetor'],
        'escapamentos': ['ponteira', 'coletor', 'silencioso', 'abraçadeira', 'curva'],
        'acessórios': ['capacete', 'luva', 'bota', 'jaqueta', 'protetor', 'baú', 'suporte']
    };
    
    function performSearch() {
        const searchTerm = searchInput.value.toLowerCase().trim();
        
        if (searchTerm === '') {
            // Show all categories
            categoryCards.forEach(card => {
                card.style.display = 'block';
                card.style.opacity = '1';
                card.style.transform = 'translateY(0)';
            });
            return;
        }
        
        categoryCards.forEach(card => {
            const categoryTitle = card.querySelector('h3').textContent.toLowerCase();
            const categoryKey = categoryTitle.includes('motor') ? 'motor' :
                              categoryTitle.includes('freio') ? 'freios' :
                              categoryTitle.includes('suspensão') ? 'suspensão' :
                              categoryTitle.includes('pneu') ? 'pneus' :
                              categoryTitle.includes('escapamento') ? 'escapamentos' :
                              categoryTitle.includes('acessório') ? 'acessórios' : '';
            
            let shouldShow = false;
            
            // Check if search term matches category title
            if (categoryTitle.includes(searchTerm)) {
                shouldShow = true;
            }
            
            // Check if search term matches any parts in this category
            if (categoryKey && partsData[categoryKey]) {
                const matchingParts = partsData[categoryKey].filter(part => 
                    part.includes(searchTerm)
                );
                if (matchingParts.length > 0) {
                    shouldShow = true;
                    // Update card description to highlight matching parts
                    const description = card.querySelector('p');
                    description.textContent = `Encontramos: ${matchingParts.join(', ')}`;
                }
            }
            
            if (shouldShow) {
                card.style.display = 'block';
                card.style.opacity = '1';
                card.style.transform = 'translateY(0)';
            } else {
                card.style.opacity = '0.3';
                card.style.transform = 'translateY(10px)';
            }
        });
    }
    
    searchBtn.addEventListener('click', performSearch);
    searchInput.addEventListener('keyup', function(e) {
        if (e.key === 'Enter') {
            performSearch();
        }
    });
    
    // Real-time search as user types
    searchInput.addEventListener('input', function() {
        setTimeout(performSearch, 300);
    });
}

// Contact form handling
function initContactForm() {
    const contactForm = document.querySelector('.contact-form form');
    
    if (contactForm) {
        contactForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const formData = new FormData(this);
            const name = this.querySelector('input[type="text"]').value;
            const phone = this.querySelector('input[type="tel"]').value;
            const email = this.querySelector('input[type="email"]').value;
            const message = this.querySelector('textarea').value;
            
            // Basic validation
            if (!name || !phone || !email || !message) {
                showNotification('Por favor, preencha todos os campos.', 'error');
                return;
            }
            
            // Phone validation (basic Brazilian format)
            const phoneRegex = /^\(\d{2}\)\s\d{4,5}-\d{4}$/;
            if (!phoneRegex.test(phone)) {
                showNotification('Por favor, insira um telefone válido no formato (XX) XXXXX-XXXX', 'error');
                return;
            }
            
            // Email validation
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                showNotification('Por favor, insira um e-mail válido.', 'error');
                return;
            }
            
            // Create WhatsApp message
            const whatsappMessage = `Olá! Meu nome é ${name}.
            
Telefone: ${phone}
E-mail: ${email}

Mensagem: ${message}

Enviado através do site Mutley Motos.`;
            
            const whatsappUrl = `https://wa.me/5561992341533?text=${encodeURIComponent(whatsappMessage)}`;
            
            // Open WhatsApp
            window.open(whatsappUrl, '_blank');
            
            // Show success message
            showNotification('Redirecionando para WhatsApp...', 'success');
            
            // Reset form
            this.reset();
        });
    }
}

// Mobile menu functionality
function initMobileMenu() {
    // This would be implemented if we add a hamburger menu for mobile
    // For now, the navigation is simplified for mobile in CSS
}

// Animation on scroll
function initScrollAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-in');
            }
        });
    }, observerOptions);
    
    // Elements to animate
    const animateElements = document.querySelectorAll('.category-card, .service-item, .about-content, .contact-content');
    animateElements.forEach(el => {
        observer.observe(el);
    });
}

// Category cards interaction
function initCategoryCards() {
    const categoryCards = document.querySelectorAll('.category-card');
    
    categoryCards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            // Add racing sound effect simulation
            this.style.setProperty('--hover-scale', '1.05');
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.setProperty('--hover-scale', '1');
        });
        
        // Click handler for category cards
        const button = card.querySelector('.btn');
        if (button) {
            button.addEventListener('click', function(e) {
                e.preventDefault();
                const categoryName = card.querySelector('h3').textContent;
                showCategoryDetails(categoryName);
            });
        }
    });
}

// Show category details (could be expanded to show actual parts)
function showCategoryDetails(categoryName) {
    const partsInfo = {
        'MOTOR': {
            parts: ['Pistões', 'Anéis', 'Juntas', 'Bielas', 'Virabrequins', 'Válvulas', 'Comandos'],
            description: 'Peças essenciais para o motor da sua moto'
        },
        'FREIOS': {
            parts: ['Pastilhas', 'Discos', 'Cabos', 'Fluido', 'Pinças', 'Tambores'],
            description: 'Sistema de freios completo para sua segurança'
        },
        'SUSPENSÃO': {
            parts: ['Amortecedores', 'Molas', 'Bengalas', 'Retentores', 'Bieletas'],
            description: 'Conforto e estabilidade para sua pilotagem'
        },
        'PNEUS': {
            parts: ['Pneus Radiais', 'Pneus Diagonais', 'Câmaras', 'Válvulas', 'Protetores'],
            description: 'Aderência e segurança em qualquer terreno'
        },
        'ESCAPAMENTOS': {
            parts: ['Ponteiras', 'Coletores', 'Silenciosos', 'Abraçadeiras', 'Curvas'],
            description: 'Performance e som perfeito para sua moto'
        },
        'ACESSÓRIOS': {
            parts: ['Capacetes', 'Luvas', 'Botas', 'Jaquetas', 'Protetores', 'Baús'],
            description: 'Equipamentos de proteção e conforto'
        }
    };
    
    const info = partsInfo[categoryName.toUpperCase()];
    if (info) {
        const message = `${categoryName} - ${info.description}

Peças disponíveis:
${info.parts.join(', ')}

Entre em contato para mais informações!`;
        
        const whatsappUrl = `https://wa.me/5561992341533?text=${encodeURIComponent(message)}`;
        window.open(whatsappUrl, '_blank');
    }
}

// Notification system
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(notif => notif.remove());
    
    // Create notification
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    // Style the notification
    Object.assign(notification.style, {
        position: 'fixed',
        top: '20px',
        right: '20px',
        padding: '15px 20px',
        borderRadius: '8px',
        color: 'white',
        fontSize: '14px',
        fontWeight: '600',
        zIndex: '10000',
        animation: 'slideInRight 0.3s ease',
        maxWidth: '300px',
        wordWrap: 'break-word'
    });
    
    // Set background color based on type
    switch (type) {
        case 'success':
            notification.style.background = 'linear-gradient(135deg, #28a745, #20c997)';
            break;
        case 'error':
            notification.style.background = 'linear-gradient(135deg, #dc3545, #ff4444)';
            break;
        default:
            notification.style.background = 'linear-gradient(135deg, #007bff, #0056b3)';
    }
    
    // Add to page
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification && notification.parentNode) {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                notification.remove();
            }, 300);
        }
    }, 5000);
}

// Racing theme extras
function addRacingEffects() {
    // Add subtle racing stripes animation to hero section
    const hero = document.querySelector('.hero');
    if (hero) {
        setInterval(() => {
            const stripe = document.createElement('div');
            stripe.style.cssText = `
                position: absolute;
                top: ${Math.random() * 100}%;
                left: -10px;
                width: 200px;
                height: 2px;
                background: linear-gradient(90deg, transparent, #ffd700, transparent);
                animation: raceStripe 3s linear infinite;
                z-index: 1;
            `;
            hero.appendChild(stripe);
            
            setTimeout(() => {
                stripe.remove();
            }, 3000);
        }, 5000);
    }
}

// Add CSS animations dynamically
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
    
    @keyframes raceStripe {
        from {
            left: -200px;
        }
        to {
            left: 100%;
        }
    }
    
    .animate-in {
        animation: fadeInUp 0.6s ease forwards;
    }
    
    .header {
        transition: transform 0.3s ease, background-color 0.3s ease;
    }
    
    .header.scrolled {
        background-color: rgba(255, 255, 255, 0.95);
        backdrop-filter: blur(10px);
    }
`;
document.head.appendChild(style);

// Initialize racing effects
setTimeout(addRacingEffects, 2000);