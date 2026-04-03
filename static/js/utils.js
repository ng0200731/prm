/* PRM — Shared Utilities */

const API_BASE = '';

const Utils = {
    async api(method, path, data = null) {
        const opts = { method };
        if (data) {
            if (data instanceof FormData) {
                opts.body = data;
            } else {
                opts.body = JSON.stringify(data);
                opts.headers = { 'Content-Type': 'application/json' };
            }
        }
        const res = await fetch(API_BASE + path, opts);
        if (!res.ok) {
            const err = await res.json().catch(() => ({ detail: res.statusText }));
            throw new Error(err.detail || 'Request failed');
        }
        return res.json();
    },

    async apiForm(path, formData) {
        const res = await fetch(API_BASE + path, { method: 'POST', body: formData });
        if (!res.ok) {
            const err = await res.json().catch(() => ({ detail: res.statusText }));
            throw new Error(err.detail || 'Request failed');
        }
        return res.json();
    },

    async apiFormPut(path, formData) {
        const res = await fetch(API_BASE + path, { method: 'PUT', body: formData });
        if (!res.ok) {
            const err = await res.json().catch(() => ({ detail: res.statusText }));
            throw new Error(err.detail || 'Request failed');
        }
        return res.json();
    },

    openModal(title, bodyHtml, onSubmit) {
        const overlay = document.getElementById('modal-overlay');
        const modalTitle = document.getElementById('modal-title');
        const modalBody = document.getElementById('modal-body');
        const modalForm = document.getElementById('modal-form');

        modalTitle.textContent = title;
        modalBody.innerHTML = bodyHtml;

        // Inject honeypot field
        const hp = document.createElement('input');
        hp.type = 'text';
        hp.name = 'company';
        hp.style.display = 'none';
        hp.tabIndex = -1;
        hp.autocomplete = 'off';
        modalBody.appendChild(hp);

        // Add dummy fill button for development
        const dummyBtn = document.createElement('button');
        dummyBtn.type = 'button';
        dummyBtn.className = 'btn btn-outline';
        dummyBtn.textContent = 'Fill Dummy Data';
        dummyBtn.style.marginBottom = '12px';
        dummyBtn.onclick = () => Utils.fillDummyData(modalForm);
        modalBody.insertBefore(dummyBtn, modalBody.firstChild);

        if (onSubmit) {
            modalForm.onsubmit = async (e) => {
                e.preventDefault();
                const form = e.target;
                const hpField = form.querySelector('input[name="company"]');
                if (hpField && hpField.value.trim()) return; // bot detected
                try {
                    await onSubmit(form);
                    Utils.closeModal();
                    Utils.showToast('Saved successfully');
                } catch (err) {
                    Utils.showToast(err.message, 'error');
                }
            };
        } else {
            modalForm.onsubmit = null;
        }

        overlay.classList.add('open');
    },

    closeModal() {
        const overlay = document.getElementById('modal-overlay');
        overlay.classList.remove('open');
        document.getElementById('modal-body').innerHTML = '';
        document.getElementById('modal-form').onsubmit = null;
    },

    showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    },

    formatDate(dateStr) {
        if (!dateStr) return '—';
        return new Date(dateStr).toLocaleDateString();
    },

    escapeHtml(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    },

    fillDummyData(form) {
        const inputs = form.querySelectorAll('input, textarea, select');

        // Check modal title to determine context
        const modalTitle = document.getElementById('modal-title').textContent;
        const isTaskForm = modalTitle.includes('Task');
        const isMilestoneForm = modalTitle.includes('Milestone');
        const isProjectForm = modalTitle.includes('Project');
        const isCustomerForm = modalTitle.includes('Customer');
        const isRiskForm = modalTitle.includes('Risk');

        // Random data pools
        const taskNames = [
            'Implement user authentication module',
            'Design database schema',
            'Create API endpoints for user management',
            'Write unit tests for payment service',
            'Refactor legacy code in reporting module',
            'Set up CI/CD pipeline',
            'Optimize database queries',
            'Implement caching layer',
            'Create admin dashboard',
            'Integrate third-party payment gateway',
            'Fix security vulnerabilities',
            'Update documentation',
            'Migrate to cloud infrastructure',
            'Implement real-time notifications',
            'Build mobile responsive UI'
        ];

        const milestoneNames = [
            'MVP Release',
            'Beta Launch',
            'Production Deployment',
            'Phase 1 Completion',
            'User Acceptance Testing',
            'Security Audit Complete',
            'Feature Freeze',
            'Go-Live',
            'Pilot Program Launch',
            'Version 2.0 Release'
        ];

        const projectNames = [
            'E-commerce Platform Redesign',
            'Mobile App Development',
            'CRM System Integration',
            'Data Migration Project',
            'Cloud Infrastructure Upgrade',
            'Customer Portal Development',
            'Analytics Dashboard',
            'Payment System Modernization',
            'API Gateway Implementation',
            'Security Enhancement Initiative'
        ];

        const customerNames = [
            'Acme Corporation',
            'Global Tech Solutions',
            'Innovative Systems Inc',
            'Digital Dynamics LLC',
            'Enterprise Solutions Group',
            'TechVision Partners',
            'NextGen Industries',
            'Quantum Systems',
            'Apex Technologies',
            'Fusion Enterprises'
        ];

        const personNames = [
            'John Doe', 'Jane Smith', 'Michael Johnson', 'Sarah Williams',
            'David Brown', 'Emily Davis', 'Robert Miller', 'Lisa Wilson',
            'James Moore', 'Jennifer Taylor'
        ];

        const cities = ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio', 'San Diego', 'Dallas', 'Austin'];
        const industries = ['Technology', 'Finance', 'Healthcare', 'Manufacturing', 'Retail', 'Education', 'Consulting', 'Real Estate', 'Media', 'Telecommunications'];
        const riskDescriptions = [
            'Budget overrun due to scope creep',
            'Key team member availability issues',
            'Third-party API dependency failure',
            'Data migration complexity',
            'Regulatory compliance changes',
            'Technology stack compatibility issues',
            'Vendor delivery delays',
            'Security breach potential',
            'Performance bottlenecks at scale',
            'Integration complexity with legacy systems'
        ];

        const random = (arr) => arr[Math.floor(Math.random() * arr.length)];

        inputs.forEach(input => {
            // Skip honeypot and hidden fields
            if (input.name === 'company' || input.type === 'hidden') return;

            const type = input.type;
            const name = input.name;

            if (type === 'text' || type === 'email' || type === 'tel' || input.tagName === 'TEXTAREA') {
                if (name === 'name' && isTaskForm) {
                    input.value = random(taskNames);
                } else if (name === 'name' && isMilestoneForm) {
                    input.value = random(milestoneNames);
                } else if (name === 'name' && isProjectForm) {
                    input.value = random(projectNames);
                } else if (name === 'name' && isCustomerForm) {
                    input.value = random(customerNames);
                } else if (name.includes('name') || name === 'contact_person' || name === 'contact_name') {
                    input.value = random(personNames);
                } else if (name.includes('email')) {
                    const person = random(personNames).toLowerCase().replace(' ', '.');
                    input.value = `${person}@example.com`;
                } else if (name.includes('phone')) {
                    const num = Math.floor(Math.random() * 9000) + 1000;
                    input.value = `+1-555-${num}`;
                } else if (name.includes('address')) {
                    const num = Math.floor(Math.random() * 900) + 100;
                    input.value = `${num} Main Street`;
                } else if (name.includes('city')) {
                    input.value = random(cities);
                } else if (name.includes('country')) {
                    input.value = 'USA';
                } else if (name.includes('industry')) {
                    input.value = random(industries);
                } else if (name.includes('description') && isTaskForm) {
                    const taskDescriptions = [
                        'Implement core functionality with proper error handling and validation.',
                        'Design and develop user interface components following design system.',
                        'Integrate with external APIs and handle edge cases.',
                        'Refactor existing code to improve maintainability and performance.',
                        'Write comprehensive test coverage including unit and integration tests.'
                    ];
                    input.value = random(taskDescriptions);
                } else if (name.includes('description') && isMilestoneForm) {
                    const milestoneDescriptions = [
                        'Complete all planned features and pass quality assurance testing.',
                        'Deliver working software to stakeholders for review and feedback.',
                        'Finalize documentation and prepare for production deployment.',
                        'Achieve all acceptance criteria and obtain sign-off from stakeholders.',
                        'Complete testing phase and resolve all critical issues.'
                    ];
                    input.value = random(milestoneDescriptions);
                } else if (name.includes('description') && isProjectForm) {
                    const projectDescriptions = [
                        'Modernize existing system with latest technologies and best practices.',
                        'Build scalable solution to support business growth and expansion.',
                        'Enhance user experience and streamline business processes.',
                        'Integrate multiple systems to improve data flow and efficiency.',
                        'Implement new features to meet evolving customer requirements.'
                    ];
                    input.value = random(projectDescriptions);
                } else if (name.includes('description') && isRiskForm) {
                    input.value = random(riskDescriptions);
                } else if (name.includes('notes') && isCustomerForm) {
                    const customerNotes = [
                        'Long-term strategic partner with multiple ongoing projects.',
                        'Requires monthly status reports and quarterly business reviews.',
                        'Prefers agile methodology with bi-weekly sprint demos.',
                        'Key decision maker is available Tuesdays and Thursdays.',
                        'Budget approval process requires 2-week lead time.'
                    ];
                    input.value = random(customerNotes);
                } else if (name.includes('notes') && isProjectForm) {
                    const projectNotes = [
                        'High visibility project with executive stakeholder involvement.',
                        'Requires coordination with multiple external vendors.',
                        'Critical path items must be completed by end of quarter.',
                        'Weekly status meetings scheduled every Monday at 10am.',
                        'Budget tracking and variance reporting required monthly.'
                    ];
                    input.value = random(projectNotes);
                } else if (name.includes('description') || name.includes('notes') || name.includes('content')) {
                    const genericDescriptions = [
                        'Additional details and context for this item.',
                        'Important information to track and reference.',
                        'Key points and considerations for this entry.',
                        'Relevant notes and observations.',
                        'Supporting details and background information.'
                    ];
                    input.value = random(genericDescriptions);
                } else if (name.includes('person') || name.includes('author') || name.includes('assignee') || name.includes('manager')) {
                    input.value = random(personNames);
                } else if (name.includes('mitigation')) {
                    const mitigations = [
                        'Regular monitoring and contingency planning with weekly reviews.',
                        'Implement backup resources and alternative approaches.',
                        'Establish clear escalation path and communication protocol.',
                        'Conduct proactive risk assessments and mitigation planning.',
                        'Maintain buffer time and budget reserves for contingencies.'
                    ];
                    input.value = random(mitigations);
                } else {
                    input.value = 'Test Data';
                }
            } else if (type === 'number') {
                if (name.includes('progress')) {
                    input.value = Math.floor(Math.random() * 101); // 0-100
                } else if (name.includes('budget')) {
                    input.value = (Math.floor(Math.random() * 20) + 5) * 5000; // 25000-125000
                } else if (name.includes('cost')) {
                    input.value = (Math.floor(Math.random() * 15) + 1) * 1000; // 1000-15000
                } else if (name.includes('hours')) {
                    input.value = (Math.floor(Math.random() * 16) + 1) * 0.5; // 0.5-8.0
                } else if (name.includes('milestone_id') || name.includes('task_id')) {
                    input.value = ''; // Leave empty for optional IDs
                } else if (name.includes('customer_id') || name.includes('role_id')) {
                    input.value = Math.floor(Math.random() * 5) + 1; // 1-5
                } else {
                    input.value = Math.floor(Math.random() * 10) + 1;
                }
            } else if (type === 'date') {
                const today = new Date();
                if (name.includes('start') || name.includes('log_date')) {
                    // Random date within last 30 days
                    const daysAgo = Math.floor(Math.random() * 30);
                    const startDate = new Date(today);
                    startDate.setDate(startDate.getDate() - daysAgo);
                    input.value = startDate.toISOString().split('T')[0];
                } else if (name.includes('end') || name.includes('due')) {
                    // Random date within next 30-90 days
                    const daysAhead = Math.floor(Math.random() * 60) + 30;
                    const endDate = new Date(today);
                    endDate.setDate(endDate.getDate() + daysAhead);
                    input.value = endDate.toISOString().split('T')[0];
                } else if (name.includes('completed')) {
                    // Leave completed dates empty or random past date
                    if (Math.random() > 0.7) {
                        const daysAgo = Math.floor(Math.random() * 15);
                        const completedDate = new Date(today);
                        completedDate.setDate(completedDate.getDate() - daysAgo);
                        input.value = completedDate.toISOString().split('T')[0];
                    } else {
                        input.value = '';
                    }
                } else {
                    input.value = today.toISOString().split('T')[0];
                }
            } else if (input.tagName === 'SELECT' && input.options.length > 0) {
                // Randomly select from available options
                const validOptions = Array.from(input.options).filter(opt => opt.value !== '');
                if (validOptions.length > 0) {
                    const randomOption = validOptions[Math.floor(Math.random() * validOptions.length)];
                    input.value = randomOption.value;
                } else if (input.options.length > 1) {
                    input.selectedIndex = Math.floor(Math.random() * (input.options.length - 1)) + 1;
                } else {
                    input.selectedIndex = 0;
                }
            }
        });
        Utils.showToast('Dummy data filled', 'success');
    }
};

// Close modal only on X button or Escape key
document.addEventListener('DOMContentLoaded', () => {
    // Removed overlay click to close - only X button closes modal now
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') Utils.closeModal();
    });
});
