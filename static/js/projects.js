/* PRM — Projects View */

const Projects = {
    expandedProjects: new Set(),

    async renderList() {
        const main = document.getElementById('main-content');
        main.innerHTML = `
            <div class="detail-header">
                <h1 class="page-title" style="border:none;margin:0;padding:0">Projects</h1>
                <div style="display:flex;gap:8px">
                    <button class="btn btn-outline" onclick="Projects.expandAll()">Expand All</button>
                    <button class="btn btn-outline" onclick="Projects.collapseAll()">Collapse All</button>
                    <button class="btn" onclick="Projects.showCreateModal()">+ Create Project</button>
                </div>
            </div>
            <div id="projects-table"></div>
        `;
        await this.loadTable();
    },

    async loadTable() {
        try {
            const projects = await Utils.api('GET', '/api/projects');
            const el = document.getElementById('projects-table');

            if (!projects.length) {
                el.innerHTML = '<div class="empty-state"><p>No projects yet. Create your first project.</p></div>';
                return;
            }

            // Fetch all tasks for all projects
            const allTasks = await Promise.all(
                projects.map(p => Utils.api('GET', `/api/projects/${p.id}/tasks`))
            );

            let html = `<table>
                <thead><tr><th style="width:30px"></th><th>Name</th><th>Customer</th><th>Status</th><th>Priority</th><th>Progress</th><th>Manager</th><th>End Date</th><th>Actions</th></tr></thead>
                <tbody>`;

            for (let i = 0; i < projects.length; i++) {
                const p = projects[i];
                const tasks = allTasks[i];
                const hasExpanded = this.expandedProjects.has(p.id);
                const expandIcon = hasExpanded ? '▼' : '▶';

                html += `<tr>
                    <td style="text-align:center;cursor:pointer" onclick="Projects.toggleProject(${p.id})">
                        <span id="expand-icon-${p.id}">${expandIcon}</span>
                    </td>
                    <td><a href="#" onclick="Projects.renderDetail(${p.id});return false" style="font-weight:600">${Utils.escapeHtml(p.name)}</a></td>
                    <td>${Utils.escapeHtml(p.customer_name)}</td>
                    <td><span class="badge badge-active">${p.status}</span></td>
                    <td>${p.priority}</td>
                    <td>
                        <div class="progress-bar" style="width:80px;display:inline-block;vertical-align:middle">
                            <div class="progress-bar-fill" style="width:${p.progress}%"></div>
                        </div>
                        ${p.progress}%
                    </td>
                    <td>${Utils.escapeHtml(p.project_manager || '—')}</td>
                    <td>${Utils.formatDate(p.end_date)}</td>
                    <td>
                        <button class="btn btn-sm btn-outline" onclick="Projects.showEditModal(${p.id})">Edit</button>
                        <button class="btn btn-sm btn-danger" onclick="Projects.deleteProject(${p.id})">Delete</button>
                    </td>
                </tr>`;

                // Tasks row (collapsible)
                if (tasks.length > 0) {
                    html += `<tr id="tasks-row-${p.id}" style="display:${hasExpanded ? 'table-row' : 'none'}">
                        <td></td>
                        <td colspan="8" style="padding:0 0 12px 40px">
                            <div style="background:#f5f5f5;padding:12px;border-left:3px solid var(--black)">
                                <strong style="font-size:12px;text-transform:uppercase;color:var(--gray-dark)">Tasks (${tasks.length})</strong>
                                <table style="margin-top:8px;width:100%;font-size:13px">
                                    <thead><tr style="background:transparent"><th>Task</th><th>Assignee</th><th>Status</th><th>Priority</th><th>Due Date</th></tr></thead>
                                    <tbody>`;
                    for (const t of tasks) {
                        html += `<tr style="background:white">
                            <td>${Utils.escapeHtml(t.name)}</td>
                            <td>${Utils.escapeHtml(t.assignee || '—')}</td>
                            <td>${t.status}</td>
                            <td>${t.priority}</td>
                            <td>${Utils.formatDate(t.due_date)}</td>
                        </tr>`;
                    }
                    html += `</tbody></table>
                            </div>
                        </td>
                    </tr>`;
                }
            }
            html += '</tbody></table>';
            el.innerHTML = html;
        } catch (err) {
            Utils.showToast(err.message, 'error');
        }
    },

    toggleProject(projectId) {
        const row = document.getElementById(`tasks-row-${projectId}`);
        const icon = document.getElementById(`expand-icon-${projectId}`);

        if (this.expandedProjects.has(projectId)) {
            this.expandedProjects.delete(projectId);
            row.style.display = 'none';
            icon.textContent = '▶';
        } else {
            this.expandedProjects.add(projectId);
            row.style.display = 'table-row';
            icon.textContent = '▼';
        }
    },

    async expandAll() {
        const projects = await Utils.api('GET', '/api/projects');
        projects.forEach(p => this.expandedProjects.add(p.id));
        this.loadTable();
    },

    async collapseAll() {
        this.expandedProjects.clear();
        this.loadTable();
    },

    async renderDetail(id) {
        const main = document.getElementById('main-content');
        try {
            const p = await Utils.api('GET', `/api/projects/${id}`);

            main.innerHTML = `
                <div class="detail-header">
                    <div>
                        <h1>${Utils.escapeHtml(p.name)}</h1>
                        <div class="detail-meta">
                            <span>Customer: ${Utils.escapeHtml(p.customer_name)}</span>
                            <span>Status: <span class="badge badge-active">${p.status}</span></span>
                            <span>Priority: ${p.priority}</span>
                            <span>Risk: ${p.risk_level}</span>
                        </div>
                    </div>
                    <div>
                        <button class="btn btn-outline" onclick="Projects.showEditModal(${p.id})">Edit</button>
                    </div>
                </div>

                <div class="card-grid">
                    <div class="stat-card">
                        <div class="stat-value">${p.progress}%</div>
                        <div class="stat-label">Progress</div>
                        <div class="progress-bar" style="margin-top:8px">
                            <div class="progress-bar-fill" style="width:${p.progress}%"></div>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${p.budget != null ? Number(p.budget).toLocaleString() : '—'}</div>
                        <div class="stat-label">Budget</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${Number(p.cost_incurred || 0).toLocaleString()}</div>
                        <div class="stat-label">Cost Incurred</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${Utils.escapeHtml(p.project_manager || '—')}</div>
                        <div class="stat-label">Project Manager</div>
                    </div>
                </div>

                <div class="detail-meta" style="margin-bottom:24px">
                    <span>Start: ${Utils.formatDate(p.start_date)}</span>
                    <span>End: ${Utils.formatDate(p.end_date)}</span>
                    <span>Created: ${Utils.formatDate(p.created_at)}</span>
                </div>

                ${p.notes ? `<p style="margin-bottom:24px"><strong>Notes:</strong> ${Utils.escapeHtml(p.notes)}</p>` : ''}

                <div class="tabs" id="project-tabs">
                    <button class="tab active" data-tab="tasks" onclick="Projects.switchTab('tasks', ${p.id})">Tasks</button>
                    <button class="tab" data-tab="gantt" onclick="Projects.switchTab('gantt', ${p.id})">Gantt Chart</button>
                    <button class="tab" data-tab="milestones" onclick="Projects.switchTab('milestones', ${p.id})">Milestones</button>
                    <button class="tab" data-tab="team" onclick="Projects.switchTab('team', ${p.id})">Team</button>
                    <button class="tab" data-tab="risks" onclick="Projects.switchTab('risks', ${p.id})">Risks</button>
                    <button class="tab" data-tab="timelogs" onclick="Projects.switchTab('timelogs', ${p.id})">Time Logs</button>
                    <button class="tab" data-tab="comments" onclick="Projects.switchTab('comments', ${p.id})">Comments</button>
                    <button class="tab" data-tab="history" onclick="Projects.switchTab('history', ${p.id})">History</button>
                </div>

                <div id="tab-content">
                    <div class="tab-content active" id="tab-tasks">Loading...</div>
                    <div class="tab-content" id="tab-gantt"></div>
                    <div class="tab-content" id="tab-milestones"></div>
                    <div class="tab-content" id="tab-team"></div>
                    <div class="tab-content" id="tab-risks"></div>
                    <div class="tab-content" id="tab-timelogs"></div>
                    <div class="tab-content" id="tab-comments"></div>
                    <div class="tab-content" id="tab-history"></div>
                </div>
            `;

            await this.loadTasksTab(id);
        } catch (err) {
            main.innerHTML = `<div class="empty-state"><p>Error: ${Utils.escapeHtml(err.message)}</p></div>`;
        }
    },

    switchTab(tabName, projectId) {
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        document.querySelector(`.tab[data-tab="${tabName}"]`).classList.add('active');
        document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
        document.getElementById(`tab-${tabName}`).classList.add('active');

        const loaders = {
            tasks: () => this.loadTasksTab(projectId),
            gantt: () => this.loadGanttTab(projectId),
            milestones: () => this.loadMilestonesTab(projectId),
            team: () => this.loadTeamTab(projectId),
            risks: () => this.loadRisksTab(projectId),
            timelogs: () => this.loadTimeLogsTab(projectId),
            comments: () => this.loadCommentsTab(projectId),
            history: () => this.loadHistoryTab(projectId),
        };
        if (loaders[tabName]) loaders[tabName]();
    },

    // ---- TASKS TAB ----
    async loadTasksTab(projectId) {
        const tasks = await Utils.api('GET', `/api/projects/${projectId}/tasks`);
        const el = document.getElementById('tab-tasks');
        let html = '<button class="btn" style="margin-bottom:12px" onclick="Projects.showCreateTaskModal(' + projectId + ')">+ Add Task</button>';
        if (!tasks.length) {
            html += '<div class="empty-state"><p>No tasks yet</p></div>';
        } else {
            html += '<table><thead><tr><th>Name</th><th>Assignee</th><th>Status</th><th>Priority</th><th>Due</th><th>Hours</th><th>Depends On</th><th>Actions</th></tr></thead><tbody>';
            for (const t of tasks) {
                const deps = (t.dependencies || []).map(d => Utils.escapeHtml(d.depends_on_name)).join(', ') || '—';
                html += `<tr>
                    <td>${Utils.escapeHtml(t.name)}</td>
                    <td>${Utils.escapeHtml(t.assignee || '—')}</td>
                    <td>${t.status}</td>
                    <td>${t.priority}</td>
                    <td>${Utils.formatDate(t.due_date)}</td>
                    <td>${t.estimated_hours || '—'} / ${t.actual_hours || '—'}</td>
                    <td style="font-size:12px">${deps}</td>
                    <td>
                        <button class="btn btn-sm btn-outline" onclick="Projects.showEditTaskModal(${t.id}, ${projectId})">Edit</button>
                        <button class="btn btn-sm btn-danger" onclick="Projects.deleteTask(${t.id}, ${projectId})">Del</button>
                    </td>
                </tr>`;
            }
            html += '</tbody></table>';

            // Load and display attachments for all tasks
            html += '<div id="task-attachments-section"></div>';
        }
        el.innerHTML = html;

        // Fetch attachments for all tasks
        if (tasks.length) {
            this.loadTaskAttachments(projectId, tasks);
        }
    },

    async loadTaskAttachments(projectId, tasks) {
        const section = document.getElementById('task-attachments-section');
        if (!section) return;

        let attHtml = '<h3 style="font-size:14px;font-weight:700;margin:24px 0 8px;border-bottom:1px solid var(--black);padding-bottom:4px">Attachments</h3>';
        let hasAny = false;

        for (const t of tasks) {
            try {
                const attachments = await Utils.api('GET', `/api/attachments?entity_type=task&entity_id=${t.id}`);
                if (attachments.length) {
                    hasAny = true;
                    attHtml += `<div style="margin-bottom:12px">
                        <div style="font-size:13px;font-weight:600;padding:4px 0">${Utils.escapeHtml(t.name)}</div>`;
                    for (const a of attachments) {
                        attHtml += `<div style="display:flex;align-items:center;gap:12px;padding:4px 0 4px 16px;font-size:13px;border-bottom:1px solid var(--gray-light)">
                            <span>${Utils.escapeHtml(a.filename)}</span>
                            ${a.caption ? `<span style="color:var(--gray-dark)">— ${Utils.escapeHtml(a.caption)}</span>` : ''}
                            <span style="color:var(--gray-dark);font-size:11px">${Utils.formatDate(a.created_at)}</span>
                            <button class="btn btn-sm btn-danger" onclick="Projects.deleteAttachment(${a.id}, ${projectId})" style="margin-left:auto">Del</button>
                        </div>`;
                    }
                    attHtml += '</div>';
                }
            } catch (err) { /* skip */ }
        }

        if (!hasAny) {
            attHtml += '<div style="font-size:13px;color:var(--gray-dark);padding:8px 0">No attachments</div>';
        }
        section.innerHTML = attHtml;
    },

    async deleteAttachment(attachmentId, projectId) {
        if (!confirm('Delete this attachment?')) return;
        await Utils.api('DELETE', `/api/attachments/${attachmentId}`);
        this.loadTasksTab(projectId);
        Utils.showToast('Attachment deleted');
    },

    // ---- GANTT CHART TAB ----
    async loadGanttTab(projectId) {
        const tasks = await Utils.api('GET', `/api/projects/${projectId}/tasks`);
        const el = document.getElementById('tab-gantt');

        if (!tasks.length) {
            el.innerHTML = '<div class="empty-state"><p>No tasks to display. Add tasks with start and due dates to see the Gantt chart.</p></div>';
            return;
        }

        // Filter tasks with dates
        const tasksWithDates = tasks.filter(t => t.start_date && t.due_date);

        if (!tasksWithDates.length) {
            el.innerHTML = '<div class="empty-state"><p>No tasks with start and due dates. Add dates to tasks to see the Gantt chart.</p></div>';
            return;
        }

        // Calculate date range
        const allDates = tasksWithDates.flatMap(t => [new Date(t.start_date), new Date(t.due_date)]);
        const minDate = new Date(Math.min(...allDates));
        const maxDate = new Date(Math.max(...allDates));
        const totalDays = Math.ceil((maxDate - minDate) / (1000 * 60 * 60 * 24)) + 1;

        // Generate month headers
        let currentDate = new Date(minDate);
        const months = [];
        while (currentDate <= maxDate) {
            const monthKey = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
            if (!months.find(m => m.key === monthKey)) {
                months.push({
                    key: monthKey,
                    label: currentDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
                    days: 0
                });
            }
            currentDate.setDate(currentDate.getDate() + 1);
        }

        // Count days per month
        currentDate = new Date(minDate);
        while (currentDate <= maxDate) {
            const monthKey = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
            const month = months.find(m => m.key === monthKey);
            if (month) month.days++;
            currentDate.setDate(currentDate.getDate() + 1);
        }

        let html = '<div class="gantt-container" style="overflow-x:auto;margin-top:12px">';
        html += '<table class="gantt-table" style="border-collapse:collapse;min-width:100%">';

        // Month headers
        html += '<thead><tr><th style="min-width:200px;border:1px solid var(--black);padding:8px;background:var(--white);position:sticky;left:0;z-index:2">Task</th>';
        for (const month of months) {
            html += `<th colspan="${month.days}" style="border:1px solid var(--black);padding:8px;text-align:center;font-size:12px">${month.label}</th>`;
        }
        html += '</tr></thead><tbody>';

        // Task rows
        for (const task of tasksWithDates) {
            const startDate = new Date(task.start_date);
            const dueDate = new Date(task.due_date);
            const startOffset = Math.floor((startDate - minDate) / (1000 * 60 * 60 * 24));
            const duration = Math.ceil((dueDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

            // Status color
            const statusColors = {
                'todo': '#e0e0e0',
                'in-progress': '#4a90e2',
                'done': '#7ed321',
                'blocked': '#d0021b'
            };
            const barColor = statusColors[task.status] || '#e0e0e0';

            html += `<tr>
                <td style="border:1px solid var(--black);padding:8px;background:var(--white);position:sticky;left:0;z-index:1;font-size:13px">
                    <div style="font-weight:600">${Utils.escapeHtml(task.name)}</div>
                    <div style="font-size:11px;color:var(--gray-dark);margin-top:2px">${Utils.escapeHtml(task.assignee || 'Unassigned')} • ${task.status}</div>
                </td>
                <td colspan="${totalDays}" style="border:1px solid var(--black);padding:0;position:relative;height:50px">
                    <div style="position:absolute;left:${(startOffset / totalDays) * 100}%;width:${(duration / totalDays) * 100}%;height:24px;background:${barColor};top:50%;transform:translateY(-50%);border-radius:4px;display:flex;align-items:center;padding:0 8px;font-size:11px;color:${task.status === 'done' ? 'var(--black)' : 'var(--white)'};font-weight:600">
                        ${duration}d
                    </div>
                </td>
            </tr>`;
        }

        html += '</tbody></table></div>';

        // Legend
        html += '<div style="margin-top:16px;display:flex;gap:16px;font-size:12px">';
        html += '<div><span style="display:inline-block;width:12px;height:12px;background:#e0e0e0;margin-right:4px"></span>To Do</div>';
        html += '<div><span style="display:inline-block;width:12px;height:12px;background:#4a90e2;margin-right:4px"></span>In Progress</div>';
        html += '<div><span style="display:inline-block;width:12px;height:12px;background:#7ed321;margin-right:4px"></span>Done</div>';
        html += '<div><span style="display:inline-block;width:12px;height:12px;background:#d0021b;margin-right:4px"></span>Blocked</div>';
        html += '</div>';

        el.innerHTML = html;
    },

    showCreateTaskModal(projectId) {
        const html = Tasks.getFormHtml();
        Utils.openModal('Add Task', html, async (form) => {
            const fd = new FormData(form);
            fd.append('project_id', projectId);

            // Create the task first
            const result = await Utils.apiForm(`/api/projects/${projectId}/tasks`, fd);
            const taskId = result.id;

            // Upload attachment if a file was selected
            const fileInput = form.querySelector('input[name="attachment_file"]');
            const captionInput = form.querySelector('input[name="attachment_caption"]');

            if (fileInput && fileInput.files.length > 0) {
                const attFd = new FormData();
                attFd.append('file', fileInput.files[0]);
                attFd.append('entity_type', 'task');
                attFd.append('entity_id', taskId);
                attFd.append('caption', captionInput ? captionInput.value : '');

                try {
                    await Utils.apiForm('/api/attachments', attFd);
                } catch (err) {
                    Utils.showToast('Task created, but attachment failed: ' + err.message, 'error');
                }
            }

            this.loadTasksTab(projectId);
        });
    },

    async showEditTaskModal(taskId, projectId) {
        const tasks = await Utils.api('GET', `/api/projects/${projectId}/tasks`);
        const t = tasks.find(x => x.id === taskId);
        if (!t) return;
        const html = Tasks.getFormHtml(t);
        Utils.openModal('Edit Task', html, async (form) => {
            const fd = new FormData(form);
            await Utils.apiFormPut(`/api/tasks/${taskId}`, fd);
            this.loadTasksTab(projectId);
        });
    },

    async deleteTask(taskId, projectId) {
        if (!confirm('Delete this task?')) return;
        await Utils.api('DELETE', `/api/tasks/${taskId}`);
        this.loadTasksTab(projectId);
        Utils.showToast('Task deleted');
    },

    // ---- MILESTONES TAB ----
    async loadMilestonesTab(projectId) {
        const milestones = await Utils.api('GET', `/api/projects/${projectId}/milestones`);
        const el = document.getElementById('tab-milestones');
        let html = '<button class="btn" style="margin-bottom:12px" onclick="Projects.showCreateMilestoneModal(' + projectId + ')">+ Add Milestone</button>';
        if (!milestones.length) {
            html += '<div class="empty-state"><p>No milestones yet</p></div>';
        } else {
            html += '<table><thead><tr><th>Name</th><th>Due Date</th><th>Completed</th><th>Status</th><th>Actions</th></tr></thead><tbody>';
            for (const m of milestones) {
                html += `<tr>
                    <td>${Utils.escapeHtml(m.name)}</td>
                    <td>${Utils.formatDate(m.due_date)}</td>
                    <td>${Utils.formatDate(m.completed_date)}</td>
                    <td>${m.status}</td>
                    <td>
                        <button class="btn btn-sm btn-outline" onclick="Projects.showEditMilestoneModal(${m.id}, ${projectId})">Edit</button>
                        <button class="btn btn-sm btn-danger" onclick="Projects.deleteMilestone(${m.id}, ${projectId})">Del</button>
                    </td>
                </tr>`;
            }
            html += '</tbody></table>';
        }
        el.innerHTML = html;
    },

    showCreateMilestoneModal(projectId) {
        const html = `
            <div class="form-group"><label>Name *</label><input type="text" name="name" required></div>
            <div class="form-group"><label>Description</label><textarea name="description"></textarea></div>
            <div class="form-row">
                <div class="form-group"><label>Due Date</label><input type="date" name="due_date"></div>
                <div class="form-group"><label>Status</label>
                    <select name="status">
                        <option value="pending">Pending</option>
                        <option value="in-progress">In Progress</option>
                        <option value="completed">Completed</option>
                    </select>
                </div>
            </div>`;
        Utils.openModal('Add Milestone', html, async (form) => {
            const fd = new FormData(form);
            await Utils.apiForm(`/api/projects/${projectId}/milestones`, fd);
            this.loadMilestonesTab(projectId);
        });
    },

    async showEditMilestoneModal(milestoneId, projectId) {
        const milestones = await Utils.api('GET', `/api/projects/${projectId}/milestones`);
        const m = milestones.find(x => x.id === milestoneId);
        if (!m) return;
        const html = `
            <div class="form-group"><label>Name *</label><input type="text" name="name" value="${Utils.escapeHtml(m.name)}" required></div>
            <div class="form-group"><label>Description</label><textarea name="description">${Utils.escapeHtml(m.description || '')}</textarea></div>
            <div class="form-row">
                <div class="form-group"><label>Due Date</label><input type="date" name="due_date" value="${m.due_date || ''}"></div>
                <div class="form-group"><label>Completed Date</label><input type="date" name="completed_date" value="${m.completed_date || ''}"></div>
            </div>
            <div class="form-group"><label>Status</label>
                <select name="status">
                    <option value="pending" ${m.status==='pending'?'selected':''}>Pending</option>
                    <option value="in-progress" ${m.status==='in-progress'?'selected':''}>In Progress</option>
                    <option value="completed" ${m.status==='completed'?'selected':''}>Completed</option>
                    <option value="overdue" ${m.status==='overdue'?'selected':''}>Overdue</option>
                </select>
            </div>`;
        Utils.openModal('Edit Milestone', html, async (form) => {
            const fd = new FormData(form);
            await Utils.apiFormPut(`/api/milestones/${milestoneId}`, fd);
            this.loadMilestonesTab(projectId);
        });
    },

    async deleteMilestone(milestoneId, projectId) {
        if (!confirm('Delete this milestone?')) return;
        await Utils.api('DELETE', `/api/milestones/${milestoneId}`);
        this.loadMilestonesTab(projectId);
        Utils.showToast('Milestone deleted');
    },

    // ---- TEAM TAB ----
    async loadTeamTab(projectId) {
        const team = await Utils.api('GET', `/api/projects/${projectId}/team`);
        const el = document.getElementById('tab-team');
        let html = '<button class="btn" style="margin-bottom:12px" onclick="Projects.showAddTeamMemberModal(' + projectId + ')">+ Add Team Member</button>';
        if (!team.length) {
            html += '<div class="empty-state"><p>No team members yet</p></div>';
        } else {
            html += '<table><thead><tr><th>Name</th><th>Customer</th><th>Role</th><th>Email</th><th>Phone</th><th>Actions</th></tr></thead><tbody>';
            for (const t of team) {
                html += `<tr>
                    <td>${Utils.escapeHtml(t.contact_name)}</td>
                    <td>${Utils.escapeHtml(t.customer_name)}</td>
                    <td>${Utils.escapeHtml(t.role_name)}</td>
                    <td>${Utils.escapeHtml(t.email || '—')}</td>
                    <td>${Utils.escapeHtml(t.phone || '—')}</td>
                    <td>
                        <button class="btn btn-sm btn-danger" onclick="Projects.removeTeamMember(${t.id}, ${projectId})">Remove</button>
                    </td>
                </tr>`;
            }
            html += '</tbody></table>';
        }
        el.innerHTML = html;
    },

    async showAddTeamMemberModal(projectId) {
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
            this.loadTeamTab(projectId);
        });
    },

    async removeTeamMember(memberId, projectId) {
        if (!confirm('Remove this team member?')) return;
        await Utils.api('DELETE', `/api/team/${memberId}`);
        this.loadTeamTab(projectId);
        Utils.showToast('Team member removed');
    },

    // ---- RISKS TAB ----
    async loadRisksTab(projectId) {
        const risks = await Utils.api('GET', `/api/projects/${projectId}/risks`);
        const el = document.getElementById('tab-risks');
        let html = '<button class="btn" style="margin-bottom:12px" onclick="Projects.showCreateRiskModal(' + projectId + ')">+ Add Risk</button>';
        if (!risks.length) {
            html += '<div class="empty-state"><p>No risks logged</p></div>';
        } else {
            html += '<table><thead><tr><th>Description</th><th>Likelihood</th><th>Impact</th><th>Status</th><th>Mitigation</th><th>Actions</th></tr></thead><tbody>';
            for (const r of risks) {
                html += `<tr>
                    <td>${Utils.escapeHtml(r.description)}</td>
                    <td>${r.likelihood}</td>
                    <td>${r.impact}</td>
                    <td>${r.status}</td>
                    <td style="font-size:12px">${Utils.escapeHtml(r.mitigation || '—')}</td>
                    <td>
                        <button class="btn btn-sm btn-outline" onclick="Projects.showEditRiskModal(${r.id}, ${projectId})">Edit</button>
                        <button class="btn btn-sm btn-danger" onclick="Projects.deleteRisk(${r.id}, ${projectId})">Del</button>
                    </td>
                </tr>`;
            }
            html += '</tbody></table>';
        }
        el.innerHTML = html;
    },

    showCreateRiskModal(projectId) {
        const html = `
            <div class="form-group"><label>Description *</label><textarea name="description" required></textarea></div>
            <div class="form-row">
                <div class="form-group"><label>Likelihood</label>
                    <select name="likelihood">
                        <option value="low">Low</option><option value="medium" selected>Medium</option><option value="high">High</option>
                    </select>
                </div>
                <div class="form-group"><label>Impact</label>
                    <select name="impact">
                        <option value="low">Low</option><option value="medium" selected>Medium</option><option value="high">High</option>
                    </select>
                </div>
            </div>
            <div class="form-group"><label>Mitigation</label><textarea name="mitigation"></textarea></div>
            <div class="form-group"><label>Status</label>
                <select name="status">
                    <option value="open">Open</option><option value="mitigated">Mitigated</option>
                    <option value="accepted">Accepted</option><option value="closed">Closed</option>
                </select>
            </div>`;
        Utils.openModal('Add Risk', html, async (form) => {
            const fd = new FormData(form);
            await Utils.apiForm(`/api/projects/${projectId}/risks`, fd);
            this.loadRisksTab(projectId);
        });
    },

    async showEditRiskModal(riskId, projectId) {
        const risks = await Utils.api('GET', `/api/projects/${projectId}/risks`);
        const r = risks.find(x => x.id === riskId);
        if (!r) return;
        const html = `
            <div class="form-group"><label>Description *</label><textarea name="description" required>${Utils.escapeHtml(r.description)}</textarea></div>
            <div class="form-row">
                <div class="form-group"><label>Likelihood</label>
                    <select name="likelihood">
                        <option value="low" ${r.likelihood==='low'?'selected':''}>Low</option>
                        <option value="medium" ${r.likelihood==='medium'?'selected':''}>Medium</option>
                        <option value="high" ${r.likelihood==='high'?'selected':''}>High</option>
                    </select>
                </div>
                <div class="form-group"><label>Impact</label>
                    <select name="impact">
                        <option value="low" ${r.impact==='low'?'selected':''}>Low</option>
                        <option value="medium" ${r.impact==='medium'?'selected':''}>Medium</option>
                        <option value="high" ${r.impact==='high'?'selected':''}>High</option>
                    </select>
                </div>
            </div>
            <div class="form-group"><label>Mitigation</label><textarea name="mitigation">${Utils.escapeHtml(r.mitigation || '')}</textarea></div>
            <div class="form-group"><label>Status</label>
                <select name="status">
                    <option value="open" ${r.status==='open'?'selected':''}>Open</option>
                    <option value="mitigated" ${r.status==='mitigated'?'selected':''}>Mitigated</option>
                    <option value="accepted" ${r.status==='accepted'?'selected':''}>Accepted</option>
                    <option value="closed" ${r.status==='closed'?'selected':''}>Closed</option>
                </select>
            </div>`;
        Utils.openModal('Edit Risk', html, async (form) => {
            const fd = new FormData(form);
            await Utils.apiFormPut(`/api/risks/${riskId}`, fd);
            this.loadRisksTab(projectId);
        });
    },

    async deleteRisk(riskId, projectId) {
        if (!confirm('Delete this risk?')) return;
        await Utils.api('DELETE', `/api/risks/${riskId}`);
        this.loadRisksTab(projectId);
        Utils.showToast('Risk deleted');
    },

    // ---- TIME LOGS TAB ----
    async loadTimeLogsTab(projectId) {
        const logs = await Utils.api('GET', `/api/projects/${projectId}/time-logs`);
        const el = document.getElementById('tab-timelogs');
        let html = '<button class="btn" style="margin-bottom:12px" onclick="Projects.showCreateTimeLogModal(' + projectId + ')">+ Log Time</button>';
        let totalHours = 0;
        if (!logs.length) {
            html += '<div class="empty-state"><p>No time logged yet</p></div>';
        } else {
            html += '<table><thead><tr><th>Date</th><th>Person</th><th>Task</th><th>Hours</th><th>Description</th><th>Actions</th></tr></thead><tbody>';
            for (const l of logs) {
                totalHours += Number(l.hours);
                html += `<tr>
                    <td>${Utils.formatDate(l.log_date)}</td>
                    <td>${Utils.escapeHtml(l.person)}</td>
                    <td>${Utils.escapeHtml(l.task_name || '—')}</td>
                    <td>${l.hours}</td>
                    <td>${Utils.escapeHtml(l.description || '—')}</td>
                    <td><button class="btn btn-sm btn-danger" onclick="Projects.deleteTimeLog(${l.id}, ${projectId})">Del</button></td>
                </tr>`;
            }
            html += `<tr style="font-weight:700"><td colspan="3">Total</td><td>${totalHours.toFixed(1)}</td><td colspan="2"></td></tr>`;
            html += '</tbody></table>';
        }
        el.innerHTML = html;
    },

    async showCreateTimeLogModal(projectId) {
        const tasks = await Utils.api('GET', `/api/projects/${projectId}/tasks`);
        const taskOpts = '<option value="">— None —</option>' + tasks.map(t => `<option value="${t.id}">${Utils.escapeHtml(t.name)}</option>`).join('');
        const today = new Date().toISOString().split('T')[0];

        const html = `
            <div class="form-group"><label>Person *</label><input type="text" name="person" required></div>
            <div class="form-row">
                <div class="form-group"><label>Hours *</label><input type="number" name="hours" step="0.5" min="0.1" required></div>
                <div class="form-group"><label>Date *</label><input type="date" name="log_date" value="${today}" required></div>
            </div>
            <div class="form-group"><label>Task</label><select name="task_id">${taskOpts}</select></div>
            <div class="form-group"><label>Description</label><textarea name="description"></textarea></div>`;
        Utils.openModal('Log Time', html, async (form) => {
            const fd = new FormData(form);
            await Utils.apiForm(`/api/projects/${projectId}/time-logs`, fd);
            this.loadTimeLogsTab(projectId);
        });
    },

    async deleteTimeLog(logId, projectId) {
        if (!confirm('Delete this time log?')) return;
        await Utils.api('DELETE', `/api/time-logs/${logId}`);
        this.loadTimeLogsTab(projectId);
        Utils.showToast('Time log deleted');
    },

    // ---- COMMENTS TAB ----
    async loadCommentsTab(projectId) {
        const comments = await Utils.api('GET', `/api/comments?entity_type=project&entity_id=${projectId}`);
        const el = document.getElementById('tab-comments');
        let html = `
            <div style="margin-bottom:16px">
                <div class="form-group"><input type="text" id="pc-author" placeholder="Your name" style="width:200px;margin-bottom:8px"></div>
                <div class="form-group"><textarea id="pc-content" placeholder="Add a comment..." style="width:100%"></textarea></div>
                <button class="btn" onclick="Projects.addComment(${projectId})">Add Comment</button>
            </div>`;
        if (!comments.length) {
            html += '<div class="empty-state"><p>No comments yet</p></div>';
        } else {
            html += '<div class="timeline">';
            for (const c of comments) {
                html += `<div class="timeline-item">
                    <div class="time">${Utils.formatDate(c.created_at)} — ${Utils.escapeHtml(c.author)}</div>
                    <div class="content">${Utils.escapeHtml(c.content)}</div>
                </div>`;
            }
            html += '</div>';
        }
        el.innerHTML = html;
    },

    async addComment(projectId) {
        const author = document.getElementById('pc-author').value.trim();
        const content = document.getElementById('pc-content').value.trim();
        if (!author || !content) return Utils.showToast('Author and content required', 'error');
        const fd = new FormData();
        fd.append('entity_type', 'project');
        fd.append('entity_id', projectId);
        fd.append('author', author);
        fd.append('content', content);
        await Utils.apiForm('/api/comments', fd);
        this.loadCommentsTab(projectId);
        Utils.showToast('Comment added');
    },

    // ---- HISTORY TAB ----
    async loadHistoryTab(projectId) {
        // Fetch all activity data
        let activityLog = [];
        try {
            activityLog = await Utils.api('GET', `/api/projects/${projectId}/activity`);
        } catch (err) {
            // Activity endpoint might not exist on older server versions
            console.log('Activity log endpoint not available:', err);
        }

        const [statusHistory, comments, tasks, milestones, risks, timeLogs, team] = await Promise.all([
            Utils.api('GET', `/api/projects/${projectId}/history`),
            Utils.api('GET', `/api/comments?entity_type=project&entity_id=${projectId}`),
            Utils.api('GET', `/api/projects/${projectId}/tasks`),
            Utils.api('GET', `/api/projects/${projectId}/milestones`),
            Utils.api('GET', `/api/projects/${projectId}/risks`),
            Utils.api('GET', `/api/projects/${projectId}/time-logs`),
            Utils.api('GET', `/api/projects/${projectId}/team`)
        ]);

        const el = document.getElementById('tab-history');

        // Build unified activity log
        const activities = [];

        // Activity log entries (field changes)
        activityLog.forEach(log => {
            let description = '';
            let icon = '📝';

            if (log.action === 'created') {
                icon = '✨';
                description = log.description || 'Project created';
            } else if (log.action === 'updated' && log.field_name) {
                icon = '✏️';
                const fieldLabels = {
                    'name': 'Name',
                    'customer_id': 'Customer',
                    'description': 'Description',
                    'status': 'Status',
                    'priority': 'Priority',
                    'progress': 'Progress',
                    'start_date': 'Start Date',
                    'end_date': 'End Date',
                    'budget': 'Budget',
                    'cost_incurred': 'Cost Incurred',
                    'project_manager': 'Project Manager',
                    'risk_level': 'Risk Level',
                    'notes': 'Notes'
                };
                const fieldLabel = fieldLabels[log.field_name] || log.field_name;
                description = `<strong>${fieldLabel}</strong> changed from "${Utils.escapeHtml(log.old_value || '—')}" to "${Utils.escapeHtml(log.new_value)}"`;
            } else {
                description = log.description || 'Updated';
            }

            activities.push({
                date: log.created_at,
                type: 'activity',
                icon: icon,
                description: description,
                actor: log.changed_by || 'system',
                details: ''
            });
        });

        // Status changes (from old table)
        statusHistory.forEach(h => {
            activities.push({
                date: h.created_at,
                type: 'status',
                icon: '🔄',
                description: `Status changed from <strong>${Utils.escapeHtml(h.old_status || 'Created')}</strong> to <strong>${Utils.escapeHtml(h.new_status)}</strong>`,
                actor: h.changed_by || 'system',
                details: h.reason ? `Reason: ${Utils.escapeHtml(h.reason)}` : ''
            });
        });

        // Comments
        comments.forEach(c => {
            activities.push({
                date: c.created_at,
                type: 'comment',
                icon: '💬',
                description: `Comment added: "${Utils.escapeHtml(c.content.substring(0, 100))}${c.content.length > 100 ? '...' : ''}"`,
                actor: c.author,
                details: ''
            });
        });

        // Tasks created
        tasks.forEach(t => {
            activities.push({
                date: t.created_at,
                type: 'task',
                icon: '✓',
                description: `Task created: <strong>${Utils.escapeHtml(t.name)}</strong>`,
                actor: t.assignee || 'Unassigned',
                details: `Status: ${t.status}, Priority: ${t.priority}`
            });
        });

        // Milestones created
        milestones.forEach(m => {
            activities.push({
                date: m.created_at,
                type: 'milestone',
                icon: '🎯',
                description: `Milestone created: <strong>${Utils.escapeHtml(m.name)}</strong>`,
                actor: 'system',
                details: m.due_date ? `Due: ${Utils.formatDate(m.due_date)}` : ''
            });
        });

        // Risks added
        risks.forEach(r => {
            activities.push({
                date: r.created_at,
                type: 'risk',
                icon: '⚠️',
                description: `Risk added: ${Utils.escapeHtml(r.description.substring(0, 80))}${r.description.length > 80 ? '...' : ''}`,
                actor: 'system',
                details: `Likelihood: ${r.likelihood}, Impact: ${r.impact}`
            });
        });

        // Time logs
        timeLogs.forEach(l => {
            activities.push({
                date: l.created_at,
                type: 'timelog',
                icon: '⏱️',
                description: `Time logged: <strong>${l.hours}h</strong> by ${Utils.escapeHtml(l.person)}`,
                actor: l.person,
                details: l.task_name ? `Task: ${Utils.escapeHtml(l.task_name)}` : ''
            });
        });

        // Team members added
        team.forEach(t => {
            activities.push({
                date: t.created_at,
                type: 'team',
                icon: '👤',
                description: `Team member added: <strong>${Utils.escapeHtml(t.contact_name)}</strong>`,
                actor: 'system',
                details: `Role: ${Utils.escapeHtml(t.role_name)}, Customer: ${Utils.escapeHtml(t.customer_name)}`
            });
        });

        // Sort by date descending
        activities.sort((a, b) => new Date(b.date) - new Date(a.date));

        if (!activities.length) {
            el.innerHTML = '<div class="empty-state"><p>No activity history</p></div>';
            return;
        }

        // Render timeline
        let html = '<div style="margin-bottom:12px;display:flex;gap:8px;flex-wrap:wrap">';
        html += '<button class="btn btn-sm btn-outline" onclick="Projects.filterHistory(\'all\')">All</button>';
        html += '<button class="btn btn-sm btn-outline" onclick="Projects.filterHistory(\'activity\')">Changes</button>';
        html += '<button class="btn btn-sm btn-outline" onclick="Projects.filterHistory(\'status\')">Status</button>';
        html += '<button class="btn btn-sm btn-outline" onclick="Projects.filterHistory(\'task\')">Tasks</button>';
        html += '<button class="btn btn-sm btn-outline" onclick="Projects.filterHistory(\'milestone\')">Milestones</button>';
        html += '<button class="btn btn-sm btn-outline" onclick="Projects.filterHistory(\'comment\')">Comments</button>';
        html += '<button class="btn btn-sm btn-outline" onclick="Projects.filterHistory(\'risk\')">Risks</button>';
        html += '<button class="btn btn-sm btn-outline" onclick="Projects.filterHistory(\'timelog\')">Time Logs</button>';
        html += '<button class="btn btn-sm btn-outline" onclick="Projects.filterHistory(\'team\')">Team</button>';
        html += '</div>';

        html += '<div class="timeline" id="history-timeline">';
        for (const activity of activities) {
            html += `<div class="timeline-item" data-type="${activity.type}">
                <div class="time">
                    <span style="font-size:16px;margin-right:8px">${activity.icon}</span>
                    ${Utils.formatDate(activity.date)} — ${Utils.escapeHtml(activity.actor)}
                </div>
                <div class="content">
                    ${activity.description}
                    ${activity.details ? `<div style="font-size:12px;color:var(--gray-dark);margin-top:4px">${activity.details}</div>` : ''}
                </div>
            </div>`;
        }
        html += '</div>';

        el.innerHTML = html;
    },

    filterHistory(type) {
        const items = document.querySelectorAll('#history-timeline .timeline-item');
        items.forEach(item => {
            if (type === 'all' || item.dataset.type === type) {
                item.style.display = 'block';
            } else {
                item.style.display = 'none';
            }
        });
    },

    // ---- CREATE / EDIT PROJECT MODALS ----
    async showCreateModal() {
        const customers = await Utils.api('GET', '/api/customers');
        const custOpts = customers.map(c => `<option value="${c.id}">${Utils.escapeHtml(c.name)}</option>`).join('');
        const html = `
            <div class="form-group"><label>Project Name *</label><input type="text" name="name" required></div>
            <div class="form-group"><label>Customer *</label><select name="customer_id" required>${custOpts}</select></div>
            <div class="form-group"><label>Description</label><textarea name="description"></textarea></div>
            <div class="form-row">
                <div class="form-group"><label>Status</label>
                    <select name="status">
                        <option value="planning">Planning</option><option value="in-progress">In Progress</option>
                        <option value="on-hold">On Hold</option><option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                    </select>
                </div>
                <div class="form-group"><label>Priority</label>
                    <select name="priority">
                        <option value="low">Low</option><option value="medium" selected>Medium</option>
                        <option value="high">High</option><option value="critical">Critical</option>
                    </select>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group"><label>Start Date</label><input type="date" name="start_date"></div>
                <div class="form-group"><label>End Date</label><input type="date" name="end_date"></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label>Budget</label><input type="number" name="budget" step="0.01"></div>
                <div class="form-group"><label>Risk Level</label>
                    <select name="risk_level">
                        <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
                    </select>
                </div>
            </div>
            <div class="form-group"><label>Project Manager</label><input type="text" name="project_manager"></div>
            <div class="form-group"><label>Notes</label><textarea name="notes"></textarea></div>`;
        Utils.openModal('Create Project', html, async (form) => {
            const fd = new FormData(form);
            await Utils.apiForm('/api/projects', fd);
            this.renderList();
        });
    },

    async showEditModal(id) {
        const p = await Utils.api('GET', `/api/projects/${id}`);
        const customers = await Utils.api('GET', '/api/customers');
        const custOpts = customers.map(c => `<option value="${c.id}" ${c.id === p.customer_id ? 'selected' : ''}>${Utils.escapeHtml(c.name)}</option>`).join('');

        const html = `
            <div class="form-group"><label>Project Name *</label><input type="text" name="name" value="${Utils.escapeHtml(p.name)}" required></div>
            <div class="form-group"><label>Customer *</label><select name="customer_id" required>${custOpts}</select></div>
            <div class="form-group"><label>Description</label><textarea name="description">${Utils.escapeHtml(p.description || '')}</textarea></div>
            <div class="form-row">
                <div class="form-group"><label>Status</label>
                    <select name="status">
                        ${['planning','in-progress','on-hold','completed','cancelled'].map(s => `<option value="${s}" ${p.status===s?'selected':''}>${s}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group"><label>Priority</label>
                    <select name="priority">
                        ${['low','medium','high','critical'].map(s => `<option value="${s}" ${p.priority===s?'selected':''}>${s}</option>`).join('')}
                    </select>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group"><label>Progress (%)</label><input type="number" name="progress" min="0" max="100" value="${p.progress}"></div>
                <div class="form-group"><label>Risk Level</label>
                    <select name="risk_level">
                        ${['low','medium','high'].map(s => `<option value="${s}" ${p.risk_level===s?'selected':''}>${s}</option>`).join('')}
                    </select>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group"><label>Start Date</label><input type="date" name="start_date" value="${p.start_date || ''}"></div>
                <div class="form-group"><label>End Date</label><input type="date" name="end_date" value="${p.end_date || ''}"></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label>Budget</label><input type="number" name="budget" step="0.01" value="${p.budget || ''}"></div>
                <div class="form-group"><label>Cost Incurred</label><input type="number" name="cost_incurred" step="0.01" value="${p.cost_incurred || 0}"></div>
            </div>
            <div class="form-group"><label>Project Manager</label><input type="text" name="project_manager" value="${Utils.escapeHtml(p.project_manager || '')}"></div>
            <div class="form-group"><label>Notes</label><textarea name="notes">${Utils.escapeHtml(p.notes || '')}</textarea></div>`;
        Utils.openModal('Edit Project', html, async (form) => {
            const fd = new FormData(form);
            await Utils.apiFormPut(`/api/projects/${id}`, fd);
            this.renderDetail(id);
        });
    },

    async deleteProject(id) {
        if (!confirm('Deactivate this project?')) return;
        await Utils.api('DELETE', `/api/projects/${id}`);
        this.renderList();
        Utils.showToast('Project deactivated');
    }
};

/* Task form helper used by Projects */
const Tasks = {
    getFormHtml(t = {}) {
        return `
            <div class="form-group"><label>Task Name *</label><input type="text" name="name" value="${Utils.escapeHtml(t.name || '')}" required></div>
            <div class="form-group"><label>Description</label><textarea name="description">${Utils.escapeHtml(t.description || '')}</textarea></div>
            <div class="form-row">
                <div class="form-group"><label>Assignee</label><input type="text" name="assignee" value="${Utils.escapeHtml(t.assignee || '')}"></div>
                <div class="form-group"><label>Milestone ID</label><input type="number" name="milestone_id" value="${t.milestone_id || ''}"></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label>Status</label>
                    <select name="status">
                        ${['todo','in-progress','done','blocked'].map(s => `<option value="${s}" ${t.status===s?'selected':''}>${s}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group"><label>Priority</label>
                    <select name="priority">
                        ${['low','medium','high','critical'].map(s => `<option value="${s}" ${(t.priority||'medium')===s?'selected':''}>${s}</option>`).join('')}
                    </select>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group"><label>Start Date</label><input type="date" name="start_date" value="${t.start_date || ''}"></div>
                <div class="form-group"><label>Due Date</label><input type="date" name="due_date" value="${t.due_date || ''}"></div>
            </div>
            <div class="form-row">
                <div class="form-group"><label>Estimated Hours</label><input type="number" name="estimated_hours" step="0.5" value="${t.estimated_hours || ''}"></div>
                <div class="form-group"><label>Actual Hours</label><input type="number" name="actual_hours" step="0.5" value="${t.actual_hours || ''}"></div>
            </div>
            <div style="border-top:1px solid var(--black);margin-top:12px;padding-top:12px">
                <div style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px">Attachment</div>
                <div class="form-group"><label>File</label><input type="file" name="attachment_file"></div>
                <div class="form-group"><label>Caption</label><input type="text" name="attachment_caption" placeholder="Describe the attachment"></div>
            </div>`;
    }
};
