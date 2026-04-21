/* PRM — Dashboard View */

const Dashboard = {
    async render() {
        const main = document.getElementById('main-content');
        main.innerHTML = '<h1 class="page-title">Dashboard</h1><div id="dashboard-content">Loading...</div>';

        try {
            const data = await Utils.api('GET', '/api/dashboard');
            this.renderContent(data);
        } catch (err) {
            document.getElementById('dashboard-content').innerHTML =
                `<div class="empty-state"><p>Error loading dashboard: ${Utils.escapeHtml(err.message)}</p></div>`;
        }
    },

    renderContent(data) {
        const el = document.getElementById('dashboard-content');

        const budgetPct = data.total_budget > 0
            ? Math.round(data.total_cost / data.total_budget * 100)
            : 0;

        el.innerHTML = `
            <div class="card-grid">
                <div class="stat-card">
                    <div class="stat-value">${data.active_projects}</div>
                    <div class="stat-label">Active Projects</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${data.tasks_completion_rate}%</div>
                    <div class="stat-label">Tasks Done (${data.tasks_done}/${data.tasks_total})</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${data.overdue_milestones.length}</div>
                    <div class="stat-label">Overdue Milestones</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${data.at_risk_projects}</div>
                    <div class="stat-label">High Risk Projects</div>
                </div>
            </div>

            <div class="card-grid">
                <div class="stat-card">
                    <div class="stat-value">${budgetPct}%</div>
                    <div class="stat-label">Budget Used (${data.total_cost.toLocaleString()} / ${data.total_budget.toLocaleString()})</div>
                    <div class="progress-bar" style="margin-top:8px">
                        <div class="progress-bar-fill" style="width:${budgetPct}%"></div>
                    </div>
                </div>
            </div>

            <h2 style="font-size:16px;font-weight:700;margin-bottom:12px">Recent Tasks</h2>
            ${this.renderRecentTasks(data.recent_tasks)}

            <h2 style="font-size:16px;font-weight:700;margin-bottom:12px">Project Status</h2>
            ${this.renderStatusBreakdown(data.status_counts)}

            <div style="display:flex;gap:32px;margin-top:24px">
                <div style="flex:1">
                    <h2 style="font-size:16px;font-weight:700;margin-bottom:12px">Upcoming Milestones (14 days)</h2>
                    ${this.renderUpcomingMilestones(data.upcoming_milestones)}
                </div>
                <div style="flex:1">
                    <h2 style="font-size:16px;font-weight:700;margin-bottom:12px">Recent Activity</h2>
                    ${this.renderRecentActivity(data.recent_history, data.recent_comments)}
                </div>
            </div>
        `;
    },

    renderStatusBreakdown(statusCounts) {
        const statuses = ['planning', 'in-progress', 'on-hold', 'completed', 'cancelled'];
        let html = '<table><thead><tr><th>Status</th><th>Count</th></tr></thead><tbody>';
        for (const s of statuses) {
            const count = statusCounts[s] || 0;
            html += `<tr><td>${s}</td><td>${count}</td></tr>`;
        }
        html += '</tbody></table>';
        return html;
    },

    renderRecentTasks(tasks) {
        if (!tasks.length) {
            return '<div class="empty-state"><p>No tasks found</p></div>';
        }
        let html = '<table><thead><tr><th>Task</th><th>Project</th><th>Status</th><th>Created</th></tr></thead><tbody>';
        for (const t of tasks) {
            html += `<tr>
                <td>${Utils.escapeHtml(t.task_name)}</td>
                <td>${Utils.escapeHtml(t.project_name)}</td>
                <td><span class="badge ${t.task_status === 'done' ? 'badge-inactive' : 'badge-active'}">${Utils.escapeHtml(t.task_status)}</span></td>
                <td>${Utils.formatDate(t.task_created)}</td>
            </tr>`;
        }
        html += '</tbody></table>';
        return html;
    },

    renderUpcomingMilestones(milestones) {
        if (!milestones.length) return '<div class="empty-state"><p>No upcoming milestones</p></div>';
        let html = '<table><thead><tr><th>Project</th><th>Milestone</th><th>Due</th></tr></thead><tbody>';
        for (const m of milestones) {
            html += `<tr>
                <td>${Utils.escapeHtml(m.project_name)}</td>
                <td>${Utils.escapeHtml(m.name)}</td>
                <td>${Utils.formatDate(m.due_date)}</td>
            </tr>`;
        }
        html += '</tbody></table>';
        return html;
    },

    renderRecentActivity(history, comments) {
        const items = [];
        for (const h of (history || [])) {
            items.push({
                time: h.created_at,
                html: `<strong>${Utils.escapeHtml(h.project_name)}</strong> status: ${Utils.escapeHtml(h.old_status || 'none')} → ${Utils.escapeHtml(h.new_status)}`
            });
        }
        for (const c of (comments || [])) {
            items.push({
                time: c.created_at,
                html: `<strong>${Utils.escapeHtml(c.author)}</strong> commented on ${c.entity_type} #${c.entity_id}`
            });
        }
        items.sort((a, b) => new Date(b.time) - new Date(a.time));
        const shown = items.slice(0, 10);

        if (!shown.length) return '<div class="empty-state"><p>No recent activity</p></div>';
        let html = '<div class="timeline">';
        for (const item of shown) {
            html += `<div class="timeline-item">
                <div class="time">${Utils.formatDate(item.time)}</div>
                <div class="content">${item.html}</div>
            </div>`;
        }
        html += '</div>';
        return html;
    }
};
