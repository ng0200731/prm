/* PRM — Customers View */

const Customers = {
    async renderList() {
        const main = document.getElementById('main-content');
        main.innerHTML = `
            <div class="detail-header">
                <h1 class="page-title" style="border:none;margin:0;padding:0">Customers</h1>
                <button class="btn" onclick="Customers.showCreateModal()">+ Create Customer</button>
            </div>
            <div id="customers-table"></div>
        `;
        await this.loadTable();
    },

    async loadTable() {
        try {
            const customers = await Utils.api('GET', '/api/customers');
            const el = document.getElementById('customers-table');

            if (!customers.length) {
                el.innerHTML = '<div class="empty-state"><p>No customers yet. Create your first customer.</p></div>';
                return;
            }

            let html = `<table>
                <thead><tr><th>Name</th><th>Contact</th><th>Email</th><th>Phone</th><th>Industry</th><th>Actions</th></tr></thead>
                <tbody>`;
            for (const c of customers) {
                html += `<tr>
                    <td><a href="#" onclick="Customers.renderDetail(${c.id});return false" style="font-weight:600">${Utils.escapeHtml(c.name)}</a></td>
                    <td>${Utils.escapeHtml(c.contact_person)}</td>
                    <td>${Utils.escapeHtml(c.email)}</td>
                    <td>${Utils.escapeHtml(c.phone)}</td>
                    <td>${Utils.escapeHtml(c.industry)}</td>
                    <td>
                        <button class="btn btn-sm btn-outline" onclick="Customers.showEditModal(${c.id})">Edit</button>
                        <button class="btn btn-sm btn-danger" onclick="Customers.deleteCustomer(${c.id})">Delete</button>
                    </td>
                </tr>`;
            }
            html += '</tbody></table>';
            el.innerHTML = html;
        } catch (err) {
            Utils.showToast(err.message, 'error');
        }
    },

    async renderDetail(id) {
        const main = document.getElementById('main-content');
        try {
            const c = await Utils.api('GET', `/api/customers/${id}`);
            const projects = await Utils.api('GET', `/api/projects?customer_id=${id}`);
            const comments = await Utils.api('GET', `/api/comments?entity_type=customer&entity_id=${id}`);

            let projectsHtml = '';
            if (projects.length) {
                projectsHtml = '<table><thead><tr><th>Project</th><th>Status</th><th>Priority</th><th>Progress</th></tr></thead><tbody>';
                for (const p of projects) {
                    projectsHtml += `<tr>
                        <td><a href="#" onclick="Projects.renderDetail(${p.id});return false">${Utils.escapeHtml(p.name)}</a></td>
                        <td>${p.status}</td>
                        <td>${p.priority}</td>
                        <td>${p.progress}%</td>
                    </tr>`;
                }
                projectsHtml += '</tbody></table>';
            } else {
                projectsHtml = '<div class="empty-state"><p>No projects yet</p></div>';
            }

            main.innerHTML = `
                <div class="detail-header">
                    <div>
                        <h1>${Utils.escapeHtml(c.name)}</h1>
                        <div class="detail-meta">
                            <span>${Utils.escapeHtml(c.contact_person || '—')}</span>
                            <span>${Utils.escapeHtml(c.email || '—')}</span>
                            <span>${Utils.escapeHtml(c.phone || '—')}</span>
                        </div>
                    </div>
                    <div>
                        <button class="btn btn-outline" onclick="Customers.showEditModal(${c.id})">Edit</button>
                    </div>
                </div>

                <div style="display:flex;gap:24px;margin-bottom:24px">
                    <div style="flex:1">
                        <p><strong>Address:</strong> ${Utils.escapeHtml(c.address || '—')}, ${Utils.escapeHtml(c.city || '—')}, ${Utils.escapeHtml(c.country || '—')}</p>
                        <p><strong>Industry:</strong> ${Utils.escapeHtml(c.industry || '—')}</p>
                        ${c.notes ? `<p><strong>Notes:</strong> ${Utils.escapeHtml(c.notes)}</p>` : ''}
                    </div>
                </div>

                <h2 style="font-size:16px;font-weight:700;margin-bottom:12px">Projects</h2>
                ${projectsHtml}

                <h2 style="font-size:16px;font-weight:700;margin-bottom:12px;margin-top:24px">Comments</h2>
                <div id="customer-comments">${this.renderComments(comments)}</div>
                <div style="margin-top:12px">
                    <div class="form-group">
                        <input type="text" id="comment-author" placeholder="Your name" style="width:200px;margin-bottom:8px">
                    </div>
                    <div class="form-group">
                        <textarea id="comment-content" placeholder="Add a comment..." style="width:100%"></textarea>
                    </div>
                    <button class="btn" onclick="Customers.addComment(${c.id})">Add Comment</button>
                </div>
            `;
        } catch (err) {
            main.innerHTML = `<div class="empty-state"><p>Error: ${Utils.escapeHtml(err.message)}</p></div>`;
        }
    },

    renderComments(comments) {
        if (!comments.length) return '<p style="color:var(--gray-dark)">No comments yet.</p>';
        let html = '<div class="timeline">';
        for (const c of comments) {
            html += `<div class="timeline-item">
                <div class="time">${Utils.formatDate(c.created_at)} — ${Utils.escapeHtml(c.author)}</div>
                <div class="content">${Utils.escapeHtml(c.content)}</div>
            </div>`;
        }
        html += '</div>';
        return html;
    },

    async addComment(customerId) {
        const author = document.getElementById('comment-author').value.trim();
        const content = document.getElementById('comment-content').value.trim();
        if (!author || !content) return Utils.showToast('Author and content required', 'error');
        const fd = new FormData();
        fd.append('entity_type', 'customer');
        fd.append('entity_id', customerId);
        fd.append('author', author);
        fd.append('content', content);
        await Utils.apiForm('/api/comments', fd);
        Utils.showToast('Comment added');
        this.renderDetail(customerId);
    },

    getFormHtml(c = {}) {
        return `
            <div class="form-group">
                <label>Name *</label>
                <input type="text" name="name" value="${Utils.escapeHtml(c.name || '')}" required>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Contact Person</label>
                    <input type="text" name="contact_person" value="${Utils.escapeHtml(c.contact_person || '')}">
                </div>
                <div class="form-group">
                    <label>Industry</label>
                    <input type="text" name="industry" value="${Utils.escapeHtml(c.industry || '')}">
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Email</label>
                    <input type="email" name="email" value="${Utils.escapeHtml(c.email || '')}">
                </div>
                <div class="form-group">
                    <label>Phone</label>
                    <input type="text" name="phone" value="${Utils.escapeHtml(c.phone || '')}">
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Address</label>
                    <input type="text" name="address" value="${Utils.escapeHtml(c.address || '')}">
                </div>
                <div class="form-group">
                    <label>City</label>
                    <input type="text" name="city" value="${Utils.escapeHtml(c.city || '')}">
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Country</label>
                    <input type="text" name="country" value="${Utils.escapeHtml(c.country || '')}">
                </div>
            </div>
            <div class="form-group">
                <label>Notes</label>
                <textarea name="notes">${Utils.escapeHtml(c.notes || '')}</textarea>
            </div>
        `;
    },

    showCreateModal() {
        Utils.openModal('Create Customer', this.getFormHtml(), async (form) => {
            const fd = new FormData(form);
            await Utils.apiForm('/api/customers', fd);
            this.renderList();
        });
    },

    async showEditModal(id) {
        const c = await Utils.api('GET', `/api/customers/${id}`);
        Utils.openModal('Edit Customer', this.getFormHtml(c), async (form) => {
            const fd = new FormData(form);
            await Utils.apiFormPut(`/api/customers/${id}`, fd);
            this.renderList();
        });
    },

    async deleteCustomer(id) {
        if (!confirm('Deactivate this customer?')) return;
        await Utils.api('DELETE', `/api/customers/${id}`);
        this.renderList();
        Utils.showToast('Customer deactivated');
    }
};
