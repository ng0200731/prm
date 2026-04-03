/* PRM — Roles Management View */

const Roles = {
    async renderList() {
        const main = document.getElementById('main-content');
        main.innerHTML = `
            <div class="detail-header">
                <h1 class="page-title" style="border:none;margin:0;padding:0">Roles</h1>
                <button class="btn" onclick="Roles.showCreateModal()">+ Add Role</button>
            </div>
            <div id="roles-table">Loading...</div>
        `;
        await this.loadTable();
    },

    async loadTable() {
        const roles = await Utils.api('GET', '/api/roles');
        const el = document.getElementById('roles-table');

        if (!roles.length) {
            el.innerHTML = '<div class="empty-state"><p>No roles defined.</p></div>';
            return;
        }

        let html = '<table><thead><tr><th>Name</th><th>Type</th><th>Sort Order</th><th>Actions</th></tr></thead><tbody>';
        for (const r of roles) {
            html += `<tr>
                <td>${Utils.escapeHtml(r.name)}</td>
                <td>${r.is_default ? '<span class="badge badge-active">Default</span>' : '<span class="badge badge-inactive">Custom</span>'}</td>
                <td>${r.sort_order}</td>
                <td>
                    <button class="btn btn-sm btn-outline" onclick="Roles.showEditModal(${r.id}, '${Utils.escapeHtml(r.name)}')">Rename</button>
                    ${!r.is_default ? `<button class="btn btn-sm btn-danger" onclick="Roles.deleteRole(${r.id})">Delete</button>` : ''}
                </td>
            </tr>`;
        }
        html += '</tbody></table>';
        el.innerHTML = html;
    },

    showCreateModal() {
        const html = '<div class="form-group"><label>Role Name *</label><input type="text" name="name" required></div>';
        Utils.openModal('Add Role', html, async (form) => {
            const fd = new FormData(form);
            await Utils.apiForm('/api/roles', fd);
            this.loadTable();
        });
    },

    showEditModal(roleId, currentName) {
        const html = `<div class="form-group"><label>Role Name *</label><input type="text" name="name" value="${Utils.escapeHtml(currentName)}" required></div>`;
        Utils.openModal('Rename Role', html, async (form) => {
            const fd = new FormData(form);
            await Utils.apiFormPut(`/api/roles/${roleId}`, fd);
            this.loadTable();
        });
    },

    async deleteRole(roleId) {
        if (!confirm('Delete this role? Team members using it will keep their assignment.')) return;
        await Utils.api('DELETE', `/api/roles/${roleId}`);
        this.loadTable();
        Utils.showToast('Role deleted');
    }
};
