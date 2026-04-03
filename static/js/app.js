/* PRM — App Router */

const App = {
    currentView: 'dashboard',

    init() {
        // Sidebar click handlers
        document.querySelectorAll('[data-view]').forEach(el => {
            el.addEventListener('click', (e) => {
                e.preventDefault();
                const view = el.getAttribute('data-view');
                App.navigate(view);
            });
        });

        // Load default view
        const hash = window.location.hash.replace('#', '');
        this.navigate(hash || 'dashboard');
    },

    navigate(view) {
        this.currentView = view;

        // Update active sidebar item
        document.querySelectorAll('[data-view]').forEach(el => {
            el.classList.toggle('active', el.getAttribute('data-view') === view);
        });

        // Update hash without triggering hashchange
        history.replaceState(null, '', '#' + view);

        // Render view
        const viewMap = {
            'dashboard': () => Dashboard.render(),
            'customers': () => Customers.renderList(),
            'customer-create': () => Customers.showCreateModal(),
            'projects': () => Projects.renderList(),
            'project-create': () => Projects.showCreateModal(),
            'teams': () => Teams.renderList(),
            'roles': () => Roles.renderList(),
        };

        if (viewMap[view]) {
            viewMap[view]();
        } else {
            Dashboard.render();
        }
    }
};

// Boot on DOM ready
document.addEventListener('DOMContentLoaded', () => App.init());

// Handle browser back/forward
window.addEventListener('hashchange', () => {
    const hash = window.location.hash.replace('#', '');
    if (hash && hash !== App.currentView) {
        App.navigate(hash);
    }
});
