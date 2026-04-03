/* PRM — Teams View (standalone team management) */

const Teams = {
    async renderList() {
        const main = document.getElementById('main-content');
        main.innerHTML = `
            <div class="detail-header">
                <h1 class="page-title" style="border:none;margin:0;padding:0">Project Teams</h1>
            </div>
            <div id="teams-content"><p>Select a project to manage its team.</p>
            <div style="margin-top:16px">
                <label style="font-size:12px;font-weight:600;text-transform:uppercase;display:block;margin-bottom:4px">Choose Project</label>
                <select id="team-project-select" onchange="Teams.loadProjectTeam()" style="padding:8px;border:1px solid var(--black);width:300px;font-size:14px">
                    <option value="">-- Select --</option>
                </select>
            </div>
            <div id="team-detail" style="margin-top:24px"></div>
        `;
        const projects = await Utils.api('GET', '/api/projects');
        const sel = document.getElementById('team-project-select');
        for (const p of projects) {
            const opt = document.createElement('option');
            opt.value = p.id;
            opt.textContent = `${p.name} (${p.customer_name})`;
            sel.appendChild(opt);
        }
    },

    async loadProjectTeam() {
        const projectId = document.getElementById('team-project-select').value;
        const detail = document.getElementById('team-detail');
        if (!projectId) {
            detail.innerHTML = '';
            return;
        }

        const team = await Utils.api('GET', `/api/projects/${projectId}/team`);
        let html = '<button class="btn" style="margin-bottom:12px" onclick="Teams.showAddMemberModal(' + projectId + ')">+ Add Team Member</button>';

        if (!team.length) {
            html += '<div class="empty-state"><p>No team members yet</p></div>';
        } else {
            html += '<table><thead><tr><th>Name</th><th>Customer</th><th>Role</th><th>Email</th><th>Phone</th><th>Notes</th><th>Actions</th></tr></thead><tbody>';
            for (const t of team) {
                html += `<tr>
                    <td>${Utils.escapeHtml(t.contact_name)}</td>
                    <td>${Utils.escapeHtml(t.customer_name)}</td>
                    <td>${Utils.escapeHtml(t.role_name)}</td>
                    <td>${Utils.escapeHtml(t.email || '—')}</td>
                    <td>${Utils.escapeHtml(t.phone || '—')}</td>
                    <td>${Utils.escapeHtml(t.notes || '—')}</td>
                    <td><button class="btn btn-sm btn-danger" onclick="Teams.removeMember(${t.id}, ${projectId})">Remove</button></td>
                </tr>`;
            }
            html += '</tbody></table>';
        }
        detail.innerHTML = html;
    },

    async showAddMemberModal(projectId) {
        const customers = await Utils.api('GET', '/api/customers');
        const roles = await Utils.api('GET', '/api/roles');

        const custOpts = customers.map(c => `<option value="${c.id}">${Utils.escapeHtml(c.name)}</option>`).join('');
        const roleOpts = roles.map(r => `<option value="${r.id}">${Utils.escapeHtml(r.name)}</option>`).join('');

        const html = `
            <div class="form-group"><label>Customer *</label><select name="customer_id" required>${custOpts}</select></div>
            <div class="form-group"><label>Contact Name *</label><input type="text" name="contact_name" required></div>
            <div class="form-row">
                <div class="form-group"><label>Email</label><input type="email" name="email"></div>
                <div class="form-group"><label>Phone</label><input type="text" name="phone"></div>
            </div>
            <div class="form-group"><label>Role *</label><select name="role_id" required>${roleOpts}</select></div>
            <div class="form-group"><label>Notes</label><textarea name="notes"></textarea></div>`;
        Utils.openModal('Add Team Member', html, async (form) => {
            const fd = new FormData(form);
            await Utils.apiForm(`/api/projects/${projectId}/team`, fd);
            this.loadProjectTeam();
        });
    },

    async removeMember(memberId, projectId) {
        if (!confirm('Remove this team member?')) return;
        await Utils.api('DELETE', `/api/team/${memberId}`);
        this.loadProjectTeam();
        Utils.showToast('Team member removed');
    }
};
